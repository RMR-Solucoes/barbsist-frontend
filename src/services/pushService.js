import api from "./api";

// Uma inscrição independente por papel, sem compartilhar o service worker.
const PREFIX = "/barbsist-push-v2/";
const MARK = "barbsist_push_context_v2:";
const GUEST = "barbsist_push_guest_device_v1";
const PREF = "barbsist_push_guest_consent_v2";
const GUEST_OFF = "barbsist_push_guest_revogado_v2";
const PORTAL_TOKEN = "barbsist_portal_cliente_token";
const TIPOS = ["equipe", "cliente", "reserva"];

function scope(tipo) {
  if (!TIPOS.includes(tipo)) throw new Error("Contexto de notificações inválido.");
  return PREFIX+tipo+"/";
}
export function suportadoPush() {
  return typeof window !== "undefined" && window.isSecureContext &&
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function ler(key) { try { return localStorage.getItem(key); } catch { return null; } }
function lerMarca(tipo) { try { return JSON.parse(ler(MARK+tipo) || "null"); } catch { return null; } }
function salvarMarca(tipo,dono,chave) { localStorage.setItem(MARK+tipo,JSON.stringify({tipo,dono,chave,versao:crypto.randomUUID()})); }
function mesmaMarca(tipo,m) { const atual=lerMarca(tipo); return Boolean(m && atual?.versao===m.versao && atual?.dono===m.dono); }
function base64Url(bytes) { return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replaceAll("=",""); }
function fromBase64(value) { const v=value.replaceAll("-","+").replaceAll("_","/")+"=".repeat((4-value.length%4)%4);return Uint8Array.from(atob(v),c=>c.charCodeAt(0)); }
function guestKey() {
  let value=ler(GUEST);
  if (!value) { value=base64Url(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem(GUEST,value); }
  return value;
}
function lerConsentimentos(){try{const v=JSON.parse(ler(PREF)||"[]");return Array.isArray(v)?v.filter(s=>typeof s==="string"):[];}catch{return [];}}
export function temAvisosReservaLocal(){return Boolean(ler(GUEST)&&ler(GUEST_OFF)!=="1");}
export function lembrarReserva(slug){return Boolean(slug&&lerConsentimentos().includes(slug));}
export function salvarPreferenciaReserva(slug,lembrar){
  if(!slug)return;
  const set=new Set(lerConsentimentos());lembrar?set.add(slug):set.delete(slug);
  localStorage.setItem(PREF,JSON.stringify([...set]));
}
function config(tipo, token) {
  if(tipo==="reserva")return {barbSistEscopoAutenticacao:"publico"};
  if(tipo==="cliente"){
    const t=token||ler(PORTAL_TOKEN);if(!t)throw new Error("Entre novamente no portal.");
    return {barbSistEscopoAutenticacao:"portal-cliente",headers:{Authorization:"Bearer "+t}};
  }
  return token?{headers:{Authorization:"Bearer "+token}}:{};
}
export async function obterChavePush(){return (await api.get("/push/publico/chave",{barbSistEscopoAutenticacao:"publico"})).data;}
async function registration(tipo,create=false) {
  if(!suportadoPush())return null;
  const path=scope(tipo);
  let reg=await navigator.serviceWorker.getRegistration(path);
  if(reg&&new URL(reg.scope).pathname!==path)reg=null;
  if(!reg&&create)reg=await navigator.serviceWorker.register("/barbsist-push-sw.js",{scope:path,updateViaCache:"none"});
  if(!reg)return null;
  for(let i=0;i<50&&!reg.active;i++)await new Promise(r=>setTimeout(r,100));
  if(!reg.active||new URL(reg.active.scriptURL).pathname!=="/barbsist-push-sw.js")throw new Error("Não foi possível iniciar as notificações neste dispositivo.");
  return reg;
}
function chaveIgual(sub,chave){
  if(!chave)return true;
  const actual=sub?.options?.applicationServerKey;
  return Boolean(actual&&base64Url(new Uint8Array(actual))===chave.replace(/=+$/,""));
}
function lock(tipo,acao){return navigator.locks?.request?navigator.locks.request("barbsist-push-v2:"+tipo,acao):acao();}
export async function estadoPushLocal(tipo,dono,chave=null){
  try{
    const mark=lerMarca(tipo),reg=await registration(tipo),sub=reg&&await reg.pushManager.getSubscription();
    return Boolean(sub&&mark?.dono===dono&&chaveIgual(sub,chave)&&Notification.permission==="granted");
  }catch{return false;}
}
function donoToken(tipo,token){
  try{const c=JSON.parse(new TextDecoder().decode(fromBase64(token.split(".")[1])));const id=tipo==="cliente"?c.cliente_id:c.sub;return c.barbearia_id&&id?String(c.barbearia_id)+":"+String(id):null;}catch{return null;}
}
// Apenas o MESMO papel pode substituir a própria inscrição. Login da equipe não afeta o cliente convidado.
export async function reconciliarContextoPush(tipo,token){
  if(!suportadoPush())return;
  return lock(tipo,async()=>{
    const marca=lerMarca(tipo),dono=donoToken(tipo,token);
    if(!marca||!dono||marca.dono===dono)return;
    const reg=await registration(tipo),sub=reg&&await reg.pushManager.getSubscription();
    if(!mesmaMarca(tipo,marca))return;
    if(sub&&!await sub.unsubscribe())throw new Error("Revogue a inscrição anterior neste navegador.");
    if(mesmaMarca(tipo,marca))localStorage.removeItem(MARK+tipo);
  });
}
async function revogarGuestServidor(){
  const key=ler(GUEST);
  if(key)await api.post("/push/reserva/revogar",{dispositivo:key,todos:true},{...config("reserva"),timeout:4000});
}
export async function desativarPushLocal(tipo,token=null,donoEsperado=null){
  if(!suportadoPush())return;
  return lock(tipo,async()=>{
    const marca=lerMarca(tipo);
    if(tipo!=="reserva"&&(!marca||(token&&donoToken(tipo,token)!==marca.dono)||(donoEsperado&&donoEsperado!==marca.dono)))return;
    if(tipo==="reserva"){
      // Revoga todas as inscrições antigas da mesma chave secreta local, não as de outros navegadores.
      localStorage.removeItem(PREF);
      let erro=null;
      try{await revogarGuestServidor();}catch(e){erro=e;}
      const reg=await registration(tipo),sub=reg&&await reg.pushManager.getSubscription();
      if(sub&&!await sub.unsubscribe())throw new Error("Não foi possível desligar o navegador.");
      localStorage.removeItem(MARK+tipo);
      // O escopo v1 só é removido se a marca antiga provar que era de reserva.
      try{const old=JSON.parse(ler("barbsist_push_context_v1")||"null");if(old?.tipo==="reserva"){
        const legacy=await navigator.serviceWorker.getRegistration("/barbsist-push/");
        if(legacy&&new URL(legacy.scope).pathname==="/barbsist-push/"){
          const s=await legacy.pushManager.getSubscription();if(s)await s.unsubscribe();
        }localStorage.removeItem("barbsist_push_context_v1");
      }}catch{}
      if(!erro)localStorage.setItem(GUEST_OFF,"1");
      if(erro)throw new Error("Avisos desligados neste navegador; não foi possível confirmar a revogação no servidor.");
      return;
    }
    const reg=await registration(tipo),sub=reg&&await reg.pushManager.getSubscription();
    if(sub){
      let revogado=false;
      try{await api.post("/push/"+tipo+"/revogar",{endpoint:sub.endpoint},{...config(tipo,token),timeout:4000});revogado=true;}catch{}
      if(!mesmaMarca(tipo,marca))return;
      const desligado=await sub.unsubscribe();
      if(!revogado&&!desligado)throw new Error("Não foi possível desligar as notificações.");
    }
    if(mesmaMarca(tipo,marca))localStorage.removeItem(MARK+tipo);
  });
}
async function inscrever(tipo,sub,capacidade){
  const dados=sub.toJSON(),payload={endpoint:dados.endpoint,keys:dados.keys};
  if(tipo==="reserva"){
    if(!capacidade)throw new Error("Autorização da nova reserva indisponível.");
    payload.capacidade=capacidade;payload.dispositivo=guestKey();
  }
  const {data}=await api.post("/push/"+tipo+"/inscrever",payload,config(tipo));
  if(data?.ativo!==true)throw new Error("O servidor não confirmou a inscrição.");
  if(tipo==="reserva")localStorage.removeItem(GUEST_OFF);
}
export async function ativarPush(tipo,dono,chave,capacidade=null){
  if(!suportadoPush())throw new Error("Notificações indisponíveis. No iPhone, adicione o BarbSist à Tela de Início.");
  const permis=Notification.permission==="granted"?"granted":await Notification.requestPermission();
  if(permis!=="granted")throw new Error("Permissão não concedida. O agendamento não será afetado.");
  return lock(tipo,async()=>{
    const reg=await registration(tipo,true);let sub=await reg.pushManager.getSubscription();const prev=lerMarca(tipo);
    if(sub&&(prev?.dono!==dono||!chaveIgual(sub,chave))){
      if(prev&&prev.dono!==dono&&!window.confirm("Substituir a inscrição anterior deste perfil?"))throw new Error("Nenhuma inscrição foi modificada.");
      if(prev?.dono===dono){try{const p={endpoint:sub.endpoint};if(tipo==="reserva")p.dispositivo=guestKey();await api.post("/push/"+tipo+"/revogar",p,config(tipo));}catch{}}
      if(!await sub.unsubscribe())throw new Error("Não foi possível desligar a inscrição anterior.");
      sub=null;localStorage.removeItem(MARK+tipo);
    }
    const nova=!sub;
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:fromBase64(chave)});
    try{await inscrever(tipo,sub,capacidade);salvarMarca(tipo,dono,chave);return true;}
    catch(err){if(nova){try{await sub.unsubscribe();}catch{}}throw err;}
  });
}
// Sem pedir permissão ou criar nova inscrição automaticamente. Exige consentimento explícito salvo para a barbearia e capacidade recém-emitida.
export async function vincularReservaLembrada(slug,dono,chave,capacidade){
  if(!suportadoPush()||!lembrarReserva(slug)||!capacidade||Notification.permission!=="granted")return false;
  return lock("reserva",async()=>{
    if(!lembrarReserva(slug)||!await estadoPushLocal("reserva",dono,chave))return false;
    const reg=await registration("reserva"),sub=reg&&await reg.pushManager.getSubscription();
    if(!sub||!chaveIgual(sub,chave))return false;
    await inscrever("reserva",sub,capacidade);
    return true;
  });
}
export async function buscarConfiguracaoPush(){return (await api.get("/push/barbearia/configuracao")).data;}
export async function salvarConfiguracaoPush(d){return (await api.put("/push/barbearia/configuracao",d)).data;}
export async function buscarSuportePush(){return (await api.get("/push/equipe/suporte")).data;}
export async function buscarSuporteGlobal(){return (await api.get("/push/institucional/configuracao")).data;}
export async function salvarSuporteGlobal(whatsapp){return (await api.put("/push/institucional/configuracao",{whatsapp})).data;}
export async function registrarAvisoPush(barbearia_id,mensagem){return (await api.post("/push/institucional/avisos",{barbearia_id,mensagem})).data;}

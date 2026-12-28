"use client";
import {useEffect,useState} from "react";
import {numeroWhatsAppBrasil} from "@/utils/telefoneBrasil";
import {buscarConfiguracaoPush,salvarConfiguracaoPush,buscarSuportePush} from "@/services/pushService";

const style={border:"1px solid #cbd5e1",borderRadius:12,padding:16,margin:"16px 0",background:"#fff",color:"#0f172a"};
export default function ComunicacaoBarbearia({barbearia,linkAgendamento}) {
  const [cfg,setCfg]=useState(null),[apoio,setApoio]=useState(null),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
  const [origem,setOrigem]=useState("");
  useEffect(()=>{
    setOrigem(window.location.origin);
    buscarConfiguracaoPush().then(setCfg).catch(()=>{});
    buscarSuportePush().then(setApoio).catch(()=>{});
  },[]);
  const telefone=numeroWhatsAppBrasil(barbearia?.telefone_whatsapp);
  const link=linkAgendamento || (origem && barbearia?.slug ? origem+"/agendar?barbearia="+encodeURIComponent(barbearia.slug):"");
  const saudacao="Olá! Seja bem-vindo(a) à "+(barbearia?.nome || "nossa barbearia")+". "+(link?"Agende ou acompanhe seu atendimento: "+link:"Em breve enviaremos o link de agendamento.");
  const ausencia="Olá! No momento estamos em atendimento ou fora do horário. "+(link?"Você pode acessar nossa agenda online: "+link:"Retornaremos assim que possível.");
  const portal=origem && barbearia?.slug ? origem+"/portal-cliente?barbearia="+encodeURIComponent(barbearia.slug):"";
  const respostas=[
    ["/agendar", "Escolha o serviço, profissional e horário em nossa agenda online: "+link],
    ["/servicos", "Consulte os serviços disponíveis e seus valores na nossa agenda online: "+link],
    ["/portal", "Acesse seu Portal do Cliente: "+portal],
  ].filter(([atalho])=>atalho==="/portal"?Boolean(portal):Boolean(link));
  async function salvar(){
    setBusy(true);setMsg("");
    try { const {fuso,ativo,lembrete24,lembrete1}=cfg;setCfg(await salvarConfiguracaoPush({fuso,ativo,lembrete24,lembrete1}));setMsg("Configuração salva.");}
    catch(e){setMsg(String(e?.response?.data?.detail || "Não foi possível salvar."));}
    finally{setBusy(false);}
  }
  async function copiar(txt){try{await navigator.clipboard.writeText(txt);setMsg("Texto copiado.");}catch{setMsg("Selecione e copie o texto manualmente.");}}
  return <section style={style}>
    <h3>Comunicação com clientes</h3>
    <h4>WhatsApp Business gratuito</h4>
    <p>Use o número cadastrado no WhatsApp Business. Copie os textos para as ferramentas de saudação e ausência do aplicativo. O BarbSist não envia mensagens automáticas pelo WhatsApp.</p>
    {!telefone && <p>Cadastre e salve o número do WhatsApp nos dados da barbearia.</p>}
    {telefone && <p><a target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+telefone+"?text="+encodeURIComponent("Olá, gostaria de informações sobre "+(barbearia?.nome || "a barbearia")+".")}>Testar contato pelo número cadastrado</a></p>}
    <label>Saudação</label><textarea readOnly rows={3} style={{width:"100%"}} value={saudacao}/>
    <button type="button" onClick={()=>copiar(saudacao)}>Copiar saudação</button>
    <label style={{display:"block",marginTop:12}}>Ausência</label><textarea readOnly rows={3} style={{width:"100%"}} value={ausencia}/>
    <button type="button" onClick={()=>copiar(ausencia)}>Copiar ausência</button>
    {respostas.length>0 && <div style={{marginTop:16}}><h4>Respostas rápidas do WhatsApp Business</h4>
      <p>Em Ferramentas do WhatsApp Business, cadastre os atalhos abaixo. A saudação e a ausência são automáticas conforme a configuração do aplicativo; os atalhos são enviados pelo atendente.</p>
      {respostas.map(([atalho,txt])=><div key={atalho} style={{margin:"8px 0"}}><strong>{atalho}</strong><textarea readOnly rows={2} style={{width:"100%"}} value={txt}/><button type="button" onClick={()=>copiar(txt)}>Copiar resposta</button></div>)}
      </div>}
    {cfg && <div style={{marginTop:20,borderTop:"1px solid #cbd5e1",paddingTop:12}}>
      <h4>Notificações automáticas (Web Push)</h4>
      <label>Fuso horário da barbearia
        <select style={{display:"block"}} value={cfg.fuso || ""} onChange={e=>setCfg({...cfg,fuso:e.target.value})}>
          <option value="">Selecione</option>{(cfg.fusos||[]).map(f=><option key={f}>{f}</option>)}
        </select>
      </label>
      {[["ativo","Habilitar notificações automáticas"],["lembrete24","Lembrete de 24 horas"],["lembrete1","Lembrete de 1 hora"]].map(([key,label])=>
        <label key={key} style={{display:"block",margin:"8px 0"}}><input type="checkbox" checked={Boolean(cfg[key])} onChange={e=>setCfg({...cfg,[key]:e.target.checked})}/> {label}</label>)}
      <button type="button" disabled={busy || !cfg.fuso} onClick={salvar}>Salvar preferências</button>
      <h4>Histórico operacional — últimos 30 dias</h4>
      <dl>{Object.entries(cfg.estados_30d||{}).map(([k,v])=><div key={k}><dt style={{display:"inline"}}>{k}: </dt><dd style={{display:"inline",margin:0}}>{v}</dd></div>)}</dl>
      <p>ACEITO indica aceitação pelo serviço de push, não leitura. Não há tarifa de mensagem Meta. A infraestrutura existente continua sujeita à capacidade contratada.</p>
    </div>}
    {apoio?.whatsapp && <p><a href={"https://wa.me/"+numeroWhatsAppBrasil(apoio.whatsapp)+"?text="+encodeURIComponent("Olá, preciso de apoio com o BarbSist.")} target="_blank" rel="noopener noreferrer">Contato com BarbSist</a></p>}
    {apoio?.avisos?.length>0 && <div><h4>Avisos do BarbSist</h4>{apoio.avisos.map(a=><p key={a.id}>{a.mensagem}</p>)}</div>}
    {msg && <p role="status">{msg}</p>}
  </section>;
}

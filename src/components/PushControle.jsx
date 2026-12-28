"use client";
import {useEffect,useState} from "react";
import {ativarPush,desativarPushLocal,estadoPushLocal,obterChavePush,suportadoPush,buscarSuportePush,lembrarReserva,salvarPreferenciaReserva,vincularReservaLembrada,temAvisosReservaLocal} from "@/services/pushService";
import {numeroWhatsAppBrasil} from "@/utils/telefoneBrasil";

export default function PushControle({tipo,dono,capacidade=null,barbeariaSlug=null}) {
  const [chave,setChave]=useState(null),[ativo,setAtivo]=useState(false);
  const [erro,setErro]=useState(""),[busy,setBusy]=useState(false),[disp,setDisp]=useState(false);
  useEffect(()=>{
    let mounted=true;
    setAtivo(false);setErro("");setBusy(false);
    if (!dono || (tipo==="reserva" && !capacidade)) return;
    obterChavePush().then(async d=>{
      if (!mounted) return;
      setDisp(Boolean(d.disponivel));setChave(d.chave_publica || null);
      if(!d.disponivel||!d.chave_publica)return;
      if(tipo!=="reserva"){
        const a=await estadoPushLocal(tipo,dono,d.chave_publica);if(mounted)setAtivo(a);
      } else if(lembrarReserva(barbeariaSlug)){
        setBusy(true);
        try{const a=await vincularReservaLembrada(barbeariaSlug,dono,d.chave_publica,capacidade);if(mounted)setAtivo(a);}
        catch{if(mounted)setErro("Não foi possível vincular automaticamente esta reserva. Ative os avisos novamente se desejar.");}
        finally{if(mounted)setBusy(false);}
      }
    }).catch(()=>{ if(mounted){setChave(null);setDisp(false);} });
    return ()=>{mounted=false;};
  },[tipo,dono,capacidade,barbeariaSlug]);
  async function mudar(lembrar=true) {
    setBusy(true);setErro("");
    try {
      if(ativo){await desativarPushLocal(tipo,null,dono);setAtivo(false);}
      else{
        await ativarPush(tipo,dono,chave,capacidade);
        if(tipo==="reserva")salvarPreferenciaReserva(barbeariaSlug,lembrar);
        setAtivo(true);
      }
    }catch(e){setErro(e?.response?.data?.detail || e?.message || "Não foi possível alterar as notificações.");if(ativo)setAtivo(await estadoPushLocal(tipo,dono,chave));}
    finally{setBusy(false);}
  }
  if (!disp || !dono || !chave || (tipo==="reserva" && !capacidade)) return null;
  const guest=tipo==="reserva";
  return <div style={{padding:"10px 12px",border:"1px solid #cbd5e1",borderRadius:10,background:"#fff",color:"#0f172a",margin:"8px 0"}}>
    <strong>{tipo==="equipe"?"Notificações da equipe":"Notificações BarbSist"}</strong>
    {!suportadoPush() ? <p>Este navegador não disponibiliza Web Push. No iPhone, adicione o BarbSist à Tela de Início e abra-o por lá. O agendamento continua disponível.</p> :
      <><div style={{fontSize:13,margin:"6px 0"}}>{tipo==="equipe"?"Receba avisos de novos agendamentos e alterações neste dispositivo, mesmo fora da página.":"Receba confirmações e lembretes neste dispositivo."} Sem tarifa por mensagem da Meta.</div>
      {!ativo&&guest&&barbeariaSlug&&<p style={{fontSize:13}}>Você pode autorizar também os próximos agendamentos desta barbearia neste navegador. Nenhum aviso será enviado pelo WhatsApp.</p>}
      <button type="button" onClick={()=>mudar(true)} disabled={busy} style={{background:ativo?"#475569":"#166534",color:"#fff",border:0,borderRadius:8,padding:"8px 12px"}}>
        {busy?"Aguarde…":ativo?"Desativar avisos neste navegador":guest?(barbeariaSlug?"Ativar avisos e lembrar neste dispositivo":"Ativar avisos desta reserva"):"Ativar neste dispositivo"}
      </button>{!ativo&&guest&&barbeariaSlug&&<button type="button" onClick={()=>mudar(false)} disabled={busy} style={{marginLeft:8,border:"1px solid #94a3b8",borderRadius:8,padding:"8px 12px",color:"#0f172a",background:"#fff"}}>Só nesta reserva</button>}</>}
    {erro && <p role="status" style={{color:"#9a3412",fontSize:13}}>{String(erro)}</p>}
    {ativo && <p role="status" style={{fontSize:13}}>{guest?"Avisos desta reserva ativados.":"Dispositivo autorizado."} A entrega depende da permissão e do navegador.</p>}
  </div>;
}

export function PushEquipe({usuario}) {
  const [suporte,setSuporte]=useState("");
  const permitido=["admin","gerente","recepcao","barbeiro"].includes(usuario?.perfil) && usuario?.id && usuario?.barbearia_id;
  useEffect(()=>{
    if(!permitido) return;
    let mounted=true;
    buscarSuportePush().then(d=>{if(mounted)setSuporte(numeroWhatsAppBrasil(d.whatsapp));}).catch(()=>{});
    return ()=>{mounted=false;};
  },[permitido,usuario?.id,usuario?.barbearia_id]);
  if (!permitido) return null;
  return <div>
    <PushControle tipo="equipe" dono={String(usuario.barbearia_id)+":"+String(usuario.id)}/>
    {suporte && <a style={{fontSize:13,color:"#166534"}} target="_blank" rel="noopener noreferrer"
      href={"https://wa.me/"+suporte+"?text="+encodeURIComponent("Olá, preciso de ajuda com o BarbSist.")}>Falar com suporte BarbSist</a>}
  </div>;
}

export function PushGuestRevogar() {
  const [ativo,setAtivo]=useState(false),[erro,setErro]=useState("");
  useEffect(()=>{setAtivo(temAvisosReservaLocal());},[]);
  if(!ativo)return null;
  return <div style={{margin:"8px 0"}}>
    <button type="button" style={{background:"#fff",color:"#0f172a",border:"1px solid #94a3b8",padding:"8px 12px",borderRadius:8}} onClick={async()=>{try{await desativarPushLocal("reserva");setAtivo(false);}catch(e){setErro(e.message || "Falha ao desligar.");}}}>
      Desativar avisos de reservas neste navegador
    </button>{erro && <p role="status">{erro}</p>}
  </div>;
}

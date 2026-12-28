"use client";
import {useEffect,useState} from "react";
import {listarBarbearias,obterBarbeariaAdministracao} from "@/services/adminPlataformaService";
import {buscarSuporteGlobal,salvarSuporteGlobal,registrarAvisoPush} from "@/services/pushService";
import {numeroWhatsAppBrasil} from "@/utils/telefoneBrasil";

export default function ComunicacaoInstitucional(){
  const [numero,setNumero]=useState(""),[disponivel,setDisponivel]=useState(false),[lista,setLista]=useState([]);
  const [id,setId]=useState(""),[barbearia,setBarbearia]=useState(null),[mensagem,setMensagem]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  useEffect(()=>{
    buscarSuporteGlobal().then(d=>{setNumero(d.whatsapp || "");setDisponivel(true);}).catch(()=>{});
    listarBarbearias().then(d=>setLista(Array.isArray(d)?d:Array.isArray(d?.barbearias)?d.barbearias:[])).catch(()=>{});
  },[]);
  useEffect(()=>{
    let ok=true;setBarbearia(null);
    if(id) obterBarbeariaAdministracao(id).then(d=>{if(ok)setBarbearia(d?.barbearia || d);}).catch(()=>{});
    return ()=>{ok=false;};
  },[id]);
  if(!disponivel)return null;
  const telefone=numeroWhatsAppBrasil(barbearia?.telefone_whatsapp || lista.find(b=>String(b.id)===id)?.telefone_whatsapp);
  async function salvar(){setBusy(true);setStatus("");try{const d=await salvarSuporteGlobal(numero);setNumero(d.whatsapp);setStatus("Número institucional salvo.");}catch(e){setStatus(String(e?.response?.data?.detail||"Falha ao salvar."));}finally{setBusy(false);}}
  async function aviso(){if(!confirm("Registrar aviso para a barbearia selecionada?"))return;setBusy(true);setStatus("");try{await registrarAvisoPush(Number(id),mensagem);setMensagem("");setStatus("Aviso registrado. O push depende da inscrição e da ativação do processador.");}catch(e){setStatus(String(e?.response?.data?.detail||"Falha ao registrar."));}finally{setBusy(false);}}
  const saudacao="Olá! Bem-vindo(a) ao BarbSist. Acesse o sistema pelo endereço https://www.barbsist.com.br/ ou informe sua dúvida.";
  return <section style={{background:"#fff",padding:20,border:"1px solid #e2e8f0",borderRadius:14,margin:"20px 0"}}>
    <h2>Comunicação com barbearias</h2>
    <label>WhatsApp Business do suporte <input value={numero} onChange={e=>setNumero(e.target.value)} maxLength={32} placeholder="DDD + número"/></label>
    <button type="button" disabled={busy} onClick={salvar}>Salvar contato</button>
    <p>Saudação para configurar no próprio WhatsApp Business:</p><textarea rows={3} readOnly value={saudacao} style={{width:"100%"}}/>
    <label>Selecionar barbearia <select value={id} onChange={e=>setId(e.target.value)}><option value="">Selecione</option>{lista.map(b=><option key={b.id} value={b.id}>{b.nome || b.slug || b.id}</option>)}</select></label>
    {telefone && <p><a target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+telefone+"?text="+encodeURIComponent("Olá, aqui é o suporte do BarbSist. Como podemos ajudar?")}>Abrir conversa manual no WhatsApp</a></p>}
    {id && !telefone && <p>Número de WhatsApp indisponível na barbearia selecionada.</p>}
    <h3>Aviso interno para uma barbearia</h3><textarea rows={3} maxLength={500} value={mensagem} onChange={e=>setMensagem(e.target.value)} style={{width:"100%"}} placeholder="Mensagem do BarbSist (não será exibida na tela bloqueada)"/>
    <button type="button" disabled={busy || !id || !mensagem.trim()} onClick={aviso}>Registrar aviso</button>
    <p>Contato manual e push não utilizam a API Meta. Não há envio automático de WhatsApp.</p>
    {status && <p role="status">{status}</p>}
  </section>;
}

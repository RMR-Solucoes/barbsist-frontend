"use client";
import {useEffect,useState} from "react";
import {listarBarbearias,obterBarbeariaAdministracao} from "@/services/adminPlataformaService";
import {buscarSuporteGlobal,salvarSuporteGlobal,registrarAvisoPush} from "@/services/pushService";
import {numeroWhatsAppBrasil} from "@/utils/telefoneBrasil";
import {shopList} from "@/utils/barbsistMetricasPlataforma";
import S from "./PainelPlataforma.module.css";

export default function ComunicacaoInstitucional(){
 const [numero,setNumero]=useState(""),[saved,setSaved]=useState(""),[ready,setReady]=useState(false),[lista,setLista]=useState([]),[id,setId]=useState(""),[barbearia,setBarbearia]=useState(null),[mensagem,setMensagem]=useState(""),[status,setStatus]=useState(null),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;setReady(false);setStatus(null);
 Promise.allSettled([buscarSuporteGlobal(),listarBarbearias()]).then(([a,b])=>{if(!live)return;if(a.status==="fulfilled"){const v=a.value?.whatsapp||"";setNumero(v);setSaved(v);setReady(true)}else setStatus({ok:false,text:"Não foi possível carregar o contato institucional."});setLista(b.status==="fulfilled"?shopList(b.value)||[]:[]);});
 return()=>{live=false};},[refresh]);
 useEffect(()=>{let live=true;setBarbearia(null);if(id)obterBarbeariaAdministracao(id).then(d=>{if(live)setBarbearia({id,info:d?.barbearia||d})}).catch(()=>{});return()=>{live=false};},[id]);
 const telefone=numeroWhatsAppBrasil((barbearia?.id===id?barbearia.info?.telefone_whatsapp:null)||lista.find(b=>String(b.id)===id)?.telefone_whatsapp);
 const valid=numero.trim()===""||Boolean(numeroWhatsAppBrasil(numero));
 async function salvar(){if(busy||!ready||!valid)return;setBusy(true);setStatus(null);try{await salvarSuporteGlobal(numero);const d=await buscarSuporteGlobal();if((numeroWhatsAppBrasil(numero)||"")!==(numeroWhatsAppBrasil(d?.whatsapp)||""))throw Error("Contato divergente");setNumero(d.whatsapp||"");setSaved(d.whatsapp||"");setStatus({ok:true,text:"Contato oficial salvo e confirmado pelo servidor."})}catch{setStatus({ok:false,text:"Falha ao confirmar o contato. Atualize antes de tentar novamente."})}finally{setBusy(false)}}
 async function aviso(){if(busy||!ready||!id||!mensagem.trim())return;if(!window.confirm("Registrar este aviso interno apenas para a barbearia selecionada?"))return;setBusy(true);setStatus(null);try{await registrarAvisoPush(Number(id),mensagem.trim());setMensagem("");setStatus({ok:true,text:"Aviso interno registrado. Entrega Push não confirmada."})}catch{setStatus({ok:false,text:"Não foi possível confirmar o registro. Verifique antes de repetir."})}finally{setBusy(false)}}
 const saudacao="Olá! Bem-vindo(a) ao BarbSist. Conte como podemos ajudar. Central de ajuda: https://www.barbsist.com.br/ajuda";
 async function copy(){try{await navigator.clipboard.writeText(saudacao);setStatus({ok:true,text:"Texto copiado."})}catch{setStatus({ok:false,text:"Selecione o texto para copiar manualmente."})}}
 return <section className={S.card}><h2 className={S.title}>Atendimento e comunicação</h2>
 <div className={S.two}><div className={S.card}><h3 className={S.title}>WhatsApp institucional</h3><p className={S.sub}>O número oficial estará disponível na Central de Ajuda da equipe cadastrada.</p><span className={S.badge}>{!ready?"Não confirmado":saved?"Contato configurado":"Contato ainda não configurado"}</span><label className={S.label}>DDD + número<input className={S.field} value={numero} maxLength={32} placeholder="(11) 99999-9999" disabled={!ready||busy} onChange={e=>setNumero(e.target.value)}/></label>
 <div className={S.actions}><button type="button" className={S.btn} disabled={!ready||!valid||busy||numero===saved} onClick={salvar}>Salvar contato</button><button type="button" className={S.secondary} disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Atualizar</button></div>
 <label className={S.label}>Saudação sugerida<textarea className={S.field} rows={3} readOnly value={saudacao}/></label><button type="button" className={S.secondary} onClick={copy}>Copiar saudação</button></div>
 <div className={S.card}><h3 className={S.title}>Aviso individual à barbearia</h3><label className={S.label}>Selecionar barbearia<select className={S.field} value={id} disabled={busy} onChange={e=>setId(e.target.value)}><option value="">Selecione</option>{lista.map(b=><option key={b.id} value={b.id}>{b.nome||b.slug||b.id}</option>)}</select></label>
 {telefone&&<a className={S.secondary} href={"https://wa.me/"+telefone+"?text="+encodeURIComponent("Olá, aqui é o suporte do BarbSist. Como podemos ajudar?")} target="_blank" rel="noopener noreferrer">Abrir conversa manual</a>}
 <label className={S.label}>Mensagem interna<textarea className={S.field} rows={4} maxLength={500} disabled={busy} value={mensagem} onChange={e=>setMensagem(e.target.value)} placeholder="Mensagem para a barbearia selecionada"/></label><p className={S.sub}>{mensagem.length}/500 • O texto não será exibido na tela bloqueada.</p>
 <button type="button" className={S.btn} disabled={!ready||busy||!id||!mensagem.trim()} onClick={aviso}>Registrar aviso para esta barbearia</button><p className={S.sub}>Sem disparo em massa ou envio automático pelo WhatsApp.</p></div></div>
 {status&&<p role="status" className={status.ok?S.success:S.error}>{status.text}</p>}</section>
}

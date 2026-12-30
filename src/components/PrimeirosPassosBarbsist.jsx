"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {steps,progressKey,cleanProgress,nextProgress,readProgress} from "@/utils/barbsistPrimeirosPassos";
import S from "@/components/PainelPlataforma.module.css";

function useChecklist(usuario,allowed){
 const key=allowed?progressKey(usuario):null;
 const [data,setData]=useState({key:null,ids:[],loaded:false,persisted:false});
 useEffect(()=>{
  if(!allowed){setData({key:null,ids:[],loaded:false,persisted:false});return;}
  if(!key){setData({key:null,ids:[],loaded:true,persisted:false});return;}
  const load=()=>{try{setData({key,ids:readProgress(window.localStorage.getItem(key)),loaded:true,persisted:true})}catch{setData({key,ids:[],loaded:true,persisted:false})}};
  load();const listen=e=>{if(e.key===key||e.key===null)load()};window.addEventListener("storage",listen);
  return()=>window.removeEventListener("storage",listen);
 },[key,allowed]);
 const loaded=allowed&&data.loaded&&data.key===key;
 const ids=loaded?data.ids:[];
 function toggle(id,on){
  if(!loaded)return;
  let next=nextProgress(ids,id,on),persisted=false;
  if(key){try{next=nextProgress(readProgress(window.localStorage.getItem(key)),id,on);window.localStorage.setItem(key,JSON.stringify(next));persisted=true}catch{next=nextProgress(ids,id,on)}}
  setData({key,ids:next,loaded:true,persisted});
 }
 return {ids,loaded,persisted:loaded&&data.persisted,toggle};
}
function Progress({ids}){
 const n=cleanProgress(ids).length;
 return <div style={{display:"grid",gap:6}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,fontSize:14}}><strong>{n} de {steps.length} etapas marcadas</strong><span>{Math.round(n/steps.length*100)}%</span></div><div className={S.track} role="progressbar" aria-label="Etapas marcadas por você" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={n}><div className={S.fill} style={{width:(n/steps.length*100)+"%",background:"#166534"}}/></div></div>
}
export function PrimeirosPassosAtalho({usuario}){
 const {ids,loaded,persisted}=useChecklist(usuario,true);
 const done=loaded&&ids.length===steps.length;
 return <section aria-label="Primeiros passos" style={{margin:"0 0 22px",background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:14,padding:"clamp(16px,3vw,24px)",color:"#0f172a"}}>
 <div style={{display:"flex",gap:20,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}}><div style={{flex:"1 1 300px",minWidth:0}}><h2 style={{fontSize:21,fontWeight:800,margin:"0 0 8px"}}>{done?"Seu guia de primeiros passos":"Comece por aqui: prepare sua barbearia"}</h2><p style={{margin:"0 0 12px",fontSize:15,lineHeight:1.55,color:"#334155"}}>Cadastre sua equipe, serviços e horários. Configure a agenda e aprenda a divulgar o seu link para começar a receber clientes.</p>{loaded&&persisted&&<><Progress ids={ids}/><small style={{color:"#475569"}}>Progresso marcado neste navegador.</small></>}</div><div className={S.actions}><Link className={S.btn} href="/ajuda#primeiros-passos">{done?"Rever o guia":"Aprender passo a passo"}</Link><Link className={S.secondary} href="/ajuda#fale-com-suporte">Falar com suporte</Link></div></div>
 </section>
}
export function PrimeirosPassosGuia({usuario,autenticado}){
 const allowed=Boolean(autenticado&&String(usuario?.perfil||"").toLowerCase()==="admin"&&usuario?.contexto_barbearia_id==null);
 const {ids,loaded,persisted,toggle}=useChecklist(usuario,allowed);
 return <section id="primeiros-passos" className={S.card} style={{marginBottom:20,scrollMarginTop:20}} aria-labelledby="guia-titulo">
 <h2 id="guia-titulo" className={S.title}>Primeiros passos — prepare sua barbearia</h2><p className={S.sub}>Siga este roteiro no seu ritmo. Comece pela empresa, depois organize a equipe, o catálogo e os horários antes de divulgar.</p>
 {allowed&&loaded&&<div style={{padding:14,background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:10,marginBottom:18}}><Progress ids={ids}/><p style={{fontSize:13,color:"#475569",margin:"8px 0 0"}}>{persisted?"Lista marcada por você neste navegador. Não é uma confirmação dos registros no servidor.":"A lista está disponível nesta sessão; não foi possível salvar o progresso neste navegador."}</p></div>}
 {!autenticado&&<p><Link className={S.secondary} href="/login">Entrar para configurar minha barbearia</Link></p>}
 <div className="mapa-topicos" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",gap:12,alignItems:"start"}}>
 {steps.map((step,index)=><details key={step.id} className={S.card} style={{borderTop:"3px solid #2563eb",padding:14}}><summary style={{cursor:"pointer",fontSize:16,fontWeight:800,lineHeight:1.45}}><span aria-hidden="true">{step.icon}</span> {index+1}. {step.title}{allowed&&ids.includes(step.id)&&<span style={{display:"block",fontSize:13,color:"#166534",marginTop:5}}>✓ Concluída</span>}<span style={{display:"block",fontSize:14,fontWeight:400,color:"#475569",marginTop:5}}>{step.desc}</span></summary><div style={{marginTop:14,paddingTop:10,borderTop:"1px solid #e2e8f0"}}><ol role="list" style={{margin:0,paddingLeft:22,display:"grid",gap:8,fontSize:14,lineHeight:1.55,color:"#334155"}}>{step.items.map(item=><li key={item}>{item}</li>)}</ol><div style={{marginTop:"auto"}}>{allowed&&<><div className={S.actions}><Link className={S.secondary} href={step.route}>{step.action}</Link></div><label style={{display:"flex",alignItems:"center",gap:8,fontSize:14,color:"#166534",fontWeight:650,cursor:"pointer"}}><input style={{width:18,height:18,accentColor:"#166534"}} type="checkbox" checked={ids.includes(step.id)} disabled={!loaded} onChange={e=>toggle(step.id,e.target.checked)}/>Marcar etapa como concluída</label></>}</div></div></details>)}
 </div><div className={S.actions}><a className={S.secondary} href="#fale-com-suporte">Preciso de ajuda em alguma etapa</a>{allowed&&<Link className={S.secondary} href="/dashboard">Voltar ao dashboard</Link>}</div>
 </section>
}

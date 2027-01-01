"use client";
import Link from "next/link";
import {AcademiaPrimeiros} from "@/components/AcademiaBarbsist";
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
export function PrimeirosPassosGuia({usuario,autenticado,academy}){
 const displaySteps=academy?.firstSteps?.map(remote=>{const local=steps.find(s=>s.id===remote.id);return {...remote,route:local.route,action:local.action};})??steps;
 const allowed=Boolean(autenticado&&String(usuario?.perfil||"").toLowerCase()==="admin"&&usuario?.contexto_barbearia_id==null);
 const {ids,loaded,persisted,toggle}=useChecklist(usuario,allowed);
 return <section id="primeiros-passos" className={S.card} style={{marginBottom:20,scrollMarginTop:20}} aria-labelledby="guia-titulo">
 <h2 id="guia-titulo" className={S.title}>Primeiros passos — prepare sua barbearia</h2><p className={S.sub}>Siga este roteiro no seu ritmo. Comece pela empresa, depois organize a equipe, o catálogo e os horários antes de divulgar.</p>
 {allowed&&loaded&&<div style={{padding:14,background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:10,marginBottom:18}}><Progress ids={ids}/><p style={{fontSize:13,color:"#475569",margin:"8px 0 0"}}>{persisted?"Lista marcada por você neste navegador. Não é uma confirmação dos registros no servidor.":"A lista está disponível nesta sessão; não foi possível salvar o progresso neste navegador."}</p></div>}
 {!autenticado&&<p><Link className={S.secondary} href="/login">Entrar para configurar minha barbearia</Link></p>}
 <PrimeirosMapa items={displaySteps} render={(step,index)=><div key={step.id}><h3>{step.title}</h3><p>{step.desc}</p><AcademiaPrimeiros key={step.id+(academy?.version!=="1.1.0"?(academy?.sha??""):"")} step={step} ownerImageHint={academy?.ownerImageHint}/><div style={{marginTop:"auto"}}>{allowed&&<><div className={S.actions}><Link className={S.secondary} href={step.route}>{step.action}</Link></div><label style={{display:"flex",alignItems:"center",gap:8,fontSize:14,color:"#166534",fontWeight:650,cursor:"pointer"}}><input style={{width:18,height:18,accentColor:"#166534"}} type="checkbox" checked={ids.includes(step.id)} disabled={!loaded} onChange={e=>toggle(step.id,e.target.checked)}/>Marcar etapa como concluída</label></>}</div></div>}/><div className={S.actions}><a className={S.secondary} href="#fale-com-suporte">Preciso de ajuda em alguma etapa</a>{allowed&&<Link className={S.secondary} href="/dashboard">Voltar ao dashboard</Link>}</div>
 </section>
}

function MapaVisual({items,selected,onSelect,title}){
 const rows=Math.ceil(items.length/2); const h=rows*86+20;
 return <div style={{position:"relative",display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,.85fr) minmax(0,1fr)",gridTemplateRows:`repeat(${rows},minmax(76px,auto))`,gap:10,padding:10,margin:"14px 0",isolation:"isolate"}}>
 <svg aria-hidden="true" viewBox={`0 0 600 ${h}`} preserveAspectRatio="none" style={{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:-1}}>{items.map((n,i)=>{const y=10+Math.floor(i/2)*86+43;const x=i%2?470:130;return <path key={n.id} d={`M300 ${h/2} C300 ${y},${x} ${h/2},${x} ${y}`} fill="none" stroke={selected===n.id?"#2563eb":"#94a3b8"} strokeWidth={selected===n.id?4:2}/>})}</svg>
 <div style={{gridColumn:2,gridRow:`1 / span ${rows}`,alignSelf:"center",background:"#166534",color:"white",borderRadius:12,padding:10,textAlign:"center",overflowWrap:"anywhere"}}><strong>BarbSist</strong><div style={{fontSize:12}}>{title}</div></div>
 {items.map((n,i)=><button key={n.id} type="button" aria-pressed={selected===n.id} onClick={()=>onSelect(n.id)} style={{gridColumn:i%2?3:1,gridRow:Math.floor(i/2)+1,alignSelf:"center",minHeight:60,padding:8,borderRadius:10,border:selected===n.id?"3px solid #60a5fa":"1px solid #52758a",background:selected===n.id?"#1d4ed8":"#17394d",color:"white",fontWeight:700,cursor:"pointer",overflowWrap:"anywhere"}}>{n.icon} {n.title}</button>)}
 </div>
}
function VisualPassos({titulo,etapas,area}){
 const [i,setI]=useState(0);const pos=Math.min(i,etapas.length-1);
 const step=String(etapas[pos]||"");const match=step.match(/(?:clique em|abra|acesse|localize|selecione)\s+([^.!;]{2,65})/i);const target=match?match[1]:"Conferir etapa";
 return <div style={{margin:"14px 0",border:"1px solid #cbd5e1",borderRadius:12,padding:12}}><strong>Simulador — {titulo}</strong><p style={{fontSize:12}}>Modelo didático, não é uma tela real. Nenhuma ação é enviada.</p>
 <div style={{background:"#101820",color:"white",borderRadius:10,padding:12}}><strong>BarbSist</strong><div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,2.5fr)",gap:10,marginTop:12}}><aside style={{display:"grid",gap:8,alignContent:"start"}}>{["Dashboard",area||titulo].map((v,n)=><div key={n} style={{background:n?"#1e40af":"#263342",padding:8,borderRadius:6,overflowWrap:"anywhere"}}>{v}</div>)}</aside><div style={{display:"grid",gap:10,minWidth:0}}><strong>{area||titulo}</strong><div style={{background:"#263342",padding:12,borderRadius:8}}>Área de trabalho · {pos+1}</div><button type="button" onClick={()=>setI(Math.min(pos+1,etapas.length-1))} style={{background:"#166534",color:"white",border:"3px solid #60a5fa",borderRadius:8,padding:12,overflowWrap:"anywhere",cursor:"pointer"}}>{target}</button><div style={{background:"#263342",padding:10,borderRadius:8,fontSize:13}}>Dados ilustrativos</div></div></div></div>
 <p aria-live="polite"><strong>Etapa {pos+1}/{etapas.length}</strong> — {step}</p><div style={{display:"flex",justifyContent:"space-between"}}><button type="button" disabled={!pos} onClick={()=>setI(pos-1)}>Anterior</button><button type="button" disabled={pos===etapas.length-1} onClick={()=>setI(pos+1)}>Próximo</button></div></div>
}

function PrimeirosMapa({items,render}){const [selected,setSelected]=useState(items[0]?.id);const index=items.findIndex(s=>s.id===selected);return <><MapaVisual items={items} selected={selected} onSelect={setSelected} title="Primeiros passos"/>{index>=0&&<section style={{padding:14,border:"1px solid #cbd5e1",borderRadius:12}}>{render(items[index],index)}</section>}</>}

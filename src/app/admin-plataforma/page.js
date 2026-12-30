"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {obterResumoPlataforma,listarBarbearias} from "@/services/adminPlataformaService";
import ComunicacaoInstitucional from "@/components/ComunicacaoInstitucional";
import {count,money,shopList,byUF} from "@/utils/barbsistMetricasPlataforma";
import S from "@/components/PainelPlataforma.module.css";

const areas=[
 ["Barbearias","/admin-plataforma/barbearias"],["Planos SaaS","/admin-plataforma/planos"],
 ["Assinaturas SaaS","/admin-plataforma/assinaturas"],["Pagamentos","/admin-plataforma/pagamentos"],
 ["Financeiro","/admin-plataforma/financeiro"],["Parceiros","/admin-plataforma/parceiros"],
 ["Auditoria","/admin-plataforma/auditoria"],["Mercado Pago","/admin-plataforma/mercado-pago"]
];
const num=v=>v===null?"—":v.toLocaleString("pt-BR");
const brl=v=>v===null?"—":v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function Metric({name,value,detail}){return <section className={S.card}><div className={S.sub}>{name}</div><div className={S.metric}>{value}</div><div className={S.sub}>{detail}</div></section>}
function Bars({title,rows,note}){
 const vals=rows.map(r=>r[1]); const max=Math.max(1,...vals.filter(v=>v!==null));
 return <section className={S.card}><h2 className={S.title}>{title}</h2>
 {rows.length?rows.map(([label,v,color])=><div key={label}><div className={S.barLabel}><span>{label}</span><strong>{num(v)}</strong></div>
 {v!==null&&<div className={S.track} aria-hidden="true"><div className={S.fill} style={{background:color||"#2563eb",width:(v/max*100)+"%"}}/></div>}</div>):<p className={S.sub}>Sem dados disponíveis.</p>}
 {note&&<p className={S.sub} style={{marginTop:14,marginBottom:0}}>{note}</p>}</section>
}
function DashboardGlobal(){
 const [summary,setSummary]=useState(null),[list,setList]=useState(null),[state,setState]=useState({loading:true,summary:false,list:false}),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;setSummary(null);setList(null);setState({loading:true,summary:false,list:false});
 Promise.allSettled([obterResumoPlataforma(),listarBarbearias()]).then(([a,b])=>{
 if(!live)return;
 const good=a.status==="fulfilled"&&a.value&&typeof a.value==="object"&&!Array.isArray(a.value);
 const items=b.status==="fulfilled"?shopList(b.value):null;
 if(good)setSummary(a.value);setList(items);setState({loading:false,summary:!good,list:items===null});
 });return()=>{live=false};},[refresh]);
 const b=summary?.barbearias, a=summary?.assinaturas_saas, p=summary?.pagamentos_saas, geo=byUF(list), total=count(b?.total);
 const full=geo!==null&&total!==null&&geo.unique===total&&list.length===geo.unique;
 const partialNote=geo?full?"Distribuição das barbearias cadastradas, incluindo inativas.":"Lista disponível: "+geo.unique+" barbearia(s). Cobertura total não confirmada.":"Dados geográficos indisponíveis.";
 return <div className={S.shell}>
 <header className={S.hero}><h1>Dashboard da plataforma</h1><p>Visão global do SaaS BarbSist • gestão, crescimento e relacionamento.</p></header>
 <div className={S.actions}><button className={S.secondary} type="button" onClick={()=>setRefresh(n=>n+1)} disabled={state.loading}>Atualizar indicadores</button><Link className={S.secondary} href="/ajuda">Central de ajuda</Link>{state.loading&&<span role="status">Carregando dados...</span>}</div>
 {state.summary&&<p role="alert" className={S.error}>Não foi possível consultar o resumo institucional. Tente atualizar.</p>}
 {state.list&&<p role="alert" className={S.error}>Não foi possível consultar a lista de barbearias.</p>}
 <div className={S.grid}>
 <Metric name="Barbearias cadastradas" value={num(total)} detail={"Ativas: "+num(count(b?.ativas))}/>
 <Metric name="Assinaturas SaaS ativas" value={num(count(a?.ativas))} detail={"Total de assinaturas: "+num(count(a?.total))}/>
 <Metric name="Receita SaaS aprovada" value={brl(money(p?.receita_aprovada))} detail="Total informado pela API; não é receita mensal recorrente."/>
 <Metric name="Pagamentos pendentes" value={num(count(p?.pendentes))} detail={"Aprovados: "+num(count(p?.aprovados))}/>
 <Metric name="Estados identificados" value={num(geo?geo.states:null)} detail={partialNote}/>
 </div>
 <div className={S.two}>
 <Bars title="Situação das barbearias" rows={[["Ativas",count(b?.ativas),"#15803d"],["Inativas",count(b?.inativas),"#94a3b8"]]}/>
 <Bars title="Situação das assinaturas SaaS" rows={[["Ativas",count(a?.ativas),"#15803d"],["Pendentes",count(a?.pendentes),"#d97706"],["Bloqueadas",count(a?.bloqueadas),"#b91c1c"]]}/>
 <Bars title="Pagamentos SaaS" rows={[["Aprovados",count(p?.aprovados),"#15803d"],["Pendentes",count(p?.pendentes),"#d97706"]]} note="Categorias disponíveis no resumo institucional."/>
 <Bars title="Presença por estado (UF)" rows={geo?.rows||[]} note={partialNote}/>
 </div>
 <h2 className={S.title}>Gerenciar a plataforma</h2><div className={S.grid}>{areas.map(([label,href])=><Link key={href} href={href} className={S.card+" "+S.link}>{label} →</Link>)}</div>
 <ComunicacaoInstitucional/>
 </div>
}
export default function AdminPlataformaPage(){
 const {usuario,carregando}=useAuth();
 if(carregando||!usuario)return <p role="status">Verificando acesso...</p>;
 if(String(usuario.perfil||"").toLowerCase()!=="superadmin")return <p role="alert">Acesso restrito ao Superadmin.</p>;
 if(usuario.contexto_barbearia_id!=null)return <div className={S.shell}><h1 className={S.title}>Administração global</h1><p>Use “Voltar à Plataforma” para sair do contexto da barbearia e consultar os indicadores globais.</p></div>;
 return <DashboardGlobal/>;
}

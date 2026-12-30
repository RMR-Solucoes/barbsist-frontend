"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {obterResumoPlataforma,listarBarbearias,obterBarbeariaAdministracao} from "@/services/adminPlataformaService";
import {registration,trialExpiration,formatDate,combineDate} from "@/utils/barbsistDatasPlataforma";
import {count,money,shopList,byUF} from "@/utils/barbsistMetricasPlataforma";
import S from "@/components/PainelPlataforma.module.css";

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
function CadastrosDetalhados({list,loading,total}) {
 const [query,setQuery]=useState("");
 const [results,setResults]=useState(new Map());
 const [busy,setBusy]=useState(null);
 const unique=new Map();
 for(const row of list||[]){if(row&&row.id!=null&&!unique.has(String(row.id)))unique.set(String(row.id),row)}
 const norm=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const rows=[...unique.entries()].filter(([id,b])=>norm([id,b.nome,b.slug,b.cidade,b.estado,b.uf].join(" ")).includes(norm(query.trim()))).map(([id,b])=>{
  const detail=results.get(id);
  const created=combineDate(registration(b),detail?.created);
  const trial=combineDate(trialExpiration(b),detail?.trial);
  return {id,b,detail,created,trial};
 }).sort((a,b)=>(b.created.date||"").localeCompare(a.created.date||"")||String(a.b.nome||a.id).localeCompare(String(b.b.nome||b.id),"pt-BR"));
 async function consultar(id){
  if(busy!==null)return;setBusy(id);
  try{const response=await obterBarbeariaAdministracao(id);const data=response?.barbearia||response;
   if(!data||typeof data!=="object"||Array.isArray(data)||(data.id!=null&&String(data.id)!==id))throw Error("Detalhe divergente");
   const trial=combineDate(trialExpiration(data),data===response?null:trialExpiration(response));
   setResults(previous=>new Map(previous).set(id,{created:registration(data),trial,loaded:true,error:false}));
  }catch{setResults(previous=>new Map(previous).set(id,{error:true}));}
  finally{setBusy(null);}
 }
 const display=v=>v.conflict?"Datas divergentes":formatDate(v.date);
 const cell={textAlign:"left",padding:"13px 12px",borderBottom:"1px solid #e2e8f0",verticalAlign:"middle"};
 return <section className={S.card} style={{marginBottom:22}}>
  <h2 className={S.title}>Cadastros e períodos de teste</h2>
  <p className={S.sub}>Datas informadas pelo sistema. O fim do teste não representa o vencimento de uma assinatura paga.</p>
  <div className={S.actions}><label className={S.label} style={{flex:"1 1 240px",maxWidth:550}}>Pesquisar barbearia<input className={S.field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome, cidade, estado ou código"/></label><Link className={S.secondary} href="/admin-plataforma/barbearias">Gerenciar barbearias</Link></div>
  {loading?<p role="status">Carregando cadastros...</p>:!Array.isArray(list)?<p role="alert">Listagem indisponível. Atualize os indicadores.</p>:<>
   <p className={S.sub} role="status">{rows.length} de {unique.size} barbearia(s) listadas{total!==null&&total!==unique.size?" — cobertura total não confirmada":""}.</p>
   <div style={{overflowX:"auto",maxWidth:"100%"}} tabIndex={0} aria-label="Tabela de datas das barbearias">
    <table style={{width:"100%",minWidth:670,borderCollapse:"collapse",fontSize:14}}>
    <thead style={{background:"#f1f5f9"}}><tr>{["Barbearia","Cidade / UF","Cadastro","Vencimento do teste","Consulta"].map(x=><th key={x} scope="col" style={cell}>{x}</th>)}</tr></thead>
    <tbody>{rows.map(({id,b,detail,created,trial})=><tr key={id}><td style={cell}><strong>{b.nome||b.slug||("Barbearia "+id)}</strong><div className={S.sub} style={{margin:0}}>ID {id}</div></td><td style={cell}>{[b.cidade,b.estado||b.uf].filter(Boolean).join(" / ")||"Não informado"}</td><td style={cell}>{display(created)}</td><td style={cell}>{display(trial)}</td><td style={cell}>
    {(!created.date||!trial.date||created.conflict||trial.conflict)&&<button type="button" className={S.secondary} onClick={()=>consultar(id)} disabled={busy!==null}>{busy===id?"Consultando...":detail?"Consultar novamente":"Consultar detalhes"}</button>}
    {detail?.error&&<div role="status" className={S.sub}>Consulta não concluída.</div>}
    {detail?.loaded&&(!created.date||!trial.date)&&!created.conflict&&!trial.conflict&&<div className={S.sub}>Data ausente na resposta de detalhes.</div>}
    {created.date&&trial.date&&<span className={S.sub}>Datas informadas</span>}
    </td></tr>)}</tbody></table>
   </div>{!rows.length&&<p>Nenhuma barbearia encontrada.</p>}
  </>}
 </section>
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
 <div className={S.actions}><button className={S.secondary} type="button" onClick={()=>setRefresh(n=>n+1)} disabled={state.loading}>Atualizar indicadores</button><Link className={S.secondary} href="/admin-plataforma">Gerenciar plataforma</Link><Link className={S.secondary} href="/ajuda">Central de ajuda</Link>{state.loading&&<span role="status">Carregando dados...</span>}</div>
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
 <CadastrosDetalhados key={refresh} list={list} loading={state.loading} total={total}/>
 </div>
}
export default function AdminPlataformaPage(){
 const {usuario,carregando}=useAuth();
 if(carregando||!usuario)return <p role="status">Verificando acesso...</p>;
 if(String(usuario.perfil||"").toLowerCase()!=="superadmin")return <p role="alert">Acesso restrito ao Superadmin.</p>;
 if(usuario.contexto_barbearia_id!=null)return <div className={S.shell}><h1 className={S.title}>Administração global</h1><p>Use “Voltar à Plataforma” para sair do contexto da barbearia e consultar os indicadores globais.</p></div>;
 return <DashboardGlobal/>;
}

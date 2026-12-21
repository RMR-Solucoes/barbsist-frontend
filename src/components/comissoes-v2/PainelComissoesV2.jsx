"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {useAuth} from "@/contexts/AuthContext";
import {listarBarbeiros} from "@/services/barbeiroService";



import * as api from "@/services/comissaoV2Service";
import {ORIGENS,TIPOS,MODOS,NATUREZAS,id,regra,intencao,filtros,moeda,consultaHabilitada,consultaProducao,acesso,mensagemErro} from "@/services/comissaoV2Contrato.mjs";
import s from "./painel.module.css";

const vazio={origem:"PRODUTO",modo:"PERCENTUAL",valor:"",justificativa:"",produto_id:"",plano_id:"",servico_id:"",barbeiro_id:"",tipo_venda_plano:""};
const iniInt={tipo:"PRODUTO_COMANDA",raiz_id:"",item_id:"",plano_id:"",remunerar:null,principal:"",rateio:[],referencia_servico:"",natureza:""};
const nome=(a)=>a.nome||a.titulo||"Registro "+a.id;
const rotulo=(lista,v)=>lista.find(x=>String(x.id)===String(v))?.nome|| (v==null?"Todos":"#"+v);
const opcoes=(lista)=>Object.fromEntries(lista.map(x=>[x.id,nome(x)+" (#"+x.id+")"]));
function Campo({label,children}){return <label className={s.field}>{label}{children}</label>;}
function Select({label,value,onChange,options,empty="Selecione",disabled=false}){
  return <Campo label={label}><select value={value??""} onChange={e=>onChange(e.target.value)} disabled={disabled}>
    {empty!==null&&<option value="">{empty}</option>}{Object.entries(options).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo>;
}
function Input({label,value,onChange,...props}){return <Campo label={label}><input {...props} value={value??""} onChange={e=>onChange(e.target.value)}/></Campo>;}
function Mensagens({erro,ok}){return <>{erro&&<p className={s.error} role="alert">{erro}</p>}{ok&&<p className={s.ok} role="status">{ok}</p>}</>;}
function useAcao(){
  const ref=useRef(false),[busy,setBusy]=useState(false),[erro,setErro]=useState(""),[ok,setOk]=useState("");
  async function executar(fn){if(ref.current)return;ref.current=true;setBusy(true);setErro("");setOk("");try{await fn(setOk);}catch(e){setErro(mensagemErro(e));}finally{ref.current=false;setBusy(false);}}
  return {busy,erro,ok,executar};
}
function Paginacao({offset,total,limite,onChange,busy}){return <div className={s.actions}>
  <button className={s.secondary} disabled={busy||!offset} onClick={()=>onChange(Math.max(0,offset-limite))}>Anterior</button>
  <span className={s.muted}>Página {offset/limite+1}</span>
  <button className={s.secondary} disabled={busy||total<=limite} onClick={()=>onChange(offset+limite)}>Próxima</button>
</div>;}

function Livro({proprio,cat}){
  const [mes,setMes]=useState(""),[barbeiro,setBarbeiro]=useState(""),[dados,setDados]=useState(null),[offset,setOffset]=useState(0),[aplicado,setAplicado]=useState({mes:"",barbeiro:""}),a=useAcao();
  async function carregar(o=0,f={mes,barbeiro}){await a.executar(async()=>{
    setDados(null);const r=await api.lancamentosV2(filtros(f.mes,proprio?"":f.barbeiro,o),proprio);
    if(r.inclui_legado!==false||!Array.isArray(r.lancamentos))throw Error("Resposta de lançamentos incompatível.");
    setDados(r);setOffset(o);setAplicado(f);
  });}
  useEffect(()=>{carregar();},[]);
  return <section className={s.card}><h2>{proprio?"Meus lançamentos novos":"Lançamentos novos"}</h2>
    <p className={s.muted}>Somente comissões V2. Os valores antigos continuam na área original e não são somados aqui.</p>
    <form onSubmit={e=>{e.preventDefault();carregar();}}><fieldset disabled={a.busy}><div className={s.grid}>
    <Input label="Competência" type="month" value={mes} onChange={setMes}/>
    {!proprio&&<Select label="Profissional" value={barbeiro} options={opcoes(cat.barbeiros)} onChange={setBarbeiro} empty="Todos os profissionais"/>}
    </div><button type="submit">{a.busy?"Consultando...":"Consultar"}</button></fieldset></form><Mensagens {...a}/>
    {dados&&<><p className={s.muted}>Total líquido no filtro aplicado: {aplicado.mes||"todas as competências"}{!proprio&&" · "+rotulo(cat.barbeiros,aplicado.barbeiro||null)}</p><div className={s.total}>{moeda(dados.total_liquido)}</div>
    {!dados.lancamentos.length?<p>Nenhum lançamento nesta página.</p>:<div className={s.tablewrap}><table><thead><tr><th>Origem</th>{!proprio&&<th>Profissional</th>}<th>Competência</th><th>Base</th><th>Comissão</th><th>Registro</th></tr></thead><tbody>
    {dados.lancamentos.slice(0,20).map(r=><tr key={r.id}><td>{TIPOS[r.origem]||ORIGENS[r.origem]||r.origem}</td>{!proprio&&<td>{rotulo(cat.barbeiros,r.barbeiro_id)}</td>}<td>{r.competencia}</td><td>{moeda(r.base_calculo)}</td><td>{moeda(r.valor_comissao)}</td><td>{r.id}{r.estorno_de_id!=null&&<><br/>Estorno de {r.estorno_de_id}</>}{r.motivo&&<><br/>{r.motivo}</>}</td></tr>)}
    </tbody></table></div>}
    <Paginacao offset={offset} total={dados.lancamentos.length} limite={20} onChange={o=>carregar(o,aplicado)} busy={a.busy}/></>}</section>;
}

const vazioCat={barbeiros:[],produtos:[],planos:[],servicos:[]};
function ConsultaAdmin(){
  const [estado,setEstado]=useState(null),[cat,setCat]=useState(vazioCat),a=useAcao();
  async function carregar(){await a.executar(async()=>{
    setEstado(null);setCat(vazioCat);
    const e=await api.estadoV2();
    if(e.ambiente!=="producao"||e.somente_consulta!==true||e.operacao_homologada!==false)
      throw Error("Ambiente incompatível com a consulta V2.");
    if(e.estrutura_pronta===true){
      const barbeiros=await listarBarbeiros();
      if(!Array.isArray(barbeiros))throw Error("Catálogo incompatível.");
      setCat({...vazioCat,barbeiros});
    }
    setEstado(e);
  });}
  useEffect(()=>{carregar();},[]);
  return <><div className={s.actions}><button className={s.secondary} onClick={carregar} disabled={a.busy}>{a.busy?"Verificando...":"Verificar disponibilidade"}</button></div><Mensagens {...a}/>
    {estado&&estado.estrutura_pronta!==true&&<p className={s.notice}>Estrutura V2 indisponível.</p>}
    {estado?.estrutura_pronta===true&&<Livro cat={cat}/>}</>;
}
export default function PainelComissoesV2({proprio=false}){
  const {usuario}=useAuth();
  const permitido=consultaHabilitada()&&acesso(usuario,proprio);
  const chave=JSON.stringify([usuario?.id,usuario?.barbearia_id,usuario?.contexto_barbearia_id,usuario?.perfil]);
  return <main className={s.page}><header className={s.head}><div><h1>{proprio?"Minhas comissões configuráveis":"Comissões configuráveis"}</h1><p className={s.muted}>Área V2 separada das comissões existentes.</p></div><Link className={s.link} href={proprio?"/meu-trabalho":"/comissoes"}>Voltar à área original</Link></header>
    {permitido&&consultaProducao()&&<p className={s.notice}>Somente consulta. Configurações, atribuições, cotas por ciclo e processamento financeiro V2 ainda não liberados.</p>}
    {!permitido?<p className={s.notice}>Área candidata desativada ou perfil não autorizado.</p>:proprio?<Livro key={chave} proprio cat={vazioCat}/>:<ConsultaAdmin key={chave}/>}</main>;
}

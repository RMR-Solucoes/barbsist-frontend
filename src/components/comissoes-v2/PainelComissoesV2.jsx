"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {useAuth} from "@/contexts/AuthContext";
import {listarBarbeiros} from "@/services/barbeiroService";
import {listarProdutos} from "@/services/produtoService";
import {listarPlanos} from "@/services/planoService";
import {listarServicos} from "@/services/servicoService";
import * as api from "@/services/comissaoV2Service";
import {ORIGENS,TIPOS,MODOS,NATUREZAS,id,regra,intencao,filtros,moeda,consultaHabilitada,consultaProducao,acesso,mensagemErro,permissoesConfiguracao} from "@/services/comissaoV2Contrato.mjs";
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
  <button className={s.secondary} disabled={busy||total<limite} onClick={()=>onChange(offset+limite)}>Próxima</button>
</div>;}

function Regras({cat,permitirEscrita=false}){
  const [d,setD]=useState(vazio),[versao,setVersao]=useState(null),[rows,setRows]=useState([]),[offset,setOffset]=useState(0),[loaded,setLoaded]=useState(false);
  const a=useAcao(),change=(k,v)=>setD(x=>({...x,[k]:v}));
  async function buscar(o=0){await a.executar(async()=>{const r=await api.regrasV2({limit:50,offset:o});setRows(r);setOffset(o);setLoaded(true);});}
  useEffect(()=>{buscar();},[]);
  async function salvar(e){e.preventDefault();if(!permitirEscrita)return;await a.executar(async(ok)=>{
    const body=regra(d,!!versao);
    if(versao)await api.versionarRegraV2(versao.id,body);else await api.criarRegraV2(body);
    setD(vazio);setVersao(null);setLoaded(false);setRows([]);
    // Uma falha ao atualizar a lista não significa que o cadastro falhou.
    try{const r=await api.regrasV2({limit:50,offset:0});if(!Array.isArray(r))throw Error("Histórico incompatível.");
      setRows(r);setOffset(0);setLoaded(true);ok("Regra registrada e histórico atualizado.");
    }catch{ok("Regra registrada. Atualize o histórico antes de cadastrar novamente.");}
  });}
  function editar(r){if(!permitirEscrita)return;setVersao(r);setD({...vazio,...r,valor:String(r.valor),justificativa:""});}
  const modos=Object.fromEntries(Object.entries(MODOS).filter(([k])=>k!=="FIXO_UNIDADE"||d.origem==="PRODUTO"));
  return <><section className={s.card}><h2>{versao?"Nova versão da regra #"+versao.id:"Criar regra de comissão"}</h2>
    <p className={s.muted}>O escopo define a aplicação da regra. Campos em branco significam todos os registros daquela categoria. Regras mais específicas prevalecem; combinações ambíguas são rejeitadas pelo motor. Versões anteriores são preservadas.</p>
    {!permitirEscrita&&<p className={s.notice}>Cadastro e versionamento bloqueados neste ambiente. O histórico abaixo permanece disponível.</p>}
    <form onSubmit={salvar}><fieldset disabled={a.busy||!permitirEscrita}>
      <div className={s.grid}>
        <Select label="Origem" value={d.origem} options={ORIGENS} empty={null} disabled={!!versao} onChange={v=>setD({...vazio,origem:v})}/>
        {d.origem==="PRODUTO"&&<Select label="Produto" value={d.produto_id} onChange={v=>change("produto_id",v)} options={opcoes(cat.produtos)} empty="Todos os produtos" disabled={!!versao}/>}
        {d.origem!=="PRODUTO"&&<Select label="Plano" value={d.plano_id} onChange={v=>change("plano_id",v)} options={opcoes(cat.planos)} empty="Todos os planos" disabled={!!versao}/>}
        {d.origem==="ATENDIMENTO_PLANO"&&<Select label="Serviço" value={d.servico_id} onChange={v=>change("servico_id",v)} options={opcoes(cat.servicos)} empty="Todos os serviços" disabled={!!versao}/>}
        {d.origem==="VENDA_PLANO"&&<Select label="Natureza" value={d.tipo_venda_plano} onChange={v=>change("tipo_venda_plano",v)} options={NATUREZAS} empty="Contratação e renovação" disabled={!!versao}/>}
        <Select label="Profissional" value={d.barbeiro_id} onChange={v=>change("barbeiro_id",v)} options={opcoes(cat.barbeiros)} empty="Todos os profissionais" disabled={!!versao}/>
        <Select label="Modalidade" value={d.modo} onChange={v=>change("modo",v)} options={modos} empty={null}/>
        {d.modo!=="SEM_COMISSAO"&&<Input label={d.modo==="PERCENTUAL"?"Percentual (%)":"Valor (R$)"} inputMode="decimal" value={d.valor} onChange={v=>change("valor",v)} required/>}
      </div>
      <Campo label="Justificativa"><textarea value={d.justificativa} onChange={e=>change("justificativa",e.target.value)} required maxLength={500} rows={3}/></Campo>
      <div className={s.actions} style={{marginTop:12}}><button type="submit">{versao?"Registrar nova versão":"Registrar regra"}</button>
      {versao&&<button type="button" className={s.secondary} onClick={()=>{setD(vazio);setVersao(null);}}>Cancelar versão</button>}</div>
    </fieldset></form><Mensagens {...a}/></section>
    <section className={s.card}><div className={s.head}><h2>Regras e histórico</h2><button disabled={a.busy} className={s.secondary} onClick={()=>buscar()}>Atualizar</button></div>
      {loaded&&rows.length===0?<p>Nenhuma regra nesta página.</p>:null}
      <div className={s.tablewrap}><table><thead><tr><th>Origem / versão</th><th>Escopo</th><th>Modalidade</th><th>Vigência</th><th>Justificativa</th><th>Ação</th></tr></thead><tbody>
      {rows.map(r=><tr key={r.id}><td>{ORIGENS[r.origem]||r.origem}<br/>#{r.id} · v{r.versao}</td>
        <td>{r.origem==="PRODUTO"?"Produto: "+rotulo(cat.produtos,r.produto_id):"Plano: "+rotulo(cat.planos,r.plano_id)}
        {r.origem==="ATENDIMENTO_PLANO"&&<><br/>Serviço: {rotulo(cat.servicos,r.servico_id)}</>}
        {r.tipo_venda_plano&&<><br/>{NATUREZAS[r.tipo_venda_plano]}</>}<br/>Profissional: {rotulo(cat.barbeiros,r.barbeiro_id)}</td>
        <td>{MODOS[r.modo]||r.modo}<br/>{r.modo==="PERCENTUAL"?r.valor+"%":r.modo==="SEM_COMISSAO"?"—":moeda(r.valor)}</td>
        <td>{r.vigencia_inicio?new Date(r.vigencia_inicio).toLocaleString("pt-BR"):"—"}<br/>{r.vigencia_fim?"Encerrada: "+new Date(r.vigencia_fim).toLocaleString("pt-BR"):"Vigente"}</td>
        <td>{r.justificativa}</td><td>{!r.vigencia_fim&&<button className={s.secondary} disabled={a.busy||!permitirEscrita} onClick={()=>editar(r)}>Nova versão</button>}</td></tr>)}
      </tbody></table></div><Paginacao offset={offset} total={rows.length} limite={50} onChange={buscar} busy={a.busy}/></section></>;
}

function Atribuicoes({cat,permitirEscrita=false}){
  const [d,setD]=useState(iniInt),[rows,setRows]=useState([]),[consulta,setConsulta]=useState(""),a=useAcao();
  const change=(k,v)=>{setD(x=>({...x,[k]:v}));if(["tipo","raiz_id"].includes(k)){setRows([]);setConsulta("");}};
  const vendaPlano=d.tipo==="VENDA_PLANO";
  function principal(v){setD(x=>({...x,principal:v,rateio:v?[{profissional_id:v,fracao_percentual:"100"}]:[]}));}
  function remunerar(v){setD(x=>({...x,remunerar:v,principal:"",rateio:[]}));}
  function changeRate(i,k,v){setD(x=>({...x,rateio:x.rateio.map((r,j)=>i===j?{...r,[k]:v}:r)}));}
  async function consultar(){await a.executar(async()=>{const r=await api.intencoesV2({tipo:d.tipo,raiz_id:id(d.raiz_id,true)});setRows(r);setConsulta(TIPOS[d.tipo]+" #"+d.raiz_id);});}
  async function salvar(e){e.preventDefault();if(!permitirEscrita)return;await a.executar(async(ok)=>{
    await api.criarIntencaoV2(intencao(d));setRows([]);setConsulta("");ok("Atribuição registrada. Não confirma pagamento nem fecha a operação; consulte o histórico para conferir.");
  });}
  return <><section className={s.card}><h2>Atribuição antes do fechamento ou pagamento</h2>
    <p className={s.muted}>Informe os identificadores da operação existente. Não altere comanda, venda ou cobrança encerrada. O servidor confere os vínculos e o profissional executor.</p>
    {!permitirEscrita&&<p className={s.notice}>Registro de atribuições bloqueado neste ambiente. A consulta por operação continua disponível.</p>}
    <form onSubmit={salvar}><fieldset disabled={a.busy}><div className={s.grid}>
      <Select label="Operação" options={TIPOS} value={d.tipo} empty={null} onChange={v=>{setD({...iniInt,tipo:v});setRows([]);setConsulta("");}}/>
      <Input label={vendaPlano?"ID da assinatura":d.tipo==="PRODUTO_VENDA"?"ID da venda":"ID da comanda"} value={d.raiz_id} inputMode="numeric" onChange={v=>change("raiz_id",v)} required/>
      {!vendaPlano&&<Input label="ID do item" value={d.item_id} inputMode="numeric" onChange={v=>change("item_id",v)} required/>}
      {vendaPlano&&<Select label="Plano cobrado" value={d.plano_id} options={opcoes(cat.planos)} onChange={v=>change("plano_id",v)}/>}
      {vendaPlano&&<Select label="Natureza" value={d.natureza} options={NATUREZAS} onChange={v=>change("natureza",v)}/>}
      {d.tipo==="ATENDIMENTO_PLANO"&&<Input label="Valor de referência do serviço (R$)" value={d.referencia_servico} inputMode="decimal" onChange={v=>change("referencia_servico",v)} required/>}
      <Select label="Remunerar profissional?" value={d.remunerar===null?"":d.remunerar?"SIM":"NAO"} options={{SIM:"Sim",NAO:"Não — loja sem comissão"}} onChange={v=>remunerar(v===""?null:v==="SIM")}/>
      {d.remunerar&&<Select label="Profissional principal" value={d.principal} options={opcoes(cat.barbeiros)} onChange={principal}/>}
    </div>
    {d.remunerar&&<><h2>Rateio da comissão</h2><p className={s.muted}>Divisão do valor total da comissão; a soma deve ser exatamente 100%.</p>
      {d.rateio.map((r,i)=><div className={s.rate} key={i}>
        <Select label="Profissional" value={r.profissional_id} options={opcoes(cat.barbeiros)} onChange={v=>changeRate(i,"profissional_id",v)}/>
        <Input label="Participação (%)" value={r.fracao_percentual} inputMode="decimal" onChange={v=>changeRate(i,"fracao_percentual",v)}/>
        <button className={s.secondary} type="button" onClick={()=>setD(x=>({...x,rateio:x.rateio.filter((_,j)=>i!==j)}))}>Remover</button>
      </div>)}<button className={s.secondary} type="button" disabled={d.rateio.length>=100} onClick={()=>setD(x=>({...x,rateio:[...x.rateio,{profissional_id:"",fracao_percentual:""}]}))}>Adicionar participante</button></>}
    <div className={s.actions} style={{marginTop:16}}><button type="submit" disabled={!permitirEscrita}>Registrar atribuição</button><button type="button" className={s.secondary} onClick={consultar}>Consultar atribuições da operação</button></div>
    </fieldset></form><Mensagens {...a}/>
    <div className={s.actions}><Link href={vendaPlano?"/planos":d.tipo==="PRODUTO_VENDA"?"/vendas":"/comandas"}>Abrir módulo de origem</Link></div></section>
    {consulta&&<section className={s.card}><h2>Atribuições atuais — {consulta}</h2>{!rows.length?<p>Nenhuma atribuição registrada.</p>:<div className={s.tablewrap}><table><thead><tr><th>Registro</th><th>Item / plano</th><th>Decisão</th><th>Rateio</th><th>Referência</th></tr></thead><tbody>
    {rows.map(r=><tr key={r.id}><td>#{r.id} · v{r.versao}</td><td>{r.item_comanda_id||r.item_venda_id||r.plano_id||"—"}</td><td>{r.decisao?.remunerar?"Remunerar":"Sem comissão"}</td><td>{r.decisao?.rateio?.map(p=><div key={p.profissional_id}>{rotulo(cat.barbeiros,p.profissional_id)}: {p.fracao_percentual}%</div>)}</td><td>{r.referencia_pagamento||r.decisao?.referencia_servico||"—"}</td></tr>)}
    </tbody></table></div>}</section>}</>;
}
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
    {dados.lancamentos.map(r=><tr key={r.id}><td>{TIPOS[r.origem]||ORIGENS[r.origem]||r.origem}</td>{!proprio&&<td>{rotulo(cat.barbeiros,r.barbeiro_id)}</td>}<td>{r.competencia}</td><td>{moeda(r.base_calculo)}</td><td>{moeda(r.valor_comissao)}</td><td>{r.id}{r.estorno_de_id!=null&&<><br/>Estorno de {r.estorno_de_id}</>}{r.motivo&&<><br/>{r.motivo}</>}</td></tr>)}
    </tbody></table></div>}
    <Paginacao offset={offset} total={dados.lancamentos.length} limite={50} onChange={o=>carregar(o,aplicado)} busy={a.busy}/></>}</section>;
}

const vazioCat={barbeiros:[],produtos:[],planos:[],servicos:[]};
function Admin(){
  const [estado,setEstado]=useState(null),[cat,setCat]=useState(vazioCat),[tab,setTab]=useState("regras"),a=useAcao();
  async function carregar(){await a.executar(async()=>{
    setEstado(null);setCat(vazioCat);const e=await api.estadoV2();
    if(e.ambiente!==(consultaProducao()?"producao":"local"))throw Error("Ambiente incompatível com a candidata.");
    if(e.estrutura_pronta===true){
      const admin=e.ambiente==="local"||e.administracao_habilitada===true;
      const [barbeiros,produtos,planos,servicos]=await Promise.all([listarBarbeiros(),admin?listarProdutos():[],admin?listarPlanos():[],admin?listarServicos():[]]);
      if(![barbeiros,produtos,planos,servicos].every(Array.isArray))throw Error("Catálogo incompatível. Nenhuma alteração habilitada.");
      setCat({barbeiros,produtos,planos,servicos});
    }setTab(e.ambiente==="producao"&&e.administracao_habilitada!==true?"livro":"regras");setEstado(e);
  });}
  useEffect(()=>{carregar();},[]);
  const permissoes=permissoesConfiguracao(estado);
  const admin=estado?.ambiente==="local"||estado?.administracao_habilitada===true;
  return <><div className={s.actions}><button className={s.secondary} onClick={carregar} disabled={a.busy}>{a.busy?"Verificando...":"Verificar disponibilidade"}</button></div><Mensagens {...a}/>
    {estado?.estrutura_pronta===true&&admin&&<p className={s.notice}>Regras: {permissoes.regras?"cadastro autorizado":"somente leitura"}. Atribuições: {permissoes.atribuicoes?"registro autorizado":"somente leitura"}.</p>}
    {estado&&<p className={s.notice}>{estado.estrutura_pronta!==true?"Estrutura V2 não instalada. Formulários bloqueados.":estado.operacao_homologada!==true?"Processamento financeiro V2 ainda não liberado. Configuração e atribuições não geram comissão por si só.":(estado.ambiente==="producao"?"Processamento V2 autorizado para operações manuais elegíveis. Operações anteriores ao marco e pagamentos online conservam o fluxo original.":"Estrutura V2 disponível.")} Cota por ciclo permanece indisponível.</p>}
    {estado?.estrutura_pronta===true&&!admin&&<Livro cat={cat}/>}
    {estado?.estrutura_pronta===true&&admin&&<><nav className={s.tabs} aria-label="Comissões configuráveis">
      {Object.entries({regras:"Regras",atribuicoes:"Atribuições e rateio",livro:"Lançamentos"}).map(([k,v])=><button key={k} aria-pressed={tab===k} className={tab===k?"":s.secondary} onClick={()=>setTab(k)}>{v}</button>)}</nav>
      {tab==="regras"?<Regras cat={cat} permitirEscrita={permissoes.regras}/>:tab==="atribuicoes"?<Atribuicoes cat={cat} permitirEscrita={permissoes.atribuicoes}/>:<Livro cat={cat}/>}</>}
  </>;
}
export default function PainelComissoesV2({proprio=false}){
  const {usuario}=useAuth();
  const permitido=consultaHabilitada()&&acesso(usuario,proprio);
  const chave=JSON.stringify([usuario?.id,usuario?.barbearia_id,usuario?.contexto_barbearia_id,usuario?.perfil]);
  return <main className={s.page}><header className={s.head}><div><h1>{proprio?"Minhas comissões configuráveis":"Comissões configuráveis"}</h1><p className={s.muted}>Área V2 separada das comissões existentes.</p></div><Link className={s.link} href={proprio?"/meu-trabalho":"/comissoes"}>Voltar à área original</Link></header>
    {!permitido?<p className={s.notice}>Área candidata desativada ou perfil não autorizado.</p>:proprio?<Livro key={chave} proprio cat={vazioCat}/>:<Admin key={chave}/>}</main>;
}

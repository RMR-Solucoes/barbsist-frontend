"use client";
import {useEffect,useRef,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {listarBarbeiros} from "@/services/barbeiroService";
import {estadoV2,criarIntencaoV2,intencoesV2} from "@/services/comissaoV2Service";
import {habilitado,consultaProducao,acesso,mensagemErro,TIPOS,NATUREZAS,permissoesConfiguracao,contextoFinanceiroElegivel} from "@/services/comissaoV2Contrato.mjs";
import {chaveContexto,montarIntencaoContextual} from "@/services/comissaoV2Contexto.mjs";
import s from "./atribuicaoOperacional.module.css";

function Campo({label,children}){return <label className={s.field}>{label}{children}</label>;}
const nome=(b)=>b.nome||"Profissional #"+b.id;
const ativo=b=>b.ativo===true;
const opcoes=bs=>bs.map(b=><option key={b.id} value={b.id}>{nome(b)}</option>);
function Editor({contextos,profissionais,permitirEscrita}){
  const [selecionada,setSelecionada]=useState(chaveContexto(contextos[0]));
  const atual=contextos.find(c=>chaveContexto(c)===selecionada);
  return <><Campo label="Operação / item"><select value={atual?selecionada:""} onChange={e=>setSelecionada(e.target.value)}>
    {!atual&&<option value="">Selecione um item</option>}
    {contextos.map(c=><option key={chaveContexto(c)} value={chaveContexto(c)}>{c.label} — {TIPOS[c.tipo]}</option>)}
  </select></Campo>{atual&&<Formulario key={JSON.stringify(atual)} c={atual} profissionais={profissionais} permitirEscrita={permitirEscrita}/>}</>;
}
function Formulario({c,profissionais,permitirEscrita}){
  const plano=c.tipo==="VENDA_PLANO";
  const [d,setD]=useState({remunerar:null,principal:"",rateio:[],referencia_servico:"",natureza:"",plano_id:plano&&c.planos.length===1?String(c.planos[0].id):""});
  const [erro,setErro]=useState(""),[ok,setOk]=useState(""),[rows,setRows]=useState(null),[busy,setBusy]=useState(false),lock=useRef(false);
  const change=(k,v)=>setD(x=>({...x,[k]:v}));
  const executor=profissionais.find(b=>String(b.id)===String(c.executor));
  function remunerar(v){
    const p=!plano&&c.executor?String(c.executor):"";
    setD(x=>({...x,remunerar:v,principal:v===true?p:"",rateio:v===true&&p?[{profissional_id:p,fracao_percentual:"100"}]:[]}));
  }
  function principal(p){setD(x=>({...x,principal:p,rateio:p?[{profissional_id:p,fracao_percentual:"100"}]:[]}));}
  async function executar(fn){if(lock.current)return;lock.current=true;setBusy(true);setErro("");setOk("");try{await fn();}catch(e){setErro(mensagemErro(e));}finally{lock.current=false;setBusy(false);}}
  async function consultar(){const r=await intencoesV2({tipo:c.tipo,raiz_id:c.raiz_id});if(!Array.isArray(r))throw Error("Histórico incompatível.");
    setRows(r.filter(x=>plano?true:Number(x.item_comanda_id??x.item_venda_id)===c.item_id));}
  async function salvar(e){e.preventDefault();if(!permitirEscrita)return;await executar(async()=>{
    setRows(null);
    await criarIntencaoV2(montarIntencaoContextual(c,d));
    setOk("Atribuição registrada. Nenhum pagamento ou fechamento foi realizado.");
  });}
  return <form onSubmit={salvar}><fieldset disabled={busy}>
    <p className={s.muted}>{plano?"Atribuição para cobrança manual; pagamentos online ainda exigem homologação específica. A natureza e o plano cobrado são conferidos no servidor.":"Responsável principal vinculado à operação; a divisão é da comissão, não do valor da venda."}</p>
    <div className={s.grid}>
      {plano&&<Campo label="Plano cobrado"><select value={d.plano_id} onChange={e=>change("plano_id",e.target.value)} required><option value="">Selecione</option>{c.planos.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}</select></Campo>}
      {plano&&<Campo label="Natureza do pagamento"><select value={d.natureza} onChange={e=>change("natureza",e.target.value)} required><option value="">Selecione</option>{Object.entries(NATUREZAS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo>}
      {!plano&&<Campo label="Responsável da operação"><input readOnly value={executor?nome(executor):c.executor?"Profissional não disponível no catálogo ativo":"Sem profissional vinculado"}/></Campo>}
      {c.tipo==="ATENDIMENTO_PLANO"&&<Campo label="Valor comercial de referência do serviço (R$)"><input required inputMode="decimal" value={d.referencia_servico} onChange={e=>change("referencia_servico",e.target.value)}/></Campo>}
      <Campo label="Remunerar profissional?"><select required value={d.remunerar===null?"":d.remunerar?"SIM":"NAO"} onChange={e=>remunerar(e.target.value===""?null:e.target.value==="SIM")}><option value="">Selecione</option><option value="SIM" disabled={!plano&&!executor}>Sim</option><option value="NAO">Não — sem comissão</option></select></Campo>
      {d.remunerar&&plano&&<Campo label="Profissional principal"><select required value={d.principal} onChange={e=>principal(e.target.value)}><option value="">Selecione</option>{opcoes(profissionais)}</select></Campo>}
    </div>
    {d.remunerar&&<><p><strong>Rateio da comissão (total 100%)</strong></p>
      {d.rateio.map((r,i)=><div className={s.rate} key={i}>
        <Campo label="Profissional"><select required value={r.profissional_id} onChange={e=>setD(x=>({...x,rateio:x.rateio.map((v,j)=>j===i?{...v,profissional_id:e.target.value}:v)}))}><option value="">Selecione</option>{opcoes(profissionais)}</select></Campo>
        <Campo label="Participação (%)"><input required inputMode="decimal" value={r.fracao_percentual} onChange={e=>setD(x=>({...x,rateio:x.rateio.map((v,j)=>j===i?{...v,fracao_percentual:e.target.value}:v)}))}/></Campo>
        <button type="button" className={s.secondary} onClick={()=>setD(x=>({...x,rateio:x.rateio.filter((_,j)=>j!==i)}))}>Remover</button>
      </div>)}
      <button type="button" className={s.secondary} disabled={d.rateio.length>=100} onClick={()=>setD(x=>({...x,rateio:[...x.rateio,{profissional_id:"",fracao_percentual:""}]}))}>Adicionar participante</button>
    </>}
    <div className={s.actions}><button type="submit" disabled={!permitirEscrita}>{busy?"Processando...":"Registrar atribuição"}</button><button type="button" className={s.secondary} onClick={()=>executar(consultar)}>Consultar atribuição</button></div>
    </fieldset>{erro&&<p role="alert" className={s.error}>{erro}</p>}{ok&&<p role="status" className={s.ok}>{ok}</p>}
    {rows&&<div className={s.history}><strong>Atribuições atuais</strong>{!rows.length?<p>Nenhuma atribuição encontrada.</p>:rows.map(r=><div key={r.id}><p>Registro #{r.id} · versão {r.versao}{r.referencia_pagamento?" · "+r.referencia_pagamento:""}{r.plano_id?" · plano #"+r.plano_id:""}</p><p>{r.decisao?.remunerar?"Remunerar":"Sem comissão"}</p>{r.decisao?.rateio?.map(p=><p key={p.profissional_id}>{nome(profissionais.find(b=>b.id===p.profissional_id)||{id:p.profissional_id})}: {p.fracao_percentual}%</p>)}</div>)}</div>}
  </form>;
}
function Painel({contextos}){
  const [aberto,setAberto]=useState(false),[estado,setEstado]=useState(null),[erro,setErro]=useState(""),[profissionais,setProfissionais]=useState([]),[permitirEscrita,setPermitirEscrita]=useState(false);
  useEffect(()=>{
    if(!aberto)return;let ativo=true;
    (async()=>{try{const e=await estadoV2();if(!ativo)return;
      if(e.ambiente!==(consultaProducao()?"producao":"local")||e.estrutura_pronta!==true||(consultaProducao()&&!permissoesConfiguracao(e).atribuicoes)){setEstado(false);return;}
      const b=await listarBarbeiros();if(!Array.isArray(b))throw Error("Catálogo de profissionais incompatível.");
      if(ativo){setProfissionais(b.filter(ativoBarbeiro));setPermitirEscrita(permissoesConfiguracao(e).atribuicoes);setEstado(e);}
    }catch(e){if(ativo){setErro(mensagemErro(e));setEstado(false);}}})();
    return()=>{ativo=false;};
  },[aberto]);
  function alternar(){setEstado(null);setErro("");setProfissionais([]);setPermitirEscrita(false);setAberto(x=>!x);}
  return <section className={s.panel}><button type="button" aria-expanded={aberto} className={s.secondary} onClick={alternar}>{aberto?"Recolher configuração de comissão":"Configurar comissão desta operação"}</button>
    {aberto&&<><h3>Comissão da operação</h3><p className={s.notice}>A atribuição registra o acordo. A comissão só é apurada no fechamento ou confirmação manual elegível, se V2 estiver ativa. Pagamentos online mantêm o fluxo original.</p>
    {estado===null?<p>Verificando disponibilidade...</p>:estado===false?<p role="alert" className={s.error}>{erro||"Estrutura candidata indisponível."}</p>:<>{!permitirEscrita&&<p className={s.notice}>Registro bloqueado neste ambiente. Consulte as atribuições existentes.</p>}{permitirEscrita&&!contextos.every(c=>contextoFinanceiroElegivel(estado,c.tipo,c.raiz_id))&&<p className={s.notice}>Operação anterior ao marco V2. Mantida no fluxo original.</p>}<Editor contextos={contextos} profissionais={profissionais} permitirEscrita={permitirEscrita&&contextos.every(c=>contextoFinanceiroElegivel(estado,c.tipo,c.raiz_id))}/></>}</>}
    </section>;
}
function ativoBarbeiro(b){return ativo(b);}
// Produção: a flag do navegador não concede permissão; consultar o servidor.
export function useAtribuicaoV2Disponivel(usuario){
  const chave=JSON.stringify([usuario?.id,usuario?.perfil,usuario?.barbearia_id,usuario?.contexto_barbearia_id]);
  const [autorizacao,setAutorizacao]=useState(null);
  useEffect(()=>{
    if(!consultaProducao()||!acesso(usuario,false))return;
    let ativo=true;
    estadoV2().then(e=>{if(ativo)setAutorizacao({chave,ok:permissoesConfiguracao(e).atribuicoes});})
      .catch(()=>{if(ativo)setAutorizacao({chave,ok:false});});
    return()=>{ativo=false;};
  },[chave]);
  return acesso(usuario,false)&&(habilitado()||(consultaProducao()&&autorizacao?.chave===chave&&autorizacao?.ok===true));
}
export default function AtribuicaoOperacional({contextos=[]}){
  const {usuario}=useAuth();
  const disponivel=useAtribuicaoV2Disponivel(usuario);
  if(!disponivel||!contextos.length)return null;
  const key=JSON.stringify([usuario.id,usuario.perfil,usuario.barbearia_id,usuario.contexto_barbearia_id,contextos]);
  return <Painel key={key} contextos={contextos}/>;
}

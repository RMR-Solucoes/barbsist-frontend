"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {consultar} from "@/services/comissaoV2Service";
const moeda = new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
export default function ExtratoV2({individual=false}) {
  const {usuario:u,carregando}=useAuth();
  if(carregando || !u?.id || !u.barbearia_id ||
    !(individual ? u.perfil==="barbeiro" && u.barbeiro_id : ["admin","gerente"].includes(u.perfil))) return null;
  return <Painel key={[u.barbearia_id,u.id,u.perfil,u.barbeiro_id].join(":")} usuario={u}/>;
}
function Painel({usuario}) {
  const [aberto,abrir]=useState(false);
  const [mes,mudar]=useState("");
  const [inicio,paginar]=useState(0);
  const [versao,atualizar]=useState(0);
  return <section style={{padding:16,marginBlock:16,border:"1px solid #8887",borderRadius:12}}>
    <button type="button" aria-expanded={aberto} onClick={()=>abrir(!aberto)}>
      {aberto?"Fechar":"Ver"} extrato de comissões V2
    </button>
    {aberto && <><p>Somente consulta. Os valores abaixo não incluem as comissões tradicionais.</p>
    <label>Competência <input type="month" value={mes} onChange={e=>{mudar(e.target.value);paginar(0)}}/></label>{" "}
    <button type="button" onClick={()=>{mudar("");paginar(0)}}>Todos os meses</button>{" "}
    <button type="button" onClick={()=>atualizar(v=>v+1)}>Atualizar extrato</button>
    <Pagina key={`${mes}:${inicio}:${versao}`} {...{usuario,mes,inicio,paginar}}/></>}
  </section>;
}
function Pagina({usuario,mes,inicio,paginar}) {
  const [dados,receber]=useState(null);
  const [erro,avisar]=useState("");
  useEffect(()=>{
    const c=new AbortController();
    consultar(usuario.perfil,mes,inicio,c.signal).then(d=>{
      if(usuario.perfil==="barbeiro" && d.lancamentos.some(r=>r.barbeiro_id!==usuario.barbeiro_id)) throw Error();
      if(!c.signal.aborted) receber(d);
    }).catch(e=>{
      if(!c.signal.aborted) avisar(({401:"Entre novamente.",403:"Acesso negado.",404:"Consulta V2 indisponível.",503:"Estrutura V2 indisponível."})[e.response?.status] || "Não foi possível consultar o extrato. Tente atualizar.");
    });
    return ()=>c.abort();
  },[usuario,mes,inicio]);
  if(erro) return <p role="alert">{erro}</p>;
  if(!dados) return <p role="status">Consultando extrato…</p>;
  const linhas=dados.lancamentos.slice(0,20);
  return <><p>Total líquido do período: <strong>{moeda.format(dados.total_liquido)}</strong></p>
    {!linhas.length ? <p>{inicio?"Fim do extrato.":"Nenhum lançamento V2 neste período."}</p> :
    <div style={{overflowX:"auto"}}><table style={{width:"100%",textAlign:"left"}}>
    <thead><tr><th>Competência</th><th>Profissional</th><th>Origem</th><th>Comissão</th></tr></thead>
    <tbody>{linhas.map(r=><tr key={r.id}><td>{String(r.competencia).slice(0,7).split("-").reverse().join("/")}</td>
    <td>#{r.barbeiro_id}</td><td>{r.estorno_de_id ? `Estorno #${r.estorno_de_id}` : r.origem}</td>
    <td>{moeda.format(r.valor_comissao)}</td></tr>)}</tbody></table></div>}
    {inicio>0 && <button type="button" onClick={()=>paginar(inicio-20)}>Anterior</button>}
    {dados.temProxima && <button type="button" onClick={()=>paginar(inicio+20)}>Próxima</button>}</>;
}

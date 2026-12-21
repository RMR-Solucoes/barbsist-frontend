export const ORIGENS = {PRODUTO:"Produto", VENDA_PLANO:"Venda de plano", ATENDIMENTO_PLANO:"Atendimento por plano"};
export const TIPOS = {PRODUTO_COMANDA:"Produto na comanda", PRODUTO_VENDA:"Venda avulsa de produto", ATENDIMENTO_PLANO:"Atendimento por plano", VENDA_PLANO:"Venda de plano"};
export const MODOS = {SEM_COMISSAO:"Sem comissão", PERCENTUAL:"Percentual", FIXO_UNIDADE:"Fixo por unidade", FIXO_EVENTO:"Fixo por evento"};
export const NATUREZAS = {CONTRATACAO:"Contratação", RENOVACAO:"Renovação"};
function enumVal(o,v){if(!Object.hasOwn(o,v)) throw Error("Opção inválida.");return v;}
export function id(v,obrigatorio=false){
  if(v===""||v==null){if(obrigatorio) throw Error("Identificador obrigatório.");return null;}
  if(!/^[1-9][0-9]*$/.test(String(v)) || !Number.isSafeInteger(Number(v)) || Number(v)>2147483647) throw Error("Identificador inválido.");
  return Number(v);
}
export function decimal(v,casas=2){
  if(typeof v!=="string") throw Error("Informe um valor decimal.");
  const s=v.trim().replace(",",".");
  if(!new RegExp("^[0-9]{1,10}(?:\\.[0-9]{1,"+casas+"})?$").test(s)) throw Error("Valor decimal inválido (até "+casas+" casas).");
  return s;
}
function escala(s){const [a,b=""]=s.split(".");return BigInt(a)*10000n+BigInt(b.padEnd(4,"0"));}
export function regra(d,versao=false){
  const origem=enumVal(ORIGENS,d.origem), modo=enumVal(MODOS,d.modo);
  if(modo==="FIXO_UNIDADE"&&origem!=="PRODUTO") throw Error("Fixo por unidade é exclusivo de produtos.");
  const valor=modo==="SEM_COMISSAO"?"0":decimal(d.valor,modo==="PERCENTUAL"?4:2);
  if(modo==="PERCENTUAL"&&escala(valor)>1000000n) throw Error("Percentual não pode exceder 100%.");
  const justificativa=d.justificativa.trim();
  if(!justificativa||justificativa.length>500) throw Error("Informe a justificativa (até 500 caracteres).");
  const base={modo,valor,justificativa};
  return versao?base:{...base,origem,produto_id:origem==="PRODUTO"?id(d.produto_id):null,
    plano_id:origem!=="PRODUTO"?id(d.plano_id):null,servico_id:origem==="ATENDIMENTO_PLANO"?id(d.servico_id):null,
    barbeiro_id:id(d.barbeiro_id),tipo_venda_plano:origem==="VENDA_PLANO"&&d.tipo_venda_plano?enumVal(NATUREZAS,d.tipo_venda_plano):null};
}
export function intencao(d){
  const tipo=enumVal(TIPOS,d.tipo), vendaPlano=tipo==="VENDA_PLANO";
  if(typeof d.remunerar!=="boolean") throw Error("Escolha se haverá comissão.");
  const principal=d.remunerar?id(d.principal,true):null;
  const rateio=d.remunerar?d.rateio.map(p=>({profissional_id:id(p.profissional_id,true),fracao_percentual:decimal(p.fracao_percentual,4)})):[];
  if(d.remunerar&&(!rateio.length||rateio.length>100||new Set(rateio.map(p=>p.profissional_id)).size!==rateio.length||
      !rateio.some(p=>p.profissional_id===principal)||rateio.some(p=>escala(p.fracao_percentual)<=0n)||
      rateio.reduce((s,p)=>s+escala(p.fracao_percentual),0n)!==1000000n)) throw Error("Rateio deve incluir o principal, sem repetição, e somar exatamente 100%.");
  return {tipo,raiz_id:id(d.raiz_id,true),item_id:vendaPlano?null:id(d.item_id,true),plano_id:vendaPlano?id(d.plano_id,true):null,
    remunerar:d.remunerar,principal,rateio,referencia_servico:tipo==="ATENDIMENTO_PLANO"?decimal(d.referencia_servico):null,
    natureza:vendaPlano?enumVal(NATUREZAS,d.natureza):null};
}
export function filtros(mes,barbeiro,offset=0){
  if(mes&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw Error("Competência inválida.");
  return {limit:50,offset,...(mes?{competencia:mes+"-01"}:{}),...(barbeiro?{barbeiro_id:id(barbeiro,true)}:{})};
}
export function moeda(valor){
  const m=/^(-?)(\d+)(?:\.(\d{1,2})0*)?$/.exec(String(valor));
  if(!m)return "—";
  return (m[1]?"-":"")+"R$ "+m[2].replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+(m[3]||"").padEnd(2,"0");
}
export function consultaProducao(){return process.env.NEXT_PUBLIC_BARBSIST_COM12_UI_CONSULTA_PRODUCAO==="SIM";}
export function habilitado(){return !consultaProducao()&&process.env.NEXT_PUBLIC_BARBSIST_COM12_UI_LOCAL==="SIM";}
export function consultaHabilitada(){return habilitado()||consultaProducao();}
export function acesso(usuario,proprio){return proprio?usuario?.perfil==="barbeiro":["admin","gerente"].includes(usuario?.perfil);}
// Permissões de escrita são concedidas pelo servidor local, nunca pela flag do navegador.
export function permissoesConfiguracao(estado){
  const local=estado?.estrutura_pronta===true&&((habilitado()&&estado?.ambiente==="local")||(consultaProducao()&&estado?.ambiente==="producao"&&estado?.administracao_habilitada===true));
  return {regras:local&&estado?.configuracao_habilitada===true,
    atribuicoes:local&&estado?.atribuicao_habilitada===true};
}
// O backend continua sendo a autoridade; a UI apenas evita edição de operações anteriores.
export function contextoFinanceiroElegivel(estado,tipo,raiz){
  if(estado?.ambiente!=="producao"||estado?.operacao_homologada!==true)return true;
  if(tipo==="VENDA_PLANO")return true;
  const marco=tipo==="PRODUTO_VENDA"?estado?.marco_financeiro?.venda:estado?.marco_financeiro?.comanda;
  return Number.isSafeInteger(marco)&&Number.isSafeInteger(raiz)&&raiz>marco;
}
export function mensagemErro(e){
  const status=e?.response?.status;
  if(status===404)return "API candidata ou registro indisponível.";
  if(status===503)return "Estrutura candidata ainda indisponível.";
  if((status===403||status===405)&&["CONFIGURACAO_LOCAL_BLOQUEADA","ATRIBUICAO_LOCAL_BLOQUEADA","HOMOLOGACAO_SOMENTE_LEITURA"].includes(e.response?.data?.detail?.codigo))
    return "Esta operação está desativada no ambiente de homologação. A consulta continua disponível.";
  if(status===403&&typeof e.response?.data?.detail==="string"&&/homologa[cç][aã]o somente leitura|opera[cç][aã]o de escrita bloqueada/i.test(e.response.data.detail))
    return "O backend está em modo somente leitura. Não é um erro de perfil.";
  if(status===401)return "Sessão inválida ou expirada. Entre novamente.";
  if(status===403)return "Acesso não autorizado para este perfil ou barbearia.";
  if(status===409&&e.response?.data?.detail==="Ja existe regra vigente para este escopo. Use Nova versao.")return "Já existe uma regra vigente para este escopo. Use Nova versão.";
  if(status===409)return "Conflito de regra, vínculo ou estado da operação. Confira os dados.";
  if(status===422)return typeof e.response.data?.detail==="string"?e.response.data.detail:"Revise os dados informados.";
  return status?"Não foi possível concluir a operação.":e?.message||"Não foi possível conectar.";
}

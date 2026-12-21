import { id, intencao } from "./comissaoV2Contrato.mjs";
const valido=v=>{try{return id(v,true);}catch{return null;}};
const aberta=e=>String(e?.status||"").toLowerCase()==="aberta";
const nomeItem=i=>String(i.descricao||"Item")+" (#"+i.id+")";
function itemContexto(origem,e,i,tipo){
  return {tipo,raiz_id:valido(e.id),item_id:valido(i.id),
    executor:valido(e.barbeiro_id),label:nomeItem(i),origem};
}
export function contextosComanda(e){
  if(!aberta(e)||!valido(e.id)||!Array.isArray(e.itens))return [];
  return e.itens.flatMap(i=>{
    if(!valido(i?.id))return [];
    if(i.tipo==="produto"&&valido(i.produto_id))return [itemContexto("Comanda",e,i,"PRODUTO_COMANDA")];
    if(i.tipo==="servico"&&i.pago_com_plano===true&&valido(i.servico_id)&&valido(i.uso_plano_id))return [itemContexto("Comanda",e,i,"ATENDIMENTO_PLANO")];
    return [];
  });
}
export function contextosVenda(e){
  if(!aberta(e)||!valido(e.id)||!Array.isArray(e.itens))return [];
  return e.itens.filter(i=>valido(i?.id)&&valido(i.produto_id)).map(i=>itemContexto("Venda",e,i,"PRODUTO_VENDA"));
}
export function contextoAssinatura(a,planos=[]){
  const status=String(a?.status||"").toUpperCase();
  if(!valido(a?.id)||!valido(a.plano_id)||!status||["CANCELADO","CANCELADA","ENCERRADO","ENCERRADA","SUSPENSO","SUSPENSA"].includes(status))return [];
  const ids=[valido(a.plano_id),valido(a.plano_programado_id)].filter(Boolean);
  const opcoes=[...new Set(ids)].map(p=>({id:p,nome:planos.find(x=>valido(x.id)===p)?.nome||"Plano #"+p}));
  return [{tipo:"VENDA_PLANO",raiz_id:valido(a.id),item_id:null,executor:null,
    label:"Assinatura #"+a.id,origem:"Assinatura",planos:opcoes}];
}
export function chaveContexto(c){return [c.tipo,c.raiz_id,c.item_id??"pagamento"].join(":");}
export function montarIntencaoContextual(c,d){
  if(!c||!valido(c.raiz_id))throw Error("Selecione a operação.");
  const plano=c.tipo==="VENDA_PLANO";
  if(plano&&!(c.planos||[]).some(p=>p.id===valido(d.plano_id)))throw Error("Selecione o plano cobrado da assinatura.");
  if(!plano&&!valido(c.item_id))throw Error("Item de origem indisponível.");
  if(!plano&&d.remunerar===true&&!valido(c.executor))throw Error("Operação sem profissional responsável. Não é possível atribuir comissão.");
  return intencao({tipo:c.tipo,raiz_id:c.raiz_id,item_id:c.item_id,plano_id:plano?d.plano_id:null,
    remunerar:d.remunerar,principal:plano?d.principal:c.executor,rateio:d.rateio,
    referencia_servico:d.referencia_servico,natureza:d.natureza});
}

// Contract reserved for the next backend candidate. No laboratory mutation endpoints.
export const CONTRATO_DEVOLUCAO = "DEVOLUCAO_V1";
const idValido = x => Number.isSafeInteger(x) && x > 0;
const moedaCanonica = x => typeof x === "string" && /^\d{1,12}\.\d{2}$/.test(x) && Number(x) > 0;
const valorEmCentavos = x => Math.round(Number(x) * 100);
function falha() { return new Error("Contrato de devolução inválido ou indisponível."); }

export function escopoDevolucao(usuario, tipo, operacao) {
  if (!usuario || !["admin", "gerente"].includes(usuario.perfil) || usuario.ativo === false
      || !idValido(usuario.id) || !idValido(usuario.barbearia_id)
      || (usuario.contexto_barbearia_id != null && usuario.contexto_barbearia_id !== usuario.barbearia_id)
      || !["VENDA", "COMANDA"].includes(tipo) || !idValido(operacao?.id)
      || operacao.status !== "fechada" || !["number","string"].includes(typeof operacao.total)
      || !Number.isFinite(Number(operacao.total)) || Number(operacao.total) <= 0
      || !operacao.data_fechamento || !operacao.forma_pagamento
      || !Array.isArray(operacao.itens) || !operacao.itens.length) return null;
  if (!operacao.itens.every(i=>idValido(i.produto_id) && idValido(i.quantidade))) return null;
  if (tipo === "COMANDA" && !operacao.itens.every(i => i.tipo === "produto"
    && i.pago_com_plano === false && ["servico_id","uso_plano_id","assinatura_id","plano_id","referencia_mes"].every(k=>i[k] == null))) return null;
  const valor = Number(operacao.total).toFixed(2);
  if (!moedaCanonica(valor)) return null;
  return {tipo, origem_id:operacao.id, barbearia_id:usuario.barbearia_id, usuario_id:usuario.id, valor};
}
function rota(e) {
  if (!e || !idValido(e.origem_id) || !["VENDA","COMANDA"].includes(e.tipo)) throw falha();
  return (e.tipo === "VENDA" ? "/vendas/" : "/comandas/") + e.origem_id + "/devolucao";
}
function mesmaIdentidade(d,e) {
  return d?.contrato === CONTRATO_DEVOLUCAO && d.tipo === e.tipo &&
    d.origem_id === e.origem_id && d.barbearia_id === e.barbearia_id && d.usuario_id === e.usuario_id;
}
export function validarElegibilidade(d,e) {
  if (!e || !mesmaIdentidade(d,e) || typeof d.habilitado !== "boolean" || typeof d.elegivel !== "boolean") throw falha();
  if (!d.habilitado || !d.elegivel) return {permitida:false,
    motivo:typeof d.motivo==="string" && d.motivo.length<=250 && d.motivo.trim() ? d.motivo : "Operação não autorizada para devolução."};
  if (d.status !== "fechada" || !moedaCanonica(d.valor_estorno)
      || valorEmCentavos(d.valor_estorno)!==valorEmCentavos(e.valor)) throw falha();
  return {permitida:true,valor:d.valor_estorno};
}
export function montarConfirmacao(e, formulario, elegibilidade) {
  if (!e || elegibilidade?.permitida !== true || !moedaCanonica(elegibilidade.valor)
      || valorEmCentavos(elegibilidade.valor)!==valorEmCentavos(e.valor)) throw falha();
  const referencia = typeof formulario?.referencia==="string" ? formulario.referencia.trim() : "";
  const motivo = typeof formulario?.motivo==="string" ? formulario.motivo.trim() : "";
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{4,93}$/.test(referencia) || /^LAB-/i.test(referencia)
      || motivo.length<3 || motivo.length>500 || formulario.devolucao_confirmada!==true || formulario.produtos_recebidos!==true)
    throw Error("Informe uma referência válida, o motivo e confirme o recebimento dos produtos e a devolução do valor.");
  return {referencia,motivo,valor_confirmado:elegibilidade.valor,devolucao_confirmada:true,produtos_recebidos:true};
}
export function validarResultado(d,e) {
  if (!mesmaIdentidade(d,e) || d.status !== "estornada" || !idValido(d.caixa_estorno_id)
      || !moedaCanonica(d.valor_estornado) || valorEmCentavos(d.valor_estornado)!==valorEmCentavos(e.valor)
      || typeof d.reprocessado !== "boolean" || d.laboratorio !== false) throw falha();
  return d;
}
export function criarClienteDevolucao(api) {
  return {
    async consultar(e,signal) {
      const {data}=await api.get(rota(e),{signal});
      return validarElegibilidade(data,e);
    },
    async registrar(e,formulario,elegibilidade) {
      const corpo=montarConfirmacao(e,formulario,elegibilidade);
      const {data}=await api.post(rota(e),corpo);
      return validarResultado(data,e);
    }
  };
}

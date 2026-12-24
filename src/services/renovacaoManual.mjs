export const FORMAS_RENOVACAO_MANUAL = Object.freeze([
  Object.freeze({ valor: "DINHEIRO", rotulo: "Dinheiro" }),
  Object.freeze({ valor: "PIX_MANUAL", rotulo: "PIX recebido externamente" }),
  Object.freeze({ valor: "DEBITO", rotulo: "Cartão de débito (externo)" }),
  Object.freeze({ valor: "CREDITO", rotulo: "Cartão de crédito (externo)" }),
  Object.freeze({ valor: "OUTRO", rotulo: "Outro meio de pagamento" }),
]);

export function validarCotacaoRenovacao(cotacao, assinaturaId) {
  return !!cotacao &&
    Number.isSafeInteger(assinaturaId) && assinaturaId > 0 &&
    cotacao.assinatura_id === assinaturaId &&
    Number.isSafeInteger(cotacao.plano_id) && cotacao.plano_id > 0 &&
    typeof cotacao.valor === "string" && /^(0|[1-9][0-9]*)\.[0-9]{2}$/.test(cotacao.valor) &&
    Number(cotacao.valor) > 0 && Number.isSafeInteger(Math.round(Number(cotacao.valor) * 100)) &&
    typeof cotacao.referencia === "string" && cotacao.referencia.length > 0 &&
    typeof cotacao.versao_renovacao === "string" && /^[a-f0-9]{64}$/.test(cotacao.versao_renovacao);
}

export function montarConfirmacaoRenovacao(cotacao, assinaturaId, forma, confirmado) {
  if (!validarCotacaoRenovacao(cotacao, assinaturaId) ||
      confirmado !== true ||
      !FORMAS_RENOVACAO_MANUAL.some(item => item.valor === forma)) {
    return null;
  }
  return {
    forma_pagamento: forma,
    pagamento_confirmado: true,
    versao_renovacao: cotacao.versao_renovacao,
  };
}

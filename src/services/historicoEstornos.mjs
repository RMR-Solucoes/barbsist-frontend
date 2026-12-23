// Shared, read-only presentation: no request or financial mutation.
export const operacaoAberta = operacao => operacao?.status === "aberta";
export const operacaoEstornada = operacao => operacao?.status === "estornada";
export function rotuloStatusOperacao(status) {
  switch (status) {
    case "aberta": return "Aberta";
    case "fechada": return "Fechada";
    case "cancelada": return "Cancelada";
    case "estornada": return "Estornada";
    default: return typeof status === "string" && status ? status : "Não informado";
  }
}
export function resumirOperacoes(operacoes) {
  const resumo = { abertas: 0, fechadas: 0, canceladas: 0, estornadas: 0, totalAberto: 0, totalFechado: 0 };
  for (const item of operacoes) {
    const valor = Number(item.total || 0);
    switch (item.status) {
      case "aberta": resumo.abertas++; resumo.totalAberto += valor; break;
      case "fechada": resumo.fechadas++; resumo.totalFechado += valor; break;
      case "cancelada": resumo.canceladas++; break;
      case "estornada": resumo.estornadas++; break;
    }
  }
  return resumo;
}
export function historicoOperacoes(operacoes, filtro = "todas") {
  return operacoes.filter(item => !operacaoAberta(item) && (filtro === "todas" || item.status === filtro));
}
export function rotuloTotalOperacao(operacao) {
  return operacaoEstornada(operacao) ? "Total original (estornado)" : operacaoAberta(operacao) ? "Total em aberto" : "Total registrado";
}
export function resumirCaixa(movimentacoes) {
  // The backend summary includes only ATIVO. Original receipts stay ATIVO;
  // linked refund outflows are also ATIVO, so each is counted exactly once.
  let entradas = 0, saidas = 0, totalMovimentacoes = 0;
  for (const item of movimentacoes) {
    if (item.status !== "ATIVO") continue;
    totalMovimentacoes++;
    if (item.tipo === "entrada") entradas += Number(item.valor || 0);
    if (item.tipo === "saida") saidas += Number(item.valor || 0);
  }
  return { entradas, saidas, saldo: entradas - saidas, totalMovimentacoes };
}
export function rotuloOrigemCaixa(item) {
  const origem = item.origem || "Não informada";
  if (origem === "ESTORNO" && item.movimentacao_origem_id != null) {
    return `Estorno da movimentação #${item.movimentacao_origem_id}`;
  }
  return origem;
}

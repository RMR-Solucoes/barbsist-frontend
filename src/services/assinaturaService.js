import api from "./api";

export async function listarAssinaturas() {
  const response = await api.get("/planos/assinaturas");
  return response.data;
}

export async function criarAssinatura(dados) {
  const response = await api.post("/planos/assinaturas", dados);
  return response.data;
}

export async function buscarAssinaturasCliente(clienteId) {
  const response = await api.get(`/planos/cliente/${clienteId}`);
  return response.data;
}

export async function consultarRenovacaoManual(id) {
  const response = await api.get(`/planos/assinaturas/${id}/renovar`);
  return response.data;
}

export async function renovarAssinatura(id, dados) {
  const response = await api.put(`/planos/assinaturas/${id}/renovar`, dados);
  return response.data;
}

export async function suspenderAssinatura(id, dados) {
  const response = await api.put(`/planos/assinaturas/${id}/suspender`, dados);
  return response.data;
}

export async function reativarAssinatura(id, dados) {
  const response = await api.put(`/planos/assinaturas/${id}/reativar`, dados);
  return response.data;
}

export async function listarPagamentosAssinatura(id) {
  const response = await api.get(`/planos/assinaturas/${id}/pagamentos`);
  return response.data;
}

export async function atualizarAssinatura(id, dados) {
  const response = await api.put(
    `/planos/assinaturas/${id}`,
    dados
  );

  return response.data;
}

// TROCA_PLANO_ETAPA5
export async function solicitarTrocaPlano(id, planoId) {
  const response = await api.put(
    `/planos/assinaturas/${id}/trocar-plano`,
    { plano_id: Number(planoId) }
  );
  return response.data;
}

export async function cancelarTrocaPlano(id) {
  const response = await api.delete(
    `/planos/assinaturas/${id}/troca-plano`
  );
  return response.data;
}

export async function listarTrocasPlano(id) {
  const response = await api.get(
    `/planos/assinaturas/${id}/trocas-plano`
  );
  return response.data;
}

export async function cancelarAssinatura(id, dados = {}) {
  const response = await api.put(
    `/planos/assinaturas/${id}/cancelar`,
    dados
  );
  return response.data;
}

export async function verificarInadimplencia() {
  const response = await api.put(
    "/planos/assinaturas/verificar-inadimplencia"
  );
  return response.data;
}

export async function listarPagamentosCliente(clienteId) {
  const response = await api.get(
    `/planos/cliente/${clienteId}/pagamentos`
  );
  return response.data;
}

export async function registrarPagamentoPlano(dados) {
  const response = await api.post("/planos/pagamento", dados);
  return response.data;
}

export async function listarPagamentosPlanos(params = {}) {
  const response = await api.get("/planos/pagamentos", { params });
  return response.data;
}

export async function usarPlanoDireto(dados) {
  const response = await api.post("/planos/usar", dados);
  return response.data;
}

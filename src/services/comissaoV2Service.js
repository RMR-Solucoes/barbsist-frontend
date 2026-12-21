import api from "./api";
export async function consultar(perfil, mes, offset, signal) {
  const proprio = perfil === "barbeiro";
  if (!proprio && !["admin","gerente"].includes(perfil)) throw Error();
  if (mes && !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(mes)) throw Error();
  if (!Number.isSafeInteger(offset) || offset < 0) throw Error();
  const params = { limit: 21, offset };
  if (mes) params.competencia = mes + "-01";
  const {data} = await api.get("/comissoes-v2/" + (proprio ? "minhas" : "lancamentos"), {params,signal});
  validar(data);
  return {...data, temProxima:data.lancamentos.length > 20};
}

const base="/comissoes-v2";
export const estadoV2=async()=> (await api.get(base+"/estado")).data;
export async function lancamentosV2(params, proprio) {
  const {data}=await api.get(base+(proprio?"/minhas":"/lancamentos"),{params});
  return validar(data);
}
function validar(data){
  const valor = x => typeof x === "string" && /^-?\d+(\.\d+)?$/.test(x) && Number.isFinite(Number(x));
  if (data?.inclui_legado !== false || !valor(data.total_liquido) ||
      !Array.isArray(data.lancamentos) || data.lancamentos.some(r => !r?.id || !valor(r.valor_comissao))) throw Error();
  return data;
}

export const regrasV2=async(params)=> (await api.get(base+"/regras",{params})).data;
export const criarRegraV2=async(d)=> (await api.post(base+"/regras",d)).data;
export const versionarRegraV2=async(id,d)=> (await api.post(base+"/regras/"+id+"/versao",d)).data;
export const intencoesV2=async(params)=> (await api.get(base+"/intencoes",{params})).data;
export const criarIntencaoV2=async(d)=> (await api.post(base+"/intencoes",d)).data;

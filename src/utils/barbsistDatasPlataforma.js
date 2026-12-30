// Datas fornecidas pela API, nunca estimadas pelo prazo do plano.
const trialFields = ["trial_ends_at","trial_expires_at","trial_end_at","trial_end","trial_end_date","trial_expiry","trial_until","trial_end_on","trial_expiry_date","trial_expiration_date","trial_expires_on","trial_expiration","trial_fim","trial_fim_em","trial_ate","trial_expira_em","teste_fim","teste_fim_em","teste_ate","teste_expira_em","teste_expiracao","teste_vencimento","teste_termina_em","data_termino_teste","fim_teste","fim_teste_em","data_fim_teste","data_vencimento_teste","vencimento_teste","vencimento_periodo_teste","data_expiracao_teste","teste_gratuito_fim","teste_gratuito_ate","teste_gratuito_expira_em","teste_gratis_ate","teste_gratuito_termina_em","fim_periodo_teste","fim_periodo_teste_em","teste_data_fim"];
const contexts = ["trial","teste","periodo_teste","teste_gratuito"];
const nestedFields = ["end","end_date","ends_at","expires_at","expires_on","until","fim","fim_em","data_fim","vencimento","data_vencimento","expira_em","ate"];
export function dateKey(value) {
 if (typeof value !== "string") return null;
 const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(value.trim());
 if (!m) return null;
 const [year,month,day]=m.slice(1).map(Number);
 if(year<1900||month<1||month>12||day<1||day>31)return null;
 const d=new Date(Date.UTC(year,month-1,day));
 if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return null;
 // Preserve the calendar date recorded in the API; no assumed timezone or trial duration.
 return m[1]+"-"+m[2]+"-"+m[3];
}
function collect(row,keys){return keys.map(k=>dateKey(row?.[k])).filter(Boolean)}
function single(values){const u=[...new Set(values)];return {date:u.length===1?u[0]:null,conflict:u.length>1}}
export function registration(row){return single(collect(row,["created_at","data_cadastro","criado_em","data_criacao","cadastrado_em"]))}
export function trialExpiration(row){
 const values=collect(row,trialFields);
 for(const k of contexts)if(row?.[k]&&typeof row[k]==="object"&&!Array.isArray(row[k]))values.push(...collect(row[k],nestedFields));
 return single(values);
}
export function formatDate(key){return key?key.split("-").reverse().join("/"):"Não informado"}
export function combineDate(primary,secondary){
 if(primary.conflict||secondary?.conflict)return {date:null,conflict:true};
 return single([primary.date,secondary?.date].filter(Boolean));
}

// Somente dados da API institucional; ausente não equivale a zero.
export const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));
export function count(v) {
  if (v === null || v === undefined || typeof v === "boolean" || (typeof v !== "number" && typeof v !== "string") || String(v).trim()==="") return null;
  const n=Number(v); return Number.isSafeInteger(n)&&n>=0?n:null;
}
export function money(v) {
  if (v === null || v === undefined || typeof v === "boolean" || (typeof v !== "number" && typeof v !== "string") || String(v).trim()==="") return null;
  const n=Number(v);return Number.isFinite(n)?n:null;
}
export function shopList(d) {
  return Array.isArray(d)?d:Array.isArray(d?.barbearias)?d.barbearias:null;
}
export function byUF(list) {
  if (!Array.isArray(list)) return null;
  const ids=new Set(), groups={}; let unique=0;
  for(const row of list){
    if(!row || row.id==null || ids.has(String(row.id)))continue;
    ids.add(String(row.id));unique++;
    const uf=String(row.estado || row.uf || "").trim().toUpperCase();
    const key=UFS.has(uf)?uf:"Não informado";
    groups[key]=(groups[key]||0)+1;
  }
  return {unique, states:Object.keys(groups).filter(k=>UFS.has(k)).length, rows:Object.entries(groups).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
}

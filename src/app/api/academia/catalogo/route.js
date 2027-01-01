import {createHash} from "node:crypto";
import {ACADEMY_SHA,buildAcademyView} from "@/utils/barbsistAcademyCatalog.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const BACKEND="https://barbsist-backend-production.up.railway.app/publico/academia/catalogo";
const LIMIT=2_100_000;
function failure(){
 return Response.json({ok:false,error:"ACADEMIA_INDISPONIVEL"},{status:503,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
export async function GET(){
 try{
  const response=await fetch(BACKEND,{method:"GET",headers:{Accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)});
  if(!response.ok||!response.headers.get("content-type")?.toLowerCase().startsWith("application/json")||!response.body)return failure();
  const reader=response.body.getReader(),chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMIT){await reader.cancel();return failure();}chunks.push(Buffer.from(value));}
  const bytes=Buffer.concat(chunks);
  // FastAPI devolve o JSON original de data sem reserializar. Conferir bytes exatos.
  const raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const prefix=raw.match(/^\{"ok":true,"source":"(fallback_r7|google_cache|google_stale_cache)","sha256":"([a-f0-9]{64})","data":/);
  if(!prefix||!raw.endsWith("}"))return failure();
  const dataRaw=raw.slice(prefix[0].length,-1);
  if(createHash("sha256").update(dataRaw,"utf8").digest("hex")!==prefix[2])return failure();
  const envelope=JSON.parse(raw);
  if(envelope.source!==prefix[1]||envelope.sha256!==prefix[2]||envelope.ok!==true||Object.keys(envelope).length!==4)return failure();
  if(envelope.data?.version==="1.1.0"&&prefix[2]!==ACADEMY_SHA)return failure();
  if(prefix[1]==="fallback_r7"&&(envelope.data?.version!=="1.1.0"||prefix[2]!==ACADEMY_SHA))return failure();
  buildAcademyView(envelope.data); // Falha fechada: UI permanece no R7 compilado.
  return new Response(bytes,{status:200,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=60, s-maxage=60","X-Content-Type-Options":"nosniff"}});
 }catch{return failure();}
}

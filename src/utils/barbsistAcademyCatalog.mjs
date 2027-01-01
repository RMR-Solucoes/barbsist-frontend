// Projeção do catálogo público para a interface R7. Nenhum link ou permissão é vindo do catálogo.
export const ACADEMY_SHA = "d9dcf9d70b776c54c3af51d0545584972b85429c4a53913921422e21a4e9cc72";
export const ACADEMY_ROUTE = "/api/academia/catalogo";
const idRE=/^[A-Za-z0-9_-]{1,140}$/;
const valid=(x,msg)=>{if(!x)throw new Error(msg);};
const text=(x,limit=50000)=>{valid(typeof x==="string"&&x.length<=limit&&!x.includes("\u0000"),"ACADEMY_TEXT");return x;};
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const color=x=>{valid(/^#[0-9a-f]{6}$/i.test(x),"ACADEMY_COLOR");return x;};
const sorted=rows=>[...rows].sort((a,b)=>a.ordem-b.ordem);
const list=(x,max=3000)=>{valid(Array.isArray(x)&&x.length<=max,"ACADEMY_LIST");return x;};
const index=(rows)=>{const m=new Map();for(const r of list(rows)){valid(object(r)&&idRE.test(r.id)&&!m.has(r.id),"ACADEMY_ID");m.set(r.id,r);}return m;};
const order=(r)=>{valid(Number.isFinite(r.ordem),"ACADEMY_ORDER");return r;};
const active=(r)=>r?.ativo===true;
const kinds=new Set(["read","button","url","text","choice"]);
const required=(map,id)=>{const item=map.get(id);valid(item,"ACADEMY_REFERENCE");return item;};
const parse=x=>{const o=JSON.parse(text(x));valid(object(o),"ACADEMY_JSON");return o;};
const MANUAL_ROUTES={dashboard:"/dashboard",cadastros:"/cadastros",financeiro:"/central-financeira",sistema:"/central-sistema",agenda:"/agenda",comandas:"/comandas"};
const FIRST_IDS=["empresa","profissionais","servicos","horarios","agenda","clientes","operacao","divulgacao"];
const CARD_IDS=["primeiros-passos","guia-barbeiros","guia-assinantes","manual-operacional"];
const GUIDE_IDS=["guia-barbeiros-preparar-equipe","guia-barbeiros-primeiro-acesso","guia-barbeiros-minha-agenda","guia-barbeiros-minhas-comandas","guia-assinantes-preparar-planos","guia-assinantes-modalidade-agendamento","guia-assinantes-divulgar-portal","guia-assinantes-acessar-plano"];
export function buildAcademyView(data){
 valid(object(data)&&data.schema_version==="1.0.0"&&typeof data.version==="string"&&/^[1-9]\d{0,5}\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/.test(data.version),"ACADEMY_SCHEMA");
 valid(Number(data.version.split(".")[0])>1||Number(data.version.split(".")[1])>=1,"ACADEMY_VERSION_DOWNGRADE");
 valid(object(data.catalog)&&object(data.metadata)&&data.metadata.layout==="AcademiaBarbsist","ACADEMY_LAYOUT");
 const c=data.catalog,m=data.metadata;
 const mods=index(c.MODULOS),tuts=index(c.TUTORIAIS),sims=index(c.SIMULADORES),maps=index(c.MAPAS),cardsIndex=index(c.CARDS),faqIndex=index(c.FAQ);
 valid(Array.isArray(c.MIDIAS)&&c.MIDIAS.length===0,"ACADEMY_MEDIA_UNSUPPORTED");
 const simByTut=new Map(),stepsByTut=new Map(),metaGuide=index(m.guide_sections),metaFirst=index(m.first_steps);
 for(const s of sims.values()){valid(idRE.test(s.tutorial_id)&&tuts.has(s.tutorial_id)&&!simByTut.has(s.tutorial_id),"ACADEMY_SIM_REF");simByTut.set(s.tutorial_id,s);}
 for(const e of index(c.ETAPAS).values()){valid(tuts.has(e.tutorial_id),"ACADEMY_STEP_REF");const a=stepsByTut.get(e.tutorial_id)||[];a.push(order(e));stepsByTut.set(e.tutorial_id,a);}
 const nodeList=[...maps.values()].map(order);
 const branches=(map,parent,type)=>sorted(nodeList.filter(n=>n.mapa_id===map&&n.no_pai_id===parent&&n.tipo===type&&active(n)));
 const allRendered=new Set();
 function tutorial(id,module){
  const t=required(tuts,id);valid(t.modulo_id===module,"ACADEMY_MODULE_REF");
  const sim=required(simByTut,id);valid(sim.tipo_componente==="AcademiaPassos"&&active(sim),"ACADEMY_SIM");
  const conf=parse(sim.configuracao_json);valid(conf.schema===1&&conf.dados_ficticios===true&&typeof conf.metric==="boolean","ACADEMY_SIM_SCHEMA");
  const steps=sorted(stepsByTut.get(id)||[]),rows=list(conf.rows,100);
  valid(rows.length===steps.length&&rows.length>0,"ACADEMY_STEP_COUNT");
  const projected=rows.map((r,n)=>{
   const s=steps[n];valid(object(r)&&kinds.has(r.kind)&&r.label===s.titulo&&r.desc===s.descricao&&s.ordem===n+1,"ACADEMY_CONTROL");
   const options=list(r.options,50).map(o=>text(o,500));valid(r.kind!=="choice"||options.length>0,"ACADEMY_OPTIONS");
   return active(s)?{label:text(s.titulo,500),desc:text(s.instrucao||s.descricao),kind:r.kind,options}:null;
  }).filter(Boolean);
  valid(projected.length>0,"ACADEMY_NO_STEPS");
  let periods;
  if(conf.metric){
   periods=list(conf.periodos,12).map(p=>{valid(object(p)&&typeof p.valor==="number"&&Number.isFinite(p.valor)&&p.valor>=0&&p.valor<=1e9,"ACADEMY_METRIC");return {label:text(p.label,100),value:p.valor};});
   valid(periods.length>0,"ACADEMY_METRIC_EMPTY");
  }
  const meta=parse(t.conteudo);
  allRendered.add(id);
  return {id,title:text(t.titulo,1000),desc:text(t.resumo),steps:projected.map(r=>r.desc),rows:projected,area:text(conf.area,500),metric:conf.metric,periods,meta};
 }
 function branchTutorials(map,parent,module){
  return branches(map,parent,"tutorial").map(n=>tutorial(n.tutorial_id,module));
 }
 const cards=sorted([...cardsIndex.values()].map(order).filter(active)).map(c=>{
  valid(CARD_IDS.includes(c.id),"ACADEMY_CARD_ID");
  return {id:c.id,title:text(c.titulo,1000),desc:text(c.descricao),icon:text(c.icone,100),color:color(c.cor)};
 });
 valid(cards.length===4&&CARD_IDS.every(id=>cards.some(x=>x.id===id)),"ACADEMY_CARDS_REQUIRED");
 const manualGroups=branches("manual-operacional","raiz","modulo").map(n=>{
  const id=n.no_id;valid(Object.hasOwn(MANUAL_ROUTES,id),"ACADEMY_MANUAL_MODULE");const mod=required(mods,id);valid(active(mod),"ACADEMY_MODULE_INACTIVE");
  const topics=branchTutorials("manual-operacional",id,id).map(t=>({
   ...t,id:t.id.startsWith(id+"-")?t.id.slice(id.length+1):t.id,
   check:text(t.meta.check),gain:text(t.meta.gain),example:text(t.meta.example||""),
  }));
  valid(topics.length>0&&new Set(topics.map(x=>x.id)).size===topics.length,"ACADEMY_MANUAL_TOPICS");
  return {id,title:text(mod.titulo,1000),desc:text(mod.descricao),icon:text(mod.icone,100),color:color(n.cor),route:MANUAL_ROUTES[id],topics};
 });
 valid(manualGroups.length===6&&Object.keys(MANUAL_ROUTES).every(id=>manualGroups.some(x=>x.id===id)),"ACADEMY_MANUAL_REQUIRED");
 const firstSteps=branches("primeiros-passos","raiz","modulo").map(n=>{
  const id=n.no_id;valid(FIRST_IDS.includes(id),"ACADEMY_OWNER_ID");const mod=required(mods,"pp-"+id);valid(active(mod),"ACADEMY_OWNER_MODULE");
  const meta=required(metaFirst,id),tutorials=branchTutorials("primeiros-passos",id,"pp-"+id);
  valid(tutorials.length>0,"ACADEMY_OWNER_TUTORIAL");
  // Rotas e ações reais são acrescentadas pelo componente a partir do checklist local.
  return {id,title:text(mod.titulo,1000),desc:text(mod.descricao),icon:text(mod.icone,100),items:list(meta.items,100).map(x=>text(x)),tutorials};
 });
 valid(firstSteps.length===8&&FIRST_IDS.every(id=>firstSteps.some(x=>x.id===id)),"ACADEMY_OWNER_REQUIRED");
 const guides={},extraGuides={"guia-barbeiros":[],"guia-assinantes":[]};
 for(const group of Object.keys(extraGuides)){
  valid(active(required(mods,group)),"ACADEMY_GUIDE_MODULE");
  for(const t of branchTutorials(group,"raiz",group)){
   const heading=text(t.meta.titulo_secao||t.title,1000);
   if(GUIDE_IDS.includes(t.id)){
    const meta=required(metaGuide,t.id);valid(meta.module===group,"ACADEMY_GUIDE_META");
    guides[t.id]={...t,heading,summary:t.desc};
   }else extraGuides[group].push({...t,heading,summary:t.desc});
  }
 }
 valid(GUIDE_IDS.every(id=>Object.hasOwn(guides,id)),"ACADEMY_GUIDE_REQUIRED");
 // A estrutura R7 não tem links remotos nem mídia. Tutoriais não representados
 // no mapa não são exibidos, preservando a navegação publicada.
 valid(allRendered.size===tuts.size,"ACADEMY_UNMAPPED_TUTORIALS");
 const faq=sorted([...faqIndex.values()].map(order).filter(active)).map(f=>{
  valid(object(m.faq_categories)&&Object.hasOwn(m.faq_categories,f.id),"ACADEMY_FAQ_CATEGORY");
  return [text(m.faq_categories[f.id],200),text(f.pergunta,2000),text(f.resposta)];
 });
 valid(faq.length>0,"ACADEMY_FAQ_EMPTY");
 valid(object(m.messages),"ACADEMY_MESSAGES");
 const linksHelp=list(m.links_help,2).map(x=>({title:text(x.title,500),desc:text(x.desc)}));
 valid(linksHelp.length===2,"ACADEMY_LINKS_HELP");
 return {version:data.version,cards,manualGroups,firstSteps,guides,extraGuides,faq,linksHelp,messages:{portalMessage:text(m.messages.portalMessage),agendaMessage:text(m.messages.agendaMessage)},ownerImageHint:text(m.owner_image_hint),tutorialCount:allRendered.size};
}

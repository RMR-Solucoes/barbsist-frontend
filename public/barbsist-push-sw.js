// Escopo dedicado, sem cache de paginas, interceptacao de rede ou leitura de credenciais.
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
function rotaSegura(value) {
  try {
    const u=new URL(value,self.location.origin);
    if(u.origin===self.location.origin && ["/agenda","/portal-cliente/inicio","/agendar","/configuracoes"].includes(u.pathname)) return u.href;
  } catch {}
  return self.location.origin;
}
self.addEventListener("push",event=>{
  let data={};
  try{data=event.data?.json() || {};}catch{}
  // Payload genérico; nenhum dado de cliente pessoal na tela bloqueada.
  const title=typeof data.title==="string"?data.title.slice(0,90):"BarbSist";
  const tag=typeof data.tag==="string" && /^[a-f0-9]{32}$/.test(data.tag)?data.tag:"barbsist";
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const silent=Boolean(data.silentWhenVisible && windows.some(c=>c.visibilityState==="visible" && c.focused));
    return self.registration.showNotification(title,{
    body:"Abra o BarbSist para acompanhar.",tag,renotify:false,icon:"/barbsist-push-192.png",
    silent,data:{url:rotaSegura(data.path)}
  });
  })());
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const href=rotaSegura(event.notification.data?.url);
  event.waitUntil((async()=>{
    const all=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const existing=all.find(c=>c.url===href);
    if(existing)return existing.focus();
    return self.clients.openWindow(href);
  })());
});

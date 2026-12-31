// Only installed after the complete tour has been checked. Each build has
// its own script URL and cache so a site update cannot switch files mid-walk.
const base=self.registration.scope
const cacheName='kv9-hd:'+base+':'+version
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(base)||req.headers.has('Range'))return
  const url=new URL(req.url)
  let path=url.pathname.slice(new URL(base).pathname.length)
  if(req.mode==='navigate'){
    if(path&&path!=='index.html')return
    path='index.html'
  }else if(url.search&&url.search!==dataset)return
  // Match only this exact generation. Other tours and external viewers
  // remain ordinary network requests even with a saved KV9 tour.
  event.respondWith(caches.match(base+path,{cacheName,ignoreVary:true})
    .catch(()=>null).then(file=>file||fetch(req)))
})

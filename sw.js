'use strict';
// This prefix belongs only to Planner's current service worker scope.
const BUILD = '0.1.0-alpha.3-rc.3';
const base = new URL('./', self.registration.scope);
const family = 'sport-planner:' + base.pathname + ':';
const cacheName = family + BUILD;
const app = new URL('index.html', base);
const assets = ['manifest.webmanifest','icons/planner-192.png','icons/planner-512.png','icons/planner-180.png'].map(path=>new URL(path,base).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    try {
      // Static hosts may canonicalize /index.html to /. A followed redirect
      // must not be replayed as the response to a Safari app navigation.
      const response=await fetch(app.href,{cache:'reload',credentials:'same-origin'});
      const finalURL=new URL(response.url);
      const html=await response.text();
      if(!response.ok || finalURL.origin!==base.origin ||
         ![base.pathname,app.pathname].includes(finalURL.pathname) ||
         !html.includes("const VERSION = '"+BUILD+"';"))
        throw new Error('Invalid offline Planner shell');
      const headers=new Headers(response.headers);
      for(const name of ['Content-Encoding','Content-Length','Content-Range','Transfer-Encoding','Location','Refresh']) headers.delete(name);
      headers.set('Content-Type','text/html; charset=utf-8');
      await cache.put(app.href,new Response(html,{status:200,headers}));
      await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})));
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(family)&&key!==cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(url.origin!==base.origin) return;
  if(request.mode==='navigate' && (url.pathname===base.pathname || url.pathname===app.pathname)) {
    // Serve one coherent version until the worker update has installed its complete asset set.
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      return await cache.match(app.href) ?? fetch(request);
    })());
  } else if(assets.includes(url.href)) {
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      return await cache.match(url.href) ?? fetch(request);
    })());
  }
});

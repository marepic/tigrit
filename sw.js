// Приложение кэшируется при установке. Фото отдельно: cache-first, догружаются в фоне и не качаются заново при обновлении.
const VER='podhod-8aff947a97',FOTO='podhod-foto-0f5bb27c',FILES=['./',
'app.css',
'app.js',
'apple-touch-icon.png',
'assets/logo.webp',
'assets/mascot-heavy.webp',
'assets/mascot-hero.webp',
'assets/mascot-progress.webp',
'assets/mascot-rest.webp',
'body.js',
'core.js',
'ex.js',
'fonts/cond-cyrillic.woff2',
'fonts/cond-latin.woff2',
'fonts/text-cyrillic.woff2',
'fonts/text-latin.woff2',
'icon-192.png',
'icon-512.png',
'icon-512m.png',
'icons.js',
'index.html',
'manifest.webmanifest',
'mascot.js',
'programs.js',
'store.js'],PICS=[
'foto/1.webp',
'foto/10.webp',
'foto/11.webp',
'foto/2.webp',
'foto/3.webp',
'foto/4.webp',
'foto/5.webp',
'foto/6.webp',
'foto/7.webp',
'foto/8.webp',
'foto/9.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VER).then(c=>Promise.all(FILES.map(async f=>{const r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw new Error(f+' '+r.status);await c.put(f,r)}))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('podhod-')&&k!==VER&&k!==FOTO)await caches.delete(k);await self.clients.claim()})()));
const pic=async u=>{const c=await caches.open(FOTO),h=await c.match(u);if(h)return h;const r=await fetch(u);if(r.ok)await c.put(u,r.clone());return r};
self.addEventListener('message',e=>{if(e.data==='foto')e.waitUntil((async()=>{for(const p of PICS)try{await pic(new URL(p,self.registration.scope).href)}catch(x){return}})())});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/(apple-touch-icon|icon-\d+m?)\.png$|\.webmanifest$/.test(u.pathname))return; // иконку и настройки система берёт с сайта
  if(u.pathname.includes('/foto/'))return e.respondWith(pic(u.href));
  e.respondWith((async()=>{const c=await caches.open(VER);return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('./'):null)||fetch(e.request)})())});

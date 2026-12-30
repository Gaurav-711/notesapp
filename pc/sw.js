/* Lets the app open without internet, and hands out the pictures and recordings kept on this computer. */
const SHELL='shell-VERSION',MEDIA='media-1',FILES=FILE_LIST;
addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(SHELL);await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));await skipWaiting()})()));
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('shell-')&&k!==SHELL)await caches.delete(k);await clients.claim()})()));
async function media(q){
  const c=await caches.open(MEDIA),path=new URL(q.url).pathname;let r=await c.match(path);
  // A new picture can be asked for a moment before it is stored.
  for(let i=0;!r&&i<12;i++){await new Promise(y=>setTimeout(y,150));r=await c.match(path)}
  if(!r)return new Response('',{status:404});
  const want=/^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range')||'');if(!want)return r;
  const b=await r.blob(),a=+want[1],z=Math.min(want[2]?+want[2]:b.size-1,b.size-1);
  if(a>=b.size)return new Response('',{status:416,headers:{'content-range':`bytes */${b.size}`}});
  return new Response(b.slice(a,z+1),{status:206,headers:{'content-type':r.headers.get('content-type'),'content-range':`bytes ${a}-${z}/${b.size}`,'content-length':String(z-a+1),'accept-ranges':'bytes'}});
}
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return;
  if(u.pathname.startsWith('/media/'))return e.respondWith(media(e.request));
  e.respondWith((async()=>{const c=await caches.open(SHELL),hit=await c.match(e.request.mode==='navigate'?'/':u.pathname);return hit||fetch(e.request)})());
});

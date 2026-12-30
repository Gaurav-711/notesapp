/* Keeps the notes on this device the same as the notes in the person's account.
   Every page, sticker and list of notebooks is a small file with a number that goes up each time it is saved online.
   A device remembers the number it last saw, so it knows what changed here, what changed elsewhere, and when both did.
   When both did, the newer page wins and the other one is kept beside it as a copy: nothing anyone wrote is thrown away.
   `Phone` stores the files, `host` (phone.js) shows them. This file has no knowledge of screens. */
window.sync=(()=>{
const URL1='https://xfgdeejpsccfojbhmljy.supabase.co',KEY='sb_publishable_-tV0TkJv1Jt4gV5rk6MNUA_oJCinBrL',STATE='sync-state';
let me=null,host=null,busy=null,again=false,timer=0,look='off',why='',failed=0,lastSaid='';
const ears=new Set,tell=(s,w='')=>{look=s;why=w;if(lastSaid===s+w)return;lastSaid=s+w;for(const f of ears)f(s,w)};
const now=()=>Date.now();

/* ---- what is remembered ---- */
// {uid, email, at: access key, re: key that renews it, end, cur: last number seen, base: {name: [number, mark, words]}, books}
/* `lost` names the files that should be here but were gone or unreadable when the app opened, or is true when all were.
   They are fetched again. Without this they would look like files the person deleted, and be deleted everywhere. */
const readMe=(given,lost)=>{try{const t=given===undefined?JSON.parse(window.Phone.load()).notes[STATE]:given;me=t?JSON.parse(t):null}catch{me=null}
  if(me&&(lost===true||lost?.length)){if(lost===true){me.base={};me.books=null}else for(const n of lost){delete me.base[n];if(n==='books')me.books=null}me.cur=0;keepMe()}return me};
const keepMe=()=>window.Phone.save(JSON.stringify(me?{put:{[STATE]:JSON.stringify(me)},del:[]}:{put:{},del:[STATE]}));
// A short mark for a long text.
function mark(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const sigs=new Map,sigNow=(n,t)=>{const c=sigs.get(n);if(c&&c[0]===t)return c[1];const s=sigOf(n,t);sigs.set(n,[t,s]);return s};
const isPage=n=>/^(page|bin)-/.test(n),ours=n=>/^(page|bin|sticker)-/.test(n)||n==='books',parse=t=>{try{return JSON.parse(t)}catch{return null}};
/* Two screens lay out the same page a little differently and move things by a few points. That is not a change.
   Moving something by hand always sets `edited`. */
function sigOf(name,text){
  if(text===null||text===undefined)return null;if(!isPage(name))return mark(text);const p=parse(text);if(!p)return mark(text);
  const{items=[],ink=[],sh,sumY,auto,...rest}=p;
  return mark(JSON.stringify([Object.entries(rest).sort(([a],[b])=>a<b?-1:1),items.map(({x,y,w,h,px,py,hx,hy,hw,h0,w0,...i})=>Object.entries(i).sort(([a],[b])=>a<b?-1:1)),ink.length]));
}
// Only what the person made: used to decide whether the page that lost holds anything worth a copy.
const gistOf=p=>JSON.stringify([p.items.map(i=>i.text||i.rows||i.src||i.s||i.t),p.ink.map(s=>s.p.length+s.c),p.auto?'':p.title]);
const bare=p=>!p.items.length&&!p.ink.length&&!(p.title&&!p.auto);

/* ---- talking to the server ---- */
class Off extends Error{} // No internet.
class Out extends Error{} // Signed out.
async function call(path,o={},tries=0){
  let r;try{r=await fetch(URL1+path,{...o,headers:{apikey:KEY,...o.headers}})}catch{throw new Off}
  if((r.status>=500||r.status===429)&&tries<2){await new Promise(y=>setTimeout(y,800*(tries+1)));return call(path,o,tries+1)}
  return r;
}
const json=async r=>{try{return await r.json()}catch{return{}}};
function took(d){me={...me,uid:d.user.id,email:d.user.email,at:d.access_token,re:d.refresh_token,end:now()+d.expires_in*1000}}
let renewing=null;
const renew=()=>renewing||=(async()=>{
  const r=await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({refresh_token:me.re})}),d=await json(r);
  if(r.ok){took(d);keepMe();return}
  if(r.status>=400&&r.status<500&&r.status!==429)throw new Out;throw new Off;
})().finally(()=>renewing=null);
async function api(path,o={}){
  if(!me?.re)throw new Out;if(me.end-now()<60e3)await renew();
  const go=()=>call(path,{...o,headers:{...o.headers,authorization:'Bearer '+me.at}});
  let r=await go();if(r.status===401||r.status===403&&/jwt|exp/i.test(await r.clone().text())){await renew();r=await go()}
  return r;
}
async function ok(r){if(r.ok)return r;const t=await r.text();throw Object.assign(new Error('The server said '+r.status+': '+t.slice(0,200)),{status:r.status})}

/* ---- coming in and going out ---- */
const SAY={email:'That does not look like an email address.',password:'Use at least 8 characters for the password.',weak:'That password is too easy to guess. Try a longer one.',exists:'There is already an account with this email. Sign in instead.',busy:'Too many new accounts right now. Try again in an hour.',wrong:'That email and password do not match.',slow:'Too many tries. Wait a minute and try again.',off:'No internet. Connect and try again.',server:'Something went wrong on our side. Try again in a minute.'};
// Returns nothing when it worked, or a sentence that says what to do.
async function enter(email,password,fresh){
  email=email.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return SAY.email;if(password.length<8)return fresh?SAY.password:SAY.wrong;
  const body=JSON.stringify({email,password}),headers={'content-type':'application/json'};
  try{
    if(fresh){const r=await call('/functions/v1/signup',{method:'POST',headers,body});if(!r.ok)return SAY[(await json(r)).error]||SAY.server}
    const r=await call('/auth/v1/token?grant_type=password',{method:'POST',headers,body}),d=await json(r);
    if(!r.ok)return r.status===429?SAY.slow:r.status===400?SAY.wrong:SAY.server;
    // Another account knows nothing about what this device has seen, so everything here counts as new to it.
    if(me?.uid!==d.user.id)me={cur:0,base:{},books:null};
    took(d);keepMe();failed=0;done1=-1;tell('busy');return'';
  }catch(e){return e instanceof Off?SAY.off:SAY.server}
}
async function leave(){
  clearTimeout(timer);const m=me;if(busy)await busy.catch(()=>{});
  if(m?.at)call('/auth/v1/logout?scope=local',{method:'POST',headers:{authorization:'Bearer '+me.at}}).catch(()=>{});
  me=null;done1=-1;sigs.clear();keepMe();tell('off');
}

/* ---- bringing two versions together ---- */
/* Notebooks are one list, so it is brought together notebook by notebook and field by field.
   `was` is the list both devices started from. */
function books3(was,mine,theirs){
  const by=l=>new Map((l||[]).map(b=>[b.id,b])),W=by(was),M=by(mine),R=by(theirs),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),out=[];
  const one=(id)=>{const w=W.get(id),m=M.get(id),r=R.get(id);
    if(m&&r){const o={...r};for(const k of new Set([...Object.keys(m),...Object.keys(w||{})]))if(!same(m[k],w?.[k])||!w&&!(k in r)){if(m[k]===undefined)delete o[k];else o[k]=m[k]}return w?o:{...m,...r}}
    const left=m||r;if(!left)return null;if(!w)return left;return same(left,w)?null:left};
  // The order of the device where it was changed, with anything new from the other one at the end.
  const order=(l)=>(l||[]).map(b=>b.id),moved=!same(order(mine).filter(i=>W.has(i)&&R.has(i)),order(was).filter(i=>M.has(i)&&R.has(i)));
  const [a,b]=moved?[mine,theirs]:[theirs,mine];for(const id of new Set([...order(a),...order(b)])){const x=one(id);if(x)out.push(x)}
  return out.length?out:mine;
}
/* Decides what one file should be. `mine` and `theirs` are texts, or null when it is not there.
   Returns {text, copy}: what it becomes, and a page to keep beside it. */
function merge(name,mine,theirs,base){
  const wasSig=base?.[1]??null,m=sigOf(name,mine),t=sigOf(name,theirs);
  if(m===t)return{text:theirs??mine};
  const changedHere=base?m!==wasSig:mine!==null,changedThere=base?t!==wasSig:true;
  if(!changedHere)return{text:theirs};if(!changedThere)return{text:mine};
  // Changed on one side and deleted on the other: what was written stays.
  if(mine===null)return{text:theirs};if(theirs===null)return{text:mine};
  if(name==='books'){const l=books3(parse(me.books||'null')||host?.firstBooks?.(),parse(mine),parse(theirs));return{text:JSON.stringify(l)}}
  if(!isPage(name))return{text:theirs};
  const a=parse(mine),b=parse(theirs);if(!a||!b)return{text:a?mine:theirs};
  const mineWins=(a.edited||a.made||0)>=(b.edited||b.made||0),[win,lose]=mineWins?[a,b]:[b,a];
  const copy=name.startsWith('page-')&&!bare(lose)&&gistOf(win)!==gistOf(lose)?lose:null;
  return{text:mineWins?mine:theirs,copy};
}

/* ---- one round ---- */
const media=()=>host?host.files():JSON.parse(window.Phone.load()).files,TYPES={jpg:'image/jpeg',png:'image/png',webm:'audio/webm',m4a:'audio/mp4'};
const place=f=>`/storage/v1/object/media/${me.uid}/${f}`,uid1=()=>now().toString(36)+Math.random().toString(36).slice(2,6);
const dataUrl=b=>new Promise((y,n)=>{const r=new FileReader;r.onload=()=>y(r.result);r.onerror=()=>n(r.error);r.readAsDataURL(b)});

async function pullAll(){
  const got=new Map;let cur=me.cur;
  for(;;){const l=await(await ok(await api(`/rest/v1/items?select=name,body,rev&rev=gt.${cur}&order=rev.asc&limit=100`))).json();
    for(const i of l){got.set(i.name,i);cur=i.rev}if(l.length<100)break}
  return{got,cur};
}
let done1=-1; // The state of this device when everything was last in order.
async function round(){
  const stored=()=>new Map([...(host?host.read():Object.entries(JSON.parse(window.Phone.load()).notes))].filter(([n])=>ours(n)));
  const{got,cur}=await pullAll();
  if(!got.size&&host&&host.version()===done1)return true;
  // While someone is in the middle of a word or a line, nothing on the screen changes under their hands.
  if(got.size&&host&&!host.calm([...got.keys()]))return false;
  const files=stored(),before=host?.version();

  /* Bring in what changed elsewhere. */
  const put={},del=[];let copies=0;
  for(const[n,i]of got)if(ours(n)){
    const mine=files.get(n)??null,b=me.base[n],r=merge(n,mine,i.body,b);
    if(r.copy){const id=uid1(),c={...r.copy,id,title:((r.copy.title||'Untitled')+' (other copy)').slice(0,120)};delete c.auto;c.due=0;put['page-'+id]=JSON.stringify(c);copies++}
    if(r.text!==mine){if(r.text===null){if(mine!==null)del.push(n)}else put[n]=r.text}
    me.base[n]=i.body===null?[i.rev]:[i.rev,sigOf(n,i.body)];if(n==='books')me.books=i.body;
  }else me.base[n]=[i.rev,i.body===null?undefined:1];
  me.cur=cur;
  // A page is either in its notebook or among the deleted ones, never both.
  const has=n=>n in put||files.has(n)&&!del.includes(n);
  for(const n of new Set([...Object.keys(put),...files.keys()]))if(n.startsWith('page-')&&has(n)){const x='bin-'+n.slice(5);if(!has(x))continue;
    const p=parse(put[n]??files.get(n)),q=parse(put[x]??files.get(x)),drop=(q?.gone||0)>(p?.edited||p?.made||0)?n:x;delete put[drop];if(files.has(drop))del.push(drop)}
  if(Object.keys(put).length||del.length){if(host)host.write(put,del);else window.Phone.save(JSON.stringify({put,del}));for(const[n,t]of Object.entries(put))files.set(n,t);for(const n of del)files.delete(n)}
  if(got.size)keepMe();if(copies)host?.said?.(copies===1?'A note was changed in two places. Both versions are kept.':copies+' notes were changed in two places. Both versions are kept.');

  /* Pictures and recordings, before the pages that show them. */
  const all=[...files.values()].join('\n'),here=new Set(media()),used=f=>all.includes('"'+f.replace(/\.\w+$/,'')+'"');
  for(const f of here)if(used(f)&&!me.base['file-'+f]?.[1]){
    const blob=await(await fetch('/media/'+f)).blob(),type=TYPES[f.split('.').pop()]||'image/jpeg';
    const r=await api(place(f),{method:'POST',headers:{'content-type':type,'x-upsert':'true'},body:new Blob([blob],{type})});
    if(r.status===413||r.status===400&&/exceeded|too large/i.test(await r.clone().text())){me.big=(me.big||[]).filter(x=>x!==f).concat(f);me.base['file-'+f]=[me.base['file-'+f]?.[0]||0,2];continue}
    await ok(r);await push([['file-'+f,'1']]);
  }
  /* Send what changed here. */
  const out=[];for(const[n,t]of files){const b=me.base[n];if(!b||b[1]!==sigNow(n,t))out.push([n,t])}
  for(const[n,b]of Object.entries(me.base))if(ours(n)&&b[1]!==undefined&&!files.has(n))out.push([n,null]);
  out.sort(([a],[b])=>(b==='books')-(a==='books'));
  let clash=false,part=[],size=0;const send=async()=>{if(part.length)clash=!await push(part)||clash;part=[];size=0};
  for(const o of out){if(part.length>=200||size+(o[1]?.length||0)>1.5e6)await send();part.push(o);size+=o[1]?.length||0}await send();

  /* Fetch pictures and recordings that pages here need. */
  for(const n in me.base)if(n.startsWith('file-')&&me.base[n][1]===1){const f=n.slice(5);if(here.has(f)||!used(f)||(lost.get(f)||0)>now())continue;
    const r=await api('/storage/v1/object/authenticated/media/'+me.uid+'/'+f);if(!r.ok){if(r.status<500){lost.set(f,now()+6e5);continue}await ok(r)}
    const type=TYPES[f.split('.').pop()]||'image/jpeg',id=f.replace(/\.\w+$/,''),kept=window.Phone.keepFile(id,await dataUrl(new Blob([await r.arrayBuffer()],{type})));
    await window.Phone.saved;if(kept)host?.arrived(id,f)}
  if(!clash)done1=before;return clash?'again':true;
}
const lost=new Map;
// Saves a few files online. False when some of them had changed elsewhere in the meantime.
async function push(l){
  const r=await(await ok(await api('/rest/v1/rpc/push_items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({changes:l.map(([name,body])=>({name,body,base:me.base[name]?.[0]||0}))})}))).json(),by=new Map(l);let all=true;
  for(const x of r){if(!x.ok){all=false;continue}const t=by.get(x.item);me.base[x.item]=t===null?[x.item_rev]:[x.item_rev,x.item.startsWith('file-')?1:sigOf(x.item,t)];if(x.item==='books')me.books=t}
  keepMe();return all;
}

/* ---- when to do it ---- */
const EVERY=5000;
function plan(ms){clearTimeout(timer);if(me?.re)timer=setTimeout(run,ms)}
function run(){
  if(!me?.re)return Promise.resolve(false);if(busy){again=true;return busy}clearTimeout(timer);let good=false;
  return busy=(async()=>{let wait=EVERY;
    try{const turn=async()=>{let r=await round();for(let k=0;r==='again'&&k<4;k++)r=await round();return r};
      const r=await(navigator.locks&&window.Phone.pc?navigator.locks.request('quicknotes-sync',turn):turn());
      failed=0;good=r===true;if(r===false)wait=1500;else if(r==='again')wait=800;else tell('ok')}
    catch(e){
      if(e instanceof Out){me.at=me.re='';keepMe();tell('out')}
      else{failed++;wait=Math.min(120e3,4000*2**Math.min(failed,5));if(e instanceof Off)tell('offline');else{console.error(e);tell('error',e.message)}}}
    finally{busy=null;if(again){again=false;wait=Math.min(wait,300)}plan(document.hidden?Math.max(wait,60e3):wait)}
    return good;
  })();
}
const soon1=()=>{if(me?.re){if(look==='ok')tell('busy');plan(failed?4000:900)}};
addEventListener('online',()=>{failed=0;run()});
addEventListener('visibilitychange',()=>{if(me?.re)plan(document.hidden?50:0)});

return{
  STATE,read:readMe,enter,leave,run,soon:soon1,merge,books3,sigOf,
  // The screens are up. From here on they are asked before anything changes.
  attach(h){host=h;if(!me)readMe();if(me)tell(me.re?'busy':'out');if(me?.re)plan(300)},
  on:f=>{ears.add(f);f(look,why)},
  get who(){return me?.email||''},get signedIn(){return!!me?.re},get state(){return look},get why(){return why},get waiting(){return look!=='ok'},get big(){return me?.big||[]}};
})();

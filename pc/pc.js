/* What the phone does for the Android app, a browser does here: `Phone` keeps the files, listens and prints.
   Notes live in this browser's own storage, so the app opens without internet. sync.js copies them to the account. */
let askInstall=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();askInstall=e;if(window.Phone)window.Phone.install=e});
(async()=>{
const $1=id=>document.getElementById(id),MEDIA='media-1',tab=crypto.randomUUID();
const db=await new Promise((y,n)=>{const q=indexedDB.open('quicknotes-pc',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)}).catch(()=>null);
const boxes=await(window.caches?.open(MEDIA).catch(()=>null)),notes={},files=new Set;
const stop=(h,p,b,f)=>{$1('door').hidden=false;$1('door').innerHTML=`<div class="doorIn"><h1>${h}</h1><p>${p}</p>${b?`<button class="pill" id="doorB">${b}</button>`:''}</div>`;if(b)$1('doorB').onclick=f};
if(!db||!boxes||!navigator.serviceWorker)return stop('This window cannot keep notes','Private windows and very old browsers have nowhere to store them. Open Quick Notes in a normal Chrome or Edge window.');

/* Two windows of the app would write over each other, so only one is in use at a time. */
const mine=how=>new Promise(y=>navigator.locks.request('quicknotes-window',how,l=>{if(!l)return y(false);y(true);return new Promise(()=>{})}).catch(()=>{
  $1('app').inert=true;stop('Quick Notes is open in another window','You can carry on here, or go back to the other one.','Use it here',()=>location.reload())}));
if(sessionStorage.getItem('take')){sessionStorage.removeItem('take');await mine({steal:true})}
else if(!await mine({ifAvailable:true}))return stop('Quick Notes is already open','It is open in another window or tab.','Use it here',()=>{sessionStorage.setItem('take','1');location.reload()});

await new Promise((y,n)=>{const q=db.transaction('files').objectStore('files').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return y();notes[c.key]=c.value;c.continue()};q.onerror=()=>n(q.error)});
for(const r of await boxes.keys())files.add(decodeURIComponent(new URL(r.url).pathname.slice(7)));
navigator.storage?.persist?.().catch(()=>{});

const full=()=>window.toast?.('This computer could not save the last change. Free some space.');
let ear=null,wantsEar=false;const Hear=window.SpeechRecognition||window.webkitSpeechRecognition,EXT={'image/png':'png','audio/webm':'webm','video/webm':'webm','audio/mp4':'m4a'};
const hears=(k,t)=>window.fromPhone?.heard(k,t);
window.Phone={
  pc:true,install:askInstall,saved:Promise.resolve(),
  load:()=>JSON.stringify({notes,files:[...files]}),
  save(j){const{put,del}=JSON.parse(j);Object.assign(notes,put);for(const k of del)delete notes[k];
    const t=db.transaction('files','readwrite'),s=t.objectStore('files');for(const k in put)s.put(put[k],k);for(const k of del)s.delete(k);
    const done=new Promise((y,n)=>{t.oncomplete=y;t.onabort=()=>n(t.error)}).catch(full);this.saved=Promise.all([this.saved,done]);return true},
  keepFile(id,data){const type=data.slice(5,data.indexOf(',')).split(';')[0],name=id+'.'+(EXT[type]||'jpg'),raw=atob(data.slice(data.indexOf(',')+1)),b=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);
    files.add(name);const done=boxes.put('/media/'+name,new Response(b,{headers:{'content-type':type,'content-length':String(b.length)}})).catch(full);this.saved=Promise.all([this.saved,done]);return name},
  dropFile(name){files.delete(name);boxes.delete('/media/'+name)},
  // Signing out leaves nothing behind on a shared computer.
  async empty(){await this.saved;await new Promise(y=>{const t=db.transaction('files','readwrite');t.objectStore('files').clear();t.oncomplete=t.onabort=y});await caches.delete(MEDIA);sessionStorage.clear();location.reload()},
  canListen:()=>!!Hear,
  listen(lang){
    this.stopListening();const h=ear=new Hear;wantsEar=true;h.lang=lang||navigator.language;h.continuous=true;h.interimResults=true;let why='',said=false;
    h.onstart=()=>{if(!said){said=true;hears('start','')}};
    h.onresult=e=>{let part='';for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)hears('final',r[0].transcript.trim());else part+=r[0].transcript}if(part)hears('partial',part.trim())};
    h.onerror=e=>why={'not-allowed':'denied','service-not-allowed':'denied',network:'offline','language-not-supported':'language','no-speech':'',aborted:''}[e.error]??'failed';
    // The browser stops by itself after a silence. It carries on until the person taps Done.
    h.onend=()=>{if(ear!==h)return;if(wantsEar&&!why&&said){try{return h.start()}catch{}}ear=null;hears('stop',why)};
    try{h.start()}catch{ear=null;hears('stop','failed')}},
  stopListening(){wantsEar=false;const h=ear;if(h)try{h.stop()}catch{ear=null}},
  textSize:()=>1,darkTop(){},wanted:()=>'',buzz(){},
  savePdf(name){const was=document.title;document.title=name;print();document.title=was;setTimeout(()=>window.fromPhone?.pdf('printed'),50)},
};

/* Everything below the door: the app's own files, in the order index.html would load them. */
const run=src=>new Promise((y,n)=>{const s=document.createElement('script');s.src=src;s.onload=y;s.onerror=()=>n(new Error(src));document.body.append(s)});
const worker=(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(y=>{navigator.serviceWorker.addEventListener('controllerchange',y,{once:true});setTimeout(y,3000)})})().catch(e=>console.error(e));
const open1=async()=>{await worker;try{for(const s of window.SCREENS)await run(s)}catch(e){console.error(e);return stop('Quick Notes did not open','Check your internet connection and try again.','Try again',()=>location.reload())}$1('door').hidden=true};
await run('sync.js');window.sync.read();
if(notes.books)return open1(); // Signed in before. It opens at once and syncs behind the screen.

// First time on this computer.
const door=$1('door'),fetching=()=>{stop('Getting your notes','This takes a moment the first time.');return window.sync.run().then(ok=>ok?open1():stop('Your notes did not arrive','Check your internet connection. Nothing is lost.','Try again',fetching))};
if(window.sync.signedIn)return fetching();
const form=$1('doorForm').content.cloneNode(true);door.replaceChildren(form);door.hidden=false;
// The form is the same one the phone shows. It needs only these three things from the app.
window.$=$1;window.icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
await run('door.js');window.doorForm($1('acIn'),fetching);
})();

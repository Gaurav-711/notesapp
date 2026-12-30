/* Connects the pages to the phone: keeping notes, listening, reminders and the back button.
   `Phone` is provided by the Android app. Without it, this file does nothing.
   On a computer pc.js provides the same `Phone`. sync.js does the talking to the person's account. */
if(window.Phone)(()=>{
/* ---- keeping ----
   Every page, sticker and notebook list is its own small file, and only what changed is written. */
const last=new Map,seen=new Map,kept=new Set,PC=!!Phone.pc;let timer=0,state=null,count=0;
const send=(put,del)=>{if(!Object.keys(put).length&&!del.length)return;count++;if(!Phone.save(JSON.stringify({put,del})))toast(`Your ${PC?'computer':'phone'} is full. The last change is not saved.`)};
// A quick look at a page that shows whether it needs reading in full.
const glance=p=>[p.edited,p.title,p.due,p.nb,p.paper,p.tint,p.photo,p.veil,p.gap,p.items.length,p.ink.length].join('|');
function write(full){
  clearTimeout(timer);timer=0;if(!state)return;const st=state,put={},now=new Set;
  // Pictures and recordings move out of memory into files of their own.
  for(const[id,v]of Object.entries(st.assets))if(v.startsWith('data:')){const name=Phone.keepFile(id,v);if(name){st.assets[id]='/media/'+name;kept.add(name)}}
  const one=(k,v)=>{now.add(k);const j=JSON.stringify(v);if(last.get(k)!==j){last.set(k,j);put[k]=j}};
  for(const p of st.pages){const k='page-'+p.id,g=glance(p);if(!full&&p!==page&&last.has(k)&&seen.get(p.id)===g){now.add(k);continue}seen.set(p.id,g);one(k,p)}
  for(const p of st.bin||[])one('bin-'+p.id,p);for(const[id,s]of Object.entries(st.stickers))if(!STARTERS[id])one('sticker-'+id,s);
  one('books',st.books);one('look',st.look);
  const del=[...last.keys()].filter(k=>!now.has(k));for(const k of del)last.delete(k);const was=count;send(put,del);if(count!==was)window.sync?.soon();
}
const firstBooks=()=>{const mine=BOOKS.find(b=>b.id==='life');return[{...mine,name:'My notes'},...BOOKS.filter(b=>b!==mine)].map(({next,...b})=>b)};
window.store={
  save(st){state=st;timer||=setTimeout(write,250)},
  load(st){
    const all=JSON.parse(Phone.load()),given=all.notes['sync-state']??null,o={pages:[],bin:[],stickers:{}};let first=true;delete all.notes['sync-state'];const bad=[];
    for(const[k,j]of Object.entries(all.notes)){last.set(k,j);let v;try{v=JSON.parse(j)}catch{last.delete(k);bad.push(k);continue}
      if(k.startsWith('page-'))o.pages.push(v);else if(k.startsWith('bin-'))o.bin.push(v);else if(k.startsWith('sticker-'))o.stickers[k.slice(8)]=v;else{if(k==='books')first=false;o[k]=v}}
    // Before anything new is saved, so that missing notes are fetched again and never taken for deleted ones.
    if(first)bad.push('books');window.sync?.read(given,first&&!o.pages.length||bad);
    const s={...st,...o,assets:{}},used=JSON.stringify([s.pages,s.bin,s.books]);
    for(const f of all.files){const id=f.replace(/\.\w+$/,'');if(used.includes(id)){s.assets[id]='/media/'+f;kept.add(f)}else Phone.dropFile(f)}
    if(first){s.books=firstBooks();s.look={size:Math.max(.9,Math.min(1.3,Phone.textSize()))};
      s.pages.push({id:'start',nb:'life',title:'Start here',paper:'lined',made:Date.now(),ink:[],items:[T(4,10,372,34,'wide','Start here',PINK),T(4,94,372,20,'calibri','\u2610 Tap Type, then tap a line and write\n\u2610 Tap Draw to write by hand\n\u2610 Tap Voice and speak\n\u2610 Add a photo and drag it anywhere\n\u2610 Hold a note in the list to move or delete it\n\u2610 On the front screen, tap Remind to be reminded of anything')]})}
    return state=s;
  }};
addEventListener('visibilitychange',()=>{if(document.hidden)write(true)});

/* ---- changes from another device ---- */
let touched=0;for(const k of['input','pointerdown','keydown'])addEventListener(k,()=>touched=performance.now(),true);
const openNow=()=>page&&/editor|studio/.test(app.dataset.screen)&&state.pages.includes(page)?page:null;
const host={
  firstBooks,version:()=>count,files:()=>[...kept],said:m=>toast(m),
  read(){write(true);return last},
  // Whether these files may change now. The page someone is busy with waits until they pause.
  calm(names){
    const p=openNow();if(!p||!names.some(n=>n==='page-'+p.id||n==='bin-'+p.id))return true;
    if(document.hidden){blur();return true}if(act||mixing1||rec||sink||app.dataset.screen==='studio')return false;
    const at=document.activeElement,writing=at?.isContentEditable||at===$('title');if(!writing)return true;
    if(performance.now()-touched<4000)return false;blur();return true;
  },
  write(put,del){
    const st1=state,p=openNow(),id=st1.books[book]?.id;let list=false;
    for(const[k,j]of Object.entries(put)){const v=JSON.parse(j),x=k.replace(/^[a-z]+-/,'');last.set(k,j);
      if(k==='books'){st1.books=v;list=true}
      else if(k.startsWith('sticker-'))st1.stickers[x]=v;
      else{const l=k.startsWith('page-')?'pages':'bin',o=(st1[l]||=[]).find(p=>p.id===x);if(!o)st1[l]=[...st1[l],v];else{for(const f in o)delete o[f];Object.assign(o,v)}}
      if(k.startsWith('page-'))seen.delete(x)}
    for(const k of del){const x=k.replace(/^[a-z]+-/,'');last.delete(k);
      if(k.startsWith('page-'))st1.pages=st1.pages.filter(p=>p.id!==x);else if(k.startsWith('bin-'))st1.bin=(st1.bin||[]).filter(p=>p.id!==x);else if(k.startsWith('sticker-'))delete st1.stickers[x]}
    const ids=new Set(st1.books.map(b=>b.id));for(const q of st1.pages)if(!ids.has(q.nb))q.nb=st1.books[0].id;
    for(const f of kept)st1.assets[f.replace(/\.\w+$/,'')]||='/media/'+f;
    count++;if(!Phone.save(JSON.stringify({put,del})))toast(`Your ${PC?'computer':'phone'} is full. The last change is not saved.`);
    if(list){const n=st1.books.findIndex(b=>b.id===id);book=Math.max(0,n);opened=false}
    show(p,p&&(('page-'+p.id)in put),list&&!st1.books.some(b=>b.id===id));
  },
  arrived(id,f){kept.add(f);state.assets[id]='/media/'+f;clearTimeout(host.t);host.t=setTimeout(()=>{const p=openNow();show(p,p&&JSON.stringify(p).includes(id)&&!typing()&&!act)},200)}};
// Draws the screen again with what is new. Moving pictures finish first.
function show(p,changed,lostBook){
  if(moves)return settled(()=>show(p,changed,lostBook));const s=app.dataset.screen;
  if(p&&!state.pages.includes(p)){if(!$('sheet').hidden)shut();toast('This note was deleted on your other device');past=[];ahead=[];page=null;notebook(Math.min(book,state.books.length-1));return}
  if(p){book=Math.max(0,state.books.findIndex(b=>b.id===p.nb));if(changed&&s==='editor'){past=[];ahead=[];sel=-1;$('title').value=p.auto?'':p.title;draw();before=snap();hist()}return}
  if(s==='notebook'){if(lostBook){home();go('home')}else{const y=$('notebook').scrollTop,b=state.books[book];$('nbName').textContent=b.name;grid();$('notebook').scrollTop=y}}
  else if(s==='home')home();
}
/* ---- listening ---- */
const hear={};let started=null;
const WHY=PC?{denied:'The microphone is off for Quick Notes. Allow it beside the address of this page.',offline:'Speech needs the internet. Your words so far are kept.',language:'This browser cannot listen in this language yet.',failed:'Listening stopped. Click the microphone to carry on.'}:{denied:'The microphone is off for Quick Notes. You can allow it in your phone settings.',offline:'Speech needs the internet on this phone. Your words so far are kept.',language:'Your phone cannot listen in this language yet. You can add it in the settings of Speech Recognition by Google.',failed:'Listening stopped. Tap the microphone to carry on.'};
window.claude={use:async n=>n!=='dictation'||!Phone.canListen()?null:{
  start:()=>new Promise((y,n)=>{started={y,n};Phone.listen(st.look.tongue||'')}),stop:async()=>Phone.stopListening(),onPartial:f=>hear.p=f,onFinal:f=>hear.f=f,onState:f=>hear.s=f}};

/* ---- what the phone says ---- */
const go1=w=>{const[k,id]=(w||'').split(/:(.*)/),b=(k==='book'||k==='class')&&state?.books.find(b=>b.id===id);if(b){if(!$('sheet').hidden)shut();blur();if(k==='class'){book=st.books.indexOf(b);startNotes(b)}else notebook(st.books.indexOf(b));return}if(w==='speak'||w==='remind'){if(!$('sheet').hidden)shut();if(app.dataset.screen!=='home'){blur();home();go('home')}w==='remind'?remindSheet():capture(true)}else if(w?.startsWith('open:')){const p=state?.pages.find(p=>p.id===w.slice(5));if(p&&!(page===p&&app.dataset.screen==='editor')){if(!$('sheet').hidden)shut();edit(p.id)}}};
let up=false;
window.fromPhone={
  ready(){up=true;bars();window.sync?.attach(host);go1(Phone.wanted())},
  go(){if(up)go1(Phone.wanted())},
  heard(kind,t){if(kind==='start'){started?.y();started=null}else if(kind==='partial')hear.p?.({text:t});else if(kind==='final')hear.f?.({text:t});else{if(started){const s=started;started=null;s.y()}hear.s?.({state:'idle'});if(WHY[t])toast(WHY[t])}},
  // A button on a reminder changed when its page comes back.
  due(id,t){const p=state?.pages.find(p=>p.id===id);if(!p)return;p.due=t;window.store.save(state);if(app.dataset.screen==='home')soon();else if(page===p&&app.dataset.screen==='editor'&&!typing())draw()},
  // Back closes what is open. False means there is nothing left to close.
  back(){if(!$('sheet').hidden&&!leaving){shut();return true}const s=app.dataset.screen;if(s==='editor'&&sel>=0){sel=-1;box();options();return true}const b={studio:'stBack',editor:'edBack',notebook:'nbBack'}[s];if(!b)return false;$(b).click();return true},
  pdf(r){madeUp?.(r)},
  room(top,bottom,keys){const s=document.documentElement;s.style.setProperty('--sat',top+'px');s.style.setProperty('--sab',bottom+'px');s.classList.toggle('kb',keys)},
  reminders(){remLook()},
  flush(){write(true);window.sync?.soon()}};

/* ---- the clock and battery at the top stay readable ---- */
let was=null;function bars(){const s=app.dataset.screen,night=getComputedStyle(document.documentElement).colorScheme.trim()==='dark'||!/^light$/.test(getComputedStyle(document.documentElement).colorScheme.trim())&&matchMedia('(prefers-color-scheme: dark)').matches,d=s==='editor'&&page&&!page.photo?isDark(page):night;if(d!==was)Phone.darkTop(was=d)}
addEventListener('DOMContentLoaded',()=>{new MutationObserver(bars).observe(document.getElementById('app'),{attributes:true,attributeFilter:['data-screen']});new MutationObserver(bars).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});new MutationObserver(bars).observe(document.getElementById('editor'),{attributes:true,attributeFilter:['style']})});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',bars);
})();

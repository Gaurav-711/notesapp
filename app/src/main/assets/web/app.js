const $=id=>document.getElementById(id),app=$('app'),root=document.documentElement,H=1100;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let st={books:BOOKS,pages:PAGES,stickers:{},assets:{},look:{},v:1},book=0,page=null,tool='move',opened=false;

/* ---- keeping ---- */
const db=window.store?null:new Promise(r=>{try{const q=indexedDB.open('quicknotes-premium',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
let kt;const keep=()=>{if(window.store)return store.save(st);clearTimeout(kt);kt=setTimeout(async()=>{const d=await db;if(d)try{d.transaction('s','readwrite').objectStore('s').put(JSON.parse(JSON.stringify(st)),'all')}catch{toast('This browser is not saving your changes')}},300)};
const load=async()=>{if(window.store){st=store.load(st);return}const d=await db;if(d)await new Promise(r=>{const q=d.transaction('s').objectStore('s').get('all');q.onsuccess=()=>{if(q.result?.v===1)st={...q.result,look:q.result.look||{}};r()};q.onerror=r})};

/* ---- small things ---- */
let tt;const toast=(m,name,act)=>{const t=$('toast');t.textContent=m;if(act){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{t.hidden=true;act()};t.append(b)}t.classList.toggle('acts1',!!act);t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,act?7000:2600)};
const paint=b=>{const c=st.look.colour||b;for(const k of['g','a','ona','on'])root.style.setProperty('--'+k,c[k])};
const bookOf=id=>st.books.find(b=>b.id===id);
const daysTo=t=>Math.round((new Date(t).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);
const when=t=>{const d=new Date(t),k=daysTo(t);return(k===0?'today':k===1?'tomorrow':k===-1?'yesterday':k>1&&k<7?d.toLocaleDateString([],{weekday:'long'}):d.toLocaleDateString([],{day:'numeric',month:'long'}))+' at '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/:00(?=\s)/,'')};
const ago=p=>{const t=p.edited||p.made,n=t?-daysTo(t):p.at;return n<1?'Today':n===1?'Yesterday':n<7?n+' days ago':new Date(t||Date.now()-n*864e5).toLocaleDateString([],{day:'numeric',month:'long'})};
let back=null,leaving=0,onShut=null;const closed=()=>{const f=onShut;onShut=null;f?.()};
function sheet(html){
  closed();
  if($('sheet').hidden||leaving)back=document.activeElement;clearTimeout(leaving);leaving=0;
  const s=$('sheet');s.className=$('shade').className='';s.style.transform='';s.onclick=null;s.innerHTML='<div class="bar"></div>'+html;s.hidden=$('shade').hidden=false;s.scrollTop=0;pull(s);return s;
}
function shut(){
  if($('sheet').hidden||leaving)return;closed();hush();back?.focus?.({preventScroll:true});
  $('sheet').className=$('shade').className='bye';leaving=setTimeout(()=>{leaving=0;$('sheet').hidden=$('shade').hidden=true},still?0:240);
}
// Pull the sheet down by its bar to close it.
function pull(s){const b=s.querySelector('.bar');let y=null;
  b.onpointerdown=e=>{y=e.clientY;b.setPointerCapture(e.pointerId);s.style.transition='none'};
  b.onpointermove=e=>{if(y!==null)s.style.transform=`translateY(${Math.max(0,e.clientY-y)}px)`};
  b.onpointerup=b.onpointercancel=e=>{const d=e.clientY-y;y=null;s.style.transition='transform .3s var(--ease)';if(d>90)shut();else s.style.transform=''}}
$('shade').onclick=shut;
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('sheet').hidden&&!leaving)shut();else if(app.dataset.screen==='studio')$('stBack').click();else if(app.dataset.screen==='editor')$('edBack').click();else if(app.dataset.screen==='notebook')$('nbBack').click()}});

/* ---- ink ---- */
// A stylus sets the width by pressure (the third number of a point). A finger or mouse thins as it speeds up.
function inkPath(s){
  const p=s.p,f=n=>n.toFixed(1);if(!p.length)return'';
  if(p.length<3||s.m){let d=`M${f(p[0][0])} ${f(p[0][1])}`;if(p.length===1)return d+'h.1';for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];d+=`Q${f(a[0])} ${f(a[1])} ${f((a[0]+b[0])/2)} ${f((a[1]+b[1])/2)}`}const l=p.at(-1);return d+`L${f(l[0])} ${f(l[1])}`}
  const L=[],R=[];let r=s.w/2;
  for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;
    const end=Math.min(1,(Math.min(i,p.length-1-i)+1.5)/4),t=s.w/2*(p[i][2]!==undefined?.3+1.5*p[i][2]:Math.max(.55,1.25-n/60))*end;r+=(t-r)*.35;
    L.push([p[i][0]-dy/n*r,p[i][1]+dx/n*r]);R.unshift([p[i][0]+dy/n*r,p[i][1]-dx/n*r])}
  const q=L.concat(R);let d='';q.forEach((a,i)=>{const b=q[(i+1)%q.length],x=f((a[0]+b[0])/2),y=f((a[1]+b[1])/2);d+=i?`Q${f(a[0])} ${f(a[1])} ${x} ${y}`:`M${x} ${y}`});return d+'Z';
}
// On dark paper the dark inks turn light, so nothing written before disappears.
const NIGHT={'#1b1220':'#fff6fb','#1f3bff':'#9db0ff','#e8391f':'#ff8a75','#0f7a55':'#5fdcaa','#e0357f':'#ff8fbd'};
const dim=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255};
const isDark=p=>dim(p.tint||'#ffffff')<.45,col=(c,dk)=>dk&&NIGHT[c]||c;
const inkEl=(s,dk)=>s.m||s.p.length<3?`<path d="${inkPath(s)}" fill="none" stroke="${col(s.c,dk)}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round" ${s.m?(dk?'opacity=".38"':'style="mix-blend-mode:multiply" opacity=".75"'):''}/>`:`<path d="${inkPath(s)}" fill="${col(s.c,dk)}"/>`;

/* ---- stickers ---- */
const stk=id=>{const s=st.stickers[id];return s?`<div class="stk ${s.f}" style="--m:url(${s.src})"><img src="${s.src}" alt="">${s.f==='matte'?'':'<i></i>'}</div>`:''};
// Cuts round a drawing: a white border that follows its shape, then trimmed to size.
// It is trimmed first, so small and large drawings get the same border.
function cutOut(src){
  const n=src.width,d=src.getContext('2d').getImageData(0,0,n,n).data;let l=n,r=0,t=n,b=0;for(let j=0;j<n;j+=2)for(let i=0;i<n;i+=2)if(d[(j*n+i)*4+3]>40){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)}
  if(r<=l||b<=t)return null;
  const Q=440,pad=17,w=r-l+3,h=b-t+3,k=(Q-pad*2-6)/Math.max(w,h),art=document.createElement('canvas'),o=document.createElement('canvas');art.width=art.height=o.width=o.height=Q;
  const a=art.getContext('2d'),x=o.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(src,l-1,t-1,w,h,(Q-w*k)/2,(Q-h*k)/2,w*k,h*k);
  for(let i=0;i<48;i++){const g=i/48*6.2832;x.drawImage(art,Math.cos(g)*pad,Math.sin(g)*pad)}
  x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,Q,Q);x.globalCompositeOperation='source-over';x.drawImage(art,0,0);return o.toDataURL('image/png');
}
async function starters(){
  for(const [id,[f,svg]] of Object.entries(STARTERS)){if(st.stickers[id])continue;
    const im=new Image;im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="-14 -14 268 268">${svg}</svg>`);
    try{await im.decode()}catch{continue}
    const c=document.createElement('canvas');c.width=c.height=480;c.getContext('2d').drawImage(im,0,0);st.stickers[id]={f,src:cutOut(c)}}
}
// Light moves across shiny stickers as you move, tilt or scroll.
const shine=(x,y)=>{const s=document.documentElement.style;s.setProperty('--sx',x*100+'%');s.setProperty('--sy',y*100+'%')};
addEventListener('pointermove',e=>{if(app.dataset.screen==='editor'&&e.buttons&&tool==='pen')return;shine(e.clientX/innerWidth,e.clientY/innerHeight)},{passive:true});

/* ---- a page ---- */
// A page nobody has named goes by its first words. `auto` marks such a name, so the title on the page stays empty.
const firstWords=p=>p.items.filter(i=>i.t==='text'&&i.text.trim()).sort((a,b)=>a.y-b.y)[0]?.text.trim().split('\n')[0].replace(BULLET,'').slice(0,40)||'';
const autoName=p=>{if(!p.title||p.auto){p.title=firstWords(p);if(p.title)p.auto=1;else delete p.auto}return p};
// Pages from earlier versions: a name that only repeats some writing on the page was given by the app.
const wasAuto=p=>{if(p.title&&p.auto===undefined&&p.items.some(i=>i.t==='text'&&i.text.split('\n')[0].replace(BULLET,'').trim().startsWith(p.title.trim())))p.auto=1};
const srcOf=s=>st.assets[s]||s;
const PLAY='<path d="M8 5.5v13l11-6.500z"/>'.replace('.500','.5'),PAUSE='<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>'.replaceAll('.500','.5');
const mins=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
function itemHtml(i,k,dk,p){
  sit(i,p);
  const base=`transform:translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg);width:${i.w}px;`;
  if(i.t==='text')return`<div class="it text ${i.face}" data-k="${k}" style="${base}font-size:${i.s}px;line-height:${lineH(i,p)}px;color:${col(i.c,dk)}">${flow(i,p)}<div class="tx">${rich(i,p,dk)}</div></div>`;
  if(i.t==='tab')return tabHtml(i,k,dk,p,base);
  if(i.t==='plot')return`<div class="it plot" data-k="${k}" style="${base}height:${i.h}px">${plotSvg(i,dk)}</div>`;
  if(i.t==='img')return`<div class="it shape-${i.shape}" data-k="${k}" style="${base}height:${i.h}px"><img src="${esc(srcOf(i.src))}" alt=""></div>`;
  if(i.t==='aud')return`<div class="it aud" data-k="${k}" style="${base}height:${i.h}px"><button aria-label="Play recording" tabindex="-1">${icon(PLAY)}</button><span class="wave">${i.v.map(v=>`<b style="--v:${v}"></b>`).join('')}</span>${mins(i.len)}</div>`;
  return`<div class="it" data-k="${k}" style="${base}height:${i.h}px">${stk(i.s)}</div>`;
}
// How far the writing reaches. Pages never end, so the paper is drawn as big as it needs to be.
const textH=(i,p)=>{const s=i.s*Math.max(1,...(i.m||[]).map(m=>m[1].k||1));return lineH(i,p)*i.text.split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length*i.s*.5/i.w)),0)+(s>i.s?s*1.5:0)};
function reach(p){let r=380,b=0;for(const i of p.items){r=Math.max(r,i.x+i.w+(i.t==='text'||i.t==='tab'?4:16));b=Math.max(b,i.y+(i.t==='text'?textH(i,p):i.h))}for(const s of p.ink)for(const q of s.p){if(q[0]+12>r)r=q[0]+12;if(q[1]>b)b=q[1]}return{r,b}}
const vars=p=>`--pc:${p.tint||'#fff'};${isDark(p)?'--pi:#fff6fb;--ln:#ffffff30;':''}--veil:${p.veil??.55};--rl:${p.gap||32}px;--eg:${edgeOf(p)}px;`;
const backHtml=p=>p.photo?`<div class="back" style="${vars(p)}background-image:url(${esc(srcOf(p.photo))})"></div>`:'';
function pageHtml(p,w=reach(p).r,h=H,k=1,n=0){repage(p);const dk=isDark(p);return`<div class="page" data-paper="${p.paper}" style="${vars(p)}${p.photo?'background-color:#0000;':''}width:${w}px;height:${h}px;transform:scale(${k})"><div class="gaps">${gapsHtml(p,n||Math.max(p.n||1,sheetsIn(p,guessH(p))),h)}</div>${p.paper==='cornell'?cornellHtml(p):''}${p.items.map((i,n)=>itemHtml(i,n,dk,p)).join('')}<svg class="ink" viewBox="0 0 ${w} ${h}">${p.ink.map(s=>inkEl(s,dk)).join('')}</svg></div>`}
// Draws page previews into a grid once their real width is known.
function thumbs(el,list){
  el.innerHTML=list.map(p=>`<button class="thumb" data-id="${p.id}"><span class="clip"></span><b>${esc(p.title||'Untitled')}</b><small>${ago(p)}</small></button>`).join('');
  const l=[...el.querySelectorAll('.clip')],one=n=>{const c=l[n],p=list[n],w=reach(p).r,k=c.clientWidth/w;if(k){c.innerHTML=backHtml(p)+pageHtml(p,w,Math.max(H,c.clientHeight/k),k);weaveIn(c,p)}};
  // The pictures you can see come first, so a notebook opens at once. The others follow when nothing is moving.
  const now=Math.min(l.length,innerWidth<700?4:12);for(let n=0;n<now;n++)one(n);
  const rest=n=>{if(n>=l.length||!l[n].isConnected)return;if(moves)return settled(()=>rest(n));one(n);requestAnimationFrame(()=>rest(n+1))};if(now<l.length)setTimeout(()=>rest(now));
}

/* ---- class times ---- */
const WEEK=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const clock=t=>new Date('2000-01-01T'+t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
// The next class as [when, where, a title for the notes], or nothing.
function nextAt(b){
  const n=new Date;return b.cls.map(c=>{const[h,m]=c.t.split(':'),d=new Date(n);d.setDate(d.getDate()+(c.d-d.getDay()+7)%7);d.setHours(h,m,0,0);if(d-n<-36e5)d.setDate(d.getDate()+7);return{c,d}}).sort((a,b)=>a.d-b.d)[0];
}
function nextOf(b){
  if(!b.cls?.length)return b.next&&[...b.next,b.next[1].split(',')[0]];const l=nextAt(b);
  return[WEEK[l.c.d]+' '+clock(l.c.t),l.c.w||'',b.name+', '+l.d.toLocaleDateString([],{day:'numeric',month:'long'})];
}

/* ---- home ---- */
const DOTS='<path d="M5 12v.01M12 12v.01M19 12v.01" stroke-width="3.4"/>';
// The biggest lettering that keeps the longest word of a name on its cover.
const fitName=n=>Math.max(5,Math.min(13.2,92/Math.max(...n.split(/\s+/).map(w=>w.length)))).toFixed(1);
function home(){
  $('covers').innerHTML=st.books.map((b,i)=>{const n=st.pages.filter(p=>p.nb===b.id).length;return`<div class="cover" data-i="${i}"><article class="bk" style="--on:${b.on};--cg:${b.g};--a:${b.a};--ona:${b.ona};--fz:${fitName(b.name)}cqw"><div class="art"><img src="${esc(srcOf(b.art))}" alt="" draggable="false"><i></i></div><button class="ring more" aria-label="Change or delete ${esc(b.name)}">${icon(DOTS)}</button><div class="nm"><h2>${esc(b.name)}</h2><p>${n||'No'} ${n===1?'note':'notes'}${n?'':' yet'}${nextOf(b)?', next class '+nextOf(b)[0].split(' ')[0]:''}</p></div><button class="open" aria-label="Open ${esc(b.name)}">${icon('<path d="M7 17 17 7M8.500 7H17v8.500"/>'.replaceAll('.500','.5'))}</button></article></div>`}).join('');
  $('picks').innerHTML=st.books.map((b,i)=>`<button role="tab" aria-label="${esc(b.name)}" aria-selected="${i===book}" data-i="${i}"><img src="${esc(srcOf(b.art))}" alt=""></button>`).join('')+`<button class="add" aria-label="New notebook">${icon('<path d="M12 5v14M5 12h14"/>')}</button>`;
  $('recent').innerHTML='<h2>Pick up where you left off</h2><div></div>';if($('recent').clientWidth)thumbs($('recent').lastChild,[...st.pages].sort((a,c)=>(c.edited||c.made||0)-(a.edited||a.made||0)||a.at-c.at).slice(0,12));
  soon();$('covers').scrollLeft=book*$('covers').clientWidth;slide();
}
function soon(){
  const p=st.pages.filter(p=>p.due).sort((a,b)=>a.due-b.due)[0],b=$('soon');b.hidden=!p;if(!p)return;
  b.innerHTML=icon('<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.5h4"/>')+`<span>${esc(p.title)}, ${p.due<Date.now()?'since ':''}${esc(when(p.due))}</span>`;b.onclick=()=>edit(p.id);
}
function slide(){
  const c=$('covers'),w=c.clientWidth;if(!w)return;const at=c.scrollLeft/w;
  const i=Math.max(0,Math.min(st.books.length-1,Math.round(at)));
  if(i!==book||!opened){opened=true;book=i;paint(st.books[i]);[...$('picks').children].forEach((e,j)=>e.role==='tab'&&e.setAttribute('aria-selected',j===i))}
}
const to=i=>$('covers').scrollTo({left:i*$('covers').clientWidth,behavior:still?'auto':'smooth'});
$('covers').addEventListener('scroll',slide,{passive:true});
$('covers').addEventListener('keydown',e=>{if(e.key==='ArrowRight')to(book+1);if(e.key==='ArrowLeft')to(book-1);if(e.key==='Enter')notebook(book)});
$('covers').addEventListener('pointermove',e=>{if(still)return;const r=$('covers').getBoundingClientRect(),im=$('covers').children[book]?.querySelector('img');im?.style.setProperty('--tx',((e.clientX-r.left)/r.width-.5)*-16+'px');im?.style.setProperty('--ty',((e.clientY-r.top)/r.height-.5)*-14+'px')});
// A mouse can drag the covers too. Touch uses the browser's own scrolling.
let md=null;$('covers').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')md={x:e.clientX,l:$('covers').scrollLeft,go:0}});
addEventListener('pointermove',e=>{if(!md)return;const dx=e.clientX-md.x;if(Math.abs(dx)>6)md.go=1;if(md.go){$('covers').style.scrollSnapType='none';$('covers').scrollLeft=md.l-dx}});
addEventListener('pointerup',e=>{if(!md)return;const d=md,c=$('covers');md=null;if(d.go){const dx=e.clientX-d.x,b=Math.round(d.l/c.clientWidth)+(dx<-50?1:dx>50?-1:0);to(Math.max(0,Math.min(st.books.length-1,b)));setTimeout(()=>c.style.scrollSnapType='',450);c.dataset.drag=1;setTimeout(()=>delete c.dataset.drag,50)}});
$('recent').onclick=e=>{const t=e.target.closest('.thumb');if(t)edit(t.dataset.id,t.querySelector('.clip'))};
$('covers').onclick=e=>{const c=e.target.closest('.cover');if($('covers').dataset.drag||!c)return;e.target.closest('.more')?bookMenu(st.books[c.dataset.i]):notebook(+c.dataset.i)};
$('picks').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='add')return newBook();+b.dataset.i===book?notebook(book):to(+b.dataset.i)};
new ResizeObserver(()=>{if(app.dataset.screen==='home')home()}).observe($('stage'));

/* ---- notebook ---- */
const startNotes=b=>{const p=blank(b.id,'cornell',nextOf(b)?.[2]||'');edit(p.id);settled(()=>write0(EDGE+20))};
function notebook(i){
  book=i;const b=st.books[i];paint(b);$('heroImg').src=srcOf(b.art);$('nbName').textContent=b.name;$('nbName').style.setProperty('--fz',fitName(b.name)+'cqw');
  for(const [k,v] of [['--cg',b.g],['--on',b.on]])$('hero').style.setProperty(k,v);
  const nx=nextOf(b);$('next').hidden=!nx;if(nx){$('next').innerHTML=`<button id="rem1" aria-label="Class reminder">Next class<b>${esc(nx[0])}</b>${esc(nx[1])}${b.cls?.length?`<span>${icon(BELL)}${earlyText(b)}</span>`:''}</button><button id="start">Start notes</button>`;
    $('start').onclick=()=>startNotes(b);$('rem1').onclick=()=>classSheet(b)}
  grid();$('notebook').scrollTop=0;$('heroImg').style.setProperty('--hy','0px');go('notebook');
}
// A cover colour that is readable as writing on white paper.
const shade=b=>dim(b.g)<.42?b.g:dim(b.a)<.42?b.a:INK;
function grid(){
  const b=st.books[book],l=st.pages.filter(p=>p.nb===b.id).sort((a,c)=>(c.made||0)-(a.made||0)||a.at-c.at);thumbs($('pages'),l);
  $('pages').insertAdjacentHTML('beforeend',l.length?!window.store&&BOOKS.some(x=>x.id===b.id)?'<p style="grid-column:1/-1;margin:14px 6px 0;font-size:14px;color:var(--soft)">These sample notes and class times are made up for the preview.</p>':'':'<p style="grid-column:1/-1;margin:20px 6px;color:var(--soft)">Nothing here yet. Start your first note.</p>');
}
$('pages').onclick=e=>{const t=e.target.closest('.thumb');if(t)edit(t.dataset.id,t.querySelector('.clip'))};
$('notebook').addEventListener('scroll',()=>{if(!still)$('heroImg').style.setProperty('--hy',-$('notebook').scrollTop*.12+'px')},{passive:true});
$('nbBack').onclick=()=>{home();go('home')};
const PAPERS=[['blank','Blank'],['lined','Lined'],['graph','Graph'],['dots','Dots'],['cornell','Cornell']];
function blank(nb,paper,title=''){const p={id:uid(),nb,title,paper,made:Date.now(),items:[],ink:[]},y=bookOf(nb).style;if(y)Object.assign(p,{tint:y.tint,photo:y.photo,veil:y.veil,gap:y.gap});st.pages.push(p);keep();return p}
$('newPage').onclick=()=>{
  const s=sheet(`<h2>New note</h2><button class="wideB" id="talk" style="margin:0 0 16px;display:flex;align-items:center;justify-content:center;gap:10px;background:var(--a);color:var(--ona)">${$('speak').innerHTML}Start by speaking</button><div class="papers">${PAPERS.map(([p,n])=>`<button data-p="${p}"><span class="page" data-paper="${p}" style="display:block"></span>${n}</button>`).join('')}</div>`);
  const make=(paper,t)=>{s.onclick=null;shut();edit(blank(st.books[book].id,paper).id);if(t){setTool('voice');talk()}else settled(()=>write0(EDGE+20))};
  s.onclick=e=>{const b=e.target.closest('[data-p]');if(b)make(b.dataset.p);else if(e.target.closest('#talk'))make('blank',true)};
};

/* ---- pictures from this device ---- */
let taken=null;const pick=f=>{taken=f;$('file').click()};
for(const id of['file','snap'])$(id).onchange=()=>{const f=$(id).files[0];$(id).value='';if(f)keepPhoto(f).then(p=>p&&taken?.(p))};
// Sharp enough to read small print in a photo after zooming in.
function savePhoto(im,w,h){const k=Math.min(1,2400/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const id='a'+uid();st.assets[id]=c.toDataURL('image/jpeg',.9);keep();return{id,w:c.width,h:c.height}}
async function keepPhoto(f){
  if(!f?.type.startsWith('image/')){toast('That file is not a picture');return}
  try{const im=await createImageBitmap(f),p=savePhoto(im,im.width,im.height);im.close?.();return p}catch{toast('That picture could not be opened')}
}

/* ---- speaking ---- */
// Whoever is listening gets the words: the quick note, or a page.
let ear=null,sink=null,lastPart='';
// The languages to speak in. Each is written in its own letters. "Any language" lets the phone tell them apart.
const TONGUES=[['','Any language'],['en-IN','English'],['hi-IN','हिन्दी'],['bn-IN','বাংলা'],['mr-IN','मराठी'],['gu-IN','ગુજરાતી'],['pa-Guru-IN','ਪੰਜਾਬੀ'],['ta-IN','தமிழ்'],['te-IN','తెలుగు'],['kn-IN','ಕನ್ನಡ'],['ml-IN','മലയാളം'],['ur-IN','اردو']];
const tongueHtml=()=>window.Phone?.listen?`<select class="chip lang" aria-label="Language you speak">${TONGUES.map(([k,n])=>`<option value="${k}" ${k===(st.look.tongue||'')?'selected':''}>${n}</option>`).join('')}</select>`:'';
function setTongue(k){
  st.look.tongue=k;keep();for(const s of document.querySelectorAll('.lang'))s.value=k;
  // Words that are still being heard are kept, and listening goes on in the new language.
  if(sink){if(lastPart){sink.put(asked(lastPart),1);lastPart=''}ear.start().catch(()=>{})}
}
document.addEventListener('change',e=>{if(e.target.matches?.('.lang'))setTongue(e.target.value)});
/* Phones that cannot tell languages apart write Hindi and Bengali in English letters. These are words that give it away. */
const GIVES={'hi-IN':'hai hain hoon tha thi mujhe mera meri mere tum aap hum kya kyun kyon kaise kahan kaun nahi nahin aur lekin kyunki karna karo kar raha rahi rahe hota hoti hote wala wali yeh woh usne isko usko abhi bahut accha acha theek kal aaj chahiye kuch sab matlab phir gaya gayi jaise jab tab ka ke ki ko se mein',
 'bn-IN':'ami amar amake tumi tomar tomake apni apnar amra tara eta ota keno kothay kokhon kemon kibhabe bhalo khub ache achhe achi nei korbo korchi korte kore hobe hoy hoyeche jabo jacchi ekta ekhon tokhon kichu kintu ebong ar na ki er'};
const WEAK=new Set('ka ke ki ko se mein kar tab ar na er sab hum tum kal tara'.split(' '));
function tongueOf(t){
  const w=t.toLowerCase().match(/[a-z]+/g)||[];if(/[^\u0000-\u024f\u2000-\u206f]/.test(t))return'';let best='',top=0;
  for(const k in GIVES){const l=new Set(GIVES[k].split(' ')),hit=w.filter(x=>l.has(x)),sure=new Set(hit.filter(x=>!WEAK.has(x))).size;if(sure>=2&&hit.length>=w.length*.35&&sure>top){top=sure;best=k}}return best;
}
function hearTongue(t){
  if(st.look.tongue||!window.Phone?.listen)return;const k=tongueOf(t);if(!k)return;setTongue(k);toast('Now writing in '+TONGUES.find(x=>x[0]===k)[1],'Undo',()=>setTongue('en-IN'));
}
/* A spoken question gets its question mark when the phone leaves it out. */
const AUX="(?:is|are|was|were|am|do|does|did|can|could|will|would|should|shall|may|might|must|has|have|had|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|hasn't|haven't)",WHO='(?:i|you|he|she|it|we|they|this|that|these|those|there|anyone|anybody|someone|somebody|everyone|everybody)',OWN='(?:the|a|an|my|your|his|her|our|their|its|any|all|some)';
const ASKS=new RegExp(`^(?:${[`what(?:'s| ${AUX}\\b| about\\b| if\\b| kind\\b| type\\b| time\\b| happens\\b| happened\\b| \\w+ ${AUX}\\b)`,`(?:who|whose|whom)(?:'s)?\\b`,`why\\b`,`(?:when|where|how)(?:'s| ${AUX}\\b)`,`how (?:many|much|long|far|old|often|big|come|about|\\w+ ${AUX})\\b`,`which (?:one|of|${AUX}|\\w+ ${AUX})\\b`,`(?:is|are|was|were|isn't|aren't|wasn't|weren't) (?:${WHO}|${OWN})\\b`,`(?:do|does|did|can|could|will|would|should|shall|may|has|have|am|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|hasn't|haven't) ${WHO}\\b`,`(?:does|did|can|could|will|would|should|has) ${OWN}\\b`].join('|')})|\\b(?:isn't|aren't|don't|doesn't|didn't|won't|can't) (?:it|you|they|he|she|we|i)$`,'i');
const ASKS2=/(?:^|[\s,])(?:क्या|क्यों|क्यूँ|क्यूं|कैसे|कैसा|कैसी|कब|कहाँ|कहां|कौन|कौनसा|कौनसी|कितना|कितने|कितनी|किसने|किसका|किसकी|किसके|किसको|किसे|কেন|কী|কি|কোথায়|কোথায়|কখন|কবে|কে|কিভাবে|কীভাবে|কেমন|কত|কতটা|কয়টা|কোনটা|काय|कसे|कसा|कशी|कुठे|कधी|का|kya|kyun|kyu|kyon|kaise|kab|kahan|kaun|kitna|kitne|kitni|keno|kothay|kokhon|kibhabe)(?=$|[\s,])/i,ONLYMR=/(?:^|\s)(?:काय|कसे|कसा|कशी|कुठे|कधी|का)$/;
function asked(t){
  const s=t.trim(),end=s.match(/[.!?।؟]+$/)?.[0]||'';if(!s||/[!?؟]/.test(end))return t;const body=s.slice(0,s.length-end.length).trim(),last=body.split(/[.!?।]\s+/).at(-1).replace(/\u2019/g,"'").replace(/^(?:(?:and|but|so|ok|okay|hey|then|also|well|please|now|hello|hi|sir|madam|ma'am)[ ,]+)+/i,'');
  // Marathi "का" asks only at the end. In Hindi it means "of".
  const m=last.match(ASKS2),yes=ASKS.test(last)||m&&(!/काय|कसे|कसा|कशी|कुठे|कधी|का$/.test(m[0])||ONLYMR.test(last)&&(st.look.tongue==='mr-IN'||!/का$/.test(last)));
  return yes?body+'?':t;
}
const hush=()=>{if(sink){const s=sink;sink=null;try{ear?.stop?.()?.catch?.(()=>{})}catch{}s.end?.()}};
function listen(s){if(!ear)return false;hush();sink=s;ear.start().catch(()=>{if(sink===s){sink=null;s.end?.('The microphone did not start. You can use the one on your keyboard.')}});return true}
(async()=>{const d=await window.claude?.use?.('dictation').catch(()=>null);if(!d)return;ear=d;d.onPartial(({text})=>{lastPart=text;sink?.put(text)});d.onFinal(({text})=>{if(!sink)return;lastPart='';sink.put(asked(text),1);hearTongue(text)});d.onState(({state})=>{if(state==='idle'&&sink){const s=sink;sink=null;s.end?.()}})})();

/* ---- quick capture ---- */
// What is left of "Remind me to call Mum at 5" once the asking and the time are taken out.
function bare(v,marks){
  let t=v;[...marks].reverse().forEach(([a,b])=>t=t.slice(0,a)+t.slice(b));
  t=t.replace(/[ \t]{2,}/g,' ').replace(/^[\s,.;:]+|[\s,.;:]+$/g,'');if(marks.length)t=t.replace(/^(?:to|that|about)\s+(?=\S)/i,'');t=t.trim()||v.trim();return t[0].toUpperCase()+t.slice(1);
}
// A short note made from the front screen, in the notebook that is showing.
function noteOf(t,due){
  const b=st.books[book],p=blank(b.id,'blank',t.split('\n')[0].slice(0,60));if(due)p.due=due;
  p.items=[T(22,26,336,t.length<40?40:t.length<120?28:20,t.length<40?'wide':'calibri',t,shade(b))];p.auto=1;keep();return p;
}
// Makes the microphone button write into a field.
function micTo(q,look){
  $('mic').onclick=()=>{if(sink)return hush();let had=q.value;
    if(!listen({put(t,end){q.value=(had&&!/\s$/.test(had)?had+' ':had)+t;if(end)had=q.value;look()},end(m){$('mic')?.classList.remove('on');if(m&&$('heard'))$('heard').textContent=m}})){q.focus({preventScroll:true});$('heard').textContent='To speak, tap the microphone on your keyboard.';return}
    $('mic').classList.add('on')};
}
function capture(speak){
  const s=sheet(`<label><textarea id="quick" rows="3" placeholder="Call the dentist, remind me Thursday at 5" aria-label="Your note"></textarea></label><p id="heard"></p><div class="qrow"><button class="ring" id="mic" aria-label="Speak">${$('speak').innerHTML}</button>${tongueHtml()}<button class="pill" id="saveQ" disabled>Save it</button></div>`);
  const q=$('quick');let r=null;
  const look=()=>{r=parseWhen(q.value);$('heard').textContent=r.asked&&r.due?'We remind you '+when(r.due):'';$('saveQ').disabled=!q.value.trim()};q.oninput=look;
  $('saveQ').onclick=()=>{hush();const v=q.value.trim(),b=st.books[book],p=noteOf(r?.asked?bare(q.value,r.marks):v,r?.asked?r.due:0);shut();home();toast(p.due?'Saved. We remind you '+when(p.due):'Saved in '+b.name)};
  micTo(q,look);
  if(speak)$('mic').click();else q.focus({preventScroll:true});
}
$('write').onclick=()=>capture();$('speak').onclick=()=>capture(true);$('remind').onclick=()=>remindSheet();
$('draw').onclick=()=>{edit(blank(st.books[book].id,'blank').id);setTool('pen')};

/* ---- search ---- */
$('toSearch').onclick=()=>{
  const s=sheet('<h2>Find anything</h2><input id="q" type="search" placeholder="Words you remember" aria-label="Search"><div id="hits"></div>'),all=()=>st.pages.map(p=>({p,edited:p.made||0,text:[p.title,...p.items.map(i=>i.text||i.rows?.flat().join(' ')||'')].join(' ')}));
  const show=()=>{const v=$('q').value,r=v.trim()?search(all(),v).map(x=>x.n):all().slice(0,5);$('hits').innerHTML=r.map(({p,text})=>`<button class="hit" data-id="${p.id}"><img src="${esc(srcOf(bookOf(p.nb).art))}" alt=""><span><b>${esc(p.title||'Untitled')}</b><small>${esc(bookOf(p.nb).name)}. ${esc(text.slice(p.title.length).trim())}</small></span></button>`).join('')||'<p style="margin-top:18px">Nothing matches. Try one different word.</p>'};
  $('q').oninput=show;show();$('q').focus({preventScroll:true});$('hits').onclick=e=>{const b=e.target.closest('.hit');if(b){shut();edit(b.dataset.id)}};
};

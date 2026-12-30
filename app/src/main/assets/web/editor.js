/* The page you write on. The paper fills the screen and grows as you write. */
const TOOLS=[['move','Move','<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>'],['text','Type','<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'],['pen','Draw','<path d="M4 20c1-4 2-6 4-8l8-8 4 4-8 8c-2 2-4 3-8 4z"/>'],['voice','Voice','<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],['photo','Photo','<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m4 16 5-5 4 4 2-2 5 4M15.5 9v.01"/>'],['sticker','Sticker','<path d="M20 12.5V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5.5zM12.5 20c0-5 2.5-7.5 7.5-7.5"/>']];
const COLORS=[INK,BLUE,RED,GREEN,PINK],GLOW=['#ffe04a','#ff9ec7','#a9f0cc','#9fc4ff','#ffc48a'];
const FACES=[['hand','Handwritten'],['print','Clean'],['calibri','Calibri look'],['times','Times New Roman look'],['din','Bahnschrift look'],['wide','Headline'],['book','Bookish'],['brush','Brush'],['type','Typewriter']];
const PEN={pen:'<path d="M4 20c1-4 2-6 4-8l8-8 4 4-8 8c-2 2-4 3-8 4zM13.5 6.5l4 4"/>',mk:'<path d="M9 14 17 4l4 3-8 10zM9 14l4 3-2 2H7zM3 21h10"/>',fix:'<path d="M4 20 20 4M4 20v-6M4 20h6"/>',rub:'<path d="m8 19-4-4a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-7 7zM9 8l7 7M8 19h12"/>'};
let pen={c:BLUE,w:4,m:0,rub:0,mc:GLOW[0]},face='calibri',size=20,past=[],ahead=[],before='',sel=-1,scale=1,zoom=1,PW=380,PH=1100;
const desk=$('desk'),wrap=$('sheetWrap'),snap=()=>JSON.stringify([page.items,page.ink,page.sh,page.sumY,page.n,page.eg]);
const hist=()=>{$('undo').disabled=!past.length;$('redo').disabled=!ahead.length};
const did=()=>{keepAll(page);past.push(before);if(past.length>80)past.shift();ahead=[];before=snap();page.edited=Date.now();roomForSum(page,ht);fit();keep();hist();actions()};
const jump=(a,b)=>{if(!a.length)return;b.push(snap());[page.items,page.ink,page.sh,page.sumY,page.n,page.eg]=JSON.parse(a.pop());if(!page.eg)delete page.eg;if(!page.n)delete page.n;if(!page.sh)delete page.sh;if(!page.sumY)delete page.sumY;before=snap();sel=-1;page.edited=Date.now();draw();hist();keep()};
$('undo').onclick=()=>jump(past,ahead);$('redo').onclick=()=>jump(ahead,past);
const blur=()=>document.activeElement?.blur?.();

function edit(id,from){
  blur();
  const p=st.pages.find(p=>p.id===id);if(!p)return;page=p;const b=bookOf(p.nb);book=st.books.indexOf(b);paint(b);
  past=[];ahead=[];sel=-1;zoom=1;$('title').value=p.auto?'':p.title;quiz=null;app.classList.remove('bare');
  repage(p);clearUp(p);setTool(p.items.length||p.ink.length?'move':'text');draw();before=snap();hist();desk.scrollTop=desk.scrollLeft=0;go('editor',from);
}
$('edBack').onclick=()=>{blur();stopVoice();quiet();const p=page;if(!p.items.length&&!p.ink.length&&!p.title&&!p.photo)st.pages=st.pages.filter(x=>x!==p);keep();notebook(st.books.indexOf(bookOf(p.nb)))};
$('title').oninput=()=>{const v=$('title').value.replace(/\s*\n\s*/g,' ');if(v!==$('title').value)$('title').value=v;page.title=v;delete page.auto;if(!v.trim()){page.title='';autoName(page)}page.edited=Date.now();keep();fit()};
// Enter goes from the title to the note.
$('title').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();write0(EDGE+20)}};
$('full').onclick=()=>{blur();const b=app.classList.toggle('bare');$('full').setAttribute('aria-label',b?'Show the buttons':'Hide the buttons')};

/* Size of the paper on this screen */
const WIDE=500;
let sheetN=1;
function fit(){
  const dw=desk.clientWidth||innerWidth,dh=desk.clientHeight||innerHeight,r=reach(page);
  // On a wide screen the paper keeps one width, so what is written there is still easy to read on a phone.
  const wide=dw>=700,W=wide?Math.max(r.r,WIDE):r.r,base=wide?Math.max(1,Math.min(1.5,(dw-48)/W)):dw/W;scale=base*zoom;
  PW=wide?W:Math.max(W,dw/scale);desk.classList.toggle('wide',wide);desk.style.setProperty('--pw',PW*scale+'px');const{all,gap}=sheetOf(page),used=sheetsIn(page,i=>elOf(i)&&page.items.length===wrap.querySelectorAll('.it[data-k]').length?ht(i):textH(i,page));sheetN=Math.max(page.n||1,used);
  PH=Math.max((dh-wrap.offsetTop-150)/scale,sheetN*all-gap+84);
  wrap.style.width=PW*scale+'px';wrap.style.height=PH*scale+'px';
  const pg=wrap.firstElementChild;if(pg){pg.style.width=PW+'px';pg.style.height=PH+'px';pg.style.transform=`scale(${scale})`;pg.querySelector('.ink').setAttribute('viewBox',`0 0 ${PW} ${PH}`);const G=pg.querySelector('.gaps'),h=gapsHtml(page,sheetN,PH+200,1);if(G.dataset.h!==h){G.dataset.h=h;G.innerHTML=h}}
  $('zoomTo').textContent=Math.round(zoom*100)+'%';$('zoom').classList.toggle('on',Math.abs(zoom-1)>.02);
}
// Another sheet at the end, or one sheet less.
wrap.addEventListener('click',e=>{const b=e.target.closest('.addP button,.cutS');if(!b)return;e.stopPropagation();if(b.dataset.del)return dropSheets([+b.dataset.del]);blur();page.n=sheetN+1;did();desk.scrollTo({top:wrap.offsetTop+(sheetN-1)*sheetOf(page).all*scale-20,behavior:still?'auto':'smooth'})});
function zoomAt(z,cx,cy){
  const r=desk.getBoundingClientRect(),q=pt({clientX:cx,clientY:cy});zoom=Math.max(1,Math.min(5,z));if(zoom<1.04)zoom=1;fit();
  const w=wrap.getBoundingClientRect();desk.scrollLeft+=w.left+q[0]*scale-cx;desk.scrollTop+=w.top+q[1]*scale-cy;
}
$('zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z;if(z===undefined)return;const r=desk.getBoundingClientRect();zoomAt(+z?zoom*(z>0?1.25:.8):1,r.left+r.width/2,r.top+r.height/2)};
desk.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY/300),e.clientX,e.clientY)}},{passive:false});

function draw(own){
  repage(page);fit();wrap.innerHTML=pageHtml(page,PW,PH,scale);$('editor').style.cssText=vars(page);$('deskBg').innerHTML=backHtml(page);
  const d=$('due');d.hidden=!page.due;if(page.due){const b=page.due<Date.now();d.textContent=b?'Reminder from '+when(page.due)+'. Tap when it is done':'We remind you '+when(page.due);d.onclick=()=>b?bring(page,0):dueSheet(page)}
  judge(page,wrap);layTabs();layAll();if(spread(page,wrap,own)&&!own){before=snap();keep()}fit();
  quizDraw();box();options();
}
// Bold and slanted letters can arrive late and be wider than the ones they replace.
document.fonts.addEventListener?.('loadingdone',()=>{if(page&&app.dataset.screen==='editor'&&!act&&page.items.length)spread(page,wrap,typing()?.i,!!typing())&&keep()});
new ResizeObserver(()=>{if(page&&app.dataset.screen==='editor'){fit();box()}}).observe(desk);
$('tools').innerHTML='<i></i>'+TOOLS.map(([k,n,d])=>`<button data-t="${k}">${icon(d)}${n}</button>`).join('');
function setTool(t){
  if(tool==='voice'&&t!=='voice')stopVoice();inkRest();tool=t;if(t!=='move')sel=-1;desk.classList.toggle('inkmode',t==='pen');
  $('tools').style.setProperty('--at',TOOLS.findIndex(x=>x[0]===t));for(const b of $('tools').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.t===t);
  if(page){if(quiz&&t!=='move')quiz=null,quizDraw();box();options()}
}
$('tools').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;blur();if(t==='photo')return photo();if(t==='sticker')return tray();setTool(t)};
const dot=(c,on)=>`<button class="ink-c" style="--c:${c}" data-c="${c}" aria-label="Colour ${c}" aria-pressed="${!!on}"></button>`;
const anyDot=c=>`<label class="ink-c any" aria-label="Any colour"><input type="color" value="${c}"></label>`;
let shown='';const straight=()=>pen.st??squared(page);
function options(){
  const o=$('opts'),dk=isDark(page);let h='';
  if(tool==='pen'){const c=pen.m?pen.mc:pen.c;h=Object.entries(PEN).filter(([k])=>k!=='fix').map(([k,d])=>`<button class="sq" data-p="${k}" aria-label="${{pen:'Pen',mk:'Highlighter',rub:'Eraser'}[k]}" aria-pressed="${k===(pen.rub?'rub':pen.m?'mk':'pen')}">${icon(d)}</button>`).join('')+(pen.rub?'<span style="padding:0 14px 0 8px;font-weight:650;font-size:15px">Rub out a line</span>':(pen.m?GLOW:COLORS).map(x=>dot(x,x===c).replace('--c:'+x,'--c:'+col(x,dk))).join('')+anyDot(c)+(pen.m?'':`<button class="sq" data-wrap="1" aria-label="Writing moves around drawings" aria-pressed="${!st.look.inkOver}">${icon(SEL.wrap[1])}</button><button class="sq" data-fix="1" aria-label="Straighten shapes" aria-pressed="${!!straight()}">${icon(PEN.fix)}</button><button class="sq sz" data-w="1" style="--s:${pen.w*2.4+2}px" aria-label="Change thickness"></button>`))}
  else if(tool==='text')h=celling()?tabBar(celling().i):textBar(dk);
  else if(tool==='voice')h=rec?`<div class="wave" id="wave">${'<b></b>'.repeat(18)}</div><span id="recT" style="font-weight:700;min-width:44px">0:00</span><button class="chip" data-v="stop" aria-pressed="true">Stop and keep</button>`:sink?`<span style="padding:0 6px 0 14px;font-weight:650">Listening</span>${tongueHtml()}<button class="chip" data-v="stop" aria-pressed="true">Done</button>`:`<button class="chip" data-v="talk" aria-pressed="true">Speak to write</button>${tongueHtml()}<button class="chip" data-v="rec">Record sound</button>`;
  $('bar').classList.toggle('adds2',tool==='text'&&sel<0);actions();o.hidden=sel>=0||!h;if(h!==shown||o.hidden){o.innerHTML=h;shown=h}
  stripDraw(dk);
}
const typing=()=>{const a=document.activeElement;if(!a?.isContentEditable)return null;const el=a.closest('.it');return el.classList.contains('tab')?null:{el,i:page.items[+el.dataset.k]}};
// Touching the bar must never lose the words you selected.
for(const k of['opts','strip'])$(k).addEventListener('mousedown',e=>{if(tool==='text'&&(typing()||celling())&&e.target.type!=='color')e.preventDefault()});
$('opts').onpointerdown=$('strip').onpointerdown=e=>{if(tool!=='text')return;const l=typing();if(e.target.closest('button'))e.preventDefault();else if(e.target.type==='color')heldSel=l&&{i:l.i,r:selIn(l.el.querySelector('.tx'),l.i),t:Date.now()}};
const setColour=c=>{const l=typing();if(pen.m&&tool==='pen')pen.mc=c;else if(!l||!l.i.text||whole)pen.c=c;
  if(l)reach1({c},(i,a,b)=>colourIn(i,a,b,c));else if(tool==='text'&&heldSel&&page.items.includes(heldSel.i)){colourIn(heldSel.i,...heldSel.r,c);did();draw()}options()};
for(const k of['opts','strip'])$(k).addEventListener('change',e=>{if(e.target.type==='color')setColour(e.target.value)});
$('opts').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.tb)return tabTap(d.tb);if(tool==='text')return textTap(d);
  if(d.p){pen.m=d.p==='mk'?1:0;pen.rub=d.p==='rub'?1:0}if(d.c)return setColour(d.c);if(d.w)pen.w={2:4,4:7,7:12,12:2}[pen.w]||4;
  if(d.wrap){st.look.inkOver=!st.look.inkOver;keep();toast(st.look.inkOver?'New drawings lie on top of the writing':'Writing moves around new drawings')}
  if(d.fix){pen.st=!straight();toast(pen.st?squared(page)?'Lines and shapes snap to the squares':'Lines and shapes come out straight':'Your lines stay as you draw them')}
  if(d.v==='talk')talk();if(d.v==='rec')record();if(d.v==='stop')stopVoice();
  options()};

/* ---- the writing bar ----
   Everything works on the words you have selected. With only a caret, B, I and U change the word it is in or what
   you type next, and size and lettering change the whole piece. */
const SIZES=[10,12,14,16,18,20,22,24,28,32,36,42,48,56,64,72,96,120],INI='<path d="M4 5h16M11 12h9M11 19h9M4 10l3 3-3 3"/>',OUTI='<path d="M4 5h16M11 12h9M11 19h9M7 10l-3 3 3 3"/>',LISTI='<path d="M10 6h10M10 12h10M10 18h10M5 6v.01M5 12v.01M5 18v.01"/>',ALLI='<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 12h8M8 9h8M8 15h5"/>';
let strip='',whole=false,next={},listNext='',heldSel=null,pend=null,steps=null;
const nowMarks=()=>{const l=typing();if(!l)return{...next,s:face==='wide'?Math.max(size,34):size,c:pen.c,l:listNext};const el=l.el.querySelector('.tx'),i=l.i,[a,b]=selIn(el,i),m=pend&&pend.n===a&&a===b?pend.a:a===b?i.text?markAt(i,Math.max(0,a-1)):{}:marksIn(i,a,b),line=linesOf(i.text).findLast(o=>o.at<=a);return{...m,s:Math.round(i.s*(m.k||1)),c:m.c||i.c,l:listOf(line.s)?.k||'',lv:listOf(line.s)?.lv||0,on:1}};
function textBar(dk){const m=nowMarks(),o=k=>`aria-expanded="${strip===k}"`;
  return`<button class="chip it text ${face}" style="position:static;font-size:17px;line-height:1;white-space:nowrap" data-o="face" ${o('face')} aria-label="Lettering">Aa</button><button class="sq num" data-o="size" ${o('size')} aria-label="Size, now ${m.s}">${m.s}</button><button class="sq" data-o="list" ${o('list')} aria-label="Lists and bullets">${m.l?`<span class="lb">${esc(bullet(m.l,1).trim())}</span>`:icon(LISTI)}</button>${m.l&&m.on?`<button class="sq" data-in="1" aria-label="Put this point under the one above">${icon(INI)}</button><button class="sq" data-in="-1" aria-label="Move this point out" ${m.lv?'':'disabled'}>${icon(OUTI)}</button>`:''}`+[['b','Bold'],['i','Italic'],['u','Underline']].map(([k,n])=>`<button class="sq m-${k}" data-m="${k}" aria-label="${n}" aria-pressed="${!!m[k]}">${n[0]}</button>`).join('')+`<button class="ink-c" style="--c:${col(m.c,dk)}" data-o="colour" ${o('colour')} aria-label="Colour"></button>${m.on?`<button class="sq" data-all="1" aria-label="Select all of this writing">${icon(ALLI)}</button>`:''}`}
let stripShown='';
function stripDraw(dk){
  const s=$('strip');if(tool!=='text'||sel>=0||celling())strip='';const m=strip&&nowMarks();let h='';
  if(strip==='face')h=FACES.map(([k,n])=>`<button class="chip it text ${k}" data-f="${k}" aria-pressed="${k===face}">${n}</button>`).join('');
  if(strip==='size')h=whoHtml()+`<button class="sq" data-by="-1" aria-label="One smaller">−</button><button class="sq" data-by="1" aria-label="One bigger">+</button>`+[...new Set([...SIZES,m.s])].sort((a,b)=>a-b).map(n=>`<button class="sq num" data-s="${n}" aria-pressed="${n===m.s}">${n}</button>`).join('');
  if(strip==='list')h=(m.on?`<button class="chip lk" data-in="1" aria-label="Point under"><b>${icon(INI)}</b><small>Point under</small></button>`+(m.lv?`<button class="chip lk" data-in="-1" aria-label="Back out"><b>${icon(OUTI)}</b><small>Back out</small></button>`:''):'')+LISTS.map(([k,n,t])=>`<button class="chip lk" data-l="${k}" aria-pressed="${k===m.l}" aria-label="${n}"><b>${t||k}</b><small>${n}</small></button>`).join('');
  if(strip==='colour')h=whoHtml()+COLORS.map(x=>dot(x,x===m.c).replace('--c:'+x,'--c:'+col(x,dk))).join('')+GLOW.slice(3).map(x=>dot(x,x===m.c)).join('')+anyDot(m.c);
  s.hidden=!h;if(h!==stripShown){const x=s.dataset.k===strip?s.scrollLeft:0;s.innerHTML=h;s.scrollLeft=x;if(s.dataset.k!==strip&&h){const on=s.querySelector('[aria-pressed=true]');if(on)s.scrollLeft=on.offsetLeft-s.clientWidth/2+on.offsetWidth/2}s.dataset.k=strip;stripShown=h}
}
$('strip').onclick=e=>{const d=e.target.closest('button')?.dataset;if(d)textTap(d)};
const colourIn=(i,a,b,c)=>{if(a===b||a===0&&b===i.text.length){i.c=c;styleRange(i,0,i.text.length,({c,...m})=>m)}else styleRange(i,a,b,m=>({...m,c}))};
const sizeIn=(i,a,b,s)=>{if(a===b||a===0&&b===i.text.length){i.s=s;styleRange(i,0,i.text.length,({k,...m})=>m)}else styleRange(i,a,b,m=>({...m,k:s/i.s}))};
// Shows the piece again after a change, with the same words selected.
function repaint(i,el,a,b,at){pend=at||null;const tx=el.querySelector('.tx');el.style.color=col(i.c,isDark(page));el.style.fontSize=i.s+'px';tx.innerHTML=shownHtml(i,page,isDark(page),at);setSel(tx,a,b,at);lay(i,el);spread(page,wrap,i,true);keep();options()}
function restyle(f){const l=typing();if(!l)return;const{i,el}=l,[a,b]=selIn(el.querySelector('.tx'),i),c=f(i,a,b)||[a,b];repaint(i,el,...c);step(i,...c)}
// The word the caret is in or beside.
const WORDY=/[\p{L}\p{N}\p{M}'’]/u;
function wordAt(t,n){let x=n,y=n;while(x&&WORDY.test(t[x-1]))x--;while(y<t.length&&WORDY.test(t[y]))y++;return x<y?[x,y]:null}
// A colour or size goes to the words you selected, or the word you are at, or what you type next.
// The button beside the colours switches to the whole piece.
function reach1(style,f){
  const{i,el}=typing(),[a,b]=selIn(el.querySelector('.tx'),i),t=i.text,r=!t||whole?[0,t.length]:a!==b?[a,b]:wordAt(t,a);
  if(!r)return repaint(i,el,a,a,{n:a,a:tidyMark({...(pend&&pend.n===a?pend.a:markAt(i,Math.max(0,a-1))),...style})});
  if(!whole&&t&&r[0]===0&&r[1]===t.length&&a===b)styleRange(i,...r,m=>({...m,...style}));else f(i,...r);
  repaint(i,el,a,b);step(i,a,b);
}
function whoHtml(){
  const l=typing();if(!l||!l.i.text)return'';const[a,b]=selIn(l.el.querySelector('.tx'),l.i),w=a===b&&wordAt(l.i.text,a),s=w&&l.i.text.slice(...w),n=a!==b?'Selected':s?'“'+(s.length>9?s.slice(0,8)+'…':s)+'”':'Next words';
  return`<span class="who"><button data-who="0" aria-pressed="${!whole}">${esc(n)}</button><button data-who="1" aria-pressed="${whole}">All</button></span>`;
}
function markIt(k){
  const l=typing();if(!l){next[k]=next[k]?0:1;options();return}
  const{i,el}=l,tx=el.querySelector('.tx');let[a,b]=selIn(tx,i);const on=!nowMarks()[k];
  if(a===b){const w=/[\p{L}\p{N}\p{M}'’]/u,t=i.text;if(a&&a<t.length&&w.test(t[a-1])&&w.test(t[a])){let x=a,y=a;while(x&&w.test(t[x-1]))x--;while(y<t.length&&w.test(t[y]))y++;styleRange(i,x,y,m=>({...m,[k]:on}));repaint(i,el,a,a);return step(i,a,a)}
    return repaint(i,el,a,a,{n:a,a:tidyMark({...(pend&&pend.n===a?pend.a:t?markAt(i,Math.max(0,a-1)):{}),[k]:on})})}
  styleRange(i,a,b,m=>({...m,[k]:on}));repaint(i,el,a,b);step(i,a,b);
}
// Puts a point under the one above it, or moves it back out.
function stepBy(by){const l=typing();if(!l)return;const[a,b]=selIn(l.el.querySelector('.tx'),l.i),c=stepList(l.i,a,b,by);if(!c)return by>0&&toast('This point is already under the one above');repaint(l.i,l.el,...c);step(l.i,...c)}
function textTap(d){
  const l=typing();
  if('who'in d){whole=d.who==='1';return options()}
  if('o'in d){strip=strip===d.o?'':d.o;whole=false}if(d.m)return markIt(d.m);if(d.c)return setColour(d.c);
  if(d.all&&l){setSel(l.el.querySelector('.tx'),0,l.i.text.length);pend=null}
  if(d.f){face=st.look.letter=d.f;keep();if(l){l.i.face=face;l.el.className='it text '+face;restyle(()=>{})}}
  if(d.s||d.by){const s=Math.max(8,Math.min(160,d.s?+d.s:nowMarks().s+ +d.by));if(l){const t=l.i.text,[a,b]=selIn(l.el.querySelector('.tx'),l.i);if(!t||whole)size=s;reach1({k:s/l.i.s},(i,a,b)=>sizeIn(i,a,b,s))}else size=s}
  if(d.in)return stepBy(+d.in);
  if('l'in d){if(l)restyle((i,a,b)=>setList(i,a,b,d.l));else{listNext=listNext===d.l?'':d.l;if(listNext)toast('Tap the page to start the list')}}
  options();
}
let barAt=0;document.addEventListener('selectionchange',()=>{if(tool!=='text'&&tool!=='voice')return;barAt||=requestAnimationFrame(()=>{barAt=0;if(typing())options();caretNow()})});
// Taking back what you typed, while you are still typing.
function step(i,a,b,typed){const s={t:i.text,m:i.m,s:i.s,c:i.c,face:i.face,at:[a,b],w:typed&&!/\s$/.test(i.text.slice(0,b)),n:Date.now()};if(steps?.i!==i)steps={i,l:[],k:-1};steps.l.length=steps.k+1;const z=steps.l.at(-1);if(z?.w&&typed&&s.n-z.n<900&&steps.k>0)steps.l[steps.k]=s;else steps.k=steps.l.push(s)-1}
function stepTo(by){const l=typing(),s=steps?.i===l?.i&&steps.l[steps.k+by];if(!s)return;steps.k+=by;const{i,el}=l;Object.assign(i,{text:s.t,s:s.s,c:s.c,face:s.face});if(s.m)i.m=s.m;else delete i.m;el.className='it text '+i.face;face=i.face;repaint(i,el,...s.at)}

/* ---- fingers, mouse and stylus ---- */
const pt=e=>{const r=wrap.getBoundingClientRect();return[(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]};
const live=new Map;let act=null,lastTap={},glide=0;
const mid=()=>{const v=[...live.values()];return[v.reduce((s,p)=>s+p.clientX,0)/v.length,v.reduce((s,p)=>s+p.clientY,0)/v.length]};
const apart=()=>{const[a,b]=[...live.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
const busy=b=>app.classList.toggle('busy',b);
const nib=(e,q)=>e.pointerType==='pen'&&e.pressure?[...q,+e.pressure.toFixed(2)]:q;
function drop1(){if(act?.s){act.el.remove();act=null;busy(false)}}
desk.addEventListener('pointerdown',e=>{
  if(e.target.closest('[contenteditable=plaintext-only],[contenteditable=true]'))return;
  if(e.target.closest('.qz,#title,.addP')||tool!=='pen'&&e.target.closest('.cutS'))return;
  const isPen=e.pointerType==='pen';cancelAnimationFrame(glide);
  // A stylus is on the page: a hand resting beside it does nothing.
  if(!isPen&&act?.pen)return;
  if(isPen){for(const[k,v]of live)if(v.pointerType==='touch')live.delete(k);if(act&&!act.pen){drop1();act=null}
    if(!st.look.stylus){st.look.stylus=1;st.look.penOnly=true;keep();toast('Stylus found. It writes, and your finger scrolls.')}
    if(tool==='move'&&!e.target.closest('.it,.grab span'))setTool('pen')}
  if(e.button===1||(e.button===2&&!isPen))return;
  live.set(e.pointerId,e);
  if(tool==='pen'){
    e.preventDefault();desk.setPointerCapture(e.pointerId);
    if(live.size===2){drop1();act={pinch:1,z:zoom,d:apart(),m:mid()};return}
    if(live.size>2)return;
    if(e.pointerType==='touch'&&st.look.penOnly){act={pan:1,m:mid(),vx:0,vy:0,t:e.timeStamp};return}
    // The far end of a stylus, or its side button, rubs out.
    if(pen.rub||e.buttons&34&&isPen){act={rub:1,n:page.ink.length,pen:isPen};rub(pt(e));busy(true);return}
    const s={c:pen.m?pen.mc:pen.c,w:pen.m?18:pen.w,p:[nib(e,pt(e))]};if(pen.m)s.m=1;
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');wrap.querySelector('.ink').append(g);act={s,el:g,pen:isPen};g.innerHTML=inkEl(s,isDark(page));busy(true);return}
  if(tool==='text'&&!itemAt(e)?.matches('.text')){const it=itemAt(e);if(it&&!it.matches('.tab')&&e.pointerType==='touch'&&live.size===1){act={drag:1,text1:1,k:+it.dataset.k,q:pt(e),at:[e.clientX,e.clientY],el:it};return holdItem(e.pointerId)}holdStart(e);return}
  if(tool!=='move')return;
  const grip=e.target.closest('.grab span'),it=itemAt(e),side=grip?.dataset.s;
  const hold=()=>{const i=page.items[sel];return{c:[i.x+i.w/2,i.y+ht(i)/2],o:{...i,h:ht(i)}}};
  if(side){before=snap();act={side,q:pt(e),...hold()};if(act.o.cols)act.o.cols=[...act.o.cols];desk.setPointerCapture(e.pointerId);e.preventDefault();return}
  if(grip){const h=hold(),q=pt(e);act={turn:1,...h,d:Math.hypot(q[0]-h.c[0],q[1]-h.c[1]),a:Math.atan2(q[1]-h.c[1],q[0]-h.c[0])};desk.setPointerCapture(e.pointerId);e.preventDefault();return}
  if(live.size===2&&sel>=0){const[a,b]=[...live.values()].map(pt);act={two:1,...hold(),d:Math.hypot(b[0]-a[0],b[1]-a[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0])};return}
  if(it){const k=+it.dataset.k;act={drag:1,k,q:pt(e),at:[e.clientX,e.clientY],el:it,play:!!e.target.closest('.aud button')};
    // A finger scrolls the page wherever it starts. It moves something only when that is already chosen, or after holding it.
    if(sel===k||e.pointerType!=='touch')grab1(e.pointerId);else holdItem(e.pointerId);return}
  if(sel>=0){sel=-1;box();options()}
});
let hold2=0;
function grab1(id){const a=act,i=page.items[a.k];clearTimeout(hold2);if(sel!==a.k)before=snap();sel=a.k;Object.assign(a,{on:1,x:i.x,y:i.y});try{desk.setPointerCapture(id)}catch{}a.el.classList.add('lift');box();options()}
function holdItem(id){const a=act;clearTimeout(hold2);hold2=setTimeout(()=>{if(act!==a||a.on||live.size!==1)return;a.q=pt(live.get(id));if(tool!=='move'){setTool('move')}grab1(id);window.Phone?.buzz?.()},380)}
// Once something is in your hand the page stays still.
desk.addEventListener('touchmove',e=>{if(act&&(act.on||act.two||act.side||act.turn)&&e.cancelable)e.preventDefault()},{passive:false});
// A text box also covers the picture it flows round, so look for the picture first.
function itemAt(e){const l=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('.it')).filter(x=>x&&wrap.contains(x)),a=l[0];return a?.classList.contains('text')&&l.find(x=>(!x.classList.contains('text')||x.classList.contains('tab'))&&!page.items[+x.dataset.k].over)||a||null}
const elOf=i=>wrap.querySelector(`[data-k="${page.items.indexOf(i)}"]`),ht=i=>i.t==='text'?(elOf(i)?.querySelector('.tx').offsetHeight||36)+4:i.h;
// Puts one piece of writing on its lines and round the pictures.
function lay(i,el=elOf(i),p=page){if(!el)return;sit(i,p);el.style.transform=`translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg)`;el.style.lineHeight=lineH(i,p)+'px';
  const tx=el.querySelector('.tx'),q=[i.s,lineH(i,p),i.face].join();if(i.m&&el.dataset.q!==q&&!tx.isContentEditable)tx.innerHTML=rich(i,p,isDark(p));el.dataset.q=q;setFlow(i,el,p)}
const layAll=()=>page.items.forEach(i=>i.t==='text'&&lay(i));
// Pulls a side or a corner of a picture, one side of a table, or the line between two columns. What lies opposite
// stays where it is, and a corner keeps the picture's shape.
const PULL={e:[1,0],w:[-1,0],s:[0,1],n:[0,-1],ne:[1,-1],nw:[-1,-1],se:[1,1],sw:[-1,1]};
function pull1(i,a,q){
  const t=(i.r||0)*Math.PI/180,cs=Math.cos(t),sn=Math.sin(t),mx=q[0]-a.q[0],my=q[1]-a.q[1],o=a.o,P=PULL[a.side];
  if(P){
    const dx=(mx*cs+my*sn)*P[0],dy=(my*cs-mx*sn)*P[1],least=i.t==='tab'?i.cols.length*40:34;let w=o.w+dx,h=o.h+dy;
    if(P[0]&&P[1]){const k=Math.max(least/Math.min(o.w,o.h),1+(dx*o.w+dy*o.h)/(o.w**2+o.h**2));w=o.w*k;h=o.h*k}else{w=P[0]?Math.max(least,w):o.w;h=P[1]?Math.max(least,h):o.h}
    const at=(w,h)=>{const m=(w-o.w)/2*P[0],n=(h-o.h)/2*P[1];return{w,h,x:a.c[0]+cs*m-sn*n-w/2,y:a.c[1]+sn*m+cs*n-h/2}};
    // A picture may grow up to the edges of the paper, so its handles stay within reach.
    let to=at(w,h);if(i.t!=='tab'){const over=v=>{const l=outline({...i,...v,shape:''}),x=l.map(q=>q[0]),y=l.map(q=>q[1]);return[Math.max(0,-Math.min(...x)),Math.max(0,Math.max(...x)-PW),Math.max(...y)-Math.min(...y)>sheetOf(page).h-10?1:0]},was=over(o),bad=v=>over(v).some((e,k)=>e>was[k]+.5);
      if(bad(to)){let lo=0,hi=1;for(let n=0;n<12;n++){const m=(lo+hi)/2;bad(at(o.w+(w-o.w)*m,o.h+(h-o.h)*m))?hi=m:lo=m}to=at(o.w+(w-o.w)*lo,o.h+(h-o.h)*lo)}delete i.h0}
    if(i.t==='tab'){delete to.h;delete to.y}Object.assign(i,to);
  }else{const d=mx*cs+my*sn,n=+a.side,all=o.cols.reduce((x,y)=>x+y,0),least=all*36/i.w,by=Math.max(least-o.cols[n],Math.min(o.cols[n+1]-least,d/i.w*all));i.cols=[...o.cols];i.cols[n]+=by;i.cols[n+1]-=by;elOf(i).firstElementChild.style.gridTemplateColumns=colsCss(i)}
  place();
}
function resize(i,o,c,k,turn){
  // Making something bigger does not tilt it. It turns only after a clear twist.
  turn=Math.atan2(Math.sin(turn),Math.cos(turn));turn=i.t==='tab'||Math.abs(turn)<.24?0:turn-Math.sign(turn)*.24;k=Math.max(.2,Math.min(8,k));const w=Math.max(34,Math.min(1400,o.w*k));k=w/o.w;i.w=w;if(i.t==='tab'){i.s=Math.max(9,Math.min(60,o.s*k));elOf(i).style.fontSize=i.s+'px';elOf(i).style.lineHeight=lineH(i,page)+'px';i.h=o.h*k}else if(i.t==='text')i.s=Math.max(9,o.s*k);else if(i.t==='aud')i.w=Math.max(170,w);else if(i.t==='plot')i.h=w*i.h0/i.w0;else{i.h=o.h*k;if(o.h0)i.h0=o.h0*k}i.r=o.r+turn*57.2958;const near90=Math.round(i.r/90)*90;if(Math.abs(i.r-near90)<4)i.r=near90;i.x=c[0]-i.w/2;i.y=c[1]-(i.t==='text'?o.h*k:i.h)/2;place()}
let frame=0,late=null;const soonest=f=>{late=f;frame||=requestAnimationFrame(()=>{frame=0;const g=late;late=null;g?.()})},flush=()=>{cancelAnimationFrame(frame);frame=0;const g=late;late=null;g?.()};
desk.addEventListener('pointermove',e=>{
  if(!live.has(e.pointerId))return;const was=live.get(e.pointerId);live.set(e.pointerId,e);if(!act)return;const a=act;
  if(a.s){const l=a.s.p,k=a.pen?.88:.72;for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const n=pt(v),b=l.at(-1);if(Math.hypot(n[0]-b[0],n[1]-b[1])*scale>1.6)l.push(nib(v,[+(b[0]+(n[0]-b[0])*k).toFixed(2),+(b[1]+(n[1]-b[1])*k).toFixed(2)]))}soonest(()=>a.el.innerHTML=inkEl(a.s,isDark(page)));return}
  if(a.rub)return rub(pt(e));
  if(a.pan){const dt=Math.max(1,e.timeStamp-a.t);a.t=e.timeStamp;const dx=e.clientX-was.clientX,dy=e.clientY-was.clientY;a.vx=a.vx*.6+dx/dt*.4;a.vy=a.vy*.6+dy/dt*.4;desk.scrollLeft-=dx;desk.scrollTop-=dy;return}
  if(a.pinch){if(live.size<2)return;soonest(()=>{if(live.size<2)return;const m=mid();desk.scrollLeft-=m[0]-a.m[0];desk.scrollTop-=m[1]-a.m[1];a.m=m;const k=apart()/a.d;if(a.on||Math.abs(k-1)>.08){a.on=1;zoomAt(a.z*k,...m)}});return}
  if(a.drag&&!a.on&&Math.hypot(e.clientX-a.at[0],e.clientY-a.at[1])>10){clearTimeout(hold2);a.off=1}
  const q=pt(e),i=page.items[sel];if(!i)return;
  if(a.drag){if(!a.on)return;const dx=q[0]-a.q[0],dy=q[1]-a.q[1];if(!a.go&&Math.hypot(dx,dy)*scale<(e.pointerType==='touch'?9:4))return;a.go=1;soonest(()=>{i.x=a.x+dx;i.y=a.y+dy;place()})}
  else if(a.side)soonest(()=>pull1(i,a,q));
  else if(a.turn)soonest(()=>resize(i,a.o,a.c,Math.hypot(q[0]-a.c[0],q[1]-a.c[1])/a.d,Math.atan2(q[1]-a.c[1],q[0]-a.c[0])-a.a));
  else if(a.two&&live.size===2){const[x,y]=[...live.values()].map(pt);soonest(()=>resize(i,a.o,a.c,Math.hypot(y[0]-x[0],y[1]-x[1])/a.d,Math.atan2(y[1]-x[1],y[0]-x[0])-a.a))}
});
const lift=e=>{
  if(!live.delete(e.pointerId)||!act)return;flush();const a=act;if(live.size)return;act=null;clearTimeout(hold2);busy(false);wrap.querySelector('.lift')?.classList.remove('lift');
  // Not in your hand: a tap chooses it, and a swipe has scrolled the page.
  if(a.drag&&!a.on){if(a.text1)return;const swipe=a.off||e.type==='pointercancel';if(swipe&&sel<0)return;if(!swipe)before=snap();sel=swipe?-1:a.k;box();options();if(swipe)return}
  if(a.s){page.ink.push(a.s);judge(page,wrap);did();inkSoon();const v=!a.s.m&&straight()&&straighten(a.s,page);if(v){page.ink[page.ink.length-1]={c:a.s.c,w:a.s.w,p:v};judge(page,wrap);did();a.el.innerHTML=inkEl(page.ink.at(-1),isDark(page));if(!st.look.fixTip){st.look.fixTip=1;keep();toast('Straightened. Undo brings your own line back.')}}}
  else if(a.rub){if(a.n!==page.ink.length){did();inkSoon()}}
  else if(a.pan){let vx=a.vx*16,vy=a.vy*16;const roll=()=>{vx*=.95;vy*=.95;desk.scrollLeft-=vx;desk.scrollTop-=vy;if(Math.hypot(vx,vy)>.4)glide=requestAnimationFrame(roll)};if(!still&&e.timeStamp-a.t<60)roll()}
  else if(a.go||a.turn||a.two||a.side){const m=page.items[sel];if(m?.t==='tab')redoTab(m);else roomy();spread(page,wrap,page.items[sel]);did();box()}
  else if(a.play)play(sel);
  else if(a.drag&&page.items[sel]?.t==='text'&&tick(e,sel)){}
  else if(a.drag&&lastTap.k===sel&&e.timeStamp-lastTap.t<420){const i=page.items[sel];if(i?.t==='text')type(sel);if(i?.t==='tab')tapTable(i,e)}
  if(a.drag&&!a.go)lastTap={k:sel,t:e.timeStamp};
};
desk.addEventListener('pointerup',lift);desk.addEventListener('pointercancel',lift);
desk.addEventListener('contextmenu',e=>{if(tool==='pen')e.preventDefault()});
desk.addEventListener('click',e=>{
  if(tool!=='text'||e.target.isContentEditable||e.target.closest('.qz,#title,.addP,.cutS'))return;if(held1){held1=0;return}const it=itemAt(e);if(it?.classList.contains('tab'))return tapTable(page.items[+it.dataset.k],e);if(it?.classList.contains('text'))return tick(e,+it.dataset.k)||type(+it.dataset.k,e);
  writeOn(...pt(e));
});
// A tap beside the writing must not close the keyboard and open it again.
desk.addEventListener('mousedown',e=>{if(tool==='text'&&(typing()||celling())&&!e.target.isContentEditable&&!e.target.closest('#title'))e.preventDefault()});
/* Writing starts at the top of the page and carries on from there, like a notebook.
   Holding a finger on the paper writes at that exact spot instead. */
let hold1=null,held1=0;
// Every way out ends here: the ring goes away and nothing is left waiting.
function holdOff(){if(hold1)clearTimeout(hold1.t);hold1=null;for(const d of document.querySelectorAll('.holdDot'))d.remove()}
function holdStart(e){
  holdOff();held1=0;if(live.size>1||!e.isPrimary)return;
  const at=[e.clientX,e.clientY],h=hold1={id:e.pointerId,at,on:0,t:setTimeout(()=>{if(hold1!==h)return;h.on=1;const d=document.createElement('div');d.className='holdDot';d.style.cssText=`left:${at[0]}px;top:${at[1]}px`;$('editor').append(d)},430)};
}
const holdEnd=e=>{const h=hold1;if(!h||h.id!==e.pointerId)return;holdOff();if(e.type==='pointerup'&&h.on){held1=1;setTimeout(()=>held1=0,400);blur();const[x,y]=pt(e);if(y>0)writeAt(x,y,1)}};
addEventListener('pointerup',holdEnd);addEventListener('pointercancel',holdEnd);addEventListener('blur',holdOff);desk.addEventListener('scroll',holdOff,{passive:true});
addEventListener('pointermove',e=>{const h=hold1;if(h&&h.id===e.pointerId&&Math.hypot(e.clientX-h.at[0],e.clientY-h.at[1])>(h.on?40:9))holdOff()});
/* Two fingers zoom the page, whichever tool is in use. Drawing has its own way of doing this. */
let two2=null;const gap2=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),mid2=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
desk.addEventListener('touchstart',e=>{if(e.touches.length<2)return;holdOff();clearTimeout(hold2);if(act?.drag&&!act.on)act=null;held1=1;setTimeout(()=>held1=0,500);if(tool==='pen'||tool==='move'&&sel>=0||e.touches.length>2)return;if(e.cancelable)e.preventDefault();two2={d:gap2(e.touches),z:zoom,m:mid2(e.touches),on:0}},{passive:false});
desk.addEventListener('touchmove',e=>{if(!two2||e.touches.length!==2)return;if(e.cancelable)e.preventDefault();const t=[...e.touches].map(({clientX,clientY})=>({clientX,clientY}));soonest(()=>{const a=two2;if(!a)return;const m=mid2(t),k=gap2(t)/a.d;desk.scrollLeft-=m[0]-a.m[0];desk.scrollTop-=m[1]-a.m[1];a.m=m;if(a.on||Math.abs(k-1)>.06){a.on=1;zoomAt(a.z*k,...m);caretNow()}})},{passive:false});
for(const k of['touchend','touchcancel'])desk.addEventListener(k,e=>{if(two2&&e.touches.length<2){two2=null;held1=1;setTimeout(()=>held1=0,400)}});
desk.addEventListener('contextmenu',e=>{if(!e.target.isContentEditable)e.preventDefault()});
// Holding a finger on something picks it up. It must not select its words or start a copy of the picture.
for(const k of['selectstart','dragstart'])desk.addEventListener(k,e=>{if(!(e.target.nodeType===3?e.target.parentElement:e.target).isContentEditable)e.preventDefault()});
const runsOn=i=>!i.r&&!i.own&&i.face!=='wide'&&(page.paper==='cornell'||i.x<PW*.3);
function writeFrom(x,y){
  const k=part(page,x,y),low=y+8,l=page.items.filter(i=>i.t==='text'&&(!k||partOf(page,i)===k)&&i.y<low).sort((a,b)=>a.y+ht(a)-b.y-ht(b)),z=l.at(-1),now=typing(),under=Math.max(0,...page.items.filter(i=>i.t==='tab'&&!i.over&&i.y+i.h/2<y).map(i=>i.y+i.h));
  // Below a table, writing starts a new piece under it.
  if(under&&(!z||z.y+ht(z)<under)){blur();return writeAt(k?EDGE+20:0,under+(ruleOf(page)?1:6))}
  if(z&&runsOn(z)){if(now?.i===z){setSel(now.el.querySelector('.tx'),z.text.length,z.text.length);return caretNow()}blur();const n=page.items.indexOf(z);if(n>=0)return type(n)}
  blur();const ink=page.ink.filter(s=>!s.m).map(s=>Math.max(...s.p.map(q=>q[1]))).filter(b=>b<low);
  const top=k==='sum'?sumAt(page)+4:0;writeAt(k==='ask'?20:k?EDGE+20:0,Math.max(top,z&&page.items.includes(z)?z.y+ht(z):0,...ink.map(b=>b+6)));
}
// A tap writes on the line that was tapped, as a piece of its own.
function writeOn(x,y){
  if(sheetAt(page,y)>=sheetN)return;
  blur();const k=part(page,x,y),g=ruleOf(page),s=face==='wide'?Math.max(size,34):size,L=lineH({s,face},page);let y0=y;
  if(!g){
    // Paper without lines: the lines carry on from the writing above.
    const z=page.items.filter(i=>i.t==='text'&&!i.r).map(i=>i.y+ht(i)-4).filter(b=>b<=y+L*.5).sort((a,b)=>b-a)[0]??0;y0=z+Math.max(0,Math.floor((y-z)/L))*L;if(!z)y0=Math.max(0,y0);
  }
  const band=g?[Math.floor(y/g)*g,Math.floor(y/g)*g+g]:[y0+4,y0+4+L],side=wallsOf(page).map(o=>o.at(band[0]+3,band[1]-3)).filter(v=>v&&v[1]<x).map(v=>v[1]+10),far=Math.max(0,...side);
  writeAt(x,y0,0,!k&&far>PW*.2&&PW-4-far>90?far-4:0);
}
// A new page is ready to write on, with the caret on the first line.
function write0(x){
  if(app.dataset.screen!=='editor')return;setTool('text');const z=page.items.filter(i=>i.t==='text').at(-1);writeFrom(x,Math.max(z?z.y+ht(z)+20:12,...page.items.filter(i=>i.t==='tab').map(i=>i.y+i.h+20)));
  if(!st.look.holdTip){st.look.holdTip=1;keep();toast('Tap any line to write there')}
}
// Starts writing on the tapped line. Cornell pages keep each part inside its own column.
function writeAt(x,y,own,x0){
  const k=part(page,x,y),i=T(0,0,0,face==='wide'?Math.max(size,34):size,face,'',pen.c);if(squared(page)&&size===20&&face!=='wide')i.s=17;
  if(k==='ask')Object.assign(i,{...askBox(page),s:Math.min(i.s,16),face:face==='wide'?'calibri':face});else if(k==='note')Object.assign(i,{x:edgeOf(page)+2,w:Math.min(760,PW-edgeOf(page)-6)});else if(k==='sum')Object.assign(i,{x:4,w:Math.min(760,PW-8)});
  else{const p=own&&!(page.paper==='lined'&&x<PW*.45)?Math.max(4,Math.min(x,PW-150)):4;i.x=p;i.w=Math.max(140,Math.min(own?560:900,PW-4-p))}
  // Beyond a picture or drawing, the writing starts there and not back at the left.
  if(x0){i.w=i.x+i.w-x0;i.x=x0}if(own)i.own=1;i.y=own||ruleOf(page)?onLine(y,i,page):y+4;page.items.push(i);draw(i);type(page.items.length-1);
}
const TABI='<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 10h17M3.5 14.5h17M10 5v14"/>';
// Opens the cell under the finger.
function tapTable(i,e){const c=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.dataset?.c!==undefined&&x.classList.contains('cell'));if(c)editCell(i,+c.dataset.r,+c.dataset.c,e)}
/* While you type, the round buttons beside the lettering bar add things and change the paper. */
for(const k of['plus','tint'])$(k).addEventListener('pointerdown',e=>{lastIn=typing()?.i||null});let lastIn=null;
$('tint').onclick=()=>{blur();$('sheet').style.animation='';pageSheet(1)};
$('plus').onclick=()=>{
  const at=lastIn,s=sheet(`<div class="adds">${[['cam','Take photo',CAM],['pic','Add image',TOOLS[4][2]],['rec','Recording',TOOLS[3][2]],['tab','Table',TABI],['pen','Drawing',TOOLS[2][2]],['tick','Tick boxes','<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>'],['stk','Sticker',TOOLS[5][2]]].map(([k,n,d])=>`<button data-k="${k}">${icon(d)}${n}</button>`).join('')}</div>`);
  s.onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;if(k==='cam')return camera();if(k==='stk')return tray();if(k==='tab')return tableSheet(at);shut();
    if(k==='pic')pick(p=>dropPhoto(p));if(k==='pen')setTool('pen');if(k==='rec'){setTool('voice');record()}
    if(k==='tick'){const n=page.items.indexOf(at);if(n>=0){type(n);textTap({l:'\u2610'})}else{listNext='\u2610';write0(EDGE+20)}}};
};

// Ticks a box in a checklist.
const caretAt=e=>document.caretPositionFromPoint?.(e.clientX,e.clientY)||(r=>r&&{offsetNode:r.startContainer,offset:r.startOffset})(document.caretRangeFromPoint?.(e.clientX,e.clientY));
function tick(e,k){const i=page.items[k],c=caretAt(e),tx=wrap.querySelector(`[data-k="${k}"] .tx`);if(!c||c.offsetNode.nodeType!==3||!tx.contains(c.offsetNode))return false;
  const at=placeIn(tx,c.offsetNode,c.offset),n=[at,at-1].find(n=>/[\u2610\u2611]/.test(i.text[n]||''));if(n===undefined||/[^\u2003]/.test(i.text.slice(i.text.lastIndexOf('\n',n)+1,n)))return false;const b=rangeIn(tx,n,n+1).getBoundingClientRect();if(e.clientX>b.right+8||e.clientX<b.left-8)return false;
  i.text=i.text.slice(0,n)+(i.text[n]==='\u2610'?'\u2611':'\u2610')+i.text.slice(n+1);sel=-1;did();draw();return true}
function write1(x,y){x=Math.max(4,Math.min(x,PW-150));page.items.push(T(x,y,Math.max(140,Math.min(560,PW-4-x)),face==='wide'?Math.max(size,34):size,face,'',pen.c));draw(page.items.at(-1));type(page.items.length-1);return page.items.at(-1)}
function type(k,e){
  // Leaving another piece first, because finishing it draws the page again.
  const go=page.items[k];if(document.activeElement?.isContentEditable){blur();k=page.items.indexOf(go);if(k<0)return}
  const wr=wrap.querySelector(`[data-k="${k}"]`),el=wr?.querySelector('.tx'),i=page.items[k];if(!el)return;if(tool!=='text'&&tool!=='voice')setTool('text');sel=-1;box();face=i.face;
  const c=e&&i.text&&caretAt(e);let at=c&&el.contains(c.offsetNode)?placeIn(el,c.offsetNode,c.offset):i.text.length,p=null;steps=null;
  if(!i.text){if(listNext){i.text=bullet(listNext,1);listNext=''}at=i.text.length;if(Object.values(next).some(Boolean))p={n:at,a:tidyMark(next)}}
  el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';el.focus({preventScroll:true});repaint(i,wr,at,at,p);step(i,at,at);
  let mixing=mixing1=false,long=i.text.length;const caret=()=>selIn(el,i);wr.classList.add('mine');
  const read=()=>{const{l,bad}=readRich(el),old={text:i.text,m:i.m};setRuns(i,l);
    // Some keyboards delete the space after a marker without asking first. That steps the point out as well.
    if(old.text.length-i.text.length===1){const n=caret()[0];if(old.text===i.text.slice(0,n)+' '+i.text.slice(n)&&listOf(linesOf(old.text).findLast(o=>o.at<=n).s)){const now={text:i.text,m:i.m};Object.assign(i,old);const c=listBack(i,n+1);if(c&&!mixing){repaint(i,wr,...c);return step(i,...c)}Object.assign(i,now);if(!now.m)delete i.m}}
    pend=null;whole=false;const[a,b]=caret(),more=i.text.length-long;long=i.text.length;if(!bad&&more>0&&more<14)fresh(el,b-more,b);if(!i.text&&!mixing){el.textContent='';lay(i,wr)}else if(bad&&!mixing)return repaint(i,wr,a,b),step(i,a,b,true);lay(i,wr);if(spread(page,wrap,i,true)||sheetAt(page,i.y+ht(i)-3)+1!==sheetN)fit();if(!mixing)step(i,a,b,true);strip='';keep();caretNow()};
  el.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();return stepBy(e.shiftKey?-1:1)}if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if('biu'.includes(k)){e.preventDefault();markIt(k)}else if(k==='z'||k==='y'){e.preventDefault();stepTo(k==='y'||e.shiftKey?1:-1)}};
  el.onbeforeinput=e=>{const t=e.inputType;if(t==='historyUndo'||t==='historyRedo'){e.preventDefault();return stepTo(t==='historyUndo'?-1:1)}if(mixing&&e.isComposing)return;const[a,b]=caret();let c=null;
    if(t==='insertParagraph'||t==='insertLineBreak')c=listEnter(i,a,b);
    else if(t==='deleteContentBackward'&&a===b&&e.cancelable)c=listBack(i,a);
    if(c){e.preventDefault();repaint(i,wr,...c);step(i,...c)}};
  el.oncompositionstart=()=>mixing=mixing1=true;el.oncompositionend=()=>{mixing=mixing1=false;read()};el.oninput=read;
  el.onblur=()=>{mixing1=false;caretOff();el.contentEditable='false';setRuns(i,readRich(el).l);const n=i.text.trimEnd().length;if(n<i.text.length)setRuns(i,splitAt(runsOf(i),n)[0]);pend=null;settle(i)};
}
// Finishes a piece of writing: an empty one goes away, and the first one names the page.
function settle(i){if(!i.text||!(i.text+' ').replace(BULLET,''))page.items=page.items.filter(x=>x!==i);autoName(page);if(snap()!==before)did();draw()}
function rub(q){const n=page.ink.length;page.ink=page.ink.filter(s=>!s.p.some((p,j)=>{const o=s.p[j+1]||p,t=Math.max(0,Math.min(1,((q[0]-p[0])*(o[0]-p[0])+(q[1]-p[1])*(o[1]-p[1]))/(((o[0]-p[0])**2+(o[1]-p[1])**2)||1)));return Math.hypot(p[0]+(o[0]-p[0])*t-q[0],p[1]+(o[1]-p[1])*t-q[1])<9/zoom+s.w/2}));if(n!==page.ink.length)wrap.querySelector('.ink').innerHTML=page.ink.map(s=>inkEl(s,isDark(page))).join('')}
function place(){const i=page.items[sel],el=wrap.querySelector(`[data-k="${sel}"]`);if(!el)return;sit(i,page);const t=`translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg)`;el.style.transform=t;el.style.width=i.w+'px';if(i.t==='text')el.style.fontSize=i.s+'px';else el.style.height=i.h+'px';if(i.t==='text')lay(i,el);else{layTabs(i.t==='tab'?i:null);layAll()}const g=wrap.querySelector('.grab');if(g){g.style.transform=t;g.style.width=i.w+'px';frame1(g,i,ht(i))}}
const SEL={turn:['Turn','<path d="M20 12a8 8 0 1 1-2.6-5.900M20 3v5h-5"/>'.replace('.900','.9')],shape:['Shape','<rect x="4" y="4" width="10" height="10" rx="2"/><circle cx="15" cy="15" r="5.5"/>'],cut:['Cut out','<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 8l12 10M8 16 20 6"/>'],style:['Style','<path d="M4 18 9 6l5 12M6 14h6M17 9v9M14 18h6M15 9h4"/>'],type:['Edit','<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'],wrap:['Around','<rect x="4" y="8" width="8" height="8" rx="2"/><path d="M4 4h16M15 9h5M15 14h5M4 20h16"/>'],edit:['Change','<path d="M4 20c1-4 2-6 4-8l8-8 4 4-8 8c-2 2-4 3-8 4z"/>'],shiny:['Finish','<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>'],play:['Play','<path d="M8 5.5v13l11-6.5z"/>'],front:['Front','<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M4 15V7a3 3 0 0 1 3-3h8"/>'],copy:['Copy','<path d="M12 5v14M5 12h14"/>'],bin:['Delete','<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>']};
function box(){
  wrap.querySelector('.grab')?.remove();const i=page?.items[sel],s=$('sel');s.hidden=!i;if(!i)return;
  const g=document.createElement('div');g.className='grab';g.style.cssText=`left:0;top:0;width:${i.w}px;height:${ht(i)}px;transform:translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg)`;g.innerHTML=(i.t==='img'?Object.keys(PULL).filter(k=>k.length>1||(k==='n'||k==='s'?i.w:i.h)>=100).map(k=>`<span data-s="${k}" class="${k.length>1?'co':'si'}" style="scale:${1/Math.max(1,zoom)}"></span>`).join(''):`<span style="scale:${1/Math.max(1,zoom)}">${icon('<path d="M8 16 16 8M10 8h6v6M14 16H8v-6"/>')}</span>`)+(i.t==='tab'?'<span data-s="e"></span>'+i.cols.slice(1).map((_,n)=>`<span class="cl" data-s="${n}" style="left:${i.cols.slice(0,n+1).reduce((a,b)=>a+b,0)/i.cols.reduce((a,b)=>a+b,0)*100}%"></span>`).join(''):'');wrap.firstElementChild.append(g);frame1(g,i,ht(i));
  const l=[...{img:['turn','shape','cut','wrap'],text:['type','style'],stk:['shiny','wrap'],aud:['play'],plot:['edit','wrap'],tab:['type','wrap']}[i.t],'front','copy','bin'],h=l.map(k=>`<button data-d="${k}">${icon(SEL[k][1])}${k==='wrap'&&i.over?'Under':SEL[k][0]}</button>`).join('');if(s.dataset.l!==h){s.innerHTML=h;s.dataset.l=h}
}
$('sel').onclick=e=>{const d=e.target.closest('button')?.dataset.d,i=page.items[sel];if(!d||!i)return;
  if(d==='type')return i.t==='tab'?editCell(i,0,0):type(sel);if(d==='style'){type(sel);const l=typing();if(l)setSel(l.el.querySelector('.tx'),0,l.i.text.length);return options()}if(d==='play')return play(sel);if(d==='edit')return plotSheet(i);if(d==='wrap'){i.over=!i.over;toast(i.over?'Writing runs underneath now':'Writing goes around it now')}if(d==='cut')return studio(srcOf(i.src));
  if(d==='turn'){i.r=(Math.round((i.r||0)/90)*90+90)%360;
    // Turned pictures stay on the paper.
    const size=()=>{const l=outline({...i,shape:''}).map(q=>q[0]);return[Math.min(...l),Math.max(...l)]};let[a,b]=size();if(b-a>PW-8){const k=(PW-8)/(b-a),c=[i.x+i.w/2,i.y+i.h/2];i.w*=k;i.h*=k;delete i.h0;i.x=c[0]-i.w/2;i.y=c[1]-i.h/2;[a,b]=size()}i.x+=a<4?4-a:b>PW-4?PW-4-b:0;i.y+=Math.max(0,2-spanOf(i)[0])}
  if(d==='shape'){const l=['soft','circle','arch','tape'];i.shape=l[(l.indexOf(i.shape)+1)%4];if(i.shape==='circle'){i.h0=i.h;i.h=i.w}else if(i.h0){i.h=i.h0;delete i.h0}}
  if(d==='shiny'){const l=['matte','gloss','holo'],s=st.stickers[i.s],f=l[(l.indexOf(s.f)+1)%3];const id=Object.keys(st.stickers).find(k=>st.stickers[k].src===s.src&&st.stickers[k].f===f)||uid();st.stickers[id]??={...s,f,hide:1};i.s=id}
  if(d==='front'){page.items.push(page.items.splice(sel,1)[0]);sel=page.items.length-1}
  if(d==='copy'){page.items.push(i.t==='tab'?{...copyTable(i),x:i.hx,y:i.y+i.h+20,hy:i.y+i.h+20,w:i.hw}:{...i,x:i.x+18,y:i.y+18});sel=page.items.length-1}
  if(d==='bin'){page.items.splice(sel,1);sel=-1}
  did();draw()};
function drop(i){page.items.push(i);setTool('move');sel=page.items.length-1;did();draw();const el=wrap.querySelector(`[data-k="${sel}"]`);el?.classList.add('new');setTimeout(()=>el?.classList.remove('new'),600)}
// The middle of what you can see now
const centre=(w,h)=>{const r=desk.getBoundingClientRect(),q=pt({clientX:r.left+r.width/2,clientY:r.top+r.height*.45});return{x:q[0]-w/2,y:Math.max(8,q[1]-h/2)}};
addEventListener('keydown',e=>{
  if(app.dataset.screen!=='editor'||!$('sheet').hidden||e.target.isContentEditable||/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)){e.preventDefault();(e.shiftKey||e.key.toLowerCase()==='y'?$('redo'):$('undo')).click()}
  else if((e.key==='Delete'||e.key==='Backspace')&&sel>=0)$('sel').querySelector('[data-d=bin]').click();
});

/* ---- photos ---- */
const dropPhoto=p=>{const w=Math.min(PW*.62,260),h=Math.min(440,w*p.h/p.w);drop({t:'img',src:p.id,shape:'soft',w,h,r:0,...centre(w,h)})};
const CAM='<path d="M4 8.5h3.5L9 6h6l1.5 2.5H20V19H4z"/><circle cx="12" cy="13.5" r="3.5"/>'.replaceAll('.5','.5');
function photo(){
  const s=sheet(`<h2>Add a picture</h2><div class="duoB"><button class="pill" id="cam">${icon(CAM)}Take a photo</button><button class="pill" id="mine">${icon(TOOLS[4][2])}Choose one</button></div><div class="arts">${artRows()}</div>`);
  $('mine').onclick=()=>pick(p=>{shut();dropPhoto(p)});$('cam').onclick=()=>camera();
  s.querySelector('.arts').onclick=e=>{const b=e.target.closest('button');if(!b)return;shut();drop({t:'img',src:b.dataset.art,shape:'soft',w:200,h:230,r:0,...centre(200,230)})};
}
/* The camera, inside the app. A phone opens one camera at a time, so the old one always closes before the next. */
let cam1=null,camRun=0;const camStop=()=>{camRun++;cam1?.getTracks().forEach(t=>t.stop());cam1=null},pause1=n=>new Promise(y=>setTimeout(y,n));
async function camOpen(side){
  const was=cam1?.getVideoTracks()[0].getSettings().deviceId,size={width:{ideal:2560},height:{ideal:1920}},ask=v=>navigator.mediaDevices.getUserMedia({video:{...v,...size}});camStop();const run=camRun;let v,why;
  // Some phones need a moment before the second camera is free.
  for(const[want,rest]of[[{facingMode:{exact:side}},0],[{facingMode:{exact:side}},350],[{facingMode:side},350]]){if(rest)await pause1(rest);if(run!==camRun)return null;try{v=await ask(want);break}catch(e){why=e;if(e?.name==='NotAllowedError')break}}
  if(!v)throw why;
  // A phone that gave the same camera again: choose the other one by name.
  if(was&&v.getVideoTracks()[0].getSettings().deviceId===was){const l=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput'&&x.deviceId!==was),o=l.find(x=>(side==='user'?/front|user/i:/back|rear|environment/i).test(x.label))||l[0];
    if(o){v.getTracks().forEach(t=>t.stop());await pause1(200);v=await ask({deviceId:{exact:o.deviceId}}).catch(()=>ask({facingMode:side}))}}
  if(run!==camRun){v.getTracks().forEach(t=>t.stop());return null}return cam1=v;
}
const ownCam=()=>{taken=p=>{shut();dropPhoto(p)};$('snap').oncancel=()=>{if(!$('sheet').hidden)shut()};$('snap').click()};
function noCamera(e,side){
  const none=e?.name==='NotFoundError',off=e?.name==='NotAllowedError',app1=!!window.Phone&&!window.Phone.pc;
  const s=sheet(`<h2>${none?'No camera found':off?'The camera is switched off':'The camera did not start'}</h2><p>${none?'This device does not seem to have a camera. You can still choose a picture.':off?app1?'Quick Notes needs your permission to use the camera. Tap Try again and choose Allow. If nothing is asked, turn Camera on in the phone’s settings for this app.':'Allow the camera for this page in your browser, then tap Try again.':'Another app may be using it. Close that app, then tap Try again.'}</p>${none?'':'<button class="pill" id="camAgain">Try again</button>'}${off&&app1?'<button class="wideB" id="camSet">Open phone settings</button>':''}${!none&&!off&&matchMedia('(pointer:coarse)').matches?'<button class="wideB" id="own">Use my phone’s camera app</button>':''}<button class="wideB" id="mine2">Choose a picture instead</button>`);
  if(!none)$('camAgain').onclick=()=>camera(side);if($('own'))$('own').onclick=ownCam;if($('camSet'))$('camSet').onclick=()=>window.Phone.openSettings();$('mine2').onclick=()=>pick(p=>{shut();dropPhoto(p)});
}
async function camera(side='environment'){
  try{sessionStorage.setItem('cam',Date.now())}catch{}
  let v;try{v=await camOpen(side)}catch(e){return noCamera(e,side)}
  try{sessionStorage.removeItem('cam')}catch{}
  if(!v)return;if(app.dataset.screen!=='editor')return camStop();
  const s=sheet(`<div id="lens"><video id="view" autoplay playsinline muted></video></div><div class="shoot"><button class="chip" id="flip">Turn camera</button><button id="click" aria-label="Take the photo"></button><button class="chip" id="noCam">Cancel</button></div>${matchMedia('(pointer:coarse)').matches?'<button class="wideB" id="own" style="margin-top:14px">Use my phone’s camera app</button>':''}`);onShut=camStop;
  const w=$('view'),show=()=>{w.srcObject=cam1;w.style.transform=side==='user'?'scaleX(-1)':'';w.play().catch(()=>{})};
  w.onresize=w.onloadedmetadata=()=>{if(w.videoWidth)$('lens').style.aspectRatio=w.videoWidth+'/'+w.videoHeight};show();
  $('noCam').onclick=shut;if($('own'))$('own').onclick=()=>{camStop();ownCam()};
  $('flip').onclick=async()=>{const b=$('flip');if(b.disabled)return;b.disabled=$('click').disabled=true;const to=side==='user'?'environment':'user';
    try{if(!await camOpen(to))return;side=to}catch{try{if(!await camOpen(side))return;toast('The other camera did not start')}catch(e){return noCamera(e,side)}}
    if(!w.isConnected)return camStop();show();b.disabled=$('click').disabled=false};
  $('click').onclick=async()=>{
    if(!w.videoWidth)return toast('One moment, the camera is starting');const b=$('click'),run=camRun;b.disabled=$('flip').disabled=true;$('lens').classList.add('flash');
    // The camera's own still picture has far more detail than one moment of the moving picture.
    let im=null;if(window.ImageCapture)try{const f=await Promise.race([new ImageCapture(cam1.getVideoTracks()[0]).takePhoto(),pause1(5000)]);if(f?.size)im=await createImageBitmap(f)}catch{}
    if(run!==camRun||!w.isConnected)return;if(!im||im.width*im.height<w.videoWidth*w.videoHeight)im=w;
    const p=savePhoto(im,...(im===w?[w.videoWidth,w.videoHeight]:[im.width,im.height]));camStop();onShut=null;
    s.innerHTML=`<div class="bar"></div><div id="lens" style="aspect-ratio:${p.w}/${p.h}"><img src="${st.assets[p.id]}" alt="Your photo"></div><div class="duoB"><button class="wideB" id="again">Take another</button><button class="pill" id="use">Use this photo</button></div>`;pull(s);$('again').onclick=()=>{delete st.assets[p.id];camera(side)};$('use').onclick=()=>{shut();dropPhoto(p)}};
}
addEventListener('paste',async e=>{const f=[...e.clipboardData?.files||[]][0];if(f&&app.dataset.screen==='editor'){e.preventDefault();const p=await keepPhoto(f);if(p)dropPhoto(p)}});
desk.addEventListener('dragover',e=>e.preventDefault());desk.addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0],p=f&&await keepPhoto(f);if(p)dropPhoto(p)});

/* ---- voice on a page ---- */
let rec=null,said=null;
// Speaking becomes writing, just below what is already there.
function talk(){
  const b=page.items.length?Math.max(...page.items.map(i=>i.y+ht(i))):0,a=desk.scrollTop?pt({clientX:0,clientY:desk.getBoundingClientRect().top+70})[1]:0,y=Math.max(b?b+18:6,a),x=page.paper==='cornell'?edgeOf(page)+2:4;
  if(!ear){setTool('text');write1(x,y);toast('To speak, tap the microphone on your keyboard.');return}
  const i=T(x,y,Math.min(760,PW-x-4),size,face,'',pen.c);let had='';page.items.push(i);said=i;draw();const el=()=>wrap.querySelector(`[data-k="${page.items.indexOf(i)}"]`);
  listen({put(t,end){setRuns(i,[[(had?had+' ':'')+t,next]]);if(end)had=i.text;const e=el()?.querySelector('.tx');if(e){e.innerHTML=rich(i,page,isDark(page));lay(i);spread(page,wrap,i,true);const r=e.getBoundingClientRect();if(r.bottom>innerHeight-200)desk.scrollBy({top:r.bottom-innerHeight+260,behavior:'smooth'})}},end(m){said=null;if(page)settle(i);if(m)toast(m);options()}});options();
}
async function record(){
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch{toast('Recording is not allowed here. It works in a computer browser, and will work in the app.');return}
  if(app.dataset.screen!=='editor'||tool!=='voice'){s.getTracks().forEach(t=>t.stop());return}
  const m=new MediaRecorder(s,{audioBitsPerSecond:32000}),bits=[],v=[],ctx=new AudioContext,an=ctx.createAnalyser(),buf=new Uint8Array(an.fftSize=512),t0=Date.now(),pg=page;ctx.createMediaStreamSource(s).connect(an);
  m.ondataavailable=e=>bits.push(e.data);
  const tick=setInterval(()=>{an.getByteTimeDomainData(buf);let k=0;for(const b of buf)k=Math.max(k,Math.abs(b-128)/128);v.push(Math.min(1,k*1.8));$('wave')?.childNodes.forEach((b,i,l)=>b.style.setProperty('--v',v[v.length-l.length+i]||0));if($('recT'))$('recT').textContent=mins((Date.now()-t0)/1000)},100);
  m.onstop=()=>{clearInterval(tick);s.getTracks().forEach(t=>t.stop());ctx.close();const len=Math.max(1,(Date.now()-t0)/1000),r=new FileReader;r.onload=()=>{const id='s'+uid();st.assets[id]=r.result;const n=26,g=Array.from({length:n},(_,i)=>+Math.max(...v.slice(Math.floor(i*v.length/n),Math.floor((i+1)*v.length/n)+1),.05).toFixed(2));
    const it={t:'aud',src:id,v:g,len,w:270,h:62,r:0};if(page===pg&&app.dataset.screen==='editor')drop({...it,...centre(270,62)});else{pg.items.push({...it,x:22,y:reach(pg).b+20});keep()}};r.readAsDataURL(new Blob(bits,{type:m.mimeType}))};
  rec=m;m.start();options();
}
function stopVoice(){if(rec){const m=rec;rec=null;m.stop()}if(said)hush();shown=''}
let sound=null;const quiet=()=>{sound?.a.pause();if(sound?.b?.isConnected)sound.b.innerHTML=icon(PLAY);sound=null};
function play(k){
  const i=page.items[k];if(sound?.i===i)return quiet();quiet();const el=()=>wrap.querySelector(`[data-k="${page.items.indexOf(i)}"]`),a=new Audio(st.assets[i.src]);sound={a,i,b:el().querySelector('button')};sound.b.innerHTML=icon(PAUSE);
  a.ontimeupdate=()=>el()?.querySelectorAll('.wave b').forEach((b,n,l)=>b.classList.toggle('did',n/l.length<a.currentTime/i.len));a.onended=()=>{quiet();el()?.querySelectorAll('.did').forEach(b=>b.classList.remove('did'))};a.play().catch(()=>{quiet();toast('That recording could not be played')});
}

/* ---- what this paper can do ---- */
let quiz=null;
function actions(){
  const a=$('act'),p=page.paper;let h='';
  if(!typing()&&sel<0&&!rec&&!sink){if(p==='graph'||p==='dots')h=`<button class="chip" data-a="plot">${icon('<path d="M4 4v16h16M7 16c3 0 4-9 7-9s3 5 6 5"/>')}Plot a graph</button>`;
    if(p==='cornell'&&page.items.some(i=>i.t==='text'&&partOf(page,i)==='ask'))h=quiz?quiz.l.some(q=>q.up&&q.ok===undefined)?`<b>Did you know it?</b><button class="chip" data-ok="1">I knew it</button><button class="chip no" data-ok="0">Not yet</button>`:`<b>${quiz.l.filter(q=>q.ok!==undefined).length} of ${quiz.l.length} checked</b><button class="chip" data-a="end">Stop</button>`:`<button class="chip" data-a="quiz">${icon('<path d="M9 9a3 3 0 1 1 4.5 2.600c-1 .6-1.5 1.200-1.5 2.400M12 17.5v.01"/><circle cx="12" cy="12" r="9"/>'.replaceAll('.5','.5').replaceAll('.600','.6').replaceAll('.200','.2').replaceAll('.400','.4'))}Test yourself</button>`;
    if(ruleOf(page)>20&&!quiz&&tool==='pen'&&page.ink.some(s=>!s.m))h+=`<button class="chip" data-a="neat">${icon('<path d="M4 19h16M5 14c2-6 4-6 4 0 0 1 2 1 3-1s3-4 4 0c.5 1.5 2 1.5 4 0"/>'.replaceAll('.5','.5'))}Put writing on the lines</button>`;h=inkChip()+h}
  if(a.dataset.h!==h){a.innerHTML=h;a.dataset.h=h}a.hidden=!h;
}
$('act').onclick=e=>{const ok=e.target.closest('button')?.dataset.ok;if(ok!==undefined)return mark1(+ok);const a=e.target.closest('button')?.dataset.a;if(a==='plot')plotSheet();if(a==='inkv')inkSwitch();if(a==='neat'){const n=neaten(page);if(n){did();draw()}toast(n?'Your writing sits on the lines now':'It is already on the lines')}
  if(a==='quiz'){const S=sumAt(page),l=page.items.filter(i=>i.t==='text'&&partOf(page,i)==='ask').sort((a,b)=>a.y-b.y);setTool('move');quiz={l:l.map((i,k)=>({i,y:i.y-4,b:(l[k+1]?.y??Math.min(S,Math.max(i.y+ht(i)+8,...page.items.filter(j=>partOf(page,j)==='note').map(j=>j.y+ht(j)+8))))-8}))};quizDraw();options();desk.scrollTo({top:Math.max(0,(quiz.l[0].y-20)*scale+wrap.offsetTop),behavior:still?'auto':'smooth'})}
  if(a==='end'){quiz=null;quizDraw();options()}};
// Covers the notes beside each question until you have tried to answer it.
function quizDraw(){
  const pg=wrap.firstElementChild;pg?.querySelectorAll('.qz').forEach(x=>x.remove());if(!quiz)return;
  pg.insertAdjacentHTML('beforeend',quiz.l.map((q,k)=>q.ok!==undefined?`<div class="qz done" style="left:${edgeOf(page)+2}px;top:${q.y}px;height:${q.b-q.y}px" data-ok="${q.ok}"></div>`:q.up?'':`<button class="qz lid" data-q="${k}" style="left:${edgeOf(page)+2}px;width:${PW-edgeOf(page)-10}px;top:${q.y}px;height:${Math.max(38,q.b-q.y)}px">Say your answer, then tap</button>`).join(''));
}
desk.addEventListener('click',e=>{const b=e.target.closest('.lid');if(!b||!quiz||quiz.l.some(q=>q.up&&q.ok===undefined))return;const q=quiz.l[b.dataset.q];b.classList.add('off');setTimeout(()=>{q.up=1;if(quiz){quizDraw();actions()}},still?0:260)});
function mark1(ok){const q=quiz?.l.find(q=>q.up&&q.ok===undefined);if(!q)return;q.ok=ok;q.i.c=q.ok?GREEN:RED;page.edited=Date.now();keep();const l=quiz.l;if(l.every(q=>q.ok!==undefined)){const n=l.filter(q=>q.ok).length;quiz=null;before=snap();draw();toast(n===l.length?'You knew all '+n+'. Well done!':`You knew ${n} of ${l.length}. The red questions need another look.`)}else{before=snap();draw()}}

/* Graph maker */
function plotSheet(old){
  const o=old||{fn:['x^2 - 4'],pts:[],a:-5,b:5,keys:1,fit:1};let data=!!o.pts.length;
  const s=sheet(`<h2>${old?'Change the graph':'Plot a graph'}</h2><div class="seg"><button data-g="0">Equation</button><button data-g="1">My data</button></div>
  <div id="gE"><label class="eq">y =<input class="field" id="g1" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="First equation"></label><label class="eq">y =<input class="field" id="g2" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="another one, if you like" aria-label="Second equation"></label><div class="eq"><span>x from</span><input class="field" id="gA" inputmode="text" aria-label="x from"><span>to</span><input class="field" id="gB" inputmode="text" aria-label="x to"></div></div>
  <div id="gD"><textarea class="field" id="gT" rows="4" placeholder="1, 2.1&#10;2, 3.9&#10;3, 6.2" aria-label="Your data, one x and y on each line"></textarea><p style="margin:8px 4px 0">One x and y on each line. A straight line is fitted for you.</p></div>
  <div id="gP"></div><button class="pill" id="gOk">${old?'Save':'Put it on the page'}</button>`);
  $('g1').value=o.fn[0]||'';$('g2').value=o.fn[1]||'';$('gA').value=o.a;$('gB').value=o.b;$('gT').value=o.pts.map(q=>q.join(', ')).join('\n');let made=null;
  const show=()=>{s.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',!!+b.dataset.g===data));$('gE').hidden=data;$('gD').hidden=!data;made=null;
    try{const num=t=>formula(t)(0);if(data){const pts=$('gT').value.split(/\n|;/).map(l=>(l.match(/-?\d*\.?\d+/g)||[]).map(Number)).filter(l=>l.length>1).slice(0,200).map(l=>l.slice(0,2));if(!pts.length)throw 0;const xs=pts.map(q=>q[0]);made=makePlot({fn:[],pts,fit:1,keys:0,a:Math.min(0,...xs),b:Math.max(0,...xs)})}
      else{const a=num($('gA').value),b=num($('gB').value);if(!(a<b))throw 0;made=makePlot({fn:[$('g1').value,$('g2').value].filter(t=>t.trim()),pts:[],keys:1,a,b});if(!made.fn.length)throw 0}
      $('gP').innerHTML=`<div class="shown">${plotSvg(made,false)}</div>`}
    catch{made=null;$('gP').innerHTML=`<p style="margin:14px 4px 0">${data?'Type at least one pair, such as 1, 2.1':'I can’t read that yet. Try x^2 - 4, 2x + 1 or sin(x)'}</p>`}
    $('gOk').disabled=!made};
  s.oninput=show;s.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.g){data=!!+b.dataset.g;show()}else if(b?.id==='gOk'&&made){s.oninput=null;shut();if(old){const{x,y}=old;for(const k in old)delete old[k];Object.assign(old,made,{x,y});did();draw()}else{const m=made,c=centre(m.w,m.h),b=reach(page).b,x=Math.max(20,Math.min(PW-m.w-10,c.x)),low=b>c.y&&b>40;drop({...m,x:PW<500?20:x,y:low?b+20:Math.max(20,c.y)});if(low)desk.scrollTo({top:(b-20)*scale+wrap.offsetTop,behavior:still?'auto':'smooth'})}}};show();
}

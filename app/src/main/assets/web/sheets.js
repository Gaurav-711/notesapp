/* A note is a stack of sheets of paper with a gap between them. Each sheet has the shape of A4. Writing that reaches
   the end of one sheet carries on at the top of the next, and pictures and tables never lie across the gap.
   Positions count down from the top of the first sheet, gaps included. */
const sheetOf=p=>{const g=ruleOf(p)||1,h=Math.round(537/g)*g,gap=Math.max(1,Math.round(28/g))*g;return{h,gap,all:h+gap}};
// Which sheet a height lies on, counted from zero. The gap below a sheet belongs to it.
const sheetAt=(p,y)=>Math.max(0,Math.floor(y/sheetOf(p).all));
// For writing, the gaps are walls that reach from side to side.
const gapWall=p=>{const{h,all}=sheetOf(p);return{sheet:1,t:h,b:1e9,pad:0,at:(a,b)=>{const n=Math.max(0,Math.floor(a/all));return b>n*all+h&&a<(n+1)*all?[-1e6,1e6]:null}}};
const gapWalls=(p,low)=>{const{h,all}=sheetOf(p);return Array.from({length:Math.ceil(low/all)+2},(_,n)=>({sheet:1,t:n*all+h,b:(n+1)*all,at:(a,b)=>b>n*all+h+1&&a<(n+1)*all-1?[-1e6,1e6]:null}))};
// The top and bottom of anything that is not writing, also when it is turned.
const spanOf=i=>{if(i.t==='tab')return[i.y,i.y+i.h];const l=outline(i).map(q=>q[1]);return[Math.min(...l),Math.max(...l)]};
// The first line of a piece of writing never starts in a gap.
function offGap(i,p){
  if(i.r||i.t!=='text')return i;const w=gapWall(p),L=lineH(i,p),g=ruleOf(p),bad=()=>w.at(i.y+2+L*.12,i.y+2+L*.92);
  if(bad()){if(g)for(let k=0;k<9&&bad();k++)i.y+=g;else i.y=(sheetAt(p,i.y+2+L*.12)+1)*sheetOf(p).all+4}return i;
}
// Keeps a picture, sticker or graph on one sheet: the one that needs the smaller move. Says whether it moved.
function keepOn(i,p){
  if(i.t==='text'||i.t==='tab')return false;const{h,all}=sheetOf(p);let[a,b]=spanOf(i),did1=false;
  if(b-a>h-10&&i.t!=='plot'){const k=(h-12)/(b-a),x=i.x+i.w/2;for(const q of['w','h','h0'])if(i[q])i[q]*=k;i.x=x-i.w/2;[a,b]=spanOf(i);did1=true}
  const n=sheetAt(p,Math.max(0,a)),low=n*all+h;if(b<=low+2)return did1;
  const up=b-low,down=(n+1)*all-a;i.y+=up<=down&&a-up>=n*all-1?-up:down+8;return true;
}
function keepAll(p,root){
  for(const i of p.items)if(keepOn(i,p)&&root){const el=root.querySelector(`[data-k="${p.items.indexOf(i)}"]`);if(el){el.classList.add('slide');el.style.transform=`translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg)`;el.style.width=i.w+'px';el.style.height=i.h+'px'}}
}
/* Where everything goes when a note without sheets gets them, or the line spacing changes the size of a sheet.
   Working down the note, whatever would lie across a gap goes to the next sheet and takes all that follows along,
   so the order and the distances stay as they were. */
function repage(p){
  edge0(p);const s=sheetOf(p),was=p.sh;if(was&&was[0]===s.h&&was[1]===s.gap)return false;p.sh=[s.h,s.gap];
  const flat=y=>{if(!was)return y;const n=Math.max(0,Math.floor(y/(was[0]+was[1])));return n*was[0]+Math.min(was[0],y-n*(was[0]+was[1]))};
  const S=p.sumY?flat(p.sumY):!was&&p.paper==='cornell'?896:1e9,ink=drawings(p.ink).map(g=>({g,a:flat(Math.min(...g.map(q=>boxOf(q)[1]))),b:flat(Math.max(...g.map(q=>boxOf(q)[3])))}));
  const l=[...p.items.map(i=>{const v=i.t==='text'?[i.y,i.y]:spanOf(i),a=flat(v[0]);return{i,a,b:a+v[1]-v[0],off:i.y-v[0]}}),...ink].sort((x,y)=>x.a-y.a),sum=l.filter(o=>o.a>=S-6),up=l.filter(o=>o.a<S-6);
  let y0=0,at=0,low=0;
  const walk=o=>{let d=o.a-y0,y=at;for(;;){const end=Math.floor(y/s.all)*s.all+s.h,room=end-y;if(d<room||d<=0){y+=Math.max(0,d);break}d-=Math.max(0,room);y=end+s.gap}
    if(d<0)y=at+d;const n=Math.max(0,Math.floor(y/s.all));if(o.b>o.a&&o.b-o.a<=s.h&&y+o.b-o.a>n*s.all+s.h+2)y=(n+1)*s.all+(o.b-o.a<s.h-10?8:0);y0=o.a;at=y;return y};
  const put=(o,y)=>{const by=y-o.a;low=Math.max(low,y+o.b-o.a);
    if(o.i){const i=o.i,old=i.y;i.y=y+o.off;for(const k of['py','hy'])if(i[k]!==undefined)i[k]=k==='hy'?i.y+(flat(i.hy)-flat(old)):i.y+Math.min(0,flat(i.py)-flat(old))}
    else for(const q of o.g){const add=v=>flat(v)+by;q.p=q.p.map(([x,v,...z])=>[x,add(v),...z])}};
  for(const o of up)put(o,walk(o));
  if(p.paper==='cornell'){delete p.sumY;let to=sumAt(p);while(to<low)to+=s.all;p.sumY=to;for(const o of sum)put(o,to+o.a-S)}
  else{delete p.sumY;for(const o of sum)put(o,walk(o))}
  inkWas=[0];return true;
}
// The frame round a chosen piece of writing has one part on each sheet, not one tall box across them.
function frame1(g,i,tallH){
  g.style.height=tallH+'px';g.querySelectorAll('.segB').forEach(e=>e.remove());const{h,all}=sheetOf(page),a=sheetAt(page,i.y+4),b=sheetAt(page,i.y+tallH-8),many=i.t==='text'&&!i.r&&b>a;g.classList.toggle('many',many);
  if(many)for(let n=a;n<=b;n++){const e=document.createElement('i'),y0=Math.max(i.y,n*all+3),y1=Math.min(i.y+tallH,n*all+h-3);e.className='segB';e.style.cssText=`top:${y0-i.y-2}px;height:${y1-y0}px`;g.append(e)}
}
// How many sheets a note has: enough for all that is on it, and any that were added by hand.
function sheetsIn(p,bottom){
  let b=1;for(const i of p.items)b=Math.max(b,i.t==='text'?i.y+bottom(i):spanOf(i)[1]);for(const s of p.ink)b=Math.max(b,boxOf(s)[3]);
  return Math.max(sheetAt(p,b-3)+1,p.paper==='cornell'?sheetAt(p,sumAt(p))+1:1);
}
const guessH=p=>i=>textH(i,p);
// The gaps as they look on the screen, with what lies below the last sheet.
const BIN='<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>';
function gapsHtml(p,n,low,button){
  const{h,gap,all}=sheetOf(p);let o='';for(let k=1;k<n;k++)o+=`<i class="gapB" style="top:${k*all-gap}px;height:${gap}px">${button?`<b>Page ${k+1}</b><button class="cutS" data-del="${k}" aria-label="Delete page ${k+1}">${icon(BIN)}</button>`:`<b>${k+1}</b>`}</i>`;
  return o+(low>n*all-gap?`<i class="gapB endB" style="top:${n*all-gap}px;height:${low-n*all+gap}px"></i>`:'')+(button?`<div class="addP" style="top:${n*all-gap+20}px"><button data-n="1">${icon('<path d="M12 5v14M5 12h14"/>')}Add a page</button>${n>1?`<button data-del="${n-1}">${icon(BIN)}Delete page ${n}</button>`:''}</div>`:'');
}

/* ---- taking a sheet out ---- */
// The sheet that each letter of a piece of writing lies on.
function sheetsOfText(i){
  const el=elOf(i),tx=el.querySelector('.tx'),o=tx.getBoundingClientRect(),k=o.width/tx.offsetWidth||1,w=document.createTreeWalker(tx,4),r=document.createRange(),l=[];let n,at=sheetAt(page,i.y+6);
  while(n=w.nextNode())for(let c=0;c<n.data.length&&l.length<i.text.length;c++){if(n.data[c]==='\u200b')continue;r.setStart(n,c);r.setEnd(n,c+1);const q=[...r.getClientRects()].at(-1);if(q?.height)at=Math.max(at,sheetAt(page,i.y+2+(q.top+q.height/2-o.top)/k));l.push(at)}
  while(l.length<i.text.length)l.push(at);return l;
}
const flows=i=>i.t==='text'&&!i.r;
const middleOf=i=>{const[a,b]=i.t==='text'?[i.y,i.y+ht(i)]:spanOf(i);return sheetAt(page,(a+b)/2)};
// What is on each sheet: whether anything is, and its first words. Blank lines do not count.
function sheetList(){
  const l=Array.from({length:sheetN},()=>({used:false,text:''})),mark=(a,b)=>{for(let n=sheetAt(page,a+3);n<=sheetAt(page,b-3);n++)if(l[n])l[n].used=true};
  for(const i of[...page.items].sort((a,b)=>a.y-b.y)){
    if(!flows(i)){if(i.t!=='text'||i.text.trim())mark(...(i.t==='text'?[i.y,i.y+ht(i)]:spanOf(i)));continue}
    if(!i.text.trim())continue;const at=sheetsOfText(i);for(let k=0;k<i.text.length;k++){const o=l[at[k]];if(!o)continue;if(i.text[k].trim())o.used=true;if(o.text.length<60)o.text+=i.text[k]}
    for(const o of l)if(o.text)o.text+=' '}
  for(const s of page.ink)mark(boxOf(s)[1],boxOf(s)[3]);
  for(const o of l)o.text=o.text.replace(/\s+/g,' ').trim();return l;
}
// Takes sheet n out with all that is on it. What follows moves up by one sheet.
function cutSheet(n){
  const{all}=sheetOf(page),up=(i)=>{i.y-=all;for(const k of['py','hy'])if(i[k]!==undefined)i[k]-=all},stay=[];
  // Read where everything is before anything changes.
  const plan=page.items.map(i=>flows(i)?{i,at:sheetsOfText(i),first:sheetAt(page,i.y+6)}:{i,on:middleOf(i)});
  for(const{i,at,first,on}of plan){
    if(!at){if(on===n)continue;if(on>n)up(i);stay.push(i);continue}
    if(first>n){up(i);stay.push(i);continue}
    let a=at.findIndex(v=>v>=n),b=at.findIndex(v=>v>n);if(b<0)b=at.length;if(a<0||a>=b){if(first===n&&!i.text)continue;stay.push(i);continue}
    const last=b===i.text.length;if(last&&a>0&&i.text[a-1]==='\n')a--;
    putIn(i,a,b,'',{});if(!i.text.trim())continue;delete i.py;delete i.hy;if(first===n)i.y=n*all+4;stay.push(i)}
  page.items=stay;
  page.ink=drawings(page.ink).flatMap(g=>{const on=sheetAt(page,(Math.min(...g.map(q=>boxOf(q)[1]))+Math.max(...g.map(q=>boxOf(q)[3])))/2);return on===n?[]:on>n?g.map(q=>({...q,p:q.p.map(([x,y,...z])=>[x,y-all,...z])})):g});
  if(page.paper==='cornell'){const s=sumAt(page);if(sheetAt(page,s)>=n&&s-all>0)page.sumY=s-all}
  if(page.n)page.n=Math.max(1,page.n-1);
}
function dropSheets(l){
  blur();sel=-1;if(sheetN<2)return toast('A note needs one page. To remove the whole note, tap the dots at the top, then Delete.');
  const was=before=snap();let gone=0;for(const n of[...l].sort((a,b)=>b-a)){if(sheetN<2)break;cutSheet(n);gone++;draw()}
  before=was;did();draw();toast(gone===1?'Page '+(l[0]+1)+' is deleted':gone+' pages are deleted','Undo',()=>$('undo').click());
}
const emptySheets=()=>sheetList().flatMap((o,n)=>o.used?[]:[n]);
function sheetsSheet(){
  const l=sheetList(),none=l.flatMap((o,n)=>o.used?[]:[n]),go=none.length===l.length?none.slice(1):none;
  const s=sheet(`<h2>Pages in this note</h2>${go.length?`<button class="pill" id="noneS" style="margin:0 0 10px">${go.length===1?'Delete the empty page':'Delete '+go.length+' empty pages'}</button>`:''}${l.map((o,n)=>`<div class="hit row"><button class="toS" data-go="${n}"><b>Page ${n+1}</b><small>${o.used?esc(o.text.slice(0,60))||'Pictures or drawings':'Empty'}</small></button>${l.length>1?`<button class="ring red" data-cut="${n}" aria-label="Delete page ${n+1}">${icon(BIN)}</button>`:''}</div>`).join('')}`);
  s.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='noneS'){shut();dropSheets(go)}else if(b.dataset.cut){dropSheets([+b.dataset.cut]);const y=s.scrollTop;sheetsSheet();s.style.animation='none';s.scrollTop=y}else if(b.dataset.go){shut();desk.scrollTo({top:+b.dataset.go?wrap.offsetTop+b.dataset.go*sheetOf(page).all*scale-20:0,behavior:still?'auto':'smooth'})}};
}

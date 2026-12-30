/* Tables. A table is one item on the page: `rows` holds the words of every cell, `cols` how wide each
   column is compared with the others, and `head` whether the first row is a heading.
   `hx`, `hy` and `hw` remember where it was put. When a picture is in the way it becomes narrower or
   moves below the picture, and it goes back when the picture leaves. */
const homeOf=i=>{i.hx??=i.x;i.hy??=i.y;i.hw??=i.w;return i};
const newTable=(r,c,at)=>homeOf({t:'tab',...at,h:r*40,s:17,face,c:INK,r:0,head:1,cols:Array(c).fill(1),rows:Array.from({length:r},()=>Array(c).fill(''))});
const copyTable=i=>({...i,cols:[...i.cols],rows:i.rows.map(r=>[...r])});
const colsCss=i=>i.cols.map(v=>`minmax(0,${v}fr)`).join(' ');
function tabHtml(i,k,dk,p,base){
  const L=lineH(i,p),g=ruleOf(p),slim=g>=26;
  return`<div class="it tab text ${i.face}" data-k="${k}" style="${base}height:${i.h}px;font-size:${i.s}px;line-height:${L}px;color:${col(i.c,dk)}"><div class="grid" style="grid-template-columns:${colsCss(i)};--rh:${slim?L:Math.max(40,L)}px;--rp:${slim?0:g?10:7}px">${i.rows.map((r,y)=>r.map((t,x)=>`<div class="cell${i.head&&!y?' hd':''}" data-r="${y}" data-c="${x}">${esc(t)}</div>`).join('')).join('')}</div></div>`;
}
/* Finds the place for one table: where it was put, beside a picture if enough width is left, or below it. */
function fitTab(i,p,walls,tall){
  homeOf(i);let x=i.hx,y=i.hy,w=i.hw,h=0;const g=ruleOf(p),snapY=v=>g?Math.ceil(v/g-.01)*g:v,all=i.cols.reduce((a,b)=>a+b,0),
    // Narrow enough to sit beside a picture, but never so narrow that a word breaks.
    word=i.cols.map((v,c)=>(Math.max(2,...i.rows.map(r=>Math.max(...r[c].split(/\s+/).map(t=>t.length))))*i.s*.6+18)*all/v),least=Math.min(i.hw,Math.max(i.hw*.45,...word));y=g?Math.round(y/g)*g:y;
  for(let n=0;n<40;n++){
    h=tall(w);const near=walls.filter(o=>!(o.sheet&&h>sheetOf(p).h)&&!(i.over&&!o.sheet)),hits=near.map(o=>[o,o.at(y,y+h)]).filter(([,v])=>v&&v[0]-8<x+w&&v[1]+8>x);if(!hits.length)break;
    let at=i.hx,best=[0,0];const end=i.hx+i.hw;
    for(const[a,b]of[...near.map(o=>o.at(y,y+h)).filter(Boolean).map(([a,b])=>[a-10,b+10]).filter(([a,b])=>b>i.hx&&a<end).sort((a,b)=>a[0]-b[0]),[end,end]]){if(a-at>best[1]-best[0])best=[at,a];at=Math.max(at,b)}
    if(best[1]-best[0]>=least&&best[1]-best[0]<w-.5){x=best[0];w=best[1]-best[0]}
    else{y=snapY(Math.max(y+1,Math.min(...hits.map(([o])=>o.b+(o.sheet?0:10)))));x=i.hx;w=i.hw}
  }
  Object.assign(i,{x,y,w,h:tall(w)});
}
// Puts every table in its place. The one being dragged stays under the finger.
function layTabs(held){
  const l=page.items.filter(i=>i.t==='tab');if(!l.length)return false;let any=false;
  const walls=[...wallsOf(page,false).filter(o=>!o.sheet),...gapWalls(page,Math.max(...l.map(i=>i.y+i.h)))];
  for(const i of l.sort((a,b)=>(a===held?-1:b===held?1:homeOf(a).hy-homeOf(b).hy))){
    const el=elOf(i);if(!el)continue;const was=[i.x,i.y,i.w,i.h].join(),tall=w=>{el.style.width=w+'px';return el.firstElementChild.offsetHeight};
    if(i===held){i.h=tall(i.w);Object.assign(i,{hx:i.x,hy:i.y,hw:i.w})}else fitTab(i,page,walls,tall);
    if(!i.over)walls.push(shapeWall(i));el.style.width=i.w+'px';el.style.height=i.h+'px';
    if(was!==[i.x,i.y,i.w,i.h].join()){any=true;el.classList.toggle('slide',i!==held)}el.style.transform=`translate(${i.x}px,${i.y}px)`;
  }
  return any;
}
// After a table grows or shrinks, the writing around it moves.
const roomy=()=>{keepAll(page,wrap);layTabs();layAll();spread(page,wrap);fit()};

/* ---- writing in a table ---- */
const celling=()=>{const a=document.activeElement;if(!a?.isContentEditable||a.dataset.c===undefined)return null;const el=a.closest('.it');return{a,el,i:page.items[+el.dataset.k],r:+a.dataset.r,c:+a.dataset.c}};
const cellAt=(el,r,c)=>el.querySelector(`[data-r="${r}"][data-c="${c}"]`);
function cellSeen(){const l=celling();if(!l)return;const b=l.a.getBoundingClientRect(),low=$('edBottom').getBoundingClientRect().top-14,top=desk.getBoundingClientRect().top+8;if(b.bottom>low)desk.scrollBy({top:b.bottom-low+20,behavior:still?'auto':'smooth'});else if(b.top<top)desk.scrollBy({top:b.top-top-20,behavior:still?'auto':'smooth'})}
function editCell(i,r,c,e){
  const el=elOf(i),a=el&&cellAt(el,r,c);if(!a)return;if(tool!=='text')setTool('text');if(sel>=0){sel=-1;box()}
  if(document.activeElement===a)return;const spot=e&&i.rows[r][c]&&caretAt(e);
  a.contentEditable='plaintext-only';if(a.contentEditable!=='plaintext-only')a.contentEditable='true';a.enterKeyHint='next';a.focus({preventScroll:true});
  const g=document.createRange();if(spot&&a.contains(spot.offsetNode)){g.setStart(spot.offsetNode,spot.offset);g.collapse(true)}else{g.selectNodeContents(a);g.collapse(false)}const s=getSelection();s.removeAllRanges();s.addRange(g);
  const read=()=>{const t=a.innerText.replace(/\n$/,'').replace(/\u00a0/g,' ');if(i.rows[r]?.[c]!==undefined)i.rows[r][c]=t};
  a.oninput=()=>{read();if(!i.rows[r][c]&&a.firstChild)a.textContent='';roomy();keep();cellSeen()};
  a.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();nextCell(i,r,c,e.shiftKey?-1:1)}else if(e.key==='Enter'&&e.shiftKey)a.dataset.soft=1};
  // Enter goes to the next cell, and past the last one it adds a row. Shift and Enter starts a new line in the cell.
  a.onbeforeinput=e=>{if(e.inputType!=='insertParagraph'&&e.inputType!=='insertLineBreak')return;if(a.dataset.soft){delete a.dataset.soft;return}e.preventDefault();nextCell(i,r,c,1)};
  a.onblur=()=>{read();a.contentEditable='false';setTimeout(()=>{if(!celling()&&page.items.includes(i)){if(snap()!==before)did();options()}})};
  options();cellSeen();
}
function nextCell(i,r,c,by){
  const n=i.cols.length;let k=r*n+c+by;if(k<0)return;if(k>=i.rows.length*n){i.rows.push(Array(n).fill(''));redoTab(i)}editCell(i,Math.floor(k/n),k%n);
}
// Draws one table again after its rows or columns change.
function redoTab(i){const el=elOf(i);if(!el)return;const d=document.createElement('div');d.innerHTML=itemHtml(i,page.items.indexOf(i),isDark(page),page);el.replaceWith(d.firstChild);roomy();keep()}
const tabBar=i=>[['row','+ Row'],['col','+ Column'],['norow','− Row'],['nocol','− Column'],['small','A−'],['big','A+']].map(([k,n])=>`<button class="chip" data-tb="${k}" aria-label="${{row:'Add a row',col:'Add a column',norow:'Remove this row',nocol:'Remove this column',small:'Smaller writing',big:'Bigger writing'}[k]}">${n}</button>`).join('')+`<button class="chip" data-tb="head" aria-pressed="${!!i.head}">Heading</button>`;
function tabTap(k){
  const l=celling();if(!l)return;let{i,r,c}=l;const n=i.cols.length;
  if(k==='row')i.rows.splice(++r,0,Array(n).fill(''));
  if(k==='col'){if(n>7)return toast('A table can have up to 8 columns');i.cols.splice(++c,0,i.cols.reduce((a,b)=>a+b,0)/n);for(const w of i.rows)w.splice(c,0,'')}
  if(k==='norow'&&i.rows.length>1){i.rows.splice(r,1);r=Math.min(r,i.rows.length-1)}else if(k==='nocol'&&n>1){i.cols.splice(c,1);for(const w of i.rows)w.splice(c,1);c=Math.min(c,n-2)}
  else if(k==='norow'||k==='nocol')return toast('To remove the whole table, tap Move, then the table, then Delete');
  if(k==='head')i.head=i.head?0:1;if(k==='big'||k==='small')i.s=Math.max(10,Math.min(40,Math.round(i.s)+(k==='big'?1:-1)));
  // The new cell takes over before the old one goes, so the keyboard stays open.
  const old=elOf(i),d=document.createElement('div');d.innerHTML=itemHtml(i,page.items.indexOf(i),isDark(page),page);const el=d.firstChild;l.a.onblur=null;old.before(el);old.removeAttribute('data-k');editCell(i,r,c);old.remove();roomy();did();options();cellSeen();
}
function tableSheet(at){
  const s=sheet(`<h2>Add a table</h2><p id="tbN">Tap a square to choose the size.</p><div class="sizes">${Array.from({length:42},(_,k)=>`<button data-n="${k}" aria-label="${k%6+1} across, ${Math.floor(k/6)+1} down"></button>`).join('')}</div>`),z=s.querySelector('.sizes');
  const mark=(k,on)=>{z.childNodes.forEach((b,j)=>b.classList.toggle('on',j%6<=k%6&&j<=k-k%6+5));$('tbN').textContent=`${k%6+1} across, ${Math.floor(k/6)+1} down`},of=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.sizes button')?.dataset.n;
  mark(14);z.onpointerdown=z.onpointermove=e=>{const k=of(e);if(k!==undefined)mark(+k)};
  const add=k=>{shut();putTable(Math.floor(k/6)+1,k%6+1,at)};z.onpointerup=e=>{const k=of(e);if(k!==undefined)add(+k)};z.onclick=e=>{if(!e.detail&&e.target.dataset.n)add(+e.target.dataset.n)};
}
// A new table goes under the writing you were in, or under everything on the page.
function putTable(r,c,at){
  const l=page.items.includes(at)?[at]:page.items.filter(i=>i.t!=='stk'&&(page.paper!=='cornell'||partOf(page,i)==='note')),b=Math.max(0,...l.map(i=>i.y+ht(i))),x=page.paper==='cornell'?edgeOf(page)+4:4,g=ruleOf(page);
  const i=newTable(r,c,{x,y:b?g?Math.ceil(b/g-.2)*g:b+8:g?0:8,w:Math.min(760,PW-x-6)});page.items.push(i);setTool('text');draw();roomy();did();editCell(i,0,0);
}

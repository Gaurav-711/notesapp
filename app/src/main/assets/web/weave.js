/* Writing goes round whatever is on the page, on both sides of it.
   Each line knows its free stretches. An empty block at the left keeps the writing out of what lies there, and
   where something stands further along a line, the word before it gets a gap after it (`.j`), so the next word
   carries on beyond. The words themselves never change. */

/* ---- what is in the way ---- */
// Every wall can say how far it reaches across one line: at(top, bottom) gives [left, right] or null.
const shapeWall=o=>{const l=outline(o);return{t:Math.min(...l.map(q=>q[1])),b:Math.max(...l.map(q=>q[1])),pad:9,at:(a,b)=>across(l,a,b)}};
const inkBox=new WeakMap,boxOf=s=>{let b=inkBox.get(s.p);if(!b){b=[1e9,1e9,-1e9,-1e9];for(const[x,y]of s.p){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}inkBox.set(s.p,b)}return b};
const near2=(a,b,d)=>a[0]<b[2]+d&&b[0]<a[2]+d&&a[1]<b[3]+d&&b[1]<a[3]+d;
// Strokes that touch or nearly touch are one drawing.
function drawings(l){
  const out=[];for(const s of l){const b=boxOf(s),hit=out.filter(g=>g.some(q=>near2(boxOf(q),b,14)));for(const g of hit)out.splice(out.indexOf(g),1);out.push([...hit.flat(),s])}return out;
}
function strokeAt(s,y0,y1){
  let a=1e9,b=-1e9;const r=s.w/2,l=s.p,see=x=>{if(x<a)a=x;if(x>b)b=x};y0-=r;y1+=r;
  l.forEach((p,k)=>{if(p[1]>=y0&&p[1]<=y1)see(p[0]);const q=l[k+1];if(q)for(const y of[y0,y1])if((p[1]-y)*(q[1]-y)<0)see(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]))});return a<=b?[a-r,b+r]:null;
}
let inkWas=[],inkWall=[];
function inkWalls(p){
  const l=p.ink.filter(s=>s.v&&!s.m);if(l.length===inkWas.length&&l.every((s,k)=>s.p===inkWas[k]))return inkWall;inkWas=l.map(s=>s.p);
  return inkWall=drawings(l).map(g=>{const B=g.map(boxOf),r=Math.max(...g.map(s=>s.w))/2;return{t:Math.min(...B.map(b=>b[1]))-r,b:Math.max(...B.map(b=>b[3]))+r,pad:6,at:(y0,y1)=>{let a=1e9,b=-1e9;g.forEach((s,k)=>{if(B[k][1]-r>y1||B[k][3]+r<y0)return;const v=strokeAt(s,y0,y1);if(v){a=Math.min(a,v[0]);b=Math.max(b,v[1])}});return a<=b?[a,b]:null}}});
}
const wallsOf=(p,tabs=true)=>[...p.items.filter(o=>o.t!=='text'&&(tabs||o.t!=='tab')&&!o.over).map(shapeWall),...inkWalls(p),gapWall(p)];

/* ---- is it a drawing, or a mark on the words? ----
   Highlighter, underlining, crossing out, small ticks and a ring round a few words stay on top of the writing.
   Anything else is a drawing, and the writing moves out of its way. */
function wordBoxes(p,root){
  const o=[];for(const i of p.items){const el=root.querySelector(`[data-k="${p.items.indexOf(i)}"]`);if(!el)continue;
    if(i.t==='text'){const L=lineH(i,p);if(i.text)for(const b of lettersOf(i,el,p)||[])o.push([b.x0,b.y0,b.x1,b.y1,L])}else if(i.t==='tab')o.push([i.x,i.y,i.x+i.w,i.y+i.h,lineH(i,p)])}return o;
}
function isMark(s,words){
  if(s.m)return true;const b=boxOf(s),w=b[2]-b[0],h=b[3]-b[1],by=words.filter(q=>near2(q,b,0)),L=(by[0]||words[0]||[0,0,0,0,30])[4];
  if(h<=Math.max(12,L*.7)&&w>h*2.5&&words.some(q=>near2([q[0]-8,q[1]-q[4]*.2,q[2]+8,q[3]+q[4]*.5],b,0)))return true;
  if(!by.length)return false;if(w<=L*1.3&&h<=L*1.3)return true;
  let len=0;for(let k=1;k<s.p.length;k++)len+=Math.hypot(s.p[k][0]-s.p[k-1][0],s.p[k][1]-s.p[k-1][1]);const gap=Math.hypot(s.p[0][0]-s.p.at(-1)[0],s.p[0][1]-s.p.at(-1)[1]);
  return gap<len*.25&&h<=L*3.2&&by.some(q=>{const x0=Math.max(q[0],b[0]),x1=Math.min(q[2],b[2]),y=(q[1]+q[3])/2;return x1-x0>w*.35&&y>b[1]+h*.1&&y<b[3]-h*.1});
}

/* ---- the lines ---- */
const wide1=new Map,graph1=window.Intl?.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
document.fonts.addEventListener?.('loadingdone',()=>wide1.clear());
const cutsOf=t=>{let n=0;return(graph1?[...graph1.segment(t)].map(x=>x.segment):[...t]).map(c=>n+=c.length)};
const TOKEN=/\n|[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af][^\S\n]*|(?:[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af-]+-+|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af-]+|-+)[^\S\n]*|[^\S\n]+/g;
// The free stretches of one line, from left to right.
function stretches(W,i,y,h,w,least,from=0){
  const left=i.x+4,hits=W.map(o=>{if(o.b<y||o.t>y+h)return null;const v=o.at(y+h*.12,y+h*.92);return v&&[v[0]-left-o.pad,v[1]-left+o.pad]}).filter(v=>v&&v[1]>0&&v[0]<w).sort((a,b)=>a[0]-b[0]);
  if(!hits.length)return[[from,w]];const l=[];let at=from;for(const[a,b]of[...hits,[w,w]]){if(a-at>=least)l.push([at,a]);at=Math.max(at,b)}return l;
}
let mixing1=false;
function weave(i,el,p){
  const tx=el.querySelector('.tx'),W=i.r?[]:wallsOf(p).filter(o=>o.b>i.y+2),w=i.w-8;
  // The later lines of a point start below its first word, not below its marker.
  const points=/^\u2003*\S+ /m.test(i.text)&&linesOf(i.text).some(o=>listOf(o.s));
  const real=W.filter(o=>!o.sheet);if(!W.length&&!points||/[\u0590-\u08ff]/.test(i.text)){jumps(tx,new Map);return real.length?flow(i,p):''}
  const L=lineH(i,p),least=Math.min(w*.9,Math.max(40,i.s*2.2));
  const nodes=[];let T='';{const k=document.createTreeWalker(tx,4);let n;while(n=k.nextNode()){nodes.push([n,T.length,n.parentElement.closest('.w')?.dataset.m||'']);T+=n.data}}
  // Widths are measured once for each word and lettering, with the writing laid out in one long line.
  let measuring=false,zoom1=1;const font=i.face+'|'+i.s+'|';
  const keyOf=(a,b)=>{let k=font;for(const[n,at,m]of nodes)if(at<b&&at+n.data.length>a)k+=m+'\u0001'+n.data.slice(Math.max(0,a-at),b-at)+'\u0001';return k};
  const spotOf=o=>{for(let k=nodes.length-1;k>=0;k--)if(nodes[k][1]<o||!k)return[nodes[k][0],Math.min(o-nodes[k][1],nodes[k][0].data.length)];return[tx,0]};
  const wideOf=(a,b)=>{if(b<=a)return 0;const key=keyOf(a,b);let v=wide1.get(key);if(v===undefined){
    if(!measuring){measuring=true;tx.classList.add('mz');zoom1=tx.getBoundingClientRect().width/tx.offsetWidth||1}
    const r=document.createRange();r.setStart(...spotOf(a+1).map((v,k)=>k?v-1:v));r.setEnd(...spotOf(b));v=r.getBoundingClientRect().width/zoom1;if(wide1.size>6000)wide1.clear();wide1.set(key,v)}return v};
  const hang=[];if(points)for(const o of linesOf(T)){const n=hangOf(o.s.replace(/\u200b/g,''));if(n){hang.push([o.at,o.at+n])}}
  // How far in a line starts, when its first word stands at letter o.
  const inset=o=>{const q=hang.findLast(v=>v[0]<=o);if(!q||o<q[1]||T.slice(q[0],o).includes('\n'))return 0;return Math.min(wideOf(...q),w*.6)};
  const toks=[];for(const m of T.matchAll(TOKEN)){const s=m[0],a=m.index;toks.push({a,b:a+s.length,e:a+s.trimEnd().length,nl:s==='\n'})}
  const big=(a,b)=>{let z=0;for(const[n,at,m]of nodes)if(m&&at<b&&at+n.data.length>a)z=Math.max(z,JSON.parse(m).k||1);return z>1?tallOf(i,p,z):null};
  // Fills one line. `from` is where the rest of a word that had to be split starts.
  // A letter can be a little wider beside a gap than inside a word, so every line keeps a few pixels to spare.
  const fill=(y,H,k,from)=>{
    const in1=hang.length&&toks[k]?inset(from||toks[k].a):0,S=stretches(W,i,y,H,w,least,in1),out={H,k,from,j:[],l:S[0]?.[0]??w,r:0};if(!S.length){met=true;return out}
    const R=S.at(-1)[1],free=S.length===1&&S[0][0]===in1&&R===w;out.r=w-R;if(!free)met=true;let s=0,x=S[0][0],P=null,U=0,B=0,ended=false;
    const put=(n,q,b,adv,brk)=>{const at=n===s?x:S[n][0];if(P===null)out.l=at;else if(n!==s)out.j.push([P.b,at-x,P.brk]);else if(P.brk)out.j.push([P.b,0,1]);x=at+adv;s=n;P={b,brk};const t=big(q,b);if(t){U=Math.max(U,t.U);B=Math.max(B,t.B)}};
    for(;;){
      const t=toks[out.k];if(!t){ended=true;break}if(t.nl){out.k++;out.from=0;ended=true;break}
      const a=out.from||t.a,ww=wideOf(a,t.e),adv=t.b>t.e?wideOf(a,t.b):ww;let n=s;while(n<S.length&&(n===s?x:S[n][0])+ww>S[n][1]-2.5)n++;
      if(n<S.length){put(n,a,t.b,adv,0);out.k++;out.from=0;continue}
      // Only a word too long for a whole line is split.
      if((ww>w-6||out.from)&&(!free||P===null)){let went=false;const cuts=cutsOf(T.slice(a,t.e));
        for(n=s;n<S.length;n++){const at=n===s?x:S[n][0],room=S[n][1]-at-3.5;let lo=0,hi=cuts.length;while(lo<hi){const m=(lo+hi+1)>>1;wideOf(a,a+cuts[m-1])<=room?lo=m:hi=m-1}
          if(lo>=(P===null&&n===S.length-1?1:2)&&lo<cuts.length){const c=cuts[lo-1];put(n,a,a+c,wideOf(a,a+c),1);out.from=a+c;went=true;break}}
        if(went)continue}
      break;
    }
    if(!ended){if(P===null){out.l=w;out.r=0}else{const t=toks[out.k],need=wideOf(out.from||t.a,t.e),rest=w-x-3.2;if(P.brk||rest>0&&(out.r||need<=rest+6||need>w*.6))out.j.push([P.b,Math.max(0,rest),P.brk])}}
    else if(P?.brk)out.j.push([P.b,0,1]);
    if(U+B>H+.5)out.H=U+B;return out;
  };
  // Every line counts up to the last one, and so does an empty line at the end that is about to be written on.
  const J=new Map,rows=[];let met=false,y=i.y+2,k=0,from=0,more=!T||T.endsWith('\n');
  for(let n=0;n<6000&&(toks[k]||more);n++){const past=!toks[k];let o=fill(y,L,k,from);if(o.H>L)o=fill(y,o.H,k,from);for(const[at,m,brk]of o.j)J.set(at,[m,brk]);rows.push([o.l,o.r,o.H]);y+=o.H;k=o.k;from=o.from;if(past&&o.l<w)more=false}
  if(measuring)tx.classList.remove('mz');if(!met&&!points){jumps(tx,new Map);return''}jumps(tx,J);
  while(rows.length&&!rows.at(-1)[0]&&!rows.at(-1)[1])rows.pop();
  if(!rows.length)return'';
  // One block at the left, stepped line by line. Separate blocks for each line confuse the browser when a narrow
  // line lies between two wide ones. The right side needs no block, because every line there ends with a gap.
  // A browser's line can sit up to two pixels low, so a step further in starts a little late.
  // Otherwise the line above would touch it and be pushed away.
  let at=0,in0=0;const pts=['0 0'];for(const[a,,h]of rows){const x=a.toFixed(2)+'px ',y=at+(a>in0?3:0);pts.push(in0.toFixed(2)+'px '+y+'px',x+y+'px',x+(at+h)+'px');at+=h;in0=a}pts.push('0 '+at+'px');
  return`<i class="fl" style="width:${w}px;height:${at}px;shape-outside:polygon(${pts.join(',')})"></i>`;
}
/* Puts the gaps into the page. The piece of text being typed is never moved or replaced, because the phone's
   keyboard is still holding on to it: whatever stands before the gap is taken out in front of it instead. */
function jumps(tx,J){
  const old=[...tx.querySelectorAll('.j')];if(!J.size&&!old.length)return;
  const S=getSelection(),held=S.rangeCount&&tx.contains(S.anchorNode)?S.anchorNode:null,one=(n,o)=>{const r=document.createRange();r.setStart(tx,0);r.setEnd(n,o);return r.toString().length},was=held&&[one(S.anchorNode,S.anchorOffset),one(S.focusNode,S.focusOffset)];
  const left=new Map(J),set=(e,[m,brk])=>{e.style.marginRight=m.toFixed(2)+'px';e.classList.toggle('jb',!!brk)};
  for(const e of old){const at=one(e,e.childNodes.length),v=left.get(at);if(v){set(e,v);left.delete(at)}else if(held&&e.contains(held))set(e,[0,0]);else e.replaceWith(...e.childNodes)}
  for(const[at,v]of[...left].sort((a,b)=>a[0]-b[0])){
    const w=document.createTreeWalker(tx,4);let n,s=0;while((n=w.nextNode())&&s+n.data.length<at)s+=n.data.length;if(!n)continue;
    if(mixing1&&n===held&&S.anchorOffset<=at-s)continue;
    const e=document.createElement('span');e.className='j';e.textContent=n.data.slice(0,at-s);n.before(e);if(at-s===n.data.length&&n!==held)n.remove();else n.deleteData(0,at-s);set(e,v);
  }
  if(was&&(!tx.contains(S.anchorNode)||one(S.anchorNode,S.anchorOffset)!==was[0]||one(S.focusNode,S.focusOffset)!==was[1])){
    const find=o=>{const w=document.createTreeWalker(tx,4);let n,s=0,z=null;while(n=w.nextNode()){if(n.data.length&&o<=s+n.data.length)return[n,o-s];s+=n.data.length;z=n}return z?[z,z.data.length]:[tx,0]};S.setBaseAndExtent(...find(was[0]),...find(was[1]))}
}
const setFlow=(i,el,p)=>{const f=weave(i,el,p);if(el.dataset.f!==f){el.querySelectorAll('.fl,.fr').forEach(x=>x.remove());el.insertAdjacentHTML('afterbegin',f);el.dataset.f=f}};
// The same for a page that is not open, such as its small picture.
function weaveIn(root,p){const any=wallsOf(p).length;p.items.forEach((i,k)=>{if(i.t==='text'&&(any||i.text)){const el=root.querySelector(`[data-k="${k}"]`);if(el)setFlow(i,el,p)}})}

/* ---- after drawing ---- */
let inkT=0;
// Decides once for every stroke. `v` is 1 when writing goes round it and 0 when it lies on top.
function judge(p,root,all){
  const l=p.ink.filter(s=>s.v===undefined);if(!l.length)return;const words=wordBoxes(p,root);for(const s of l)s.v=!all&&isMark(s,words)?0:st.look.inkOver?0:1;
  // A small stroke inside a drawing belongs to the drawing.
  for(const s of l)if(!s.v&&!s.m&&!st.look.inkOver){const b=boxOf(s);if(p.ink.some(q=>q.v&&!q.m&&near2(boxOf(q),b,-Math.min(b[2]-b[0],b[3]-b[1],4))&&boxOf(q)[2]-boxOf(q)[0]>(b[2]-b[0])*1.5&&boxOf(q)[3]-boxOf(q)[1]>(b[3]-b[1])*1.5))s.v=1}
}
// The writing moves once the pen has rested for a moment, not in the middle of a drawing.
const inkSoon=()=>{clearTimeout(inkT);inkT=setTimeout(inkRest,650)};
function inkRest(){if(!inkT)return;clearTimeout(inkT);inkT=0;if(!page||app.dataset.screen!=='editor')return;if(act)return inkSoon();roomy();before=snap();keep();actions()}
const lastDrawing=()=>{const s=page.ink.at(-1);return s&&!s.m?drawings(page.ink.filter(q=>!q.m)).find(g=>g.includes(s)):null};
function inkSwitch(){
  const g=lastDrawing();if(!g)return;const v=g.some(s=>s.v)?0:1;for(const s of g)s.v=v;inkWas=[0];roomy();did();toast(v?'Writing goes around that drawing':'That drawing lies on top of the writing');
}
// The switch shows only when the drawing and some writing share the same part of the page.
const inkChip=()=>{const g=tool==='pen'&&lastDrawing();if(!g)return'';const b=g.map(boxOf).reduce((a,c)=>[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]);if(!page.items.some(i=>(i.t==='text'||i.t==='tab')&&near2([i.x,i.y,i.x+i.w,i.y+ht(i)],b,4)))return'';return`<button class="chip" data-a="inkv">${icon(SEL.wrap[1])}${g.some(s=>s.v)?'Let text run under it':'Move text around it'}</button>`};

/* Writing: bold, italic, underline, sizes and colours for single words, lists,
   and the rule that no piece of writing may ever cover another one. */

/* ---- styled words ----
   A piece keeps its plain words in `text`. `m` lists [how many letters, style] in order,
   where a style holds b, i, u, c (colour) and k (size compared with the whole piece). */
const tidyMark=a=>{const o={};for(const k of['b','i','u'])if(a[k])o[k]=1;if(a.k&&Math.abs(a.k-1)>.01)o.k=+a.k.toFixed(4);if(a.c)o.c=a.c;return o};
function runsOf(i){if(!i.m)return i.text?[[i.text,{}]]:[];let n=0;const l=i.m.map(([len,a])=>[i.text.slice(n,n+=len),a]);if(n<i.text.length)l.push([i.text.slice(n),{}]);return l.filter(r=>r[0])}
function setRuns(i,l){
  const o=[];for(const[t,a]of l){if(!t)continue;const m=tidyMark(a),z=o.at(-1);if(z&&JSON.stringify(z[1])===JSON.stringify(m))z[0]+=t;else o.push([t,m])}
  i.text=o.map(r=>r[0]).join('');if(o.some(r=>Object.keys(r[1]).length))i.m=o.map(([t,m])=>[t.length,m]);else delete i.m;return i;
}
function splitAt(l,n){const a=[],b=[];for(const[t,m]of l){const k=Math.max(0,Math.min(t.length,n));if(k)a.push([t.slice(0,k),m]);if(k<t.length)b.push([t.slice(k),m]);n-=t.length}return[a,b]}
const styleRange=(i,a,b,f)=>{const[x,r]=splitAt(runsOf(i),a),[y,z]=splitAt(r,b-a);return setRuns(i,[...x,...y.map(([t,m])=>[t,f(m)]),...z])};
const markAt=(i,n)=>{for(const[t,m]of runsOf(i)){if(n<t.length)return m;n-=t.length}return{}};
const putIn=(i,a,b,t,m)=>{m??=a?markAt(i,a-1):i.text?markAt(i,0):{};const[x,r]=splitAt(runsOf(i),a),z=splitAt(r,b-a)[1];return setRuns(i,[...x,[t,m],...z])};
// What all the words from a to b have in common.
function marksIn(i,a,b){const l=splitAt(splitAt(runsOf(i),a)[1],b-a)[0].filter(r=>r[0].trim()).map(r=>r[1]);if(!l.length)return markAt(i,a);return{b:l.every(m=>m.b),i:l.every(m=>m.i),u:l.every(m=>m.u),k:l[0].k,c:l[0].c}}

/* Bigger words push their line down by whole lines of the paper, so the writing stays on the lines. */
function tallOf(i,p,z){
  const L=lineH(i,p),[a,d]=inkOf(i.face),A=Math.round(a*i.s),D=Math.round(d*i.s),up=(L-A-D)/2+A,dn=L-up,g=ruleOf(p)&&!i.r?ruleOf(p):1,s=i.s*z,more=s>i.s;
  const n=more?Math.max(0,Math.ceil((s*.84-up)/g-.05)):0,k=more?Math.max(0,Math.ceil((s*.24-dn)/g-.1)):0;return{U:up+n*g,B:dn+k*g,big:n||k};
}
function rich(i,p,dk,at){
  let l=runsOf(i);if(at){const[a,b]=splitAt(l,at.n);l=[...a,['\u200b',at.a],...b]}
  return l.map(([t,m])=>{
    if(!Object.keys(m).length&&t!=='\u200b')return esc(t);const s=i.s*(m.k||1),{U,B,big}=tallOf(i,p,m.k||1),v=(U-B)/2;
    const css=(m.k?`font-size:${+s.toFixed(2)}px;`:big?`font-size:${i.s}px;`:'')+(m.c?`color:${col(m.c,dk)};`:'')+(big?`vertical-align:${-v}px;`:''),h=`<span class="w${m.b?' b':''}${m.i?' i':''}${m.u?' u':''}" data-m="${esc(JSON.stringify(m))}" style="${css}">${esc(t)}</span>`;
    return big?`<span class="big" style="line-height:${U+B}px;vertical-align:${v}px">${h}</span>`:h}).join('');
}
// Reads the words and their styles back from the page.
function readRich(el){
  const l=[],w=document.createTreeWalker(el,5);let n,bad=0;
  while(n=w.nextNode()){if(n.nodeType===3){const o=n.parentElement.closest('.w');if(!o&&n.parentElement!==el&&!n.parentElement.classList.contains('j'))bad=1;l.push([n.data.replace(/\u200b/g,'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' '),o?JSON.parse(o.dataset.m):{}])}
    else if(n.tagName==='BR')l.push(['\n',l.at(-1)?.[1]||{}]);else if(n.tagName!=='SPAN'||!/^(w|big|j)\b/.test(n.className)){bad=1;if(/^(DIV|P)$/.test(n.tagName)&&l.some(r=>r[0]))l.push(['\n',{}])}}
  // The page needs one extra line break to show an empty last line. It is not part of the words.
  for(let k=l.length-1;k>=0;k--)if(l[k][0]){l[k][0]=l[k][0].replace(/\n$/,'');break}
  return{l,bad};
}
const shownHtml=(i,p,dk,at)=>rich(i,p,dk,at)+(i.text.endsWith('\n')?'\n':'');
const placeIn=(el,node,off)=>{const r=document.createRange();r.setStart(el,0);r.setEnd(node,off);return r.toString().replace(/\u200b/g,'').length+r.cloneContents().querySelectorAll('br').length};
function selIn(el,i){const s=getSelection();if(!s.rangeCount||!el.contains(s.anchorNode))return[i.text.length,i.text.length];const r=s.getRangeAt(0),n=i.text.length;return[Math.min(n,placeIn(el,r.startContainer,r.startOffset)),Math.min(n,placeIn(el,r.endContainer,r.endOffset))]}
function rangeIn(el,a,b){
  const r=document.createRange(),w=document.createTreeWalker(el,4);let n,at=0,go=0,last=null;r.selectNodeContents(el);r.collapse(false);
  while(n=w.nextNode()){const len=n.data.replace(/\u200b/g,'').length;if(!go&&(a<at+len||a===b&&a===at+len&&len)){r.setStart(n,a-at);go=1;if(a===b){r.collapse(true);return r}}if(go&&b<=at+len){r.setEnd(n,b-at);return r}at+=len;last=n}
  return r;
}
function setSel(el,a,b,at){
  const s=getSelection();let r;if(at){const w=document.createTreeWalker(el,4);let n;while(n=w.nextNode())if(n.data==='\u200b'){r=document.createRange();r.setStart(n,1);r.collapse(true);break}}
  r||=rangeIn(el,a,b);s.removeAllRanges();s.addRange(r);
}

/* ---- lists ---- */
const LISTS=[['','No list','None'],['\u2022','Dots'],['\u27a4','Pointers'],['\u25e6','Circles'],['\u25aa','Squares'],['\u2013','Dashes'],['\u2192','Arrows'],['\u2605','Stars'],['\u2713','Ticks'],['\u2610','Checklist'],['1','Numbers','1.'],['a','Letters','a)'],['i','Roman numbers','i.']];
/* A point under a point starts with wide spaces, two for each step in. They are part of the plain words, so a page
   from an earlier version needs no change. */
const STEP='\u2003\u2003',DEEP=5;
const BULLET=/^(\u2003*)(?:([\u2022\u27a4\u25e6\u25aa\u2013\u2192\u2605\u2713\u2610\u2611]) |(\d+)\. |([a-z])\) |([ivxl]+)\. )/;
const roman=n=>{let s='';for(const[v,t]of[[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']])while(n>=v){s+=t;n-=v}return s};
const bullet=(k,n)=>k==='1'?n+'. ':k==='a'?String.fromCharCode(97+(n-1)%26)+') ':k==='i'?roman(n)+'. ':k?k+' ':'';
const startOf=(k,n,lv)=>k?STEP.repeat(lv)+bullet(k,n):'';
// The kind of point a line is: its marker, how far in it is, its number, and how many letters that takes.
function listOf(line){const m=line.match(BULLET);if(!m)return null;const v=m[5]&&[...Array(89).keys()].find(n=>roman(n)===m[5]);return{k:m[2]?m[2]==='\u2611'?'\u2610':m[2]:m[3]?'1':m[4]?'a':'i',lv:Math.min(DEEP,m[1].length>>1),len:m[0].length,n:m[2]?0:m[3]?+m[3]:m[4]?m[4].charCodeAt()-96:v||1}}
const linesOf=t=>{let at=0;return t.split('\n').map(s=>{const o={at,s};at+=s.length+1;return o})};
const lineAt=(l,n)=>l.findLastIndex(o=>o.at<=n);
// Changes the start of a line and keeps the caret beside the same letter.
function relabel(i,o,t,c){const old=listOf(o.s)?.len||0;putIn(i,o.at,o.at+old,t,markAt(i,o.at+old)||{});return c.map(v=>v<o.at?v:v<=o.at+old?o.at+t.length:v+t.length-old)}
// Puts the numbers of the whole list around a line back in order. Each group of points under a point counts from one.
function recount(i,from,c){
  let l=linesOf(i.text),x=Math.max(0,Math.min(from,l.length-1));while(x&&listOf(l[x-1].s))x--;const at=[];
  for(let k=x;k<l.length;k++){const m=listOf(l[k].s);if(!m){if(k<from)continue;break}
    at.length=Math.min(at.length,m.lv+1);const z=at[m.lv],n=!m.n?0:z?.k===m.k?z.n+1:k===x?m.n:1;at[m.lv]={k:m.k,n};if(n!==m.n){c=relabel(i,l[k],startOf(m.k,n,m.lv),c);l=linesOf(i.text)}}
  return c;
}
// The marker that points at this depth already have, looking up from a line to the end of their group.
function markAbove(l,x,lv){for(let k=x-1;k>=0;k--){const m=listOf(l[k].s);if(!m||m.lv<lv)return null;if(m.lv===lv)return m.k}return null}
const UNDER={'\u2022':'\u27a4','\u27a4':'\u25e6','\u25e6':'\u25aa','\u25aa':'\u2013','\u2013':'\u2022','\u2192':'\u25e6','1':'a','a':'i','i':'1','\u2610':'\u2610'};
// Gives the chosen lines a marker. With only a caret, the points beside this one change with it.
function setList(i,a,b,k){
  let l=linesOf(i.text),x=lineAt(l,a),y=lineAt(l,b>a?b-1:b),c=[a,b];const was=listOf(l[x].s),up=x?listOf(l[x-1].s):null;
  // An empty line below a point, with a new marker, starts a group of points under it.
  if(a===b&&k&&up&&l[x].s.length===(was?.len||0)&&!(was&&was.lv>up.lv)){
    let lv=-1;for(let j=x-1;j>=0;j--){const m=listOf(l[j].s);if(!m)break;if(m.k===k){lv=m.lv;break}}
    if(was?.k!==k){c=relabel(i,l[x],startOf(k,1,lv<0?Math.min(DEEP,up.lv+1):lv),c);return recount(i,x,c)}}
  let pick=[];for(let j=x;j<=y;j++)pick.push(j);
  if(a===b&&was){pick=[x];for(const by of[-1,1])for(let j=x+by;l[j];j+=by){const m=listOf(l[j].s);if(!m||m.lv<was.lv||m.lv===was.lv&&m.k!==was.k)break;if(m.lv===was.lv)pick.push(j)}pick.sort((p,q)=>p-q)}
  if(k&&pick.some(j=>l[j].s)&&pick.every(j=>!l[j].s||listOf(l[j].s)?.k===k))k='';
  for(const j of pick){l=linesOf(i.text);if(pick.length>1&&!l[j].s)continue;c=relabel(i,l[j],startOf(k,1,listOf(l[j].s)?.lv||0),c)}
  // A new list carries on the numbers right above it, and otherwise starts at one.
  return recount(i,k?x:y+1,c);
}
// Moves points one step in or out. The points under a point go with it.
function stepList(i,a,b,by){
  let l=linesOf(i.text),x=lineAt(l,a),y=lineAt(l,b>a?b-1:b),c=[a,b];const me=listOf(l[x].s),up=x?listOf(l[x-1].s):null;
  if(!me){if(by<0||x!==y)return null;c=relabel(i,l[x],startOf(up?UNDER[up.k]||'\u2022':'\u2022',1,up?Math.min(DEEP,up.lv+1):0),c);return recount(i,x,c)}
  if(by<0&&!me.lv||by>0&&me.lv>=Math.min(DEEP,up?up.lv+1:1))return null;
  if(x===y)while(l[y+1]&&(listOf(l[y+1].s)?.lv??-1)>me.lv)y++;
  for(let j=x;j<=y;j++){l=linesOf(i.text);const m=listOf(l[j].s);if(!m)continue;const lv=Math.max(0,Math.min(DEEP,m.lv+by));if(lv===m.lv)continue;
    const k=markAbove(l,j,lv)||(by>0?UNDER[m.k]||m.k:Object.keys(UNDER).find(q=>UNDER[q]===m.k)||m.k),s=l[j].s[m.lv*2]==='\u2611'&&k==='\u2610'?'\u2611':k;c=relabel(i,l[j],startOf(s,1,lv),c)}
  return recount(i,x,c);
}
// Enter carries the list on. On an empty point it goes one step out, and from the first step it ends the list.
function listEnter(i,a,b){
  if(a!==b){putIn(i,a,b,'');b=a}const l=linesOf(i.text),x=lineAt(l,a),o=l[x],m=listOf(o.s);if(!m||a<o.at+m.len)return null;
  if(o.s.length===m.len)return listBack(i,a);
  const t='\n'+startOf(m.k,m.n+1,m.lv);putIn(i,a,a,t);return recount(i,x+1,[a+t.length,a+t.length]);
}
// Deleting at the start of a point does the same.
function listBack(i,a){const l=linesOf(i.text),x=lineAt(l,a),m=listOf(l[x].s);if(!m||a>l[x].at+m.len)return null;return m.lv?stepList(i,a,a,-1):recount(i,x+1,relabel(i,l[x],'',[a,a]))}
// Where the second line of a point starts: how many letters stand before its first word.
const hangOf=s=>{const m=s.match(BULLET);return m?m[0].length+s.slice(m[0].length).match(/^[^\S\n]*/)[0].length:0};

/* ---- writing never covers writing ---- */
// The space the letters themselves take up, line by line.
function lettersOf(i,el,p){
  const tx=el.querySelector('.tx');if(!tx?.offsetWidth)return null;const was=el.style.cssText;if(i.r){el.style.transition='none';el.style.transform='none'}
  const o=tx.getBoundingClientRect(),k=o.width/tx.offsetWidth,[a]=inkOf(i.face),X=i.x+4,Y=i.y+2,l=[],w=document.createTreeWalker(tx,4),r=document.createRange();let n;
  while(n=w.nextNode()){if(!n.data.trim())continue;const m=n.parentElement.closest('.w'),s=i.s*(m?JSON.parse(m.dataset.m).k||1:1);r.selectNodeContents(n);for(const q of r.getClientRects())if(q.width>1)l.push({x0:X+(q.left-o.left)/k,x1:X+(q.right-o.left)/k,y0:Y+(q.top-o.top)/k+(a-.72)*s,y1:Y+(q.top-o.top)/k+(a+.19)*s})}
  // An empty line at the end is about to be written on.
  if(!i.text||i.text.endsWith('\n')){const b=Y+tx.offsetHeight-lineH(i,p)+drop0(i,p)-2;l.push({x0:X,x1:X+40,y0:b-.72*i.s,y1:b+.19*i.s})}
  if(!i.r)return l;el.style.cssText=was;const cx=i.x+el.offsetWidth/2,cy=i.y+el.offsetHeight/2,c=Math.cos(i.r*Math.PI/180),s=Math.sin(i.r*Math.PI/180);
  return l.flatMap(b=>{const q=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]].map(([x,y])=>[cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c]),t=Math.min(...q.map(v=>v[1])),e=Math.max(...q.map(v=>v[1])),out=[];for(let y=t;y<e;y+=6){const v=across(q,y,Math.min(e,y+6));if(v)out.push({x0:v[0],x1:v[1],y0:y,y1:Math.min(e,y+6)})}return out});
}
const clash=(a,b)=>a.x0<b.x1+5&&b.x0<a.x1+5&&a.y0<b.y1+.5&&b.y0<a.y1+.5;
// Moves writing down to the next free line until nothing touches. `own` is the piece in your hands:
// while you type it stays put and the others make room.
function spread(p,root,own,typingNow){
  const el=i=>root.querySelector(`[data-k="${p.items.indexOf(i)}"]`),g=ruleOf(p),kind=new Map(p.items.map(i=>[i,partOf(p,i)]));
  const l=p.items.filter(i=>i.t==='text'&&el(i)).sort((a,b)=>typingNow&&(a===own||b===own)?(a===own?-1:1):(a.y+drop0(a,p)-(a===own?10:0))-(b.y+drop0(b,p)-(b===own?10:0)));
  // `py` is where a piece was before others pushed it down. It goes back there when there is room again.
  if(own&&!typingNow)delete own.py;const was=new Map(l.map(i=>[i,i.y]));for(const i of l)if(i!==own&&i.py!==undefined){i.y=i.py;if(!i.r)lay(i,el(i),p)}
  const done=[],moved=[];
  for(const i of l){
    // Nothing can be in the way of the only piece of writing.
    const e=el(i),y=i.y;if(l.length>1)for(let k=0;k<200;k++){
      const me=lettersOf(i,e,p);if(!me)return false;let need=0;for(const q of done)if((kind.get(q.i)==='sum')===(kind.get(i)==='sum'))for(const b of q.l)for(const m of me)if(clash(m,b))need=Math.max(need,b.y1-m.y0+1);
      if(!need){done.push({i,l:me});break}i.y+=g&&!i.r?Math.ceil(need/g)*g:need+i.s*.3;if(!i.r)lay(i,e,p)}
    if(i!==own){if(i.y>y+.01)i.py=y;else delete i.py}if(Math.abs(i.y-was.get(i))>.01)moved.push(i)}
  const S=sumAt(p);roomForSum(p,i=>i.t==='text'?(el(i)?.querySelector('.tx').offsetHeight||36)+4:i.h,kind);const sum=sumAt(p)!==S;
  if(sum){const s=root.querySelector('.sum'),k=root.querySelector('.ink');if(s)s.style.top=sumAt(p)+'px';const q=root.querySelector('.h-sum');if(q)q.style.top=sumAt(p)+'px';if(k)k.innerHTML=p.ink.map(s=>inkEl(s,isDark(p))).join('')}
  for(const i of sum?p.items:moved){const e=el(i);if(!e||i===own&&typingNow)continue;e.classList.add('slide');e.style.transform=`translate(${i.x}px,${i.y}px) rotate(${i.r||0}deg)`}
  return sum||!!moved.length;
}
// Checks a page that is not on the screen, such as one from an earlier version.
function clearUp(p){
  if(p.items.filter(i=>i.t==='text').length<2)return false;const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0;width:2000px;visibility:hidden;pointer-events:none;contain:layout';
  d.innerHTML=p.items.map((i,n)=>i.t==='text'?itemHtml(i,n,false,p):'').join('');document.body.append(d);weaveIn(d,p);const r=spread(p,d);d.remove();return r;
}

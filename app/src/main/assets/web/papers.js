/* What each paper does: lines that hold writing, text that flows round pictures,
   squares that straighten shapes and carry graphs, and Cornell pages you can test yourself with. */

/* ---- writing sits on the lines ---- */
const ruleOf=p=>p.paper==='lined'||p.paper==='cornell'?p.gap||32:p.paper==='graph'||p.paper==='dots'?20:0;
const squared=p=>p.paper==='graph'||p.paper==='dots';
const FONT={hand:'400 100px Kalam',print:'560 100px "Mona Sans"',wide:'780 100px "Mona Sans"',book:'400 100px "Young Serif"',brush:'400 100px "Caveat Brush"',type:'400 100px "Courier Prime"',calibri:'400 100px Carlito',times:'400 100px Tinos',din:'400 100px DINish'};
let tall={};const inkOf=face=>tall[face]??=(()=>{const x=document.createElement('canvas').getContext('2d');x.font=FONT[face]||FONT.hand;const m=x.measureText('Hg');return[m.fontBoundingBoxAscent/100,m.fontBoundingBoxDescent/100]})();
const lineH=(i,p)=>{const g=ruleOf(p),k=i.face==='wide'?.93:1.1;return g&&!i.r?g*Math.max(1,Math.ceil((i.s*k-.5)/g)):Math.round(i.s*(i.face==='wide'?1:1.36))};
// Distance from the top of a piece of writing to the line its first words stand on.
const drop0=(i,p)=>{const[a,d]=inkOf(i.face),A=Math.round(a*i.s),D=Math.round(d*i.s);return 2+(lineH(i,p)-A-D)/2+A};
const restAt=p=>p.paper==='graph'?-1:p.paper==='dots'?10:-3;
function sit(i,p){
  const g=ruleOf(p);if(i.r)return i;if(!g)return offGap(i,p);
  if(i.t==='text'){const b=drop0(i,p),o=restAt(p);i.y=Math.max(0,Math.round((i.y+b-o)/g))*g+o-b;if(i.y<-g)i.y+=g;offGap(i,p)}
  else if(i.t==='tab')i.y=Math.max(0,Math.round(i.y/g))*g;
  else if(i.t==='plot'&&squared(p)){const o=p.paper==='dots'?10:0,n=i.w0/20,c=Math.max(10,Math.round(i.w/n/10)*10);i.w=c*n;i.h=c*i.h0/20;i.x=Math.round((i.x-o)/20)*20+o;i.y=Math.round((i.y-o)/20)*20+o}
  return i;
}
// The top of a new piece of writing so that it stands on the line that was tapped.
const onLine=(y,i,p)=>{const g=ruleOf(p);return g?Math.floor(y/g)*g+g+restAt(p)%g-(p.paper==='dots'?g:0)-drop0(i,p):y-i.s*.7};

/* ---- text goes round pictures ---- */
function outline(o){
  const cx=o.x+o.w/2,cy=o.y+o.h/2,a=(o.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=o.w/2,h=o.h/2;
  const l=o.shape==='circle'||o.t==='stk'?Array.from({length:20},(_,k)=>[Math.cos(k*.31416)*w*.96,Math.sin(k*.31416)*h*.96]):[[-w,-h],[w,-h],[w,h],[-w,h]];
  return l.map(([x,y])=>[cx+x*c-y*s,cy+x*s+y*c]);
}
// How far a shape reaches across one line of writing.
function across(l,y0,y1){
  let a=1e9,b=-1e9;const see=x=>{if(x<a)a=x;if(x>b)b=x};
  l.forEach((p,k)=>{const q=l[(k+1)%l.length];if(p[1]>=y0&&p[1]<=y1)see(p[0]);for(const y of[y0,y1])if((p[1]-y)*(q[1]-y)<0)see(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]))});return a<=b?[a,b]:null;
}
// For every line, leaves out the part a picture covers and writes in the wider side.
function flow(i,p){
  if(i.r)return'';const top=i.y+2,left=i.x+4,w=i.w-8,h=lineH(i,p);
  const l=p.items.filter(o=>o.t!=='text'&&!o.over&&o.x<i.x+i.w+o.h&&o.x+o.w+o.h>i.x).map(outline).filter(o=>o.some(q=>q[1]>top));if(!l.length)return'';
  const end=Math.max(...l.flat().map(q=>q[1])),rows=[];
  for(let n=0;n<160&&top+n*h<end;n++){
    const y=top+n*h,hits=l.map(o=>across(o,y+h*.12,y+h*.92)).filter(Boolean).map(([a,b])=>[a-left-9,b-left+9]).filter(([a,b])=>b>0&&a<w).sort((a,b)=>a[0]-b[0]);
    let at=0,best=[0,0];for(const[a,b]of[...hits,[w,w]]){if(a-at>best[1]-best[0])best=[at,a];at=Math.max(at,b)}
    if(!hits.length)best=[0,w];else if(best[1]-best[0]<Math.min(w*.9,Math.max(44,i.s*3.2)))best=[w,w];
    rows.push([best[0],w-best[1]]);
  }
  while(rows.length&&!rows.at(-1)[0]&&!rows.at(-1)[1])rows.pop();
  return rows.map(([a,b])=>`<i class="fl" style="height:${h}px;width:${a.toFixed(1)}px"></i><i class="fr" style="height:${h}px;width:${b.toFixed(1)}px"></i>`).join('');
}

/* ---- squares straighten what you draw ---- */
function corners(p,e){
  if(p.length<3)return p;const a=p[0],b=p.at(-1),n=Math.hypot(b[0]-a[0],b[1]-a[1]);let m=0,k=0;
  for(let i=1;i<p.length-1;i++){const d=n<1?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/n;if(d>m){m=d;k=i}}
  return m>e?[...corners(p.slice(0,k+1),e).slice(0,-1),...corners(p.slice(k),e)]:[a,b];
}
const between=(l)=>l.slice(1).flatMap((b,k)=>{const a=l[k],n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));return Array.from({length:n+(k===l.length-2?1:0)},(_,j)=>[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])});
// Returns straightened points, or null when the stroke is a word or a curve.
function straighten(s,p){
  const q=s.p,o=p.paper==='dots'?10:0,g=squared(p)?20:0,at=v=>g?Math.round((v-o)/g)*g+o:v,pin=c=>[at(c[0]),at(c[1])];if(q.length<4)return null;
  const xs=q.map(c=>c[0]),ys=q.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),size=Math.hypot(x1-x0,y1-y0);if(size<46)return null;
  let len=0;for(let i=1;i<q.length;i++)len+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);const gapE=Math.hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1]);
  if(gapE/len>.9&&corners(q,Math.max(5,Math.min(16,size*.05))).length===2){let a=pin(q[0]),b=pin(q.at(-1));if(!g){if(Math.abs(a[1]-b[1])<size*.06)b[1]=a[1];if(Math.abs(a[0]-b[0])<size*.06)b[0]=a[0]}return a[0]===b[0]&&a[1]===b[1]?null:between([a,b])}
  if(gapE<len*.16&&size>56){
    const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)/2,ry=(y1-y0)/2,off=q.map(c=>Math.hypot((c[0]-cx)/rx,(c[1]-cy)/ry)),bad=off.reduce((t,v)=>t+Math.abs(v-1),0)/off.length;
    if(bad<.075){const same=Math.abs(rx-ry)<Math.max(rx,ry)*.22,half=v=>g?Math.max(10,Math.round(v/10)*10):v,R=same?half((rx+ry)/2):0,a=R||half(rx),b=R||half(ry),fix=(v,r)=>g?(r%20?Math.round((v-o-10)/20)*20+10+o:at(v)):v,X=fix(cx,a),Y=fix(cy,b);return Array.from({length:65},(_,k)=>[X+a*Math.cos(k/64*6.2832),Y+b*Math.sin(k/64*6.2832)])}
    // Start at the point farthest from the middle, so a corner is never cut in half.
    let k=0;q.forEach((c,i)=>{if(Math.hypot(c[0]-cx,c[1]-cy)>Math.hypot(q[k][0]-cx,q[k][1]-cy))k=i});const ring=[...q.slice(k),...q.slice(0,k+1)],m=Math.floor(ring.length/2),c=[...corners(ring.slice(0,m+1),size*.09).slice(0,-1),...corners(ring.slice(m),size*.09)];
    let v=c.slice(0,-1).filter((b,i,l)=>{const a=l[(i+l.length-1)%l.length],d=l[(i+1)%l.length],t=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(d[1]-b[1],d[0]-b[0]);return Math.abs(Math.sin(t))>.38});
    if(v.length===4&&v.every(([x,y])=>Math.min(Math.abs(x-x0),Math.abs(x-x1))<rx*.4&&Math.min(Math.abs(y-y0),Math.abs(y-y1))<ry*.4))v=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    if(v.length<3||v.length>6)return null;v=v.map(pin);return between([...v,v[0]]);
  }
  const c=corners(q,size*.06);if(c.length<=4){const v=c.map(pin);if(new Set(v.map(String)).size===v.length)return between(v)}
  return null;
}

/* ---- handwriting moves onto the lines ---- */
function neaten(p){
  const g=ruleOf(p),box=p.ink.map((s,k)=>{let a=1e9,b=-1e9,t=1e9,d=-1e9;for(const[x,y]of s.p){a=Math.min(a,x);b=Math.max(b,x);t=Math.min(t,y);d=Math.max(d,y)}return{k,a,b,t,d}}).filter(o=>!p.ink[o.k].m&&o.d-o.t<g*2.6&&o.b-o.a<g*9);
  const words=[];for(const o of box.sort((x,y)=>x.k-y.k)){const w=words.find(w=>o.a<w.b+g*.45&&o.b>w.a-g*.45&&o.t<w.d+g*.12&&o.d>w.t-g*.3);if(w){w.l.push(o);w.a=Math.min(w.a,o.a);w.b=Math.max(w.b,o.b);w.t=Math.min(w.t,o.t);w.d=Math.max(w.d,o.d)}else words.push({...o,l:[o]})}
  let n=0;for(const w of words){if(w.d-w.t>g*2.6)continue;const tallest=w.d-w.t,k=Math.min(1,g*1.15/tallest),feet=w.l.map(o=>o.d).filter(v=>v>w.t+tallest*.45).sort((a,b)=>a-b),foot=feet[Math.floor(feet.length/2)]??w.d,line=Math.max(1,Math.round((foot-restAt(p))/g))*g+restAt(p);if(Math.abs(line-foot)<1&&k===1)continue;n++;
    for(const o of w.l)p.ink[o.k]={...p.ink[o.k],p:p.ink[o.k].p.map(([x,y,...z])=>[+(w.a+(x-w.a)*k).toFixed(1),+(line+(y-foot)*k).toFixed(1),...z])}}
  return n;
}

/* ---- graphs ---- */
// Reads a formula such as 2x^2 - 3sin(x). No page code is ever run from what is typed.
function formula(src){
  const t=src.toLowerCase().replace(/^\s*(y|f\(x\))\s*=/,'').replace(/²/g,'^2').replace(/³/g,'^3').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').match(/\d*\.?\d+|sin|cos|tan|sqrt|log|ln|abs|exp|pi|e|x|[-+*/^()]|\S/g)||[];let k=0;
  const F={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,log:Math.log10,ln:Math.log,abs:Math.abs,exp:Math.exp},no=()=>{throw Error('formula')};
  const sum=()=>{let a=prod();while(t[k]==='+'||t[k]==='-'){const o=t[k++],l=a,r=prod();a=o==='+'?x=>l(x)+r(x):x=>l(x)-r(x)}return a};
  const starts=()=>k<t.length&&/^([\d.]|[a-z]|\()/.test(t[k]);
  const prod=()=>{let a=sign();while(t[k]==='*'||t[k]==='/'||starts()){const o=/[*/]/.test(t[k])?t[k++]:'*',l=a,r=sign();a=o==='*'?x=>l(x)*r(x):x=>l(x)/r(x)}return a};
  const sign=()=>{if(t[k]==='-'){k++;const a=sign();return x=>-a(x)}if(t[k]==='+')k++;return pow()};
  const pow=()=>{const a=atom();if(t[k]!=='^')return a;k++;const b=sign();return x=>a(x)**b(x)};
  const atom=()=>{const c=t[k++];if(c==='('){const a=sum();if(t[k++]!==')')no();return a}if(c==='x')return x=>x;if(c==='pi')return()=>Math.PI;if(c==='e')return()=>Math.E;if(F[c]){const f=F[c];let a;if(t[k]==='('){k++;a=sum();if(t[k++]!==')')no()}else a=pow();return x=>f(a(x))}if(c!==undefined&&/^[\d.]+$/.test(c)&&isFinite(+c)){const n=+c;return()=>n}no()};
  if(!t.length)no();const f=sum();if(k<t.length)no();return f;
}
const neat=n=>String(+(+n).toFixed(2)).replace('-','\u2212');
function ticks(a,b,max){if(a===b){a-=1;b+=1}const raw=(b-a)/max,m=10**Math.floor(Math.log10(raw)),d=[1,2,5,10].map(k=>k*m).find(k=>(Math.ceil(b/k-1e-9)-Math.floor(a/k+1e-9))<=max)||20*m;return[Math.floor(a/d+1e-9)*d,Math.ceil(b/d-1e-9)*d,d]}
// Works out the axes so that every step is exactly one square of the paper.
function makePlot(o){
  const fs=o.fn.map(formula),[x0,x1,dx]=ticks(o.a,o.b,14);let v=o.pts.map(q=>q[1]);
  for(const f of fs){const l=Array.from({length:281},(_,k)=>f(x0+(x1-x0)*k/280)).filter(isFinite).sort((a,b)=>a-b);if(!l.length)continue;const p=k=>l[Math.floor((l.length-1)*k)],mid=p(.85)-p(.15)||1;v.push(Math.max(l[0],p(.15)-mid*2.5),Math.min(l.at(-1),p(.85)+mid*2.5))}
  if(!v.length)throw Error('empty');const[y0,y1,dy]=ticks(Math.min(0,...v),Math.max(0,...v),14),w=((x1-x0)/dx+2)*20,h=((y1-y0)/dy+3)*20;
  return{t:'plot',...o,x0,x1,dx,y0,y1,dy,w:Math.round(w),h:Math.round(h),w0:Math.round(w),h0:Math.round(h),r:0};
}
function bestFit(l){const n=l.length,mx=l.reduce((s,q)=>s+q[0],0)/n,my=l.reduce((s,q)=>s+q[1],0)/n,xx=l.reduce((s,q)=>s+(q[0]-mx)**2,0),xy=l.reduce((s,q)=>s+(q[0]-mx)*(q[1]-my),0),yy=l.reduce((s,q)=>s+(q[1]-my)**2,0);if(!xx)return null;const m=xy/xx;return{m,c:my-m*mx,r2:yy?xy*xy/xx/yy:1}}
function keyPoints(f,a,b){
  const out=[],n=600,h=(b-a)/n,add=(x,y)=>{if(isFinite(y)&&!out.some(q=>Math.abs(q[0]-x)<h*6&&Math.abs(q[1]-y)<Math.abs(h)*6))out.push([x,y])};
  for(let k=0;k<n&&out.length<5;k++){const x=a+k*h,u=f(x),v=f(x+h),w=f(x+2*h);if(![u,v].every(isFinite))continue;
    if(Math.abs(u)<1e-9)add(x,0);else if(u*v<0){let p=x,q=x+h;for(let j=0;j<40;j++){const m=(p+q)/2;f(m)*u>0?p=m:q=m}if(Math.abs(f((p+q)/2))<Math.abs(u)+Math.abs(v)&&Math.abs(f((p+q)/2))<1e-3)add((p+q)/2,0)}
    if(isFinite(w)&&k<n-2&&(v-u)*(w-v)<0&&Math.abs(v-u)<1e3*h){let p=x,q=x+2*h;const up=v>u?1:-1;for(let j=0;j<60;j++){const m1=p+(q-p)/3,m2=q-(q-p)/3;f(m1)*up<f(m2)*up?p=m1:q=m2}add((p+q)/2,f((p+q)/2))}}
  return out;
}
function plotSvg(i,dk){
  const n=(i.x1-i.x0)/i.dx,X=x=>20+(x-i.x0)/i.dx*20,Y=y=>40+(i.y1-y)/i.dy*20,W=i.w0,R=i.h0,ax=X(Math.min(i.x1,Math.max(i.x0,0))),ay=Y(Math.min(i.y1,Math.max(i.y0,0))),ink=col(INK,dk),C=[BLUE,RED,GREEN].map(c=>col(c,dk)),id='c'+uid(),g=n>10?2:1;let s='',lab='';const used=[],free=(x,y,t,z)=>{const w=t.length*z*.56,b=[x-w/2-2,y-z,x+w/2+2,y+3];if(used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))return false;used.push(b);return true};
  const bg=dk?'#141017':'#fff',tx=(x,y,t,a='middle',c=ink,z=10.5)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" fill="${c}" font-size="${z}" font-weight="650" stroke="${bg}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(t)}</text>`;
  for(let k=0;k<=n+.01;k++){const v=i.x0+k*i.dx;s+=`<path d="M${X(v)} ${ay-3}v6" stroke="${ink}" stroke-width="1.4"/>`;if(Math.abs(v)>1e-9&&Math.round(v/i.dx)%g===0){s+=tx(X(v),ay+14,neat(v));free(X(v),ay+14,neat(v),10)}}
  const m=(i.y1-i.y0)/i.dy,gy=m>10?2:1;for(let k=0;k<=m+.01;k++){const v=i.y0+k*i.dy;s+=`<path d="M${ax-3} ${Y(v)}h6" stroke="${ink}" stroke-width="1.4"/>`;if(Math.abs(v)>1e-9&&Math.round(v/i.dy)%gy===0){s+=tx(ax-6,Y(v)+3.7,neat(v),ax<26?'middle':'end');free(ax-14,Y(v)+3.7,neat(v),10)}}
  s+=`<path d="M${X(i.x0)-8} ${ay}H${X(i.x1)+12}m-6-4 6 4-6 4M${ax} ${Y(i.y0)+8}V${Y(i.y1)-12}m-4 6 4-6 4 6" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const line=(f,c)=>{let d='',pen=0,was=0;for(let k=0;k<=480;k++){const x=i.x0+(i.x1-i.x0)*k/480,y=f(x);if(!isFinite(y)||Math.abs(y-was)>(i.y1-i.y0)*1.5&&pen){pen=0;was=y;continue}d+=`${pen?'L':'M'}${X(x).toFixed(1)} ${Math.max(-900,Math.min(1900,Y(y))).toFixed(1)}`;pen=1;was=y}return`<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#${id})"/>`};
  i.fn.forEach((t,k)=>{const f=formula(t),c=C[k%3];s+=line(f,c);lab+=tx(10+k*W/2,16,'y = '+t.replace(/^\s*y\s*=\s*/,''),'start',c,12.5);if(i.keys)for(const[x,y]of keyPoints(f,i.x0,i.x1)){if(y>i.y1||y<i.y0)continue;s+=`<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="${c}"/>`;const t=`(${neat(x)}, ${neat(y)})`,hw=t.length*3.1,cx=Math.max(hw+2,Math.min(W-hw-2,X(x)));for(const[a,b]of[[0,-9],[0,18],[hw+8,-7],[-hw-8,-7],[hw+8,14],[-hw-8,14],[0,29]]){const px=cx+a,py=Y(y)+b;if(px<hw||px>W-hw||py<30||py>R)continue;if(free(px,py,t,11)){lab+=tx(px,py,t,'middle',c,11);break}}}});
  if(i.pts.length){const b=i.fit&&i.pts.length>1&&bestFit(i.pts);if(b){s+=line(x=>b.m*x+b.c,C[0]);lab+=tx(10,16,`best line y = ${neat(b.m)}x ${b.c<0?'\u2212':'+'} ${neat(Math.abs(b.c))}, R² ${+b.r2.toFixed(3)}`,'start',C[0],12.5)}s+=i.pts.map(([x,y])=>`<path d="M${X(x)-4.5} ${Y(y)-4.5}l9 9m0-9-9 9" stroke="${C[1]}" stroke-width="2.6" stroke-linecap="round"/>`).join('')}
  return`<svg viewBox="0 0 ${W} ${R}" style="width:100%;height:100%;stroke:none;overflow:visible;font-family:'Mona Sans',sans-serif"><clipPath id="${id}"><rect x="14" y="34" width="${W-28}" height="${R-48}"/></clipPath>${s}${lab}</svg>`;
}

/* ---- Cornell pages: questions, notes and a summary ---- */
// The red line leaves just enough room for a question number. A note from before keeps its wide column when it holds
// longer words, and either can be chosen for a note. EDGE is the wide one.
const EDGE=104,SLIM=44,edgeOf=p=>p.eg||SLIM;
const asksOf=(p,e)=>p.items.filter(i=>i.y<sumAt(p)-14&&(i.t==='text'?i.x+4<e&&i.w<=e+20:i.t!=='tab'&&i.x+i.w/2<e));
// Whether everything left of the line still fits when the line moves in.
const slimOk=p=>asksOf(p,EDGE).every(i=>i.t==='text'&&i.text.split('\n').every(l=>l.trim().length<4))&&!p.ink.some(s=>s.p.some(q=>q[1]<sumAt(p)&&q[0]>SLIM-2)&&s.p.some(q=>q[0]<EDGE-6)&&boxOf(s)[2]<EDGE+20);
function setEdge(p,e){
  const was=p.eg,S=sumAt(p),ask=new Set(asksOf(p,was||EDGE));p.eg=e;
  for(const i of p.items){if(i.t!=='text'||i.r||i.y>=S-14)continue;if(ask.has(i)){Object.assign(i,askBox(p));continue}
    if(was?Math.abs(i.x-was-2)<6:i.x<=EDGE+8){const end=i.x+i.w;i.x=e+2;i.w=Math.max(end-i.x,372-i.x)}}
}
const askBox=p=>edgeOf(p)===SLIM?{x:0,w:SLIM}:{x:8,w:EDGE-12};
// On other paper the writing goes back to the left side.
function noEdge(p){const e=edgeOf(p);for(const i of p.items)if(i.t==='text'&&!i.r&&Math.abs(i.x-e-2)<6&&i.w>140){i.w+=i.x-4;i.x=4}delete p.eg}
// Notes that have no line yet get one the first time they are Cornell notes.
const edge0=p=>{if(p.paper==='cornell'&&!p.eg)setEdge(p,slimOk(p)?SLIM:EDGE)};
const sumAt=p=>{if(p.sumY)return p.sumY;const s=sheetOf(p),g=ruleOf(p)||1;return s.all+Math.floor((s.h-224)/g)*g};
const part=(p,x,y)=>p.paper!=='cornell'?null:y>=sumAt(p)?'sum':x<edgeOf(p)?'ask':'note';
const partOf=(p,i)=>part(p,i.x+Math.min(i.w,60)/2,i.y+14);
// Long notes push the summary down instead of running into it.
function roomForSum(p,heightOf,kind){
  if(p.paper!=='cornell')return;const g=ruleOf(p),S=sumAt(p),low=p.items.filter(i=>!i.r&&(kind?kind.get(i)!=='sum':i.y<S-14&&partOf(p,i)!=='sum')).reduce((b,i)=>Math.max(b,i.y+heightOf(i)),0),need=Math.ceil((low+g-S)/sheetOf(p).all)*sheetOf(p).all;
  if(need<=0)return;for(const i of p.items)if(kind?kind.get(i)==='sum':i.y>=S-6){i.y+=need;if(i.py!==undefined)i.py+=need;if(i.hy!==undefined)i.hy+=need}for(const s of p.ink)if(Math.min(...s.p.map(q=>q[1]))>=S)s.p=s.p.map(([x,y,...z])=>[x,y+need,...z]);p.sumY=S+need;
}
function cornellHtml(p){
  const S=sumAt(p),has=k=>p.items.some(i=>partOf(p,i)===k),ink=(a,b,c,d)=>p.ink.some(s=>s.p[0][0]>=a&&s.p[0][0]<b&&s.p[0][1]>=c&&s.p[0][1]<d),g=ruleOf(p),hint=(k,x,y,w,t,o)=>has(k)||o?'':`<span class="hint h-${k}" style="left:${x}px;top:${y}px;width:${w}px;line-height:${g}px">${t}</span>`;
  return`<div class="sum" style="top:${S}px"></div>`+(edgeOf(p)===SLIM?hint('ask',4,g*2,38,'Q1',ink(0,SLIM,0,S)):hint('ask',12,g*2,86,'Questions go here',ink(0,EDGE,0,S)))+hint('note',edgeOf(p)+6,g*2,240,'Notes from class go here',ink(edgeOf(p),1e9,0,S))+hint('sum',12,S,340,'Sum it up in your own words',ink(0,1e9,S,1e9));
}

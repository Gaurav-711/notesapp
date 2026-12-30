/* Sticker book, and the studio where stickers are drawn or cut out of a photo. */
// Stickers are shown one group at a time. People's own come first once they have any.
let trayOf='';
function tray(){
  const inPage=app.dataset.screen==='editor',own=Object.keys(st.stickers).filter(k=>!STARTERS[k]&&!st.stickers[k].hide).reverse(),sets={...(own.length?{Yours:own}:{}),...Object.fromEntries(Object.entries(STICKERS).map(([k,v])=>[k,Object.keys(v)]))};
  if(!sets[trayOf])trayOf=Object.keys(sets)[0];
  const s=sheet(`<h2>Stickers</h2>${inPage?'':'<p>Open a note to stick these on it.</p>'}<div class="making"><button id="mkS">${icon(PEN.pen)}Draw one</button><button id="cutS" style="background:var(--g);color:var(--on)">${icon(SEL.cut[1])}Cut a photo</button></div><div class="groups">${Object.keys(sets).map(k=>`<button class="chip" data-g="${k}">${k}</button>`).join('')}</div><div class="tray"></div>`),box=s.querySelector('.tray');
  const fill=()=>{for(const b of s.querySelectorAll('[data-g]'))b.setAttribute('aria-pressed',b.dataset.g===trayOf);box.innerHTML=sets[trayOf].map((k,i)=>`<button data-k="${k}" aria-label="${STARTERS[k]?.[1]||'Your sticker'}" style="--i:${Math.min(i,11)}">${stk(k)}</button>`).join('')};fill();
  s.querySelector('.groups').onclick=e=>{const b=e.target.closest('[data-g]');if(!b||b.dataset.g===trayOf)return;trayOf=b.dataset.g;fill();b.scrollIntoView({behavior:still?'auto':'smooth',block:'nearest',inline:'center'})};
  $('mkS').onclick=()=>{shut();studio()};$('cutS').onclick=()=>{shut();studio(true)};
  box.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;if(!inPage)return toast('Open a note, then tap Sticker');shut();drop({t:'stk',s:b.dataset.k,w:112,h:112,r:Math.random()*16-8,...centre(112,112)})};
}
$('toBook').onclick=tray;

const pad=$('pad'),px=pad.getContext('2d',{willReadFrequently:true}),SC=['#1b1220','#ffffff','#ff4f6a','#ff8a1f','#ffd23d','#3ed598','#1f3bff','#8a4bff'],Z=720;
const canvas=(n=Z)=>{const c=document.createElement('canvas');c.width=c.height=n;return c};
let sk=[],sc=SC[2],sw=34,sf='holo',sb=false,cur=null,from='home',mode='draw',ph=null,cutTool='loop',tidy=true;
function studio(src){from=app.dataset.screen;sk=[];ph=null;$('peel').hidden=true;setMode(src?'photo':'draw');if(typeof src==='string')usePhoto(src);go('studio')}
function setMode(m){mode=m;sf=m==='photo'?'gloss':'holo';sk=[];cur=null;$('peel').hidden=true;for(const b of $('stMode').children)b.setAttribute('aria-pressed',b.dataset.m===m);redraw();studioTools()}
$('stMode').onclick=e=>{const m=e.target.closest('button')?.dataset.m;if(m&&m!==mode)setMode(m)};
async function usePhoto(src){
  const im=new Image;im.src=src;try{await im.decode()}catch{return toast('That picture could not be opened')}
  const k=Z/Math.max(im.width,im.height),w=im.width*k,h=im.height*k;ph=canvas();ph.getContext('2d').drawImage(im,(Z-w)/2,(Z-h)/2,w,h);cutTool='loop';sk=[];$('peel').hidden=true;redraw();studioTools();
}
const row=h=>`<div class="row">${h}</div>`,chip=(d,v,n,on)=>`<button class="chip" data-${d}="${v}" aria-pressed="${!!on}">${n}</button>`;
function studioTools(){
  const fin=row([['matte','Matte'],['gloss','Glossy'],['holo','Holographic']].map(([k,n])=>chip('f',k,n,k===sf)).join(''));
  $('stTools').innerHTML=mode==='draw'?row(SC.map(c=>dot(c,c===sc&&!sb)).join(''))+row(chip('e',1,'Eraser',sb)+[14,34,72].map(w=>`<button class="sz" style="--s:${8+w/3}px" data-w="${w}" aria-label="Brush ${w}" aria-pressed="${w===sw}"></button>`).join(''))+fin
    :ph?row([['loop','Draw around it'],['add','Add'],['rub','Remove']].map(([k,n])=>chip('k',k,n,k===cutTool)).join(''))+row(chip('t',1,'Follow the edges',tidy)+chip('n',1,'Other photo'))+fin:'';
}
$('stTools').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.c){sc=d.c;sb=false}if(d.w)sw=+d.w;if(d.f)sf=d.f;if(d.e)sb=!sb;if(d.k)cutTool=d.k;if(d.t){tidy=!tidy;sk.forEach(s=>delete s.mask);redraw()}if(d.n){ph=null;sk=[];$('peel').hidden=true;redraw()}studioTools()};
function stroke(x,s){x.globalCompositeOperation=s.e?'destination-out':'source-over';x.strokeStyle=x.fillStyle=s.c;x.lineWidth=s.w;x.lineCap=x.lineJoin='round';x.beginPath();if(s.p.length===1){x.arc(...s.p[0],s.w/2,0,7);x.fill();return}x.moveTo(...s.p[0]);for(let i=1;i<s.p.length-1;i++)x.quadraticCurveTo(...s.p[i],(s.p[i][0]+s.p[i+1][0])/2,(s.p[i][1]+s.p[i+1][1])/2);x.lineTo(...s.p.at(-1));x.stroke()}
function loopFill(x,p,k=1){x.fillStyle='#000';x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a*k,b*k):x.moveTo(a*k,b*k));x.closePath();x.fill()}
/* Pulls a rough loop in to the edges of the thing inside it. The colours just inside
   the loop are taken as background, and are peeled away from the outside in. */
function hug(p){
  const n=240,k=n/Z,c=canvas(n),x=c.getContext('2d',{willReadFrequently:true});loopFill(x,p,k);const inside=x.getImageData(0,0,n,n).data,IN=i=>inside[i*4+3]>127;
  x.clearRect(0,0,n,n);x.fillStyle='#fff';x.fillRect(0,0,n,n);x.drawImage(ph,0,0,n,n);const d=x.getImageData(0,0,n,n).data;
  const N4=[1,-1,n,-n],rim=[];let area=0;for(let i=n;i<n*n-n;i++)if(IN(i)){area++;if(N4.some(o=>!IN(i+o)))rim.push(i)}
  if(area<60||rim.length<12)return null;
  const rgb=i=>[d[i*4],d[i*4+1],d[i*4+2]],far=(a,b)=>(a[0]-b[0])**2*.8+(a[1]-b[1])**2*1.3+(a[2]-b[2])**2*.7;
  let mids=Array.from({length:6},(_,j)=>rgb(rim[Math.floor(j*rim.length/6)])),share=[];
  for(let t=0;t<8;t++){const sum=mids.map(()=>[0,0,0,0]);for(const i of rim){const q=rgb(i);let b=0,m=1e9;mids.forEach((v,j)=>{const f=far(q,v);if(f<m){m=f;b=j}});sum[b][0]+=q[0];sum[b][1]+=q[1];sum[b][2]+=q[2];sum[b][3]++}share=sum.map(s=>s[3]/rim.length);mids=sum.map((s,j)=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:mids[j])}
  const bgs=mids.filter((_,j)=>share[j]>.09),gone=new Uint8Array(n*n),q=[...rim];
  const like=(i,lim)=>{const v=rgb(i);return bgs.some(b=>far(v,b)<lim)};
  for(const i of rim)if(like(i,1500))gone[i]=1;
  while(q.length){const i=q.pop();if(!gone[i])continue;const v=rgb(i);for(const o of N4){const j=i+o;if(!IN(j)||gone[j])continue;const step=far(rgb(j),v);if(like(j,900)||step<60&&like(j,3200)){gone[j]=1;q.push(j)}}}
  // keep the big pieces, drop specks
  const id=new Int32Array(n*n),sizes=[0];for(let s=0;s<n*n;s++){if(!IN(s)||gone[s]||id[s])continue;const me=sizes.length,l=[s];id[s]=me;let z=0;while(l.length){const i=l.pop();z++;for(const o of N4){const j=i+o;if(j>=0&&j<n*n&&IN(j)&&!gone[j]&&!id[j]){id[j]=me;l.push(j)}}}sizes.push(z)}
  const big=Math.max(...sizes);if(big<area*.28)return null;
  const o=x.createImageData(n,n);for(let i=0;i<n*n;i++)if(id[i]&&sizes[id[i]]>big*.12)o.data[i*4+3]=255;x.putImageData(o,0,0);
  const out=canvas(),y=out.getContext('2d',{willReadFrequently:true});y.filter='blur(4px)';y.drawImage(c,0,0,Z,Z);y.filter='none';const f=y.getImageData(0,0,Z,Z);for(let i=3;i<f.data.length;i+=4)f.data[i]=Math.max(0,Math.min(255,(f.data[i]-110)*7));y.putImageData(f,0,0);return out;
}
function maskNow(){
  const m=canvas(),x=m.getContext('2d');
  for(const s of sk){if(s===cur)continue;if(s.k==='loop'){if(!s.mask){s.mask=tidy&&hug(s.p);if(!s.mask){s.mask=canvas();loopFill(s.mask.getContext('2d'),s.p)}}x.globalCompositeOperation='source-over';x.drawImage(s.mask,0,0)}else stroke(x,{...s,c:'#000',e:s.k==='rub'})}
  return m;
}
let held=null;// the finished mask, kept while a new stroke is being drawn
function redraw(){
  px.globalCompositeOperation='source-over';px.clearRect(0,0,Z,Z);const pick1=mode==='photo'&&!ph;
  $('matPick').hidden=!pick1;$('matHint').hidden=pick1||!!sk.length||mode==='photo';$('cut').disabled=!sk.length||pick1;$('cut').textContent=mode==='draw'?'Peel it off':'Cut it out';$('stUndo').disabled=!sk.length;
  if(mode==='draw')return sk.forEach(s=>stroke(px,s));
  if(pick1){$('matPick').innerHTML=`<button class="pill" id="myP">Choose a photo</button><p>or try one of these</p><div class="pics">${['physics','biology','economics'].map(k=>`<button data-src="art/${k}.jpg" aria-label="${k} picture"><img src="art/${k}.jpg" alt=""></button>`).join('')}</div>`;$('myP').onclick=()=>pick(p=>usePhoto(st.assets[p.id]));$('matPick').querySelector('.pics').onclick=e=>{const b=e.target.closest('button');if(b)usePhoto(b.dataset.src)};return}
  px.drawImage(ph,0,0);if(!cur)held=maskNow();
  if(sk.length>(cur?1:0)||cur&&cur.k!=='loop'){
    let m=held;if(cur&&cur.k!=='loop'){m=canvas();const x=m.getContext('2d');x.drawImage(held,0,0);stroke(x,{...cur,c:'#000',e:cur.k==='rub'})}
    const v=canvas(),x=v.getContext('2d');for(let i=0;i<12;i++)x.drawImage(m,Math.cos(i*.5236)*6,Math.sin(i*.5236)*6);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,Z,Z);x.globalCompositeOperation='destination-over';x.fillStyle='#17101cb8';x.fillRect(0,0,Z,Z);x.globalCompositeOperation='destination-out';x.drawImage(m,0,0);px.drawImage(v,0,0)}
  if(cur?.k==='loop'){for(const[c,w,ds]of[['#1b1220',9,[]],['#fff',5,[16,12]]]){px.setLineDash(ds);px.strokeStyle=c;px.lineWidth=w;px.lineCap=px.lineJoin='round';px.beginPath();cur.p.forEach((q,i)=>i?px.lineTo(...q):px.moveTo(...q));px.stroke()}px.setLineDash([])}
}
const sp=e=>{const r=pad.getBoundingClientRect(),k=Z/r.width;return[(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
let padF=0;const later=()=>{padF||=requestAnimationFrame(()=>{padF=0;redraw()})};
pad.onpointerdown=e=>{if(!$('peel').hidden||e.button>0||cur||mode==='photo'&&!ph)return;e.preventDefault();pad.setPointerCapture(e.pointerId);if(mode==='photo'&&!held)held=maskNow();
  if(mode==='photo'&&cutTool!=='loop'&&!sk.length&&cutTool==='rub')return toast('Draw around the part you want first');
  cur=mode==='draw'?{c:sc,w:sw,e:sb,p:[sp(e)]}:{k:cutTool,w:46,p:[sp(e)]};sk.push(cur);redraw()};
pad.onpointermove=e=>{if(!cur)return;for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])cur.p.push(sp(v));later()};
pad.onpointerup=pad.onpointercancel=()=>{if(!cur)return;const c=cur;cur=null;if(c.k==='loop'){let a=0;c.p.forEach(([x,y],i)=>{const q=c.p[(i+1)%c.p.length];a+=x*q[1]-q[0]*y});if(Math.abs(a)/2<900){sk.pop();toast('Draw a loop all the way around it')}}redraw();if(c.k==='loop'&&sk.includes(c)&&!st.look.cutTip){st.look.cutTip=1;keep();toast('Fix it with Add and Remove, then cut it out.')}};
$('stUndo').onclick=()=>{if($('peel').hidden){sk.pop();redraw()}};
$('stBack').onclick=()=>go(from);
$('cut').onclick=()=>{
  if(!$('peel').hidden){const id=$('peel').dataset.id;go(from);if(from==='editor')drop({t:'stk',s:id,w:150,h:150,r:-5,...centre(150,150)});else{trayOf='Yours';tray();toast('Saved to your stickers')}return}
  const c=canvas(800),x=c.getContext('2d');x.drawImage(mode==='photo'?ph:pad,40,40);if(mode==='photo'){x.globalCompositeOperation='destination-in';x.drawImage(maskNow(),40,40)}
  const src=cutOut(c);if(!src)return toast(mode==='photo'?'Draw around the part you want first':'Draw something first');
  const id='m'+uid();st.stickers[id]={f:sf,src};keep();$('peel').dataset.id=id;$('peel').innerHTML=stk(id);$('peel').hidden=false;px.clearRect(0,0,Z,Z);$('cut').textContent=from==='editor'?'Stick it on the note':'Save to my stickers';$('stUndo').disabled=true;
};

/* Everything about how the app looks that a person can change. */
const FONTS=[['Wide','"Mona Sans"'],['Rounded','"Baloo 2"'],['Bookish','"Young Serif"'],['Handwritten','Kalam']];
const THEMES=[...BOOKS.map(({g,a,on,ona})=>({g,a,on,ona})),{g:'#5b2bff',a:'#ffd23d',on:'#fff',ona:'#1b1220'},{g:'#1b1220',a:'#ff8fb8',on:'#fff',ona:'#1b1220'},{g:'#00a7a0',a:'#ffe45c',on:'#1b1220',ona:'#1b1220'}];
const TINTS=['#ffffff','#fff3c9','#ffe1eb','#dff1ff','#dcf7e6','#ebe3ff','#17203f','#0e3b2e','#141017'];
function wear(){const l=st.look,s=root.style;if(l.mode)root.dataset.theme=l.mode;else if(l.touched)delete root.dataset.theme;s.setProperty('--fs',l.size||1);s.setProperty('--ff',l.font||'"Mona Sans"');if(st.books[book])paint(st.books[book])}
const segs=(k,l,v)=>`<div class="seg">${l.map(([x,n])=>`<button data-${k}="${x}" aria-pressed="${x===v}">${n}</button>`).join('')}</div>`;
function lookSheet(){
  const l=st.look,s=sheet(`<h2>Make it yours</h2>${window.accountRow?.()||''}<h3 style="margin-top:0">Light or dark</h3>${segs('m',[['',window.Phone?.pc?'Same as computer':'Same as phone'],['light','Light'],['dark','Dark']],l.mode||'')}
  <h3>App colour</h3><div class="dots"><button data-t="-1" aria-pressed="${!l.colour}" style="width:auto;border-radius:25px;padding:0 18px;--c:var(--quiet);font-size:15px;font-weight:650">Match the notebook</button>${THEMES.map((t,i)=>`<button class="duo" data-t="${i}" style="--c:${t.g};--d:${t.a}" aria-label="Colour pair ${i+1}" aria-pressed="${l.colour?.g===t.g}"></button>`).join('')}</div>
  <h3>Lettering</h3><div class="faces">${FONTS.map(([n,f])=>`<button data-f='${f}' style='font-family:${f}' aria-pressed="${(l.font||'"Mona Sans"')===f}">${n}</button>`).join('')}</div>
  <h3>Text size</h3><input type="range" id="fsz" min=".9" max="1.3" step=".05" value="${l.size||1}" aria-label="Text size">
  <button class="sw" id="penO" role="switch" aria-checked="${!!l.penOnly}"><span>Only my stylus writes<small>Your finger scrolls the page instead</small></span><i></i></button>
  <button class="wideB" id="toBooks">All notebooks: change or delete</button><button class="wideB" id="toBin">Deleted notes${st.bin?.length?' ('+st.bin.length+')':''}</button><p style="margin:16px 0 0">To change a cover or add class times, tap the dots on the notebook. To change paper, open a note.</p><claude-share></claude-share>`);
  const again=()=>{l.touched=1;wear();keep();const y=s.scrollTop;const b=back;lookSheet();back=b;s.style.animation='none';s.scrollTop=y};
  s.onclick=e=>{const b=e.target.closest('button'),d=b?.dataset;if(!b)return;if(d.m!==undefined)l.mode=d.m;else if(d.t)l.colour=+d.t<0?null:THEMES[d.t];else if(d.f)l.font=d.f;else if(b.id==='toBin')return binSheet();else if(b.id==='toBooks')return booksSheet();else if(b.id==='toSync')return accountSheet();else if(b.id==='penO'){l.penOnly=!l.penOnly}else return;again()};
  $('fsz').oninput=e=>{l.size=+e.target.value;wear();keep()};
}
$('toLook').onclick=()=>{$('sheet').style.animation='';lookSheet()};

/* A page: paper, colour, your own background */
$('edLook').onclick=()=>{blur();$('sheet').style.animation='';pageSheet()};
function pageSheet(colours){
  const p=page,own=p.photo&&st.assets[p.photo],s=sheet(`<h2>This note</h2>${pageButtons()}<button class="wideB" data-do="sheets">Pages in this note (${sheetN})</button><h3>Paper</h3><div class="papers">${PAPERS.map(([k,n])=>`<button data-p="${k}"><span class="page" data-paper="${k}" style="display:block;height:76px;${vars(p)}${k===p.paper?'box-shadow:0 0 0 3px var(--bg),0 0 0 6px var(--ink)':''}"></span>${n}</button>`).join('')}</div>
  ${ruleOf(p)>20?`<h3>Line spacing</h3>${segs('r',[[24,'Narrow'],[32,'Normal'],[40,'Wide']],p.gap||32)}`:''}
  ${p.paper==='cornell'?`<h3>Left of the red line</h3>${segs('e',[[SLIM,'Question number'],[EDGE,'Whole question']],edgeOf(p))}`:''}
  <h3 id="hTint">Paper colour</h3><div class="dots">${TINTS.map(c=>`<button data-c="${c}" style="--c:${c}" aria-label="Paper ${c}" aria-pressed="${(p.tint||'#ffffff')===c}"></button>`).join('')}</div>
  <h3>Background picture</h3><div class="pics two"><button class="own" id="bgOwn" aria-pressed="${!!own}">${own?`<img src="${own}" alt="Your photo">`:'Your photo'}</button><button class="own" data-art="" aria-pressed="${!p.photo}">None</button></div>${artRows(p.photo)}
  ${p.photo?`<h3>How strong is the picture?</h3><input type="range" id="veil" min="0" max=".95" step=".05" value="${1-(p.veil??.55)}" aria-label="Picture strength">`:''}<button class="wideB" id="allP">Use this for every note in this notebook</button>`);
  if(colours)s.scrollTop=$('hTint').offsetTop-50;
  const again=()=>{keep();draw();const y=s.scrollTop,b=back,x=[...s.querySelectorAll('.artR')].map(r=>r.scrollLeft);pageSheet();back=b;s.style.animation='none';s.scrollTop=y;s.querySelectorAll('.artR').forEach((r,i)=>r.scrollLeft=x[i])};
  s.onclick=e=>{const b=e.target.closest('button'),d=b?.dataset;if(!b)return;if(d.do)return pageDo(d.do,p);if(d.p){if(p.paper==='cornell'&&d.p!=='cornell')noEdge(p);p.paper=d.p}else if(d.r)p.gap=+d.r;else if(d.e){if(+d.e===SLIM&&!slimOk(p))return toast('The words on the left are too long for that. Shorten or move them first.');setEdge(p,+d.e);did()}else if(d.c)p.tint=d.c;else if(b.id==='bgOwn')return pick(x=>{p.photo=x.id;again()});else if(d.art!==undefined)p.photo=d.art||null;
    else if(b.id==='allP'){for(const q of st.pages)if(q.nb===p.nb)Object.assign(q,{paper:p.paper,tint:p.tint,photo:p.photo,veil:p.veil,gap:p.gap});const n=bookOf(p.nb);n.style={paper:p.paper,tint:p.tint,photo:p.photo,veil:p.veil,gap:p.gap};keep();shut();return toast('Every note in '+n.name+' looks like this now')}else return;again()};
  if($('veil'))$('veil').oninput=e=>{p.veil=+(1-e.target.value).toFixed(2);keep();$('editor').style.cssText=vars(p);$('deskBg').firstElementChild.style.setProperty('--veil',p.veil)};
}

/* A notebook: name and cover. The colours come from the picture you choose. */
async function tones(src){
  const im=new Image;im.src=src;await im.decode();const c=canvas(24),x=c.getContext('2d');x.drawImage(im,0,0,24,24);const d=x.getImageData(0,0,24,24).data,bins={};
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,M=Math.max(r,g,b),m=Math.min(r,g,b),s=M-m;let h=s<.06?0:M===r?((g-b)/s+6)%6:M===g?(b-r)/s+2:(r-g)/s+4;const k=s<.06?'n':Math.floor(h*2);(bins[k]??={n:0,h:0,l:0,s:0});bins[k].n+=.25+s;bins[k].h+=h*60*(.25+s);bins[k].l+=(M+m)/2*(.25+s);bins[k].s+=s*(.25+s)}
  const top=Object.entries(bins).sort((a,b)=>b[1].n-a[1].n),hex=(h,s,l)=>{const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
  const[k,v]=top[0],h=v.h/v.n,g=k==='n'?hex(260,.12,Math.max(.16,Math.min(.8,v.l/v.n))):hex(h,Math.min(.85,.35+v.s/v.n),Math.max(.26,Math.min(.62,v.l/v.n))),o=top.find(([j])=>j!=='n'&&j!==k&&Math.abs(j-k)>2),a=o?hex(o[1].h/o[1].n,.8,.6):hex((h+170)%360,.85,.62),on=c=>dim(c)>.5?'#1b1220':'#fff';
  return{g,a,on:on(g),ona:on(a)};
}
function coverSheet(b){
  const c=b?{art:b.art,g:b.g,a:b.a,on:b.on,ona:b.ona}:{...(WALLS.find(w=>!st.books.some(b=>b.art===w.art))||WALLS[0])};
  const s=sheet(`<h2>${b?'Change this notebook':'New notebook'}</h2><input class="field" id="nbn" placeholder="What is it for?" aria-label="Notebook name" maxlength="24"><h3>Cover</h3><div class="pics two"><button class="own" id="cvOwn">Your photo</button></div>${artRows(c.art)}<h3>Class times</h3><div id="cls"></div><div id="earlyC"></div><button class="pill" id="mk">${b?'Save':'Make it'}</button>${b&&st.books.length>1?'<button class="wideB red" id="noBook">Delete this notebook</button>':''}`);let cls=[...b?.cls||[]];let early=b?.remind;const showCls=()=>{$('cls').innerHTML=classHtml(cls);$('earlyC').innerHTML=cls.length?'<h3>Remind me</h3>'+earlyHtml(early):''};showCls();
  $('nbn').value=b?.name||'';if(!b)$('nbn').focus({preventScroll:true});
  const show=()=>{const own=st.assets[c.art];$('cvOwn').innerHTML=own?`<img src="${own}" alt="Your photo">`:'Your photo';$('cvOwn').setAttribute('aria-pressed',!!own);s.querySelectorAll('[data-art]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.art===c.art))};show();
  s.onclick=e=>{const x=e.target.closest('button');if(!x)return;
    if(x.dataset.early){early=+x.dataset.early;return showCls()}if(x.dataset.less){cls.splice(+x.dataset.less,1);return showCls()}if(x.id==='cAdd'){if(!$('cT').value)return;cls=[...cls,{d:+$('cD').value,t:$('cT').value,w:$('cW').value.trim()}].sort((a,b)=>(a.d+6)%7-(b.d+6)%7||a.t.localeCompare(b.t));return showCls()}
    if(x.id==='noBook')return askDrop(b);
    if(x.dataset.art){const{art,g,a,on,ona}=artOf(x.dataset.art);Object.assign(c,{art,g,a,on,ona});show()}
    else if(x.id==='cvOwn')pick(async p=>{Object.assign(c,{art:p.id},await tones(st.assets[p.id]));show()});
    else if(x.id==='mk'){const name=$('nbn').value.trim();if(!name)return $('nbn').focus();const v={art:c.art,g:c.g,a:c.a,on:c.on,ona:c.ona,name,cls,remind:early};if(b){Object.assign(b,v);keep();shut();if(app.dataset.screen==='home')home();else notebook(st.books.indexOf(b))}else{st.books=[...st.books,{...v,id:uid()}];book=st.books.length-1;opened=false;keep();shut();home()}}};
}
$('nbLook').onclick=()=>{$('sheet').style.animation='';bookMenu(st.books[book])};
const newBook=()=>{$('sheet').style.animation='';coverSheet()};

/* ---- start ---- */
(async()=>{
  await load();await starters();wear();if(FONT[st.look.letter])face=st.look.letter;
  // Line heights are measured from the real fonts, so wait a moment for them.
  await Promise.race([Promise.all(Object.values(FONT).map(f=>document.fonts.load(f,'Hg').catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]);tall={};
  document.fonts.ready.then(()=>{tall={}});for(const f of['700 20px Kalam','800 20px "Mona Sans"','900 20px "Mona Sans"','italic 560 20px "Mona Sans"','700 20px "Courier Prime"','italic 400 20px "Courier Prime"',...['Carlito','Tinos','DINish'].flatMap(n=>['700 20px '+n,'italic 400 20px '+n])])document.fonts.load(f,'Hg').catch(()=>{});
  // Sample pages nobody has changed are swapped for the current ones.
  if(!window.store)st.pages=st.pages.map(p=>!p.edited&&!p.quick&&PAGES.find(q=>q.id===p.id)||p);
  for(const p of st.pages)if(p.quick&&!p.set){p.set=1;p.due=parseWhen(p.quick).due;p.items=[T(22,26,330,40,'wide','Call the dentist',PINK)]}
  // No writing covers other writing, also on pages made before that rule.
  emptyBin();for(const p of st.pages){wasAuto(p);clearUp(p)}
  let at={};try{at=JSON.parse(sessionStorage.getItem('qn'))||{}}catch{}
  if(st.books[at.book])book=at.book;opened=false;home();
  // A reload brings you back to the page you were on.
  const p=(at.s==='editor'||at.s==='studio')&&st.pages.find(p=>p.id===at.id);
  if(p){app.dataset.screen='editor';edit(p.id)}else if(at.s==='notebook'){app.dataset.screen='notebook';notebook(book)}else{app.dataset.screen='home';go('home')}
  try{const t=+sessionStorage.getItem('cam');sessionStorage.removeItem('cam');if(p&&Date.now()-t<6e4){photo();toast('Tap Take a photo again to start the camera')}}catch{}
  keep();window.fromPhone?.ready();
})();

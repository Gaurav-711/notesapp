/* Notes as a PDF: the same paper, writing, pictures and drawings as on the screen, on A4 pages.
   The words stay real words, so they can be searched and copied. In the app the phone makes the file from this page's
   print view; in a browser the print window does. */
const A4W=794,A4H=1122,PDFI='<path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M12.500 10.500v6M9.900 14l2.600 2.600L15.100 14"/>'.replaceAll('.500','.5').replaceAll('.900','.9').replaceAll('.600','.6').replaceAll('.100','.1');
const hasAny=p=>p.items.some(i=>i.t!=='text'||i.text.trim())||p.ink.length>0;

// Print measures letters a little differently. Every line is fixed as it is on the screen, so none can wrap again.
function fixLines(tx){
  const w=document.createTreeWalker(tx,4),r=document.createRange(),cuts=[];let n,top=null,left=0,high=0,prev=null;
  while(n=w.nextNode())for(let k=0;k<n.data.length;k++){
    if(n.data[k]==='\n'){top=null;prev=null;continue}
    r.setStart(n,k);r.setEnd(n,k+1);const b=r.getBoundingClientRect();
    if(b.width&&n.data[k].trim()){if(top!==null&&b.top>top+high*.4&&b.left<left)cuts.push([n,k,prev]);top=b.top;left=b.left;high=b.height}
    prev=[n,k]}
  for(const[n,k,q]of cuts.reverse()){
    const j=q?.[0].parentElement.closest('.j');if(j&&!j.contains(n)){j.style.marginRight=0;j.classList.remove('jb')}
    if(q&&/\s/.test(q[0].data[q[1]]))q[0].replaceData(q[1],1,'\n');else n.insertData(k,'\n')}
  // A little extra width, in case the printed letters come out wider.
  const el=tx.parentElement,f=el.querySelector('.fl'),w0=parseFloat(el.style.width)-8;el.style.width=w0+20+'px';
  if(f){f.style.width=w0+12+'px';f.style.shapeOutside=f.style.shapeOutside.replace(/polygon\((.*)\)/,(_,s)=>`polygon(${s.split(',').map(q=>{const[x,y]=q.trim().split(' ');return(parseFloat(x)>w0-.5?w0+12+'px':x)+' '+y}).join()})`)}
}
function sheetsOf(p,out){
  repage(p);const w=reach(p).r,{h,all}=sheetOf(p),full=document.createElement('div'),bottom=i=>(full.querySelector(`[data-k="${p.items.indexOf(i)}"] .tx`)?.offsetHeight||0)+2;full.innerHTML=pageHtml(p,w,all*2,1);out.append(full);
  full.querySelectorAll('.hint,.gaps').forEach(x=>x.remove());weaveIn(full,p);const n=sheetsIn(p,bottom);for(const tx of full.querySelectorAll('.it.text .tx'))fixLines(tx);
  const name=p.auto?'':p.title||'',head=name?`<h1 style="${vars(p)}">${esc(name)}</h1>`:'';let top=8;if(head){const t=document.createElement('div');t.className='pp';t.style.cssText=`width:${w}px;height:auto`;t.innerHTML=head;out.append(t);top=t.offsetHeight;t.remove()}
  // Every sheet of a note has the same scale. The name of the note needs room on the first one, so the others have a margin.
  const k=Math.min(A4W/w,A4H/(h+top)),W=A4W/k,high=A4H/k,x=(W-w)/2,src=full.firstElementChild;src.style.backgroundImage='none';src.style.backgroundColor='#0000';full.remove();
  for(let m=0;m<n;m++){
    const t=m?8:top,y=m*all,s=document.createElement('section');s.className='a4';
    s.innerHTML=`<div class="pp" style="width:${W}px;height:${high}px;transform:scale(${k});${vars(p)}background:${p.tint||'#fff'}">${backHtml(p)}<div class="cutP" style="top:${t}px;height:${high-t}px"><div class="page" data-paper="${p.paper}" style="${vars(p)}${p.photo?'background-color:#0000;':''}width:${W}px;height:${high}px;${x>.5?`background-position-x:${x}px`:''}"></div></div>${m?'':`<div style="position:absolute;left:${x}px;top:0;width:${w}px">${head}</div>`}<div class="cutP" style="top:${t}px;height:${h+10}px"></div></div>`;
    const c=src.cloneNode(true);c.style.transform=`translate(${x}px,${-y}px)`;
    // Only what is on this sheet, so a long note does not grow into a huge file.
    c.querySelectorAll('.it').forEach(e=>{const i=p.items[e.dataset.k];if(i.t==='text')return;const[a,b]=spanOf(i);if(b<y||a>y+h+10)e.remove()});
    s.querySelectorAll('.cutP')[1].append(c);out.append(s)}
}
let making=false,madeUp=null;
async function savePdf(l,name){
  l=l.filter(hasAny);if(!l.length)return toast('There is nothing here to put in a PDF yet');if(making)return;making=true;shut();blur();toast('Making your PDF');
  // Lets the message show before the work starts.
  await new Promise(y=>setTimeout(y,60));await document.fonts.ready;
  const out=document.createElement('div');out.id='out';out.setAttribute('aria-hidden','true');document.body.append(out);
  try{
    for(const p of l){sheetsOf(p,out);if(l.length>3)await new Promise(y=>setTimeout(y))}
    const backs=[...new Set(l.map(p=>p.photo&&srcOf(p.photo)).filter(Boolean))].map(s=>{const m=new Image;m.src=s;return m});
    await Promise.all([...out.querySelectorAll('img'),...backs].map(m=>m.decode().catch(()=>{})));
    const file=(name||'Notes').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Notes';
    if(window.Phone){const r=await new Promise(y=>{madeUp=y;setTimeout(()=>y('failed'),600000);window.Phone.savePdf(file)});pdfDone(r,file)}
    else{const was=document.title;document.title=file;print();document.title=was}
  }catch(e){console.error(e);toast('The PDF could not be made')}
  finally{out.remove();making=false;madeUp=null}
}
function pdfDone(r,file){
  if(r==='printed')return;if(r!=='saved')return toast('The PDF could not be saved');
  const s=sheet(`<h2>Your PDF is ready</h2><p><b>${esc(file)}.pdf</b> is in the Downloads folder on your phone.</p><button class="pill" id="pdfOpen">Open it</button><button class="wideB" id="pdfSend">Share it</button>`);
  $('pdfOpen').onclick=()=>window.Phone.openPdf(false);$('pdfSend').onclick=()=>window.Phone.openPdf(true);
}
const pagePdf=p=>savePdf([p],p.title||firstWords(p)||'Note'),bookPdf=b=>savePdf(st.pages.filter(p=>p.nb===b.id).sort((a,c)=>(a.made||0)-(c.made||0)||c.at-a.at),b.name);

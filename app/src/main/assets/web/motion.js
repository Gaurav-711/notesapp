/* How one screen becomes the next.
   A notebook opens like a book: its cover swings away and the pages are underneath.
   A page grows out of its small picture, and shrinks back into it. */
const EASE='cubic-bezier(.22,.8,.2,1)';let moves=null;
// Runs something once the screen has stopped moving.
const settled=f=>moves?moves.then.push(f):f();
function endMove(){const m=moves;if(!m)return;moves=null;for(const a of m.l)a.cancel();m.undo.forEach(f=>f());m.then.forEach(f=>f())}
function go(s,el){
  endMove();const was=app.dataset.screen,A=$(was),B=$(s);let r=el?.isConnected?el.getBoundingClientRect():null;if(r&&!r.width)r=null;
  $('toast').hidden=true;app.dataset.screen=s;for(const x of document.querySelectorAll('.screen'))x.inert=x.id!==s;
  try{sessionStorage.setItem('qn',JSON.stringify({s,book,id:page?.id}))}catch{}
  if(still||was===s||document.hidden||!A||!B)return;
  const m=moves={l:[],undo:[],then:[]},W=app.clientWidth,H=app.clientHeight;A.classList.add('leaving');m.undo.push(()=>A.classList.remove('leaving','over'));
  const run=(e,k,ms=440,o={})=>{const a=e.animate(k,{duration:ms,easing:EASE,fill:'both',...o});m.l.push(a);return a},over=()=>A.classList.add('over');
  const pair=was+'>'+s;
  if(pair==='home>notebook'||pair==='notebook>home')bookMove(pair[0]==='h',A,B,W,H,run,over,m);
  else if(s==='editor'){const c=el?.classList.contains('clip')&&r;run(A,[{opacity:1},{opacity:.35}]);if(c)pageMove(1,B,r,H,run,el,m);else run(B,[{transform:`translateY(${H}px)`,borderRadius:'36px 36px 0 0'},{transform:'none',borderRadius:0}],480);bars1(run)}
  else if(was==='editor'){over();const c=s==='studio'?null:[...B.querySelectorAll('.thumb')].find(t=>t.dataset.id===page?.id)?.querySelector('.clip'),q=c?.getBoundingClientRect();run(B,[{opacity:.35},{opacity:1}],320);if(q?.width&&q.top<H-40&&q.bottom>0)pageMove(0,A,q,H,run,c,m);else run(A,[{transform:'none',opacity:1},{transform:`translateY(${H}px)`,opacity:1}],400,{easing:'cubic-bezier(.4,0,.7,.4)'})}
  else if(was==='studio'){over();run(A,[{transform:'none'},{transform:`translateY(${H}px)`}],360,{easing:'cubic-bezier(.4,0,.7,.4)'})}
  else run(B,[{transform:'translateY(36px)',opacity:0},{transform:'none',opacity:1}],340);
  Promise.all(m.l.map(a=>a.finished)).then(()=>{if(moves===m)endMove()},()=>{});
}
// The buttons of a page arrive a moment after the paper.
function bars1(run){run($('edTop'),[{transform:'translateY(-70px)',opacity:0},{transform:'none',opacity:1}],380,{delay:170});run($('edBottom'),[{transform:'translateY(90px)',opacity:0},{transform:'none',opacity:1}],380,{delay:170})}
/* Only position, size and see-through change, because a phone can move those without drawing anything again. */
function pageMove(open,E,r,H,run,thumb,m){
  const k=r.width/E.clientWidth,top=desk.offsetTop+wrap.offsetTop,small=`translate(${r.left}px,${r.top-top*k}px) scale(${k})`;
  E.style.transformOrigin='0 0';E.style.willChange='transform,opacity';m.undo.push(()=>E.style.transformOrigin=E.style.willChange='');
  if(open)run(E,[{transform:small,opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],400);
  else run(E,[{transform:'none',opacity:1},{opacity:1,offset:.4},{transform:small,opacity:0}],340);
}
function bookMove(open,A,B,W,H,run,over,m){
  const home=open?A:B,nb=open?B:A,bk=$('covers').children[book]?.querySelector('.bk');if(!bk)return;
  const c=bk.offsetParent.getBoundingClientRect(),x=c.left+bk.offsetLeft,y=c.top+bk.offsetTop;
  // The cover on its own, hinged on its left edge. The notebook is already in place underneath, so only the cover turns.
  const lid=bk.cloneNode(true);lid.id='fly';lid.style.left=x+'px';lid.style.top=y+'px';lid.style.width=bk.offsetWidth+'px';lid.style.height=bk.offsetHeight+'px';app.append(lid);bk.style.visibility='hidden';
  nb.style.willChange='opacity';m.undo.push(()=>{lid.remove();bk.style.visibility='';nb.style.willChange=''});if(!open)over();
  const dir=open?'normal':'reverse',ms=open?440:380;
  run(lid,[{transform:'perspective(1500px) rotateY(0deg)'},{transform:'perspective(1500px) rotateY(-92deg)'}],ms,{direction:dir,easing:'cubic-bezier(.4,.1,.3,1)'});
  run(nb,[{opacity:0},{opacity:1,offset:.45},{opacity:1}],ms,{direction:dir,easing:'linear'});
}

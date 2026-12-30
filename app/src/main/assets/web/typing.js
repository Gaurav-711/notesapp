/* Smooth typing: the caret snaps from letter to letter, and each new letter lands at full strength, extra bold for a moment.
   Neither changes the words themselves, so the phone's keyboard and suggestions work as usual. */
let caretEl=null,caretY=null,caretT=0;
function caretOff(){caretEl?.remove();caretEl=null;caretY=null;wrap.querySelector('.mine')?.classList.remove('mine','own-caret')}
function caretNow(){
  const l=typing(),tx=l?.el.querySelector('.tx'),s=getSelection();if(!tx||still)return;
  const r=s.rangeCount&&s.isCollapsed&&tx.contains(s.anchorNode)?s.getRangeAt(0):null,b=r&&[...r.getClientRects()].at(-1);
  // Where the browser cannot say where the caret is, such as on an empty line, its own caret shows.
  if(!b||!b.height){caretEl?.remove();caretEl=null;l.el.classList.remove('own-caret');return}
  const pg=wrap.firstElementChild,[x,y]=pt({clientX:b.left,clientY:b.top}),h=b.height/scale;
  if(!caretEl?.isConnected){caretEl=document.createElement('div');caretEl.id='caret';pg.append(caretEl);caretY=null}
  const jump=caretY===null||Math.abs(caretY-y)>2;caretY=y;caretEl.style.transition=jump?'none':'';caretEl.style.transform=`translate(${x-.5}px,${y+h*.05}px)`;caretEl.style.height=h*.9+'px';caretEl.style.background=getComputedStyle(r.startContainer.nodeType===3?r.startContainer.parentElement:tx).color;
  caretEl.classList.remove('rest');clearTimeout(caretT);caretT=setTimeout(()=>caretEl?.classList.add('rest'),450);l.el.classList.add('own-caret');
  // Keeps the line you are on above the buttons.
  const low=$('edBottom').getBoundingClientRect().top-14;if(b.bottom>low)desk.scrollBy({top:b.bottom-low+30,behavior:'smooth'});
}
/* New letters press into the paper: heavy at first, then settling to their own weight in three steps. */
const SHADES=3,shades=!still&&window.Highlight&&CSS.highlights?Array.from({length:SHADES},(_,k)=>{const h=new Highlight;CSS.highlights.set('ink'+k,h);return h}):null;let wet=[],drying=0;
function fresh(el,a,b){if(!shades)return;wet.push({r:rangeIn(el,a,b),t:performance.now()});drying||=requestAnimationFrame(dry)}
function dry(){const n=performance.now();for(const h of shades)h.clear();wet=wet.filter(w=>{const k=Math.floor((n-w.t)/50);if(k>=SHADES)return false;shades[Math.max(0,k)].add(w.r);return true});drying=wet.length?requestAnimationFrame(dry):0}

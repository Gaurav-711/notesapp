/* The parts of a page that are not writing: when it comes back, where it lives, and removing it.
   Also class times for a notebook. */

/* ---- when a page comes back ---- */
const laterAt={hour:()=>Date.now()+36e5,evening:()=>{const d=new Date;return d.getHours()<17?d.setHours(18,0,0,0):0},morning:()=>{const d=new Date;d.setDate(d.getDate()+1);return d.setHours(9,0,0,0)},monday:()=>{const d=new Date;d.setDate(d.getDate()+((8-d.getDay())%7||7));return d.setHours(9,0,0,0)}};
const localTime=t=>{const d=new Date(t);return new Date(t-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
function bring(p,t){p.due=t||0;p.edited=Date.now();keep();if(page===p&&app.dataset.screen==='editor')draw();else if(app.dataset.screen==='home')home();else grid();toast(t?'We remind you '+when(t):'Reminder removed')}
function dueSheet(p,after){
  const l=[['hour','In 1 hour'],['evening','This evening'],['morning','Tomorrow morning'],['monday','Next Monday']].filter(([k])=>laterAt[k]());
  const s=sheet(`<h2>When should we remind you?</h2>${p.due?`<p>Now set for ${esc(when(p.due))}.</p>`:''}<div class="quickT">${l.map(([k,n])=>`<button class="wideB" data-w="${k}">${n}<small>${esc(when(laterAt[k]()))}</small></button>`).join('')}</div><h3>Or pick a time</h3><input class="field" type="datetime-local" id="dueAt" value="${localTime(p.due>Date.now()?p.due:laterAt.morning())}" min="${localTime(Date.now())}" aria-label="Date and time"><button class="pill" id="dueOk">Use this time</button>${p.due?'<button class="wideB" id="dueNo">Remove this reminder</button>':''}${remHtml()}`);
  s.onclick=e=>{const b=e.target.closest('button');if(!b||remTap(b))return;let t;if(b.dataset.w)t=laterAt[b.dataset.w]();else if(b.id==='dueNo')t=0;else if(b.id==='dueOk'){t=+new Date($('dueAt').value);if(!(t>Date.now()))return toast('That time has already passed. Pick a later one.')}else return;shut();bring(p,t);after?.()};
}

/* ---- moving and removing ---- */
const BELL='<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.5h4"/>',MOVE='<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 13h6M12.500 10.500l2.500 2.500-2.500 2.500"/>'.replaceAll('.500','.5');
const pageButtons=()=>`<div class="acts"><button data-do="due">${icon(BELL)}Remind me</button><button data-do="move">${icon(MOVE)}Move</button><button data-do="pdf">${icon(PDFI)}Save PDF</button><button data-do="bin">${icon(SEL.bin[1])}Delete</button></div>`;
function pageDo(k,p){if(k==='due')dueSheet(p);if(k==='move')moveSheet(p);if(k==='pdf')pagePdf(p);if(k==='sheets')sheetsSheet();if(k==='bin')binPage(p)}
function menu(p){const s=sheet(`<h2>${esc(p.title||'Untitled')}</h2>${pageButtons()}`);s.onclick=e=>{const k=e.target.closest('button')?.dataset.do;if(k)pageDo(k,p)}}
function moveSheet(p){
  const s=sheet(`<h2>Move to which notebook?</h2><div class="books">${st.books.map(b=>`<button class="hit" data-id="${b.id}" ${b.id===p.nb?'disabled':''}><img src="${esc(srcOf(b.art))}" alt=""><span><b>${esc(b.name)}</b>${b.id===p.nb?'<small>It is here now</small>':''}</span></button>`).join('')}</div>`);
  s.onclick=e=>{const id=e.target.closest('.hit')?.dataset.id;if(!id)return;p.nb=id;p.edited=Date.now();keep();shut();const b=bookOf(id);if(app.dataset.screen==='editor'){book=st.books.indexOf(b);paint(b)}else if(app.dataset.screen==='notebook')grid();else home();toast('Moved to '+b.name)};
}
// A deleted page waits for 30 days before it is really gone.
const KEEP=30*864e5,dropPage=p=>{st.pages=st.pages.filter(x=>x!==p);st.bin=[...st.bin||[],{...p,gone:Date.now()}]};
function binPage(p){
  dropPage(p);keep();shut();const s=app.dataset.screen;if(s==='editor'){past=[];ahead=[];notebook(st.books.indexOf(bookOf(p.nb)))}else if(s==='notebook')grid();else home();
  toast('Deleted. You can get it back from here for 30 days: the palette button on the first screen.');
}
function binSheet(){
  const l=[...st.bin||[]].reverse(),s=sheet(`<h2>Deleted notes</h2><p>${l.length?'They are removed for good 30 days after you delete them.':'Nothing here.'}</p>${l.map(p=>`<div class="gone"><span><b>${esc(p.title||'Untitled')}</b><small>${Math.max(1,Math.ceil((p.gone+KEEP-Date.now())/864e5))} days left</small></span><button class="chip" data-id="${p.id}">Put back</button></div>`).join('')}`);
  s.onclick=e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(!id)return;const p=st.bin.find(p=>p.id===id);st.bin=st.bin.filter(x=>x!==p);const{gone,...q}=p;if(!bookOf(q.nb))q.nb=st.books[0].id;st.pages=[...st.pages,q];keep();home();binSheet();toast('Back in '+bookOf(q.nb).name)};
}
const emptyBin=()=>{st.bin=(st.bin||[]).filter(p=>Date.now()-p.gone<KEEP)};
/* A notebook's own menu: from the dots on its cover, or by holding the cover or its small picture. */
const EDIT='<path d="M4 20c1-4 2-6 4-8l8-8 4 4-8 8c-2 2-4 3-8 4z"/>',SHELF='<path d="M5 4h4v16H5zM10 4h4v16h-4zM15.500 5l3.500-1 3 15-3.500 1z"/>'.replaceAll('.500','.5'),countOf=b=>st.pages.filter(p=>p.nb===b.id).length,pagesIn=n=>n?n===1?'1 note':n+' notes':'No notes';
function bookMenu(b){
  const s=sheet(`<h2>${esc(b.name)}</h2><div class="acts"><button data-do="edit">${icon(EDIT)}Name and cover</button><button data-do="all">${icon(SHELF)}All notebooks</button><button data-do="pdf">${icon(PDFI)}Save PDF</button><button data-do="bin" class="red">${icon(SEL.bin[1])}Delete</button></div>`);
  s.onclick=e=>{const k=e.target.closest('button')?.dataset.do;if(k==='edit')coverSheet(b);if(k==='all')booksSheet();if(k==='pdf')bookPdf(b);if(k==='bin')askDrop(b)};
}
// Every notebook in one list, so several can go quickly.
function booksSheet(){
  const s=sheet(`<h2>Your notebooks</h2>${st.books.map(b=>`<div class="hit row"><img src="${esc(srcOf(b.art))}" alt=""><span><b>${esc(b.name)}</b><small>${pagesIn(countOf(b))}</small></span><button class="ring" data-edit="${b.id}" aria-label="Change ${esc(b.name)}">${icon(EDIT)}</button><button class="ring red" data-bin="${b.id}" aria-label="Delete ${esc(b.name)}">${icon(SEL.bin[1])}</button></div>`).join('')}<button class="pill" id="addB">New notebook</button>`);
  s.onclick=e=>{const d=e.target.closest('button');if(!d)return;if(d.id==='addB')newBook();else if(d.dataset.edit)coverSheet(bookOf(d.dataset.edit));else if(d.dataset.bin)askDrop(bookOf(d.dataset.bin),1)};
}
function askDrop(b,list){
  if(st.books.length<2)return toast('This is your only notebook. Make another one first.');
  const n=countOf(b);if(!n)return dropBook(b,list);
  const s=sheet(`<h2>Delete ${esc(b.name)}?</h2><p>${n===1?'Its note goes':'Its '+n+' notes go'} to Deleted notes, where you can get ${n===1?'it':'them'} back for 30 days.</p><button class="pill redB" id="yesB">Delete it</button><button class="wideB" id="noB">Keep it</button>`);
  $('yesB').onclick=()=>dropBook(b,list);$('noB').onclick=()=>list?booksSheet():shut();
}
function dropBook(b,list){
  const at=st.books.indexOf(b),gone=st.pages.filter(p=>p.nb===b.id);for(const p of gone)dropPage(p);st.books=st.books.filter(x=>x!==b);book=Math.max(0,Math.min(at,st.books.length-1));opened=false;keep();
  home();if(app.dataset.screen!=='home')go('home');if(list)booksSheet();else shut();
  toast(b.name+' is deleted','Undo',()=>{const l=[...st.books];l.splice(at,0,b);st.books=l;const ids=new Set(gone.map(p=>p.id));st.bin=(st.bin||[]).filter(p=>!ids.has(p.id));st.pages=[...st.pages,...gone];book=at;opened=false;keep();home();if(!$('sheet').hidden&&!leaving)booksSheet()});
}
for(const id of['covers','picks'])$(id).addEventListener('contextmenu',e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i===undefined)return;e.preventDefault();$(id).dataset.drag=1;setTimeout(()=>delete $(id).dataset.drag,500);bookMenu(st.books[i])});
// Holding a page opens its menu.
for(const id of['pages','recent'])$(id).addEventListener('contextmenu',e=>{const t=e.target.closest('.thumb'),p=t&&st.pages.find(p=>p.id===t.dataset.id);if(p){e.preventDefault();menu(p)}});

/* ---- class times ---- */
function classHtml(l){return l.map((c,k)=>`<div class="gone"><span><b>${WEEK[c.d]} ${clock(c.t)}</b><small>${esc(c.w)}</small></span><button class="chip" data-less="${k}">Remove</button></div>`).join('')+`<div class="clsN"><select class="field" id="cD" aria-label="Day">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}">${WEEK[d]}</option>`).join('')}</select><input class="field" type="time" id="cT" value="10:00" aria-label="Time"><input class="field" id="cW" placeholder="Room, if you like" maxlength="40" aria-label="Room"><button class="chip" id="cAdd">Add</button></div>`}

/* ---- the keyboard ---- */
// When the keyboard takes half the screen, keep the line you are writing in view.
let deskWas=0;new ResizeObserver(()=>{const h=desk.clientHeight,by=h-deskWas;deskWas=h;if(app.dataset.screen!=='editor'||moves)return;
  // The buttons travel with the keyboard instead of jumping.
  if(Math.abs(by)>80&&Math.abs(by)<600&&!still)$('edBottom').animate([{transform:`translateY(${-by}px)`},{transform:'none'}],{duration:240,easing:EASE});
  if(by<-80)setTimeout(()=>typing()?caretNow():cellSeen(),60)}).observe(desk);

/* ---- reminders before a class ---- */
// Minutes before the class. Below zero means no reminder. A notebook that says nothing gets ten minutes.
const EARLY=[[0,'When it starts'],[5,'5 min before'],[10,'10 min before'],[30,'30 min before'],[60,'1 hour before'],[-1,'No reminder']],earlyOf=b=>b.remind??10;
const earlyText=b=>earlyOf(b)<0?'No reminder':'Reminds you '+(earlyOf(b)?EARLY.find(([m])=>m===earlyOf(b))[1]:'when it starts');
const earlyHtml=m=>`<div class="early">${EARLY.map(([v,n])=>`<button class="chip" data-early="${v}" aria-pressed="${v===(m??10)}">${n}</button>`).join('')}</div>`;
function classSheet(b){
  if(!b.cls?.length)return addClass(b);
  const s=sheet(`<h2>${esc(b.name)} class</h2><p>Your phone tells you before every ${esc(b.name)} class, also when the app is closed.</p>${earlyHtml(b.remind)}<h3>Classes</h3>${b.cls.map(c=>`<div class="gone"><span><b>${WEEK[c.d]} ${clock(c.t)}</b><small>${esc(c.w||'')}</small></span></div>`).join('')}<button class="wideB" id="clsE">Change class times</button>${remHtml()}`);
  s.onclick=e=>{const x=e.target.closest('button');if(!x||remTap(x))return;if(x.id==='clsE')return coverSheet(b);if(x.dataset.early){b.remind=+x.dataset.early;keep();for(const y of s.querySelectorAll('[data-early]'))y.setAttribute('aria-pressed',y===x);if(app.dataset.screen==='notebook')$('rem1')?.querySelector('span')?.lastChild.replaceWith(earlyText(b))}};
}
/* Whether the phone lets reminders through, with the button that fixes it, and a way to try one. */
const REM={off:['Notifications are off for Quick Notes, so reminders cannot show.','Turn on notifications'],asleep:['Your phone stops Quick Notes from working when it is closed. Set its battery use to Unrestricted or Optimised.','Open settings'],late:['Your phone may show reminders late. Allow alarms to get them on time.','Allow alarms']};
const remIn=()=>{const w=REM[window.Phone.reminders()];return(w?`<p>${w[0]}</p><button class="pill" data-rem="fix">${w[1]}</button>`:'')+'<button class="wideB" data-rem="try">Test a reminder in 10 seconds</button>'};
const remHtml=()=>window.Phone?.pc?'<p style="margin-top:18px">Your phone rings, also when it is locked. After you set a reminder here, open Quick Notes on your phone once so it knows.</p>':window.Phone?.reminders?`<h3>Notifications</h3><div id="remS">${remIn()}</div>`:'';
const remTap=b=>{const k=b.dataset.rem;if(!k)return false;if(k==='fix')window.Phone.fixReminders();else{window.Phone.tryReminder();toast('Close the app now. The test comes in 10 seconds.')}return true};
const remLook=()=>{if($('remS'))$('remS').innerHTML=remIn()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)remLook()});

/* ---- the reminder screen ---- */
// One place for everything that rings: say what, choose when, and see what is coming.
function remindSheet(){
  const times=[['hour','In 1 hour'],['evening','This evening'],['morning','Tomorrow morning'],['monday','Next Monday']].filter(([k])=>laterAt[k]()).slice(0,3),bad=!!REM[window.Phone?.reminders?.()];
  const s=sheet(`<h2>Remind me</h2>${bad?remHtml():''}
<div class="askR"><textarea id="remQ" rows="2" placeholder="Call Mum, submit the assignment…" aria-label="What should we remind you about?"></textarea><button class="ring" id="mic" aria-label="Speak">${$('speak').innerHTML}</button></div><p id="heard"></p>
<div class="quickT" id="remW">${times.map(([k,n])=>`<button class="wideB" data-w="${k}" aria-pressed="false">${n}<small>${esc(when(laterAt[k]()))}</small></button>`).join('')}<button class="wideB" id="remP" aria-pressed="false">Pick a time<small>Any day</small></button></div><input class="field" type="datetime-local" id="remAt" aria-label="Date and time" hidden><button class="pill" id="remOk"></button>
<h3>Coming up</h3><div id="remL">${remRows()}</div><button class="wideB addC" id="remC">${icon('<path d="M12 5v14M5 12h14"/>')}Add a class</button>${bad?'':remHtml()}`);
  const q=$('remQ');let due=0,own=false,r=null;
  const show=()=>{const w=q.value.trim();$('remOk').textContent=!due?'Choose a time':w?'Remind me '+when(due):'Say what to remind you about';$('remOk').classList.toggle('wait',!due||!w)};
  const press=x=>{for(const y of $('remW').children)y.setAttribute('aria-pressed',y===x)};
  // A time that is said or typed is used, until a button is tapped.
  const look=()=>{r=askedOf(q.value);if(!own){due=r.due||0;press(null)}$('heard').textContent='';show()};
  q.oninput=look;micTo(q,look);show();
  $('remAt').oninput=()=>{const t=+new Date($('remAt').value);due=t>Date.now()?t:0;$('heard').textContent=t&&!due?'That time has already passed. Pick a later one.':'';show()};
  s.onclick=e=>{const b=e.target.closest('button');if(!b||remTap(b))return;
    if(b.dataset.w){own=true;due=laterAt[b.dataset.w]();$('remAt').hidden=true;press(b);show()}
    else if(b.id==='remP'){own=true;press(b);const a=$('remAt');a.min=localTime(Date.now());a.value=localTime(due||laterAt.morning());a.hidden=false;a.oninput();try{a.showPicker()}catch{}}
    else if(b.id==='remOk'){
      if(!q.value.trim())return q.focus({preventScroll:true});if(!due)return toast('Tap one of the times first');if(due<=Date.now())return toast('That time has already passed. Pick a later one.');
      hush();const p=noteOf(own?bare(q.value,r?.said||[]):bare(q.value,r.marks),due);home();remindSheet();toast('We remind you '+when(p.due))}
    else if(b.id==='remC')addClass();
    else if(b.dataset.chg){const p=st.pages.find(p=>p.id===b.dataset.chg);if(p.due<Date.now()){bring(p,0);remindSheet()}else dueSheet(p,remindSheet)}
    else if(b.dataset.cls)classSheet(bookOf(b.dataset.cls));
    else if(b.dataset.id){shut();edit(b.dataset.id)}};
}
// Reads the time out of words typed on this screen. "Call Mum at 5" is enough, without "remind me".
function askedOf(v){
  const r=parseWhen(v);if(r.asked){const m=/\b(?:remind(?:er)?(?: me| us)?|bring (?:this |it )?back|don['’]?t (?:let me )?forget)\b/i.exec(v);return{...r,said:[[m.index,m.index+m[0].length]]}}
  const pre='remind me ',x=parseWhen(pre+v),n=pre.length;return{due:x.due,said:[],marks:x.marks.map(([a,b])=>[Math.max(0,a-n),b-n]).filter(([a,b])=>b>a)};
}
// Notes with a reminder and the next class of every notebook, soonest first.
function remRows(){
  const l=st.pages.filter(p=>p.due).map(p=>({t:p.due,p}));for(const b of st.books)if(b.cls?.length){const n=nextAt(b);l.push({t:+n.d,b,c:n.c})}
  return l.sort((a,b)=>a.t-b.t).map(({t,p,b,c})=>{const late=p&&t<Date.now(),k=p?bookOf(p.nb):b;
    return`<div class="hit row"><button class="hit" ${p?`data-id="${p.id}"`:`data-cls="${b.id}"`}><img src="${esc(srcOf(k.art))}" alt=""><span><b>${esc(p?p.title||'Untitled':b.name+' class')}</b><small>${late?'Since ':''}${esc(late?when(t):when(t)[0].toUpperCase()+when(t).slice(1))}${c?.w?', '+esc(c.w):''}${b&&earlyOf(b)<0?'. No reminder':''}</small></span></button><button class="chip" ${p?`data-chg="${p.id}"`:`data-cls="${b.id}"`} aria-label="${late?'Done':'Change'}: ${esc(p?p.title||'Untitled':b.name)}">${late?'Done':'Change'}</button></div>`}).join('')||'<p>Nothing yet. Your reminders and classes will be listed here.</p>';
}
// A class in one step: which notebook, which days, what time.
function addClass(b=st.books[book]){
  const days=new Set;let early=b.remind;
  const s=sheet(`<h2>Add a class</h2><h3>Notebook</h3><select class="field" id="acB" aria-label="Notebook">${st.books.map(x=>`<option value="${x.id}" ${x===b?'selected':''}>${esc(x.name)}</option>`).join('')}<option value="">New notebook</option></select><h3>Days</h3><div class="days">${[1,2,3,4,5,6,0].map(d=>`<button class="chip" data-d="${d}" aria-pressed="false" aria-label="${WEEK[d]}">${WEEK[d].slice(0,3)}</button>`).join('')}</div><h3>Time and room</h3><div class="clsN"><input class="field" type="time" id="acT" value="10:00" aria-label="Time"><input class="field" id="acW" placeholder="Room, if you like" maxlength="40" aria-label="Room"></div><h3>Remind me</h3>${earlyHtml(early)}<button class="pill" id="acOk">Add class</button>`);
  $('acB').onchange=()=>{const v=$('acB').value;if(!v)return newBook();b=bookOf(v);early=b.remind;for(const y of s.querySelectorAll('[data-early]'))y.setAttribute('aria-pressed',+y.dataset.early===earlyOf(b))};
  s.onclick=e=>{const x=e.target.closest('button');if(!x)return;
    if(x.dataset.d){const d=+x.dataset.d;days.has(d)?days.delete(d):days.add(d);x.setAttribute('aria-pressed',days.has(d))}
    else if(x.dataset.early){early=+x.dataset.early;for(const y of s.querySelectorAll('[data-early]'))y.setAttribute('aria-pressed',y===x)}
    else if(x.id==='acOk'){if(!days.size)return toast('Tap the days of this class first');const t=$('acT').value,w=$('acW').value.trim();if(!t)return $('acT').focus();
      b.cls=[...(b.cls||[]).filter(c=>!(days.has(c.d)&&c.t===t)),...[...days].map(d=>({d,t,w}))].sort((a,c)=>(a.d+6)%7-(c.d+6)%7||a.t.localeCompare(c.t));b.remind=early;keep();
      if(app.dataset.screen==='notebook'){shut();notebook(st.books.indexOf(b))}else{home();remindSheet()}toast(b.name+' class added. '+earlyText(b))}};
}

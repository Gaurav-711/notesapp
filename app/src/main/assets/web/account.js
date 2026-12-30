/* The account: signing in, how sync is doing, and signing out. sync.js does the work. */
const SITE='https://my-quicknotes.vercel.app',CLOUD='<path d="M7 18.5a4.500 4.500 0 0 1-.6-8.960 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>'.replaceAll('.500','.5').replaceAll('.960','.96').replaceAll('.800','.8');
const onPC=!!window.Phone?.pc,other=onPC?'phone':'computer';
const SYNCED={ok:['All your notes are saved online',''],busy:['Saving your notes online',''],offline:['No internet. Your notes are safe here and sync later','Offline'],out:['Sign in again to keep your notes in sync','Sign in again'],error:['Sync is having trouble. It keeps trying','Sync trouble']};
window.accountRow=()=>{const s=window.sync;if(!s||!window.Phone)return'';const w=SYNCED[s.state];
  return`<button class="wideB syncB" id="toSync">${icon(CLOUD)}<span>${s.who?esc(s.who):'Use your notes on your '+other+' too'}<small>${s.who&&w?w[0]:'Sign in once on each device'}</small></span></button>`};
// The email and password form, here and on the first screen of the PC version.
function signForm(at,done){
  let fresh=!window.sync.who&&!window.Phone.pc;
  const show=()=>{const was=$('acE')?.value??window.sync.who;at.innerHTML=`<div class="seg"><button type="button" data-n="1" aria-pressed="${fresh}">I'm new</button><button type="button" data-n="" aria-pressed="${!fresh}">I have an account</button></div>
<form id="acF" novalidate><label for="acE">Email</label><input class="field" id="acE" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false"><label for="acP">Password</label><div class="pwd"><input class="field" id="acP" type="password" autocomplete="${fresh?'new-password':'current-password'}"><button type="button" class="chip" id="acS" aria-pressed="false">Show</button></div><p id="acM" role="alert">${fresh?'At least 8 characters. Write it down: it cannot be reset yet.':''}</p><button class="pill" id="acGo">${fresh?'Make my account':'Sign in'}</button></form>`;
    $('acE').value=was;$('acS').onclick=()=>{const p=$('acP'),on=p.type==='password';p.type=on?'text':'password';$('acS').textContent=on?'Hide':'Show';$('acS').setAttribute('aria-pressed',on)};
    at.querySelector('.seg').onclick=e=>{const b=e.target.closest('button');if(b){fresh=!!b.dataset.n;show()}};
    $('acF').onsubmit=async e=>{e.preventDefault();const b=$('acGo');if(b.disabled)return;b.disabled=true;b.textContent='One moment';
      const bad=await window.sync.enter($('acE').value,$('acP').value,fresh);if(!bad)return done(fresh);
      if(!b.isConnected)return;b.disabled=false;b.textContent=fresh?'Make my account':'Sign in';$('acM').textContent=bad;$('acM').classList.add('bad')}};
  show();
}
function accountSheet(){
  const y=window.sync;if(y.signedIn)return accountOn();
  const s=sheet(`<h2>${y.who?'Sign in again':'Your notes on your '+other+' too'}</h2><p>${y.who?'Your notes are still here. Sign in to carry on syncing.':'Sign in with the same email and password on both. Everything already on this phone stays, and is copied to your account.'}</p><div id="acIn"></div>`);
  signForm($('acIn'),()=>{y.run();accountOn()});
}
function accountOn(){
  const y=window.sync,s=sheet(`<h2>Your account</h2><p><b>${esc(y.who)}</b><br><span id="acSt"></span></p>${onPC?'':`<h3>On your computer</h3><p>Open this address in Chrome or Edge, and sign in with the same email.</p><p class="site">${SITE.replace('https://','')}</p>`}${y.big.length?`<p>${y.big.length===1?'One picture or recording is':y.big.length+' pictures or recordings are'} too big to sync and stay on this device.</p>`:''}${window.Phone.install?'<button class="pill" id="acIns" style="margin-bottom:6px">Install on this computer</button>':''}<button class="wideB" id="acNow">Sync now</button><button class="wideB" id="acOut">Sign out</button>`);
  const say=()=>{if($('acSt'))$('acSt').textContent=(SYNCED[y.state]||SYNCED.busy)[0]};say();
  $('acNow').onclick=async()=>{toast(await y.run()?'Everything is in sync':SYNCED[y.state]?.[0]||'Not finished yet')};
  if($('acIns'))$('acIns').onclick=async()=>{const e=window.Phone.install;window.Phone.install=null;e.prompt();const{outcome}=await e.userChoice;if(outcome==='accepted')toast('Installed. Find Quick Notes in your Start menu.');accountOn()};
  $('acOut').onclick=()=>signOut();
}
async function signOut(sure){
  const y=window.sync,safe=onPC&&!sure?await y.run():true;
  if(!sure){const s=sheet(`<h2>Sign out?</h2><p>${onPC?safe?'Your notes are saved online. They are removed from this computer, and come back when you sign in.':'Some changes on this computer are not saved online yet. If you sign out now, they are lost.':'Your notes stay on this phone, but no longer sync.'}</p><button class="pill ${safe?'':'redB'}" id="soY">Sign out</button><button class="wideB" id="soN">Stay signed in</button>`);
    $('soY').onclick=()=>signOut(1);$('soN').onclick=()=>accountOn();return}
  await y.leave();if(onPC)return window.Phone.empty();shut();wear2();toast('Signed out. Your notes are still on this phone.');
}
/* The line on the front screen: an invitation until the person has decided, and later only when something needs them.
   The PC version always shows how sync is doing. */
function wear2(){
  const y=window.sync,b=$('cloud');if(!b||!y||!window.Phone)return;const w=SYNCED[y.state];
  if(onPC){b.className='chip';b.hidden=false;b.innerHTML=icon(CLOUD)+`<span>${esc(w?.[1]||(y.state==='busy'?'Saving':'Saved'))}</span>`;b.classList.toggle('bad',y.state==='out'||y.state==='error');b.onclick=accountSheet;return}
  const ask=!y.who&&!st.look.noSync;b.hidden=!(ask||y.state==='out');b.className='invite';
  if(!b.hidden)b.innerHTML=`<button id="clGo">${icon(CLOUD)}<span>${ask?'See your notes on a computer':'Sign in again to sync'}</span></button>${ask?`<button id="clNo" aria-label="Hide this">${icon('<path d="M6 6l12 12M18 6 6 18"/>')}</button>`:''}`;
}
$('cloud')?.addEventListener('click',e=>{if(e.target.closest('#clNo')){st.look.noSync=1;keep();wear2();toast('You can sign in later from the palette button')}else if(e.target.closest('#clGo'))accountSheet()});
let sayT=0;window.sync?.on(s=>{clearTimeout(sayT);sayT=setTimeout(()=>{wear2();if($('acSt'))$('acSt').textContent=(SYNCED[s]||SYNCED.busy)[0]},s==='busy'?700:60)});

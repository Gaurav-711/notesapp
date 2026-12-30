// Reads "remind me Thursday at 5" out of a note. Returns {asked, due, phrase, marks}.
const DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const NUM={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,'a couple of':2,'a few':3};
const N='\\d{1,3}|a couple of|a few|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
const HR='\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
const MO='jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const num=s=>NUM[s]??+s;

function parseWhen(text,now=new Date()){
  const ask=/\b(?:remind(?:er)?(?: me| us)?|bring (?:this |it )?back|don['’]?t (?:let me )?forget)\b/i.exec(text);
  let r=null;
  if(ask){
    const rest=text.slice(ask.index),end=rest.search(/\n|[!?]|\.\s+[A-Z]/);
    r=scan(end<0?rest:rest.slice(0,end),ask.index,now,true);
  }
  r??=scan(text,0,now,!!ask);
  const marks=(r?.marks||[]).slice();
  if(ask)marks.push([ask.index,ask.index+ask[0].length]);
  marks.sort((a,b)=>a[0]-b[0]);
  const joined=[];
  for(const m of marks){const l=joined.at(-1);if(l&&/^[\s,]*$/.test(text.slice(l[1],m[0])))l[1]=Math.max(l[1],m[1]);else joined.push([...m])}
  return{asked:!!ask,due:r?.due??null,phrase:r?.phrase??'',marks:ask||r?joined:[]};
}
function scan(s,off,now,asked){
  const hit=re=>re.exec(s),used=[];
  const take=m=>{used.push([m.index,m.index+m[0].length]);return m};
  const done=d=>{used.sort((a,b)=>a[0]-b[0]);return isNaN(d)?null:{due:+d,marks:used.map(([a,b])=>[a+off,b+off]),phrase:used.map(([a,b])=>s.slice(a,b).toLowerCase()).join(' ')}};
  let m,day=null,today=false,wk=false,part='',h=null,min=0,ap='';
  const at=n=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+n);
  if(m=hit(/\b(?:in|after) (?:half an hour|half hour)\b/i)){take(m);return done(+now+18e5)}
  if(m=hit(new RegExp(`\\b(?:in|after) (${N}) (min(?:ute)?s?|hours?|hrs?|days?|weeks?|months?)\\b`,'i'))){
    take(m);const n=num(m[1].toLowerCase()),u=m[2].toLowerCase();
    if(u.startsWith('mi'))return done(+now+n*6e4);
    if(u[0]==='h')return done(+now+n*36e5);
    day=u[0]==='d'?at(n):u[0]==='w'?at(7*n):new Date(now.getFullYear(),now.getMonth()+n,now.getDate());
  }else if(m=hit(/\bday after tomorrow\b/i)){take(m);day=at(2)}
  else{
    const finds=[
      [/\b(?:tomorrow|tmrw|tmr)\b/i,()=>at(1)],
      [/\b(?:today|tonight)\b/i,x=>{today=true;if(/tonight/i.test(x[0]))part='night';return at(0)}],
      [/\bnext week\b/i,()=>at((8-now.getDay())%7||7)],
      [/\bnext month\b/i,()=>new Date(now.getFullYear(),now.getMonth()+1,1)],
      [/\b(?:on |this |the |at the )*weekend\b/i,()=>at((6-now.getDay()+7)%7||7)],
      [/\b(?:(?:on|by) )?(?:(this|next|coming) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tues?|wed|thu(?:rs?)?|fri)\b|\b(?:on|this|next) (sat|sun)\b/i,x=>{
        const i=DAYS.findIndex(d=>d.startsWith((x[2]||x[3]).toLowerCase().slice(0,3)));
        if(/next/i.test(x[0]))return at(((8-now.getDay())%7||7)+(i+6)%7);
        const n=(i-now.getDay()+7)%7;wk=n===0;return at(n)}],
      [new RegExp(`\\b(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MO})\\b`,'i'),x=>date(x[1],x[2])],
      [new RegExp(`\\b(?:on )?(${MO}) (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)`,'i'),x=>date(x[2],x[1])],
      [/\bon the (\d{1,2})(?:st|nd|rd|th)\b/i,x=>{const d=new Date(now.getFullYear(),now.getMonth(),+x[1]);if(d<at(0))d.setMonth(d.getMonth()+1);return d.getDate()===+x[1]?d:null}]
    ].map(([re,f])=>[hit(re),f]).filter(x=>x[0]).sort((a,b)=>a[0].index-b[0].index);
    for(const [x,f] of finds){day=f(x);if(day){take(x);break}}
  }
  function date(d,mo){d=+d;const i=MONTHS.indexOf(mo.toLowerCase().slice(0,3));let r=new Date(now.getFullYear(),i,d);if(r<at(0))r=new Date(now.getFullYear()+1,i,d);return r.getDate()===d?r:null}
  const free=x=>x&&!used.some(([a,b])=>x.index<b&&x.index+x[0].length>a);
  if(free(m=hit(new RegExp(`\\b(?:(?:at|by|around) )?(${HR})(?:[:.]([0-5]\\d))? ?(a\\.?m|p\\.?m)(?!\\w)\\.?`,'i')))&&num(m[1].toLowerCase())<=12){take(m);h=num(m[1].toLowerCase());min=+(m[2]||0);ap=m[3][0].toLowerCase()}
  else if(free(m=hit(/\b(?:at )?([01]?\d|2[0-3]):([0-5]\d)\b/i))){take(m);h=+m[1];min=+m[2]}
  else if(free(m=hit(/\b(?:at )?(noon|midday|midnight)\b/i))){take(m);h=/midnight/i.test(m[1])?0:12;ap='x';if(!h&&day)day.setDate(day.getDate()+1)}
  else if((day||asked)&&free(m=hit(new RegExp(`\\bat (${HR})\\b(?: ?o['’]?clock)?`,'i')))&&num(m[1].toLowerCase())<24){take(m);h=num(m[1].toLowerCase())}
  if((day||asked||h!==null)&&free(m=hit(/\b(?:in the |this )?(morning|afternoon|evening|night)\b/i))){take(m);part=m[1].toLowerCase();if(/this/i.test(m[0])&&!day){day=at(0);today=true}}
  if(!day&&h===null&&!part)return null;
  if(!asked&&((today&&h===null)||(!day&&h===null)))return null;
  let loose=false;
  if(h!==null&&ap!=='x'){
    if(ap==='p')h=h%12+12;else if(ap==='a')h%=12;
    else if(h>0&&h<=12){loose=!part;if(part==='morning')h%=12;else if(part||h<8||h===12)h=h%12+12}
  }
  const set=h!==null;
  if(!set)h={morning:9,afternoon:14,evening:18,night:20}[part]??(today?18:9);
  const base=day||at(0),d=new Date(base.getFullYear(),base.getMonth(),base.getDate(),h,min);
  if(d<=now){
    if(loose&&h<12&&+d+432e5>+now)d.setHours(h+12);
    else if(wk)d.setDate(d.getDate()+7);
    else if(today&&!set)return done(+now+36e5);
    else d.setDate(d.getDate()+1);
  }
  return done(d);
}

// Search that forgives typos, partial words and near-synonyms.
const ALIKE=['doctor dentist clinic hospital appointment checkup medicine','buy shop shopping get order grocery groceries store market','money pay payment bill rent invoice owe fee','call phone ring number','car bike scooter garage mechanic service','mum mom mother mummy','dad father papa','gift present birthday','trip travel flight train ticket holiday hotel','password code pin wifi login','food recipe cook dinner lunch restaurant eat','film movie watch show series','meeting meet call sync','job work office','idea thought plan'].map(x=>x.split(' '));
const SKIP=new Set('the a an of to for and or in on at my me i is it that this was with about from where did what when how do have'.split(' '));
const words=s=>s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
function gap(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
function near(q,w){
  if(q===w)return 10;if(w.startsWith(q))return 8;
  if(w.length>3&&q.startsWith(w))return 6;if(q.length>2&&w.includes(q))return 6;
  if(q.length>3&&w.length>2){const k=q.length>6?2:1;if(gap(q,w)<=k||(q.length>4&&w.length>q.length&&gap(q,w.slice(0,q.length))<=k))return 5}
  return ALIKE.some(g=>g.includes(w)&&g.some(x=>x===q||(q.length>4&&gap(q,x)<2)))?3:0;
}
function search(notes,query){
  let qs=words(query);const main=qs.filter(w=>!SKIP.has(w));if(main.length)qs=main;
  if(!qs.length)return[];
  return notes.map(n=>{
    const ws=[...new Set(words(n.text))],hits=new Set;let score=0,got=0;
    for(const q of qs){let best=0;for(const w of ws){const s=near(q,w);if(s){best=Math.max(best,s);hits.add(w)}}if(best){got++;score+=best}}
    return{n,score:score*got,hits,got};
  }).filter(r=>r.got>=Math.ceil(qs.length/2)).sort((a,b)=>b.score-a.score||b.n.edited-a.n.edited);
}

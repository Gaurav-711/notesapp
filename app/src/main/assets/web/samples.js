// Sample notebooks, pages and stickers. All of it is made up for this preview.
const BOOKS=[
 {id:'physics',name:'Physics',art:'art/physics.jpg',g:'#1f3bff',a:'#ff5a2a',ona:'#1b1220',on:'#fff',next:['Thursday 10:00','Wave motion, room 204']},
 {id:'biology',name:'Biology',art:'art/biology.jpg',g:'#ff5b35',a:'#7a1030',ona:'#fff',on:'#1b1220',next:['Thursday 2:00','Cell division, lab 3']},
 {id:'design',name:'Design history',art:'art/design.jpg',g:'#ffc63d',a:'#1d3cc9',ona:'#fff',on:'#1b1220',next:['Friday 11:00','Bauhaus, studio 1']},
 {id:'economics',name:'Economics',art:'art/economics.jpg',g:'#0b4a38',a:'#a9f0cc',ona:'#0b2b20',on:'#fff',next:['Monday 9:00','Inflation, hall B']},
 {id:'life',name:'My life',art:'art/life.jpg',g:'#f7a6cf',a:'#c4004f',ona:'#fff',on:'#1b1220'}];

// Ink for the sample pages: a function drawn as a slightly shaky hand would.
const plot=(f,n,c,w=3)=>({c,w,p:Array.from({length:n+1},(_,i)=>{const [x,y]=f(i/n);return[x+Math.sin(i*1.7)*.7,y+Math.cos(i*2.3)*.7]})});
const seg=(a,b,c,w=2.6)=>plot(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],14,c,w);
const arrow=(a,b,c,w=2.6)=>{const g=Math.atan2(b[1]-a[1],b[0]-a[0]),h=k=>[b[0]-11*Math.cos(g+k),b[1]-11*Math.sin(g+k)];return[seg(a,b,c,w),seg(h(.5),b,c,w),seg(h(-.5),b,c,w)]};
const mark=(a,b,c='#ffd84a')=>({...seg(a,b,c,17),m:1});
const T=(x,y,w,s,face,text,c='#1b1220')=>({t:'text',x,y,w,s,face,text,c,r:0});
const P=(x,y,w,h,src,shape='soft',r=0)=>({t:'img',x,y,w,h,src,shape,r});
const S=(x,y,w,s,r=0)=>({t:'stk',x,y,w,h:w,s,r});
const INK='#1b1220',BLUE='#1f3bff',RED='#e8391f',GREEN='#0f7a55',PINK='#e0357f';

const PAGES=[
 {id:'p1',nb:'physics',title:'Projectile motion',paper:'graph',at:2,items:[T(22,22,300,42,'wide','Projectile motion',BLUE),S(294,82,78,'bulb',10),T(20,124,260,17,'hand','Split the throw in two:\nsideways speed never changes, only gravity pulls down.'),T(204,236,160,17,'hand','highest point, vertical speed = 0',RED),T(20,480,340,23,'print','Range = v² sin(2θ) / g'),T(20,540,340,17,'hand','So 45° goes furthest. Ask about air resistance on Thursday.')],
  ink:[...arrow([40,450],[40,250],INK),...arrow([40,450],[352,450],INK),plot(t=>[40+290*t,450-4*150*t*(1-t)],40,BLUE,4.5),...arrow([40,450],[92,376],RED,3.4),plot(t=>[185+7*Math.cos(t*6.6),300+7*Math.sin(t*6.6)],22,RED,2.6),mark([24,512],[262,511])]},
 {id:'p2',nb:'physics',title:'Inside an atom',paper:'blank',at:5,items:[P(20,20,340,330,'art/physics.jpg','soft'),T(24,368,330,44,'wide','Inside an atom'),T(24,470,320,19,'hand','Nearly all the mass sits in the middle. The rest is mostly empty space.'),S(258,306,96,'star',-12)],ink:[]},
 {id:'b1',nb:'biology',title:'DNA copies itself',paper:'cornell',at:1,items:[T(110,10,256,30,'wide','DNA copies itself',RED),T(8,100,92,16,'hand','What unzips it?',PINK),T(110,100,256,18,'hand','Helicase opens the two strands like a zip.'),T(8,196,92,16,'hand','Who builds?',PINK),T(110,196,256,18,'hand','Polymerase adds matching letters.\nA with T, C with G.'),P(126,310,226,250,'art/biology.jpg','arch',2),S(20,420,86,'exam',-8)],ink:[mark([114,212],[196,211],'#ff9ec7')]},
 {id:'b2',nb:'biology',title:'Lab checklist',paper:'lined',at:6,items:[T(22,20,300,40,'wide','Lab 3',GREEN),T(10,94,250,20,'hand','☑ Goggles and coat\n☑ Label the slides\n☐ Photo at 40x\n☐ Clean the lens'),S(262,196,92,'tick',8)],ink:[]},
 {id:'d1',nb:'design',title:'Arches everywhere',paper:'blank',at:3,items:[P(20,24,200,290,'art/design.jpg','arch',-3),P(214,96,146,150,'art/life.jpg','circle',0),T(22,330,330,48,'wide','Arches everywhere',BLUE),T(24,440,320,19,'hand','Rome used them to carry weight. Memphis used them for fun.'),S(274,262,84,'heart',12)],ink:[...arrow([228,300],[186,250],RED,4)]},
 {id:'e1',nb:'economics',title:'Supply and demand',paper:'dots',at:4,items:[T(22,20,330,42,'wide','Supply and demand',GREEN),T(286,160,80,17,'hand','supply',GREEN),T(286,376,80,17,'hand','demand',RED),T(228,266,130,17,'hand','the price settles here'),T(24,470,340,17,'hand','Price rises, fewer people buy.\nPrice rises, more people sell.'),S(38,130,82,'star',-10)],
  ink:[...arrow([44,430],[44,140],INK),...arrow([44,430],[350,430],INK),plot(t=>[70+220*t,390-215*t+30*Math.sin(t*3)],30,GREEN,4.5),plot(t=>[70+220*t,180+205*t-24*Math.sin(t*3)],30,RED,4.5),plot(t=>[207+10*Math.cos(t*6.8),285+10*Math.sin(t*6.8)],22,BLUE,3.2)]},
 {id:'l1',nb:'life',title:'Goa, finally',paper:'blank',at:0,items:[P(20,26,230,240,'art/life.jpg','tape',-4),T(24,290,330,54,'wide','Goa, finally',PINK),T(24,360,320,20,'hand','Night train on the 28th\nRent scooters, not a car\nFish thali near the market'),S(258,60,104,'smile',10),S(268,196,82,'heart',-8)],ink:[mark([26,384],[222,383],'#a9f0cc')]},
 {id:'l2',nb:'life',title:'Call the dentist',paper:'blank',at:0,quick:'Call the dentist, remind me Thursday at 5',items:[],ink:[]}];

// Six starter stickers, drawn as SVG and cut out by the same code that cuts yours.
const STARTERS={
 star:['gloss','<path d="M120 26l27 57 62 8-45 43 11 62-55-30-55 30 11-62-45-43 62-8z" fill="#ffc63d" stroke="#1b1220" stroke-width="9" stroke-linejoin="round"/><circle cx="101" cy="112" r="7"/><circle cx="139" cy="112" r="7"/><path d="M104 132q16 15 32 0" fill="none" stroke="#1b1220" stroke-width="7" stroke-linecap="round"/>'],
 smile:['holo','<circle cx="120" cy="120" r="88" fill="#ff8fb8" stroke="#1b1220" stroke-width="9"/><path d="M82 92v18M158 92v18" stroke="#1b1220" stroke-width="14" stroke-linecap="round"/><path d="M72 138q48 58 96 0z" fill="#fff" stroke="#1b1220" stroke-width="9" stroke-linejoin="round"/>'],
 heart:['holo','<path d="M120 204C10 128 44 38 98 54q16 5 22 24 6-19 22-24c54-16 88 74-22 150z" fill="#ff4f6a" stroke="#1b1220" stroke-width="9" stroke-linejoin="round"/><path d="M72 86q-14 18-3 40" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>'],
 bulb:['gloss','<path d="M88 158c-2-20-34-34-30-74 4-36 34-56 62-56s58 20 62 56c4 40-28 54-30 74z" fill="#ffe45c" stroke="#1b1220" stroke-width="9" stroke-linejoin="round"/><path d="M90 166h60l-7 44H97z" fill="#1f3bff" stroke="#1b1220" stroke-width="9" stroke-linejoin="round"/><path d="M98 98l14 16 8-16 8 16 14-16" fill="none" stroke="#1b1220" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'],
 tick:['matte','<circle cx="120" cy="120" r="86" fill="#3ed598" stroke="#1b1220" stroke-width="9"/><path d="M80 124l28 28 54-62" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>'],
 exam:['gloss','<rect x="22" y="74" width="196" height="92" rx="24" fill="#1f3bff" stroke="#1b1220" stroke-width="9"/><text x="120" y="138" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="54" text-anchor="middle" fill="#fff" textLength="158">exam!</text>']};

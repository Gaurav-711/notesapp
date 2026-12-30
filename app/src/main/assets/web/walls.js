/* Hand-drawn covers and backgrounds. Each has a name, a set, and the colours that go with it. */
const WALLS=[
 ['garden','Sunny garden','Friendly doodles','#ffe04a','#e0357f','#1b1220','#fff'],['cats','Cat nap','Friendly doodles','#ffd0e2','#5b4a66','#1b1220','#fff'],['snacks','Snack time','Friendly doodles','#ffe27a','#1fb6c9','#1b1220','#1b1220'],['sea','Whale hello','Friendly doodles','#ffe2a0','#3a5bff','#1b1220','#fff'],
 ['rocket','Lift off','Sci-fi doodles','#2b1a6b','#ff8a3d','#fff','#1b1220'],['astro','Moon music','Sci-fi doodles','#ffd23d','#5b2bff','#1b1220','#fff'],['ufo','Borrowed cow','Sci-fi doodles','#2b8a55','#fff27a','#fff','#1b1220'],['robots','Robot friends','Sci-fi doodles','#7a2bbf','#6fe0d0','#fff','#1b1220'],
 ['blobs','Blob party','Abstract doodles','#ff7aa8','#1f3bff','#1b1220','#fff'],['waves','Watching waves','Abstract doodles','#1a1f7a','#ffb52e','#fff','#1b1220'],['scribble','Wiggle worms','Abstract doodles','#c9f26b','#ff3d7f','#1b1220','#1b1220'],['confetti','Shape salad','Abstract doodles','#fff1dc','#ff5a2a','#1b1220','#1b1220']
].map(([id,name,set,g,a,on,ona])=>({id,name,set,art:`art/${id}.webp`,g,a,on,ona}));
const ARTS=[...WALLS,...BOOKS.map(b=>({...b,set:'3D shapes'}))];
// Rows of pictures to choose from, one row for each set. `on` is the picture in use.
const artRows=on=>[...new Set(ARTS.map(a=>a.set))].map(s=>`<h4>${s}</h4><div class="artR">${ARTS.filter(a=>a.set===s).map(a=>`<button data-art="${a.art}" aria-label="${a.name}" aria-pressed="${a.art===on}"><img src="${a.art}" alt="" loading="lazy"></button>`).join('')}</div>`).join('');
const artOf=src=>ARTS.find(a=>a.art===src);

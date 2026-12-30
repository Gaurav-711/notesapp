/* Turns drawings.cjs into the sticker pictures of the app: node stickers/make.cjs
   Each drawing gets the same white border the app cuts round a person's own drawings. Needs Playwright. */
const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT||'playwright'),sets=require('./drawings.cjs');
const web=path.join(__dirname,'../app/src/main/assets/web'),out=path.join(web,'art/stickers');
const cut=/function cutOut\(src\)\{[\s\S]*?\n\}/.exec(fs.readFileSync(path.join(web,'app.js'),'utf8'))[0];
(async()=>{
  fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),p=await b.newPage({viewport:{width:480,height:480}});
  await p.route('http://app/**',r=>{const f=path.join(web,new URL(r.request().url()).pathname);return f.endsWith('page.html')?r.fulfill({contentType:'text/html',body:'<link rel="stylesheet" href="fonts.css"><style>*{margin:0}</style><div id="d"></div>'}):fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
  await p.goto('http://app/page.html');await p.addScriptTag({content:cut});await p.evaluate(()=>document.fonts.load('900 40px "Mona Sans"'));
  const list={};let size=0;
  for(const[set,all]of Object.entries(sets)){list[set]={};for(const[id,[f,name,svg]]of Object.entries(all)){
    await p.evaluate(s=>document.getElementById('d').innerHTML=s,`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="-14 -14 268 268" style="display:block;overflow:hidden">${svg}</svg>`);
    const png=(await p.screenshot({omitBackground:true})).toString('base64');
    const url=await p.evaluate(async s=>{const load=async u=>{const i=new Image;i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c};
      return(await load(cutOut(await load('data:image/png;base64,'+s)))).toDataURL('image/webp',.9)},png);
    const raw=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(path.join(out,id+'.webp'),raw);size+=raw.length;list[set][id]=[f,name]}}
  fs.writeFileSync(path.join(web,'stickers.js'),'// The stickers that come with the app, by group: finish and name. Made by stickers/make.cjs, so change them there.\nconst STICKERS={\n'+Object.entries(list).map(([k,v])=>` ${k}:${JSON.stringify(v)}`).join(',\n')+'};\n');
  await b.close();console.log(Object.values(list).map(l=>Object.keys(l).length).join('+'),'stickers,',Math.round(size/1024),'KB');
})();

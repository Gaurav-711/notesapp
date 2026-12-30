# Makes the PC version from the phone's screens: python3 pc/build.py  ->  pc/site
import hashlib,json,re,shutil,sys
from pathlib import Path
here=Path(__file__).resolve().parent;web=here.parent/'app/src/main/assets/web';out=here/'site'
if out.exists():shutil.rmtree(out)
shutil.copytree(web,out,copy_function=shutil.copyfile)
for f in('pc.js','pc.css','manifest.webmanifest'):shutil.copyfile(here/f,out/f)
shutil.copytree(here/'icons',out/'icons',copy_function=shutil.copyfile)
# The sign-in form is the phone's. The PC version shows it before the rest of the app is there.
a=(web/'account.js').read_text();form=a[a.index('function signForm'):a.index('function accountSheet')]
(out/'door.js').write_text('(()=>{const $=window.$;\n'+form+'window.doorForm=signForm})();\n')
s=(web/'index.html').read_text()
scripts=re.findall(r'<script src="([^"]+)"></script>',s);assert scripts[0]=='sync.js' and 'phone.js' in scripts
s=re.sub(r'<script src="[^"]+"></script>\n?','',s);s=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?','',s)
s=s.replace(',user-scalable=no','').replace('<div id="cloud" class="invite" hidden></div>','')
s=s.replace('<button class="ring" id="toSearch"','<button id="cloud" class="chip" hidden></button>\n      <button class="ring" id="toSearch"')
s=s.replace('</head>','<link rel="stylesheet" href="pc.css">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon.svg">\n<link rel="apple-touch-icon" href="icons/icon-192.png">\n<meta name="theme-color" content="#1f3bff">\n<meta name="description" content="Your notebooks, on your phone and your computer.">\n</head>')
s=s.replace('</body>',(here/'door.html').read_text()+'<script src="screens.js"></script>\n<script src="pc.js"></script>\n</body>')
(out/'index.html').write_text(s)
(out/'screens.js').write_text('window.SCREENS='+json.dumps(scripts[1:])+';\n')
files=sorted(p for p in out.rglob('*') if p.is_file());v=hashlib.sha256()
for p in files:v.update(str(p.relative_to(out)).encode()+p.read_bytes())
w=(here/'sw.js').read_text().replace('VERSION',v.hexdigest()[:12]).replace('FILE_LIST',json.dumps(['/']+['/'+str(p.relative_to(out)) for p in files if p.name!='index.html']))
(out/'sw.js').write_text(w);print(len(files)+1,'files, version',v.hexdigest()[:12])

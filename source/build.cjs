const fs=require('node:fs'), path=require('node:path');
process.chdir(__dirname)
const target=path.resolve(__dirname,'../outputs/大余中学·双校区漫游3.0.html');
fs.mkdirSync(path.dirname(target),{recursive:true});
const {studio,campus:js}=require('./release/parts.cjs').createParts()
const pictures=JSON.parse(fs.readFileSync('thumbs.js','utf8').split('export const thumbs=')[1])
const slides=require('./release/previews.cjs').slides()
const code=fs.readFileSync('index.html','utf8').replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8')+fs.readFileSync('floor.css','utf8')+fs.readFileSync('people/issue.css','utf8')+fs.readFileSync('people/mail.css','utf8')+fs.readFileSync('controls.css','utf8')+fs.readFileSync('people/club.css','utf8')+fs.readFileSync('community/desk.css','utf8')+['reply','grid-latin','grid-fang','manuscript'].map(k=>fs.readFileSync('community/'+k+'.css','utf8')).join('\n')).replace('/*LICENSE*/',()=>fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n'+fs.readFileSync('node_modules/fflate/LICENSE','utf8')).replace('/*APP*/',()=>js.replace(/<\/script/gi,'<\\/script'));
const html=require('./art/brand.cjs')(require('./people/preface.cjs')(code))
 .replace('</head>',()=>'<style>'+fs.readFileSync('people/album.css','utf8')+'</style>\n</head>')
 .replace('<main id="scene"',()=>'<script id="dayu-studio">'+studio.replace(/<\/script/gi,'<\\/script')+'</script>\n<main id="scene"')
 .replace('</body>',()=>'<script type="application/json" id="campus-pictures">'+JSON.stringify(pictures).replace(/</g,'\\u003c')+'</script>\n</body>')
 .replace('<script id="dayu-studio">',()=>'<script id="album-slides" type="application/json">'+JSON.stringify(slides)+'</script>\n<script id="dayu-studio">')
fs.writeFileSync(target,html)
const review=html.replace('<html ', '<html data-local-review ').replace('<title>','<title>快速检查 · ')
fs.writeFileSync(path.join(path.dirname(target),'老校区·快速检查.html'),review)
console.log(target,(Buffer.byteLength(html)/1024).toFixed(1)+' KiB');

'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild'),{chromium}=require('playwright-core'),{zipSync}=require('fflate')
const {fill}=require('./reprint.cjs')
const {atlas,notes}=require('./subjects.json'),edition=require('./edition.json'),mini=require('./miniatures.json')
const home=path.resolve(__dirname,'../..'),dir=path.join(home,'docs/postcards'),dist=path.join(home,'outputs/distribution')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n')
const bytes=f=>fs.readFileSync(path.join(dir,f))
const sha=data=>crypto.createHash('sha256').update(data).digest('hex')
const write=(f,b)=>fs.writeFileSync(path.join(dir,f),b)
const src=f=>path.join(__dirname,f)
const pack=(name,mode='iife')=>buildSync({entryPoints:[src(name+'.js')],bundle:true,write:false,format:mode,target:'es2020',charset:'utf8',legalComments:'none',minify:true}).outputFiles[0].text
const plate={};Function('module',pack('plate','cjs'))(plate)
const {pages,pageCSS}=plate.exports
const presets=Object.fromEntries(edition.map(x=>[x.id,x]))
function dimensions(b){
 assert.equal(b.readUInt16BE(0),0xffd8)
 for(let i=2;i<b.length;){
  if(b[i]!==0xff)throw Error('JPEG 段头错误')
  const k=b[i+1],len=b.readUInt16BE(i+2)
  if(k>=0xc0&&k<=0xc3)return {width:b.readUInt16BE(i+7),height:b.readUInt16BE(i+5)}
  if(k===0xda||len<2)break
  i+=len+2
 }
 throw Error('无法读取画稿尺寸')
}
const papers=[
 ['gate','红塔下的东大门','老校区封面'],
 ['lize','树影里的三道拱门','丽泽楼扉页'],
 ['field','红跑道与山上的书院','新校区封面'],
 ['camera-letter','课桌上的照相机','一封信的插画']
]
const catalog={
 schema:'dayu.sketches.1',
 credit:'大余中学 · 双校区漫游，JelsonWang、HankQuan669、Simuluv 及项目贡献者',
 source:'https://github.com/DayuCampus/dayu-campus',
 rights:'原创插画和模型 CC BY 4.0，名称、校徽、实物题字和第三方标识等例外见 LICENSE-ASSETS.md。',
 medium:'取景插画，依据漫游画面辅助绘制。参考位置和房间细节待补拍，不能作为真实校园的测绘依据。',
 featured:edition.map(q=>q.id),
 art:Object.entries(atlas).map(([id,[bld,name,section,ref,page,caption]])=>{
  assert(/^[ON]\d{2,3}$/.test(id))
  const src='art/'+id+'.jpg',original=bytes(src),revision=sha(original),site=id[0],road=site==='O'?'建桂街':'庾岭大道'
  if(presets[id]?.rack)assert.equal(mini[id]?.revision,revision,id+' 画稿已换。同步更新信箱小图后再打包。')
  const title=presets[id]?.title||caption
  assert(title&&title.length<=10,'请给 '+id+' 添加画笺标题')
  return {id,site,road,bld,name,section,ref,page,title,place:presets[id]?.place||bld,line:presets[id]?.line,
   src,...dimensions(original),revision,mailbox:!!presets[id]?.rack}
 }),
 papers:papers.map(([id,title,place])=>{
  const src='papers/'+id+'.png'
  return {id,title,name:title,place,src,revision:sha(bytes(src)),section:'封面与信笺'}
 }),
 notes:Object.entries(notes).map(([id,title])=>{
  assert(/^[a-zA-Z]+$/.test(id))
  const src='notes/'+id+(/^(memo|goodbye)[ON]$/.test(id)?'.jpg':'.png')
  return {id,title,name:title,src,revision:sha(bytes(src))}
 })
}
assert.equal(catalog.art.length,256);assert.equal(catalog.notes.length,28)
assert.equal(new Set(catalog.featured).size,12)
assert.equal(new Set(catalog.art.map(a=>a.revision)).size,256)
const frames=['postcard','photopair','rack-old','rack-new','photoline'].map(k=>'../resources/'+k+'.glb')
async function print(){
 const cards=edition.map(card=>({...card,src:'art/'+card.id+'.jpg'}))
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>回家 · 大余中学十二景明信片</title><base href="'+pathToFileURL(dir+path.sep).href+'"><style>'+pageCSS+'</style><body><div id="sheets">'+pages(cards)+'</div></body></html>'
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  const bad=[]
  p.on('requestfailed',req=>bad.push(req.url()))
  await p.goto(pathToFileURL(path.join(dir,'catalog.json')).href)
  await p.emulateMedia({media:'print'})
  await p.setContent(html)
  await p.evaluate(async()=>{
   await document.fonts.ready
   const images=Array.from(document.querySelectorAll('image'))
   if(images.length!==12)throw Error('正面插图数量有误')
   await Promise.all(images.map(q=>{const img=new Image();img.src=q.getAttribute('href');return img.decode()}))
   for(const t of document.querySelectorAll('svg text')){
    const r=t.getBoundingClientRect(),b=t.closest('.slot').getBoundingClientRect()
    if(r.left<b.left||r.right>b.right||r.top<b.top||r.bottom>b.bottom)throw Error('明信片文字越界 '+t.textContent)
   }
  })
  assert.deepEqual(bad,[])
  const pdf=await p.pdf({printBackground:true,preferCSSPageSize:true,tagged:true})
  write('cards.pdf',require('../art/paper.cjs')(path.join(dir,'cards.pdf'),pdf))
  console.log('12 original views on three duplex sheets',pdf.length)
 }finally{await browser.close()}
}
const options=f=>({mtime:new Date(2026,11,30,8,0),level:/\.(jpg|png|pdf)$/.test(f)?0:6})
function zip(name,files){
 const content=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,[Buffer.from(v),options(k)]]))
 const data=zipSync(content)
 fs.writeFileSync(path.join(dist,name),data)
 console.log(name,Object.keys(content).length,'files',data.length,'bytes')
}
async function build(){
 fs.mkdirSync(dist,{recursive:true})
 const js=pack('gallery')
 const raw=JSON.stringify(catalog)
 write('catalog.json',raw+'\n')
 const page=read('index.html').replace('/*STYLE*/',()=>read('style.css')+read('../art/choices.css')+'\n'+read('../people/leaf.css')+'\n'+read('../people/reader.css')+'\n'+pageCSS)
  .replace('{{PAGES}}',()=>JSON.stringify(require('../people/keepsakes.cjs').editionForWait()).replace(/</g,'\\u003c'))
  .replace('{{DATA}}',()=>raw.replace(/</g,'\\u003c')).replace('/*SCRIPT*/',()=>js.replace(/<\/script/gi,'<\\/script'))
 const rights=fs.readFileSync(path.join(__dirname,'../node_modules/three/LICENSE'),'utf8')
 write('index.html',page)
 write('preview.js','/*\n'+rights+'\n*/\n'+pack('viewer').replace(/[ \t]+$/gm,''))
 if(!process.argv.includes('--no-print'))await print()
 if(process.argv.includes('--web'))return
 const files={'index.html':page,'README.md':read('README.md'),'LICENSE-ASSETS.md':read('../../LICENSE-ASSETS.md'),'LICENSE':read('../../LICENSE')}
 const extra={'README.md':files['README.md'],'LICENSE-ASSETS.md':files['LICENSE-ASSETS.md'],'catalog.json':bytes('catalog.json')}
 const inline={}
 for(const f of frames){
  const data=bytes(f)
  extra['examples/'+path.basename(f)]=data
  inline[f]=data.toString('base64')
 }
 extra['examples/postcards.json']=bytes('../resources/postcards.json')
 for(const name of ['preview.js','cards.pdf','catalog.json'])files[name]=bytes(name)
 for(const a of [...catalog.art,...catalog.notes,...catalog.papers]){
  const data=bytes(a.src)
  files[a.src]=data
  if(!a.site)continue
  if(presets[a.id])inline[a.src]=data.toString('base64')
  extra['cards/'+a.id+'.glb']=fill(extra['examples/postcard.glb'],[{...a,type:'image/jpeg',data}])
 }
 // 离线直接翻阅所有画稿，十二景默认可直接装裱。其余画在浏览器选取 art 目录后按需读取。
 files['index.html']=page.replace('<body>','<body><script>window.embedded='+JSON.stringify(inline)+'</script>').replace('href="https://github.com/DayuCampus/dayu-campus/releases/latest/download/dayu-postcards.zip"','href="README.md"').replace('全套取景画和插页 <small>ZIP · 288 幅 ↓','本机画稿使用说明 <small>README')
 zip('dayu-postcards.zip',files)
 zip('dayu-card-models.zip',extra)
}
build().catch(e=>{console.error(e);process.exitCode=1})

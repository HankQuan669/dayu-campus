'use strict'
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright-core'),esbuild=require('esbuild'),qr=require('qrcode-generator'),{zipSync}=require('fflate')
process.chdir(__dirname)
const OUT=path.resolve('../../outputs'),dir=path.join(OUT,'房间编号图')
const read=p=>fs.readFileSync(p,'utf8')
const channel=JSON.parse(read('../release/channel.json'))
const url='https://'+(channel.siteOwner||channel.owner).toLowerCase()+'.github.io/'+channel.repo+'/rooms.html'
const pack=(key,options={})=>esbuild.buildSync({absWorkingDir:__dirname,entryPoints:[key],write:false,bundle:true,charset:'utf8',target:'es2020',legalComments:'none',...options}).outputFiles[0].text
function get(what){
 let module={exports:{}}
 Function('module','exports','require',pack(what,{format:'cjs',platform:'node'}))(module,module.exports,require)
 return module.exports
}
const {sections,groups,roomIndex,target}=get('catalog.js')
const {elevationSummary:summary,elevationPage:plate}=get('front.js')
const css=read('paper.css')
const html=s=>'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>大余中学 · 房间编号图</title><style>'+css+'</style><body>'+s+'</body></html>'
const code=k=>{let q=qr(0,'M');q.addData(url+(k?'#'+k:''));q.make();return q.createSvgTag(3,12)}
const safe=(name)=>name.replace(/[^\w\u4e00-\u9fa5]/g,'')
const plateName=b=>b.code+'-'+safe(b.name)+'.png'
const summaries=[
 ['ABCD','老校区 · 教学楼正面图','面向教学楼，左边往主路尽头，右边往金球和东大门。','01-老校区四栋教学楼.png'],
 ['EFGH','老校区 · 主路南侧正面图','站在各栋楼的南侧，面朝北。左边往西墙，右边往东大门。','02-老校区主路南侧.png'],
 ['JKLMN','老校区 · 食堂和宿舍','K、L、N 先按四层定位。M 为沿河一排，请补充层数和建成年代。','03-老校区生活区.png'],
 [['XA','XB','XC'],'新校区 · 萤竹楼和丽泽南楼','按漫游模型分格，南楼指同组中较靠校门的一排。','04-新校区教学楼上.png'],
 [['XD','XE','XF'],'新校区 · 丽泽北楼和梅国楼','按漫游模型分格，南楼指同组中较靠校门的一排。','05-新校区教学楼下.png'],
 [['XG','XH','XJ'],'新校区 · 校前广场三栋楼','进校门左边是光华楼，右边是东风楼，正对面是芷宾楼。','06-新校区校前广场.png'],
 [['XK','XL','XZ'],'新校区 · 书院、食堂和地标','书院按院落、食堂按方位找。其他位置可以直接报附近地标。','07-新校区书院食堂和地标.png'],
 [['XM','XN','XP','XQ'],'新校区 · 生活区前四排','从教学区朝山里数，排次和分格都可更正。请只写用途和位置。','08-新校区生活区前四排.png'],
 [['XR','XS','XT'],'新校区 · 生活区后三排','接着前四排往山里数，记得原来的楼名也请写上。','09-新校区生活区后三排.png']
]
function verify(){
 const count=sections.flatMap(x=>x.levels.flatMap(f=>f.cells.filter(q=>q.id))).length
 if(count!==roomIndex.size)throw Error('编号不唯一')
 const exportData=Array.from(roomIndex.values(),c=>[c.id,c.building.site==='new'?'新校区':'老校区',c.building.name,c.f,c.n,c.label,c.loose?'分区':'图示位置',c.aux?'':target(c),'','',''])
 const csv=[['定位编号','校区','楼栋','层','位置','地标','分格','场景入口或附近地标','学年或届别','记忆中的班级或用途','隔墙或楼名修正'],...exportData].map(r=>r.join(',')).join('\r\n')
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'全校编号与反馈空表.csv'),'\ufeff'+csv)
 console.log('楼栋或分组',sections.length,'定位编号',count,'四栋教学楼',exportData.filter(r=>/^[A-D][0-9]/.test(r[0])).length)
}
function shareText(){
 const lines=(file,list)=>fs.writeFileSync(path.join(dir,file),list.join('\r\n\r\n')+'\r\n')
 lines('发群文字.txt',[
  '我在做一个能走进去的大余中学 3D 校园，想把当年各班的门牌、办公室和实验室放回原来的位置。大家还记得自己班在哪一间吗？',
  url+'?v=6',
  '先在图上找到楼和左右的地标，点房间写下回忆，再点「复制发群」粘贴回来。老校区教学楼、实验楼、图书馆和综合楼的正面图，都是站在楼南侧面朝北看，左西右东。看图书馆时，水池在左边，小亭在右边。',
  '不方便打开的话，直接看图回「编号＋哪年或哪届＋班级或用途」就行。比如「A303，2021 年秋，高二（　）班」。图上的编号只用来找位置，当时的门牌可以不一样。',
  '只记得一间也很有用！哪里漏了、画错了，或者不同年份换过用途，也请告诉我。不确定可以标个问号，不用填姓名。'
 ])
 lines('新校区发群文字.txt',[
  '大家还记得新校区自己班在哪一间吗？我在做大余中学的 3D 校园，想把教室门牌、办公室和实验室都标回去。',
  url.replace('/rooms.html','/new-rooms.html')+'?v=4',
  '看楼前的正面图和左右地标，选楼，点编号写下班级或用途。填好点「保存标注图」把图发回来，或者点「复制发群」粘贴回来都行。',
  '不用打开网页也能回，直接发「XA303，哪年哪学期，是什么班或什么教室」。XA303 只是举例。南楼指同组靠正大门的那一排。虚线按大概位置画的，楼名、层数、分间不对都可以说。记得一个位置也很有帮助，不用填姓名。'
 ])
}
async function paper(){
 const browser=await pw.chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1120,height:791},deviceScaleFactor:2})
  for(let [keys,title,sub,name] of summaries){

    if(process.argv.includes('pdf')||process.argv.includes('living')&&keys!=='JKLMN')continue
    const cards=sections.filter(b=>keys.includes(b.code))
    await page.setContent(html(summary(cards,code(keys[0]),[title,sub])))
    await page.evaluate(()=>document.fonts.ready)
    const overflow=await page.locator('.frontCell').evaluateAll(ns=>ns.filter(p=>{const r=p.querySelector('.plaque').getBBox();return Array.from(p.querySelectorAll('text')).some(t=>{const b=t.getBBox();return b.x<r.x||b.x+b.width>r.x+r.width})}).map(p=>p.dataset.id))
    if(overflow.length)throw Error('过宽 '+overflow.slice(0,10))
    console.log(name,await page.locator('.summary').boundingBox())
    await page.locator('.summary').screenshot({path:path.join(dir,name),scale:'device'})
  }
  if(process.argv.includes('living'))return
  const all=sections.map(b=>plate(b,code(b.code)))
  // Large tiled SVG fills can generate hundreds of MB of clipped bitmaps in Chrome PDF.
  const easy=s=>s.replace(/fill="url\(#elev\w+?(tile|face|con|sky|win|glass|shade|gold)\)"/g,(_,type)=>'fill="'+({tile:'none',face:'#efe6d4',sky:'#e7f0ea',win:'#52737d',glass:'#63878a',shade:'#bdc4bd',con:'#dbddd4',gold:'#e3ad43'})[type]+'"')
  await page.setContent(html(all.map(easy).join('')))
  const pdfDir=process.argv.includes('pdf')?'../tmp/pdfs':dir
  fs.mkdirSync(pdfDir,{recursive:true})
  for(let [name,range] of [['大余中学·双校区逐楼编号图.pdf',undefined],['老校区·逐楼编号图.pdf','1-14'],['新校区·逐楼编号图.pdf','15-33']]){
   const bytes=await page.pdf({pageRanges:range,preferCSSPageSize:true,printBackground:true,tagged:false})
   const old=path.resolve('../../docs/print',range==='1-14'?'old.pdf':range?'new.pdf':'campuses.pdf')
   const data=require('../art/paper.cjs')(old,bytes)
   fs.writeFileSync(path.join(pdfDir,name),data)
   console.log(name,data.length)
   if(data.length>35*1024*1024)throw Error('PDF 过大')
  }
  if(process.argv.includes('pdf'))return
  await page.setContent(html(all.join('')))
  const check=await page.locator('.plate').evaluateAll(ps=>ps.map(p=>[p.querySelector('.pageTop span').textContent,p.scrollHeight-p.clientHeight,p.querySelector('.sheetInfo').getBoundingClientRect().height]).filter(x=>x[1]>0||x[2]<40))
  if(check.length)throw Error('简图版面溢出 '+JSON.stringify(check))
  for(let i=0;i<sections.length;i++){
   const n=plateName(sections[i])
   fs.mkdirSync(path.join(dir,'单栋大图'),{recursive:true})
   await page.locator('.plate').nth(i).screenshot({path:path.join(dir,'单栋大图',n)})
  }
 }finally{await browser.close()}
}
function website(){
 let body=read('site.html').replace('/*STYLE*/',()=>css+read('site.css')+read('../art/choices.css')).replace('/*SCRIPT*/',()=>pack('app.js',{minify:true}).replace(/<\/script/gi,'<\\/script'))
 fs.writeFileSync(path.join(OUT,'大余中学·房间回忆标注.html'),body)
 fs.writeFileSync(path.join(OUT,'新校区·点房间填名称.html'),body.replace('<html lang="zh-CN">','<html lang="zh-CN" data-default="XA">').replace('class="mark" href="#A"','class="mark" href="#XA"').replace('大余中学 · 教室回忆地图','大余中学 · 新校区房间标注').replace('例如 A303','例如 XA303').replace('你还记得这间教室吗？','新校区，哪一间是你们班？'))
}
function archive(){
 const options={level:5,mtime:new Date(2026,11,30,8,0)}
 const add=(f,k)=>{f[k.replaceAll('\\','/')]=fs.readFileSync(path.join(dir,k))}
 const files={}
 shareText()
 // 只打包公开生成项，避免带入同目录里的个人反馈或其他图片。
 for(const q of [...summaries.map(s=>s[3]),'全校编号与反馈空表.csv','发群文字.txt','新校区发群文字.txt','老校区·逐楼编号图.pdf','新校区·逐楼编号图.pdf','大余中学·双校区逐楼编号图.pdf'])add(files,q)

 for(const b of sections)add(files,path.join('单栋大图',plateName(b)))
 files['大余中学·房间回忆标注.html']=fs.readFileSync(path.join(OUT,'大余中学·房间回忆标注.html'))
 fs.writeFileSync(path.join(OUT,'大余中学·房间编号和标注.zip'),zipSync(files,options))
 const newer=Object.fromEntries(Object.entries(files).filter(([k])=>/^0[4-9]-|^单栋大图\/X|^新校区/.test(k)))
 const n='新校区·点房间填名称.html'
 newer[n]=fs.readFileSync(path.join(OUT,n))
 fs.writeFileSync(path.join(OUT,'大余中学·新校区房间标注.zip'),zipSync(newer,options))
}
async function main(){
 verify()
 if(process.argv.includes('living')||process.argv.includes('pdf')||process.argv.includes('paper')||process.argv.length===2)await paper()
 if(process.argv.includes('web')||process.argv.length===2)website()
 if(process.argv.includes('zip')||process.argv.length===2)archive()
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={pack,get,sections,roomIndex,plateName}

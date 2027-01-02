'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {unzipSync}=require('fflate'),{validateBytes}=require('gltf-validator')
const {chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../docs/resources')
const read=name=>fs.readFileSync(path.join(root,name))
const json=file=>JSON.parse(read(file+'.json'))
const archive=unzipSync(read('dayu-resources.zip'))
const offline=Buffer.from(archive['index.html']).toString('utf8')
const publicPage=read('index.html').toString('utf8')
assert(!offline.includes('href="dayu-resources.zip"'))
assert(publicPage.includes('href="dayu-resources.zip"'))
const links=page=>[...page.matchAll(/(?:href|src)="(?!https:)([^"]+)"/g)].map(m=>m[1])
const expected=new Set([...links(offline),'index.html'])
assert.deepEqual(new Set(Object.keys(archive)),expected)
for(const file of expected){
 assert(/^[a-z0-9-]+\.(glb|svg|png|csv|json|md|html)$/i.test(file))
 if(file!=='index.html')assert(read(file).equals(archive[file]),file)
}
let count=0,views=0,rooms=0
for(const id of ['old','new']){
 const data=json(id)
 assert.equal(data.site,id)
 assert.equal(data.covers.length,5)
 assert.equal(new Set(data.covers.map(q=>q.x+','+q.z)).size,5)
 assert.equal(data.viewpoints.length,new Set(data.viewpoints.map(q=>q.id)).size)
 for(const q of data.viewpoints){
  assert(q.air||q.walk||q.room||data.places.some(p=>q.poi===p.id),q.id)
  if(q.room){
   const [block,floor,index]=q.room
   const level=data.buildings.find(b=>b.id===block)?.levels[floor-1]
   assert(level&&(!index||level.rooms.some(r=>r.index===index)),q.id)
  }
 }
 for(const b of data.buildings)for(const f of b.levels)rooms+=f.rooms.length
 count+=data.places.length
 views+=data.viewpoints.length
 for(const k of ['guide','survey','dusk','stars']){
  const svg=read(id+'-'+k+'.svg').toString()
  assert(!/NaN|Infinity|undefined|<script|href=/.test(svg))
  assert(svg.includes('rotate('+data.northDegrees+')'))
  const pic=read(id+'-'+k+'.png')
  assert.equal(pic.readUInt32BE(16),1680);assert.equal(pic.readUInt32BE(20),2376)
 }
}
for(const [file,n]of [['places',count],['rooms',rooms]]){
 const text=read(file+'.csv').toString()
 assert.equal(text.charCodeAt(0),0xfeff)
 assert.equal(text.trim().split('\n').length,n+1)
 assert(publicPage.includes(String(n)+' '),file+' 数量需同步到网页')
}
assert.equal(json('daylight').palettes.length,8)
assert.equal(json('daylight').zones.old.length,11)
assert.equal(json('daylight').zones.new.length,12)
assert.equal(json('daylight').samples.length,8)
assert(json('daylight').samples.every(s=>s.hours.length===24))
assert.equal(json('books').length,16)
async function check(){
 for(const file of Object.keys(archive).filter(f=>f.endsWith('.glb'))){
  const data=read(file),report=await validateBytes(new Uint8Array(data),{uri:file,maxIssues:250})
  const doc=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  assert.equal(report.issues.numErrors,0,file+JSON.stringify(report.issues.messages.filter(m=>m.severity===0).slice(0,2)))
  assert(report.info.totalTriangleCount>0)
  assert(![...doc.buffers,...(doc.images||[])].some(o=>o.uri))
  if(file.startsWith('water-')){
   const data=json('water'),q=file==='water-pair.glb'?data.pair:data.single
   assert.deepEqual(data.placements,[])
   assert.equal(doc.nodes.filter(n=>n.extras?.outlet).length,3*q.count)
   assert.equal(q.units.length,q.count);assert.equal(q.front,'+Z')
   assert(q.units.every(u=>u.taps.length===3&&u.taps.every(t=>t.y>q.drainHeight&&Math.abs(t.x)<q.width/2)))
  }
  const kit=json('campus-kit'),cards=json('postcards')
  if(cards.slots[file]){
   const slots=doc.nodes.filter(o=>Number.isInteger(o.extras?.slot))
   assert.deepEqual(slots.map(o=>o.extras.slot),Array.from({length:cards.slots[file]},(_,i)=>i))
   assert.equal(new Set(slots.map(o=>o.mesh)).size,slots.length)
   assert(!report.issues.numWarnings,file+' 模型警告')
   for(const p of cards.locations.filter(p=>p.model===file))assert.deepEqual(slots.map(o=>o.extras.artwork),p.art)
  }
  if(file.startsWith('station-'))for(const key of ['风速杯','风向标'])assert(doc.nodes.some(n=>n.name===key))
  if(file==='cats.glb'||file==='students.glb')for(const o of (file==='cats.glb'?kit.cats:kit.people).examples)assert(doc.nodes.some(n=>n.name===o.id))
  if(file==='class-bin.glb')assert.equal(doc.nodes.filter(n=>n.name==='折叠提环').length,2)
  if(file==='books.glb')assert.equal(doc.meshes.length,16)
  if(file==='cover.glb')assert(doc.nodes.some(n=>n.name==='铸铁盖板'))
 }
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  for(const width of [1280,690,360,320]){
   await p.setViewportSize({width,height:830})
   await p.goto(pathToFileURL(path.join(root,'index.html')).href)
   await p.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
   const result=await p.evaluate(()=>({
    count:document.images.length,
    overflow:[...document.querySelectorAll('body,.frame,figure,figcaption,article,article a')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.tagName),
    sources:[...document.images].map(el=>el.naturalWidth)
   }))
   assert.deepEqual(result.overflow,[],width+'px')
   assert.equal(result.count,8)
   assert(result.sources.every(w=>w===1680))
   if(width===1280||width===360){
    const dir=path.resolve(__dirname,'../captures')
    fs.mkdirSync(dir,{recursive:true})
    await p.screenshot({path:path.join(dir,'resources-'+width+'.jpg'),quality:92})
   }
  }
 }finally{await browser.close()}
 console.log('PASS',expected.size,'resources,',count,'places,',rooms,'rooms,',views,'views,',Object.keys(archive).filter(f=>f.endsWith('.glb')).length,'GLB, desktop and mobile')
}
check().catch(e=>{console.error(e);process.exitCode=1})

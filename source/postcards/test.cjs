'use strict'
// 使用已构建的正式文件。在线测试走受控的本机路由，离线测试只读解压目录。
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),{unzipSync}=require('fflate'),{validateBytes}=require('gltf-validator')
const {parse,slots,index,fill}=require('./reprint.cjs')
const repo=path.resolve(__dirname,'../..'),docs=path.join(repo,'docs'),art=path.join(docs,'postcards')
const dist=path.join(repo,'outputs/distribution'),images=path.resolve(__dirname,'../test-images')
const db=JSON.parse(fs.readFileSync(path.join(art,'catalog.json'),'utf8'))
const editions=require('./edition.json'),source=id=>fs.readFileSync(path.join(art,id))
const digest=data=>crypto.createHash('sha256').update(data).digest('hex')
const root='https://dayucampus.github.io/dayu-campus/'
const allModels=unzipSync(fs.readFileSync(path.join(dist,'dayu-card-models.zip')))
const allArt=unzipSync(fs.readFileSync(path.join(dist,'dayu-postcards.zip')))
function component(doc,bin,ref,i,k,dim){
 const a=doc.accessors[ref],view=doc.bufferViews[a.bufferView]
 assert.equal(a.componentType,5126)
 const offset=(view.byteOffset||0)+(a.byteOffset||0)+i*(view.byteStride||dim*4)+k*4
 return new DataView(bin.buffer,bin.byteOffset+offset,4).getFloat32(0,true)
}
async function checkMesh(data,ids,check=true){
 const {doc,bin}=parse(data),frames=slots(doc)
 const result=await validateBytes(data,{writeTimestamp:false,maxIssues:10})
 const {numErrors,numWarnings,messages}=result.issues
 assert.equal(numErrors+numWarnings,0,JSON.stringify(messages))
 assert.deepEqual(frames.map(n=>n.extras.artwork),ids)
 for(const [i,node] of frames.entries()){
  const {image}=index(doc,node),v=doc.bufferViews[image.bufferView],k=v.byteOffset||0
  assert.equal(node.extras.slot,i)
  assert(!image.uri)
  const plane=doc.meshes[node.mesh].primitives[0],attrs=plane.attributes
  for(let point=0;point<doc.accessors[attrs.POSITION].count;point++){
   const x=component(doc,bin,attrs.POSITION,point,0,3),y=component(doc,bin,attrs.POSITION,point,1,3)
   assert.equal(component(doc,bin,attrs.TEXCOORD_0,point,0,2),x>0?1:0,'画心左右反转')
   assert.equal(component(doc,bin,attrs.TEXCOORD_0,point,1,2),y>0?0:1,'画心上下反转')
  }
  if(image.mimeType==='image/png')assert.equal(doc.materials[plane.material].alphaMode,'BLEND')
  if(check){
   const picture=db.art.find(a=>a.id===ids[i])
   assert.equal(node.extras.medium,'illustration')
   assert.equal(node.extras.revision,picture.revision)
   assert.equal(node.extras.reference,picture.ref)
   assert.equal(node.extras.title,picture.title)
   assert.equal(digest(bin.subarray(k,k+v.byteLength)),picture.revision)
  }
 }
 return {doc,bin,frames}
}
async function inventory(){
 assert.equal(db.art.length,256)
 assert.equal(db.notes.length,28)
 assert.deepEqual(db.featured,editions.map(e=>e.id))
 assert.equal(db.art.filter(a=>a.mailbox).length,6)
 assert.equal(db.papers.length,4)
 const assets=db.art.concat(db.notes,db.papers)
 assert.equal(new Set(assets.map(a=>a.id)).size,288)
 assert.equal(Object.keys(allModels).length,265)
 assert.equal(Object.keys(allArt).length,295)
 for(const site of ['O','N']){
  const ids=Array.from({length:site==='O'?132:124},(_,i)=>site+String(i+1).padStart(2,'0'))
  assert.deepEqual(db.art.filter(a=>a.site===site).map(a=>a.id).sort(),ids.sort())
 }
 for(const a of assets){
  assert.equal(digest(source(a.src)),a.revision,a.id)
  assert.equal(digest(allArt[a.src]),a.revision,a.id)
  if(a.site)await checkMesh(allModels['cards/'+a.id+'.glb'],[a.id])
 }
 for(const file of ['cards.pdf','catalog.json','preview.js'])assert.equal(digest(allArt[file]),digest(source(file)))
 for(const name of ['postcard','photopair','photoline','rack-old','rack-new']){
  const mesh=allModels['examples/'+name+'.glb']
  assert.equal(digest(mesh),digest(source('../resources/'+name+'.glb')))
  const artIds=slots(parse(mesh).doc).map(q=>q.extras.artwork)
  assert.equal(artIds.length,({postcard:1,photopair:2,photoline:4,'rack-old':3,'rack-new':3})[name])
  await checkMesh(mesh,artIds,false)
 }
 assert.throws(()=>fill(allModels['examples/photopair.glb'],[]),/需要 2 张画/)
 console.log('PASS 256 份独立模型、5 款范例、288 张原图、印刷文件、相片与取景依据逐项匹配')
}
async function browserTest(chrome,mode,folder){
 const offline=mode==='offline',phone=mode==='phone'
 const ctx=await chrome.newContext({offline,viewport:phone?{width:390,height:844}:{width:1440,height:990},
  acceptDownloads:true,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
 const p=await ctx.newPage(),bad=[],network=[]
 const ui=key=>p.locator('#'+key),press=id=>ui(id).click(),count=()=>ui('count').textContent()
 const shot=async k=>{
  await p.evaluate(async()=>{await document.fonts.ready; await Promise.allSettled(Array.from(document.images).filter(i=>i.loading!=='lazy'||i.complete).map(i=>i.decode()))})
  await p.waitForTimeout(180)
  await p.screenshot({path:path.join(images,'postcard-'+mode+'-'+k+'.png')})
 }
 const ready=async()=>{
  await p.waitForFunction(()=>!document.getElementById('turnRow').hidden || !document.getElementById('waiting').textContent.includes('正在装'))
  const msg=await ui('waiting').textContent()
  assert(await ui('turnRow').isVisible(),msg)
  assert.equal(await p.locator('#stage canvas').count(),1)
 }
 const edges=async()=>{
  const clipping=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],#basket:not([hidden]),#stage')].map(e=>[e.id||'page',e.scrollWidth,e.clientWidth]).filter(e=>e[1]>e[2]+1))
  assert.deepEqual(clipping,[])
 }
 const save=async ids=>{
  const [d]=await Promise.all([p.waitForEvent('download'),press('model')])
  assert(d.suggestedFilename().endsWith(ids.join('-')+'.glb'))
  const content=fs.readFileSync(await d.path())
  assert(!content.includes('下次一起回去看看'))
  return checkMesh(content,ids,!ids[0].startsWith('LOCAL'))
 }
 p.setDefaultTimeout(9500)
 p.on('pageerror',e=>bad.push(e.message))
 let mismatch=false
 await ctx.route('**/*',r=>{
  const url=r.request().url()
  if(offline&&url.startsWith('file:'))return r.continue()
  if(offline||!url.startsWith(root)||r.request().method()!=='GET'){bad.push(url);return r.abort()}
  const rel=new URL(url).pathname.slice('/dayu-campus/'.length)
  const f=path.resolve(docs,rel,rel.endsWith('/')?'index.html':'')
  if(!f.startsWith(docs+path.sep)||!fs.existsSync(f)){bad.push(rel);return r.abort()}
  network.push(rel)
  if(mismatch&&rel==='postcards/art/O03.jpg')return r.fulfill({path:path.join(art,'art/N105.jpg')})
  return r.fulfill({path:f})
 })
 await p.addInitScript(()=>{window.print=()=>{window.printCount=(window.printCount||0)+1}})
 try{
  const base=offline?pathToFileURL(path.join(folder,'index.html')).href:root+'postcards/'
  await p.goto(base)
  assert.equal(await count(),'12 幅')
  assert(!network.includes('postcards/preview.js'),'三维预览应按需加载')
  await edges()
  await shot('start')
  if(offline){
   await press('first');await press('single');await ready();await save(['O118'])
   await p.locator('#studio .close').click()
   await ui('query').fill('o29')
   await p.click('[data-show=O29]');await press('single')
   await ui('folder').waitFor()
   await ui('localFolder').setInputFiles(path.join(folder,'art'))
   await ready();await save(['O29'])
   await p.locator('#studio .close').click()
  }else{
   await p.goto(base+'#N110')
   await ui('detail').waitFor()
   assert((await ui('code').textContent()).includes('N110'))
   await shot('front');await press('flip')
   await press('borrow');assert((await ui('words').inputValue()).includes('木栏'))
   await ui('words').fill('一\n二\n三\n四\n五\n六')
   assert(await ui('saveFace').isDisabled());assert(await ui('single').isDisabled())
   await ui('words').fill('下次一起回去看看。\n那时可以再带一架相机。')
   assert(await ui('single').isEnabled())
   await ui('words').blur();await edges();await shot('back')
   const exportFace=p.waitForEvent('download')
   await press('saveFace')
   if(phone)await require('../check-media.cjs')(p)
   const letter=await exportFace
   assert(letter.suggestedFilename().includes('N110'))
   const png=fs.readFileSync(await letter.path())
   assert.equal(png.readUInt32BE(16),1400);assert.equal(png.readUInt32BE(20),960)
   assert.equal(await ui('flip').textContent(),'看画面')
   await press('single');await ready()
   await edges();await shot('one')
   await press('rotate');await shot('rear')
   await press('restore');await save(['N110'])
   await press('resume');await press('clear')
   for(const [name,num] of Object.entries({'全部':288,'沿路走':96,'进楼看':120,'走出校门':24,'留一页':16,'封面与信笺':4,'插页':28})){
    await ui('themes').getByText(name,{exact:true}).click()
    assert.equal(await count(),num+' 幅')
   }
   await p.click('[data-show=camera]')
   assert(await ui('single').isHidden())
   await p.keyboard.press('Escape')
   await ui('campus').selectOption('N');assert.equal(await count(),'124 幅')
   await ui('campus').selectOption('O');assert.equal(await count(),'132 幅')
   await ui('campus').selectOption('')
   await press('after');assert.equal(await ui('position').textContent(),'2 / 24')
   await press('before')
   for(const [term,id] of [['o1','O01'],['o11','O11'],['N124','N124']]){
    await ui('query').fill(term);assert.equal(await count(),'1 幅')
    await p.locator('[data-show='+id+']').waitFor()
   }
   for(const term of ['宿舍','入口参照','位置待认']){
    await ui('query').fill(term);assert.notEqual(await count(),'0 幅')
   }
   await shot('uncertain')
   await ui('query').fill('从未有过的地名')
   assert.equal(await count(),'0 幅')
   await ui('query').fill('')
   await ui('themes').getByText('十二景',{exact:true}).click()
   const ids=['O01','N110','O115','N108']
   for(const id of ids)await p.click('#prints [data-pick='+id+']')
   await p.click('#prints [data-pick=N124]')
   assert.equal(await ui('basketCount').textContent(),'4 / 4')
   await edges();await shot('basket')
   await press('toStudio');await ready();await edges();await shot('four')
   await save(ids)
   await p.click('[data-move="1"]');await ready()
   await save(['N110','O01','O115','N108'])
   await p.click('[data-remove="2"]');await ready();await edges();await shot('three')
   await save(['N110','O01','N108'])
   await press('toPrint')
   await p.waitForFunction(()=>window.printCount)
   assert.equal(await p.locator('#sheets .slot').count(),8)
   for(const [k,id] of ['N110','O01','N108',null,'O01','N110',null,'N108'].entries()){
    const content=await p.locator('#sheets .slot').nth(k).textContent()
    assert.equal(content.includes('下次一起回去看看'),id==='N110'&&k>=4)
    if(id)assert(content.includes(id))
    else assert.equal(content,'')
   }
   if(!phone){
    await p.pdf({path:path.join(images,'postcard-selected.pdf'),preferCSSPageSize:true,printBackground:true})
    await p.emulateMedia({media:'screen'})
   }
   await p.click('[data-remove="1"]');await ready();await edges();await shot('two')
   await save(['N110','N108'])
   const before=network.length
   await ui('local').setInputFiles(path.join(art,'notes/station.png'))
   await p.locator('#arrange img[alt=LOCAL-1]').waitFor();await ready()
   const test=await save(['LOCAL-1'])
   const {image}=index(test.doc,test.frames[0]),view=test.doc.bufferViews[image.bufferView]
   assert.equal(image.mimeType,'image/png')
   assert.equal(test.frames[0].extras.medium,'local-image')
   assert(!test.frames[0].extras.revision)
   const localPNG=test.bin.subarray(view.byteOffset,view.byteOffset+view.byteLength)
   assert.equal(Buffer.from(localPNG).readUInt32BE(0),0x89504e47)
   assert(!Buffer.from(localPNG).includes('eXIf'))
   // 用虚构的拍摄说明验证照片确实经过重绘，导出的模型不保留相机原始记录。
   const photo=source('art/O03.jpg'),tag=Buffer.from('Exif\0\0test-camera-tag')
   const jpeg=Buffer.concat([photo.subarray(0,2),Buffer.from([255,225,0,tag.length+2]),tag,photo.subarray(2)])
   const firstLocal=await p.locator('#arrange img[alt=LOCAL-1]').getAttribute('src')
   await ui('local').setInputFiles({name:'field.jpg',mimeType:'image/jpeg',buffer:jpeg})
   await p.waitForFunction(old=>document.querySelector('#arrange img[alt=LOCAL-1]')?.src!==old,firstLocal)
   await ready()
   const clean=await save(['LOCAL-1'])
   const fresh=index(clean.doc,clean.frames[0]).image
   assert.equal(fresh.mimeType,'image/jpeg')
   assert(!Buffer.from(clean.bin).includes('test-camera-tag'))
   assert(network.slice(before).every(k=>k==='resources/postcard.glb'))
   await edges();await shot('own');await press('resume')
   await ui('query').fill('O03');mismatch=true
   await p.click('[data-show=O03]');await press('single')
   await p.waitForFunction(()=>document.getElementById('waiting').textContent.includes('不符'))
   assert(await ui('model').isDisabled())
   await p.locator('#studio .close').click()
   if(phone){
    await p.setViewportSize({width:320,height:660})
    await edges();await press('toStudio');await ready();await edges();await shot('320')
   }
  }
  assert.deepEqual(bad,[])
  console.log('PASS',mode,'排版、下载及网络边界')
 }finally{await ctx.close()}
}
async function main(){
 fs.mkdirSync(images,{recursive:true})
 if(!process.argv.includes('--ui'))await inventory()
 if(process.argv.includes('--assets'))return
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'dayu-paper-'))
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  for(const [name,b] of Object.entries(allArt)){
   const target=path.resolve(folder,name)
   assert(target.startsWith(folder+path.sep))
   fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,b)
  }
  for(const mode of ['desktop','phone','offline'])await browserTest(browser,mode,folder)
 }finally{
  await browser.close()
  if(path.dirname(folder)===os.tmpdir()&&path.basename(folder).startsWith('dayu-paper-'))fs.rmSync(folder,{force:true,recursive:true})
 }
}
main().catch(error=>{console.error(error);process.exitCode=1})

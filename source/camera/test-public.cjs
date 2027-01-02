// 仅允许临时磁盘、拦截的公开样本与模拟回执。正式信箱不接收测试稿。
'use strict'
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const {pack,encode,decode,neutral}=require('./negative.cjs')
const {readBoard,publicEntry,photoTitle}=require('../community/mail.cjs')
const src=path.resolve(__dirname,'..'),out=path.resolve(src,'test-images'),docs=path.resolve(src,'../docs')
const app=pathToFileURL(path.resolve(src,'../outputs/大余中学·双校区漫游3.0.html')).href
const base='https://dayucampus.github.io/dayu-campus/'
const note=(title,body,k,shot)=>publicEntry({schema:'dayu.mail.1',type:'note',alias:'山风'+k,year:'二〇二六届',allow:true,title,body,shot,writtenOn:'2026-12-21'},k.toString(16).padStart(32,'0'),'2026-12-29')
const sky={date:'2026-08-07',minute:1111,weather:'sunny',palette:'peach',stars:false}
const numbers=pack('old',{x:-38,y:69,z:12,yaw:.11,pitch:-1.1,fov:70},1.5,sky,'slr',{...neutral(),stop:2})
const code=encode(numbers)
assert.equal(decode(code).site,'old')
const samples=[note('那一扇窗〔青色便签〕','窗户开着，风一来，半间教室的卷子都翻了页。',1,code),
 note('','每'.repeat(1124)+'终',2),
 {...note('课间的十分钟','铃响之后，我听到远处传来了钢琴声。',3),folds:{title:[[0,2]],body:[[3,5],[7,9]]}},
 note('沿路','花\n'.repeat(8)+'星',4),
 note('',photoTitle,5,code),
 {...note('山风6〔黄色便签〕','又走到了那棵树下。',6),alias:'欧阳小满'}]
const board={schema:'dayu.board.1',entries:samples}
assert.equal(readBoard(board).length,6)
const notAllowed=['',{},'javascript:void(0)',code+'.0',code+'<',code+'\n','c1.'+'1'.repeat(145),code.replace('c1.0.','c1.00.')]
for(const v of notAllowed){
 assert.equal(decode(v),null)
 assert.throws(()=>readBoard({...board,entries:[{...samples[0],shot:v}]}))
}
for(let i=0;i<numbers.length;i++){
 const bad=numbers.slice();bad[i]=i===8?20260229:4000000
 assert(!encode(bad))
}
const archive={schema:'dayu.board.1',entries:[]}
async function check(browser,mobile){
 const ctx=await browser.newContext({acceptDownloads:true,viewport:mobile?{width:390,height:844}:{width:1312,height:862},hasTouch:mobile,isMobile:mobile})
 if(!mobile)await require('../people/fixture.cjs')(ctx)
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,210))})
 p.setDefaultTimeout(15000)
 const $=sel=>p.locator(sel),name=mobile?'web':'desk'
 await p.route('**/*',route=>{
  const req=route.request(),u=req.url()
  if(req.method()==='GET'&&u.startsWith(base)){
   const key=new URL(u).pathname.slice('/dayu-campus/'.length)
   const file=path.resolve(docs,key)
   const headers={'Access-Control-Allow-Origin':'*'}
   if(['community.json','mail.json','letters.json'].includes(key))return route.fulfill({json:archive,headers})
   if(file.startsWith(docs+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file,headers})
  }
  if(u.startsWith('file:')||u.startsWith('data:'))return route.continue()
  if(req.method()!=='GET')errors.push('unexpected '+req.method())
  return route.abort()
 })
 const mock=require('../community/test-delivery.cjs')(p)
 await mock.ready;mock.entries=samples
 // 在实际画布上核对内容，包含标题、折叠位置、末字和品牌地址。
 await p.addInitScript(()=>{
  window.paints=[]
  const rect=CanvasRenderingContext2D.prototype.fillRect
  CanvasRenderingContext2D.prototype.fillRect=function(...args){
   if(this.canvas.width>=1200&&this.fillStyle==='#989b98')window.paints.push('▧')
   return rect.apply(this,args)
  }
  const draw=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(s,...args){
   if(this.canvas.width>=840)window.paints.push(String(s))
   return draw.call(this,s,...args)
  }
 })
 async function keep(button,kind,long=false){
  await p.evaluate(()=>{window.paints=[]})
  // 缺少预制相纸时，先等静态请求（最多 7 秒）和独立画布（最多 35 秒）。
  const [d]=await Promise.all([
   p.waitForEvent('download',{timeout:52000}),
   (async()=>{
    await button.click()
    if(mobile)await require('../check-media.cjs')(p,false,p,long,47000)
   })()
  ])
  assert.match(d.suggestedFilename(),/\.png$/)
  const dest=path.join(out,'read-'+name+'-'+kind+'.png')
  await d.saveAs(dest)
  const data=fs.readFileSync(dest)
  assert.equal(data.toString('ascii',1,4),'PNG')
  const w=data.readUInt32BE(16),h=data.readUInt32BE(20)
  assert(w>=(long?950:1390))
  const text=await p.evaluate(()=>window.paints.join(''))
  assert.ok(text.includes('dayucampus.github.io'))
  if(long){
   const {title,paragraphs}=require('../community/special.json').chatgpt
   assert(h>w*5&&h<15000&&w*h<=15_000_000)
   assert.equal((text.match(/dayucampus\.github\.io/g)||[]).length,1)
   assert(text.includes('你是谁？'+title+paragraphs.join('')))
   assert(!text.includes('1 / 5')&&text.includes('《回家》老校区')&&text.includes('《回家》新校区'))
   assert(d.suggestedFilename().includes('白底长图'))
  }
  console.log(name,kind,w,h,data.length)
  return text
 }
 async function seven(){
  const region=$(mobile?'#notes':'#letterRead'),trigger=$(mobile?'#randomNote':'#nextLetter')
  const count={short:0,long:0,other:0}
  for(let n=0;n<7;n++){
   await trigger.click()
   const group=region.locator('.drawnOriginal')
   const leaf=group.locator('.dayuLeaf'),reply=group.locator('.chatLetter')
   if(await leaf.count()){
    count.short++
    const body=await leaf.locator('.leafWords').textContent()
    await snap('short')
    const text=await keep(group.locator('.savePublic'),'ai-short')
    assert(text.includes(body))
   }else if(await reply.count()){
    count.long++
   }else{
    if(!count.other)await keep(region.locator('.savePublic').first(),'random')
    count.other++
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  }
  assert.deepEqual(count,{short:2,long:0,other:5})
  assert.equal(await region.locator('.chatLetter,.authorNote').count(),0)
 }
 const snap=async tag=>p.screenshot({path:path.join(out,'read-'+name+'-'+tag+'.jpg'),quality:90})
 try{
  if(mobile){
   await p.goto(base+'join.html#board')
   await $('#filter').fill('山风')
  }else{
   await p.goto(app+'?walk=1#old/post',{waitUntil:'domcontentloaded',timeout:60000})
   await $('#boxTap').click({timeout:60000})
   await $('#deskLetters .authorNote').waitFor()
   await $('#deskLetters .postscript').click()
   const reply=$('#deskLetters .chatLetter')
   await reply.waitFor()
   assert.equal(await reply.locator('.fileSave').count(),4)
   assert.equal(await reply.locator('.savePublic').textContent(),'保存长图')
   assert(await reply.locator('.chatBrand img').evaluate(async img=>{await img.decode();return img.alt==='ChatGPT'&&img.naturalWidth===1994}))
   await snap('white')
   await keep(reply.locator('.savePublic'),'ai-long',true)
   for(const file of ['scale-a4.pdf','checklist.xlsx']){
    const [dl]=await Promise.all([p.waitForEvent('download'),reply.locator('.fileSave[data-file="'+file+'"]').click()])
    assert(fs.readFileSync(await dl.path()).equals(fs.readFileSync(path.join(docs,'field',file))))
   }
   await $('#allLetters').click()
   await $('#findLetter').fill('山风')
  }
  async function select(row){
   if(!mobile){
    if(await $('#toMailbox').isVisible())await $('#toMailbox').click()
    await $('#letterIndex button').filter({hasText:row===6?'又走到了':'山风'+row}).first().click()
    return $('#letterRead')
   }
   return $('#notes article').filter({hasText:'山风'+row}).first()
  }
  const slip=mobile?$('#notes article').filter({hasText:'又走到了'}):await select(6)
  const mask=slip.locator('button.nameMask')
  assert.equal(await mask.locator('i').count(),2)
  assert(await $(mobile?'#composer .signatureHint':'#letterSheet .signatureHint').isVisible())
  if(mobile)assert(await $('#feed .signatureHint').isVisible())
  assert.equal(await mask.getAttribute('aria-expanded'),'false')
  const folded=await keep(slip.locator('.savePublic'),'surname')
  assert(folded.includes('欧阳▧▧')&&!folded.includes('小满'))
  await mask.click()
  const revealed=await keep(slip.locator('.savePublic'),'given')
  assert(revealed.includes('欧阳小满')&&!revealed.includes('▧'))
  await mask.click();assert(!await mask.textContent())
  const slot=await select(1)
  const save=slot.locator('.savePublic')
  await save.scrollIntoViewIfNeeded()
  await snap('preview')
  const first=await keep(save,'slip')
  assert.ok(first.includes('山风1')&&first.includes('那一扇窗')&&first.includes('半间教室')&&!first.includes('〔青色便签〕'))
  assert(first.includes('扫码回到取景处'))
  const target=slot.locator('.openScenery')
  assert.equal(await target.getAttribute('href'),base+'#old/camera/'+code)
  const body=await keep((await select(2)).locator('.savePublic'),'long')
  assert.equal((body.match(/每/g)||[]).length,1124)
  assert(body.includes('终')&&!body.includes('扫码回到取景处'))
  const fold=await select(3)
  const a=await keep(fold.locator('.savePublic'),'hidden')
  assert.ok(a.includes('■■')&&!a.includes('课间')&&!a.includes('后'))
  await fold.locator('.titleRow .inkFold').first().click()
  const b=await keep(fold.locator('.savePublic'),'mixed')
  assert.ok(b.includes('课间')&&b.includes('■■'))
  const dense=await keep((await select(4)).locator('.savePublic'),'compact')
  assert(dense.includes('星'))
  if(mobile){
   await $('#filter').fill('')
   await seven()
   for(const id of ['author','chatgpt']){
    if(id==='author'){
     await p.goto(base+'join.html#letter-chatgpt')
     await $('#boardLetters .authorNote').waitFor()
     assert.equal(await $('#boardLetters .chatLetter').count(),0)
    }else{
     await $('#boardLetters .postscript').click()
     await $('#boardLetters .chatLetter').waitFor()
    }
    const text=await keep($('#boardLetters .savePublic'),id,id==='chatgpt')
    const last=require('../community/special.json')[id].paragraphs.at(-1)
    assert.ok(text.includes(last.trim().slice(-20)))
   }
   await p.goto(base+'join.html#board')
   await $('#bodyInk').fill('白云经过窗口，影子落在课桌上。')
   await keep($('.savePaper'),'draft')
   await $('.paperChoice button').nth(1).click()
   await $('.slipInput').fill('风从操场那边来。')
   await keep($('.savePaper'),'draft-slip')
  }else{
   await select(1)
   await target.click()
   await $('#mlSnap').waitFor()
   await p.waitForFunction(()=>document.querySelector('#mlStatus').textContent.includes('18:31'))
   assert.equal(await $('#mlTripod').isVisible(),false)
   assert.equal(await $('#mlNames').isVisible(),false)
   assert.equal(await $('#mlRatio').inputValue(),'1.5')
   await snap('replay')
   await p.click('#mlSnap');await $('#mlDownload').waitFor({timeout:48000})
   await p.click('#mlExit')
   await $('#boxTap').click()
   await $('#allLetters').click()
   await $('#findLetter').fill('')
   await $('#letterIndex button:not(.pinnedLetter,.nameMask)').first().click()
   await seven()
  }
  assert.deepEqual(mock.sent,[])
  assert.deepEqual(mock.errors,[])
  assert.deepEqual(errors,[])
 }catch(e){
  await snap('error')
  console.log(await p.locator('.readArt small:visible').allTextContents())
  throw e
 }finally{await ctx.close()}
}
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  if(!process.argv.includes('--desk'))await check(browser,true)
  if(!process.argv.includes('--web'))await check(browser,false)
  console.log('PASS 读者保存、纸色、署名、1125 格、折叠内容、置顶长信、随信风景与不投递。')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

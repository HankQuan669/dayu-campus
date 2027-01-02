// 同一张现场照片分别用来投稿、写信、贴便签。只允许本地构建页和模拟信箱。
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const {decode}=require('./negative.cjs')
const {photoTitle}=require('../community/mail.cjs')
const src=path.resolve(__dirname,'..'),docs=path.resolve(src,'../docs'),out=path.resolve(src,'test-images')
const site='https://dayucampus.github.io/dayu-campus/'
const app=pathToFileURL(path.resolve(src,'../outputs/大余中学·双校区漫游3.0.html')).href
const owner=process.argv.includes('--owner')
async function check(browser,mobile){
 const cx=await browser.newContext({acceptDownloads:true,serviceWorkers:'block',hasTouch:mobile,isMobile:mobile,
  viewport:mobile?{width:390,height:844}:{width:1296,height:825}})
 await require('../people/fixture.cjs')(cx)
 const p=await cx.newPage(),errors=[],tag=mobile?'phone':'pc'
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,182))})
 await p.route('**/*',r=>{
  const req=r.request(),url=req.url()
  if(/^(file|data|blob):/.test(url))return r.continue()
  if(req.method()==='GET'&&url.startsWith(site)){
   const name=path.resolve(docs,new URL(url).pathname.slice('/dayu-campus/'.length))
   if(name.startsWith(docs+path.sep)&&fs.existsSync(name)&&fs.statSync(name).isFile())
    return r.fulfill({path:name,headers:{'Access-Control-Allow-Origin':'*'}})
  }
  if(req.method()!=='GET')errors.push('unexpected request '+req.method())
  return r.abort()
 })
 const mail=require('../community/test-delivery.cjs')(p);await mail.ready
 const $=sel=>p.locator(sel),snap=k=>p.screenshot({path:path.join(out,'attach-'+tag+'-'+k+'.jpg'),quality:89})
 const title='你听过放学后的蝉声吗？',words='刚刚下过雨，走廊尽头有一片很小的蓝天。'
 const cover=async k=>{
  await $('.attachPaper').click()
  await $('#paList button').first().click()
  assert(!await $('#paSubmit').isVisible())
  await $('#paTake').click()
  await $('.letterPhoto img').waitFor()
  await p.waitForFunction(()=>document.querySelector('.letterPhoto img')?.naturalWidth)
  await snap(k)
  const get=p.waitForEvent('download')
  await $('.savePaper').click()
  if(mobile)await require('../check-media.cjs')(p)
  const dl=await get
  assert(dl.suggestedFilename().endsWith('.png'))
  const png=path.join(out,'attach-'+tag+'-'+k+'.png')
  await dl.saveAs(png)
  const data=fs.readFileSync(png),ratio=data.readUInt32BE(16)/data.readUInt32BE(20)
  assert(mobile?ratio>1.15:ratio<.91,'竖图与信并排，横图放在信下方')
  assert.equal(mail.sent.length,k==='letter'?1:2)
 }
 let code=''
 const read=async(i,body)=>{
  assert.deepEqual(mail.errors,[])
  assert.equal(mail.sent.length,i+1)
  // 文字可能只走密封投递。按该信的回执找本机副本，不要求测试稿进入公开通道。
  const receipt=require('../community/reader.cjs').receiptFor(mail.sent[i])
  const saved=await p.evaluate(id=>JSON.parse(localStorage.getItem('dayu.letter.copies.v1')||'[]').find(v=>v.receipt===id),receipt)
  assert.equal(saved?.state,i===0?'public':'received')
  assert.equal(saved.value.body,body)
  const packet=mail.candidates.find(v=>v.body===body)
  if(i===0)assert(packet,'missing scenery submission')
  let m=packet||saved.value
  if(owner){
   const item=await require('../community/review.cjs').openLetter(mail.sent[i],require('../community/key.cjs').openKey())
   m=item.content
  }
  assert(m,'missing shot packet '+i)
  if(i===0){code=m.shot;assert.equal(decode(code).site,'old')}
  assert.equal(m.body,body)
  assert.equal(m.shot,code)
  assert.equal(saved.value.shot,code)
  assert(!JSON.stringify(m).includes('data:image'))
  console.log(tag,'寄出参数',i,code.length)
 }
 try{
  await p.goto(app+'?walk=1&entry=east#old/post',{waitUntil:'domcontentloaded',timeout:90000})
  await $('#boxTap').waitFor({timeout:75000})
  await $('#shot').click()
  await $('#mlSnap').click()
  await $('#mlDownload').waitFor()
  await $('#mlShelf').click();await $('#paList button').first().click()
  mail.publish=true
  await $('#paSubmit').click()
  await p.waitForFunction(()=>document.querySelector('#paMessage')?.textContent.includes('已收录'))
  await read(0,photoTitle)
  mail.publish=false
  await $('#paExit').click();await $('#mlExit').click()
  await $('#boxTap').click()
  await $('#deskLetters .authorNote:not([hidden]),#noteBodyInk').first().waitFor()
  if(await $('#deskLetters .authorNote').isVisible())await $('#closeDesk').click()
  await $('#noteBodyInk').fill(title)
  await cover('letter')
  const pick=$('.paperChoice button').nth(1)
  await pick.click();assert(!await $('.letterPhoto').isVisible())
  await $('.paperChoice button').first().click()
  assert(await $('.letterPhoto').isVisible())
  await $('#letterSeal').click()
  await $('#dispatchStatus[data-phase=ok]').waitFor()
  await read(1,title)
  await $('#letterAmend').click()
  assert(!await $('.letterPhoto').isVisible())
  await pick.click()
  await $('.slipInput').fill(words)
  await cover('slip')
  await $('.slipCorner').focus()
  await p.keyboard.down('Space')
  await p.locator('[data-peel="free"]').waitFor({state:'attached'})
  await p.keyboard.up('Space')
  await $('#dispatchStatus[data-phase=ok]').waitFor()
  await read(2,words)
  assert.deepEqual(errors,[])
  assert.equal(mail.relayed.length,0)
  console.log('PASS',tag,'纯照片、信笺、便签和本机留图。')
 }catch(e){await snap('error');console.log('提示',await p.locator('#paMessage,#noteError,#dispatchStatus').allTextContents());throw e}
 finally{await cx.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{for(const m of [false,true])await check(browser,m)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

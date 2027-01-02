// 在隔离的浏览器里延迟标准版或返回损坏的文件。不向网站发送请求。
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const root=path.resolve(__dirname,process.env.DAYU_TEST_DOCS||'../../docs')
const site='https://dayucampus.github.io/dayu-campus/'
async function check(b,slow){
 const ctx=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'})
 const errors=[],hits=new Map()
 let finish
 const hold=new Promise(resolve=>finish=resolve)
 const page=await ctx.newPage()
 // 只在本次测试里保留封闭签收桌的引用，用来核对实际解码后的图片和题注。
 if(slow)await page.addInitScript(()=>{
  const attach=Element.prototype.attachShadow
  Element.prototype.attachShadow=function(options){
   const root=attach.call(this,options)
   if(this.id==='firstDesk')window.receiptUnderTest=root
   return root
  }
 })
 page.setDefaultTimeout(30000)
 page.on('pageerror',e=>errors.push(e.message))
 const pick=page.locator('#streamGate #choose')
 const $=s=>page.frameLocator('#frame-scene').locator(s)
 const snap=name=>page.screenshot({path:path.resolve(__dirname,'../test-images/web-'+name+'.jpg'),quality:92})
 await ctx.route('**/*',async r=>{
  const url=new URL(r.request().url())
  if(!url.href.startsWith(site))return r.abort()
  const file=url.pathname.slice(new URL(site).pathname.length)||'index.html'
  const count=(hits.get(file)||0)+1
  hits.set(file,count)
  if(file.startsWith('mobile/standard-')){
   if(slow)await hold
   else if(file==='mobile/standard-03.bin'&&count<=3)return r.fulfill({body:'分段数据有误'})
  }
  if(file.includes('..')||!fs.existsSync(path.join(root,file)))return r.abort()
  await r.fulfill({path:path.join(root,file),headers:{'Cache-Control':'no-store'}}).catch(()=>{})
 })
 try{
  await page.goto(site,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>performance.getEntriesByName('receipt-interactive').length)
  const key=k=>page.keyboard.press(k)
  await key('Tab');await page.keyboard.type('2019');await key('Enter')
  await page.keyboard.insertText('晴岚')
  if(!slow){
   await pick.waitFor()
   assert.equal(await pick.textContent(),'重试标准版')
   assert(!await page.locator('#frame-scene').count())
   await snap('retry')
   await pick.tap()
   await $('#issue[open] #signMail').waitFor()
   assert.equal(await $('#mailYearInput').inputValue(),'2019')
   assert.equal(await $('#mailName').inputValue(),'晴岚')
   assert.equal(hits.get('mobile/standard-03.bin'),4)
   for(const [name,count] of hits){
    if(name.startsWith('mobile/standard-')&&!name.endsWith('03.bin'))assert.equal(count,1,name)
    assert(!name.startsWith('mobile/studio-')&&name!=='play.html')
   }
   assert.deepEqual(errors,[])
   console.log('PASS 标准版中断后只补坏段，保留签收单，未启动轻量版')
   return
  }
  await key('Enter');await key('Tab');await key('Enter');await key('Tab');await key('Tab');await key('Enter')
  const labels={...Object.fromEntries(Object.entries(require('../postcards/subjects.json').atlas).filter(([id])=>id.startsWith('O')).map(([id,v])=>[id,v[5]||v[1]])),...Object.fromEntries(require('../postcards/edition.json').filter(row=>row.id.startsWith('O')).map(row=>[row.id,row.title])),eastfront:'城上路 · 东门',rosewalk:'校道边的茶花',libraryfront:'图书馆',magnolia:'白玉兰',reunion:'校庆之夜'}
  async function photo(previous,shot){
   const handle=await page.waitForFunction(prev=>{
    const album=window.receiptUnderTest?.querySelector('#waitAlbum'),img=album?.querySelector('.snapImage img')
    if(!img?.naturalWidth||!img.complete||prev===img.currentSrc)return false
    return [img.currentSrc,album.querySelector('figcaption b').textContent,album.querySelector('.snapTip').textContent]
   },previous)
   const [image,caption,tip]=await handle.jsonValue()
   const id=image.split('/').pop().replace(/\.webp$/,'')
   assert.equal(labels[id],caption)
   assert(tip)
   assert.equal(image,site+'mobile/album/'+id+'.webp')
   assert(fs.readFileSync(path.join(root,'mobile/album',id+'.webp')).equals(fs.readFileSync(path.join(__dirname,'../art/album',id+'.webp'))))
   await snap(shot)
   return image
  }
  const first=await photo(null,'before')
  await pick.waitFor()
  await photo(first,'after')
  assert.equal(await pick.textContent(),'切换轻量版')
  assert.equal(hits.get('play.html'),undefined)
  await pick.tap()
  await $('#appearance').waitFor()
  assert.equal(await $('[name=nickname]').inputValue(),'晴岚')
  assert.equal(await $('[name=entry]').inputValue(),'2019')
  await $('#idNext').tap();await $('[name=group]').fill('7')
  await $('#idNext').tap();await $('#idNext').tap()
  await $('#putAway').waitFor()
  await page.waitForTimeout(1200)
  await $('#putAway').tap()
  await $('#jumpBtn').waitFor()
  assert(await page.evaluate(()=>window.dayuLoading.playing&&!window.dayuLoading.enabled))
  assert(!await pick.isVisible())
  const canvas=await $('canvas').first().elementHandle()
  finish()
  await page.waitForFunction(()=>window.dayuLoading.enabled)
  if(await $('#pkPhone').isVisible()){
   await page.locator('body.phoneCampus').waitFor()
   assert(!await page.locator('#bar').isVisible())
   await $('#pkPhone').tap()
   await $('#pkApps [data-run=places]').tap()
   await $('#pxFavorite').tap()
   await $('#pxStart').waitFor()
   await $('#pkScreen .pxClose:visible').tap()
  }else await page.locator('#bar').waitFor()
  assert(await canvas.evaluate(c=>c.isConnected))
  assert.equal(await page.locator('#frame-scene').count(),1)
  assert.deepEqual(errors,[])
  console.log('PASS 标准版所有网络响应挂起时仍可签收、捏脸、进校，恢复后原地切换')
 }finally{finish();await ctx.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{for(const slow of [false,true])await check(browser,slow)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// 显式运行时测试两位虚构访客从网页入口用邀请链接见面。默认使用本地静态页面，信令使用公共服务。
'use strict'
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../docs'),base='https://dayucampus.github.io/dayu-campus/'
const live=process.argv.includes('--live'),lite=process.argv.includes('--lite')
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[],signals=[]
 async function enter(url,phone){
  const timeout=live?150000:52000
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1110,height:748},isMobile:phone,hasTouch:phone,serviceWorkers:'block'})
  const p=await ctx.newPage()
  p.setDefaultTimeout(timeout)
  const scene=s=>p.frameLocator('#frame-scene').locator('#meet'+s)
  p.on('websocket',s=>signals.push(new URL(s.url()).hostname))
  p.on('pageerror',e=>{errors.push(e.name);console.warn(e.name,e.message.slice(0,120))})
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))console.log('console',m.text().slice(0,122))})
  if(!live)await ctx.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(!u.href.startsWith(base))return r.abort()
   const name=u.pathname.slice(new URL(base).pathname.length)||'index.html'
   if(name.includes('..'))return r.abort()
   const file=path.join(root,name)
   if(!fs.existsSync(file))return r.fulfill({status:404,body:''})
   return r.fulfill({path:file,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}})
  })
  try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await scene(phone?'Invite':'Create').waitFor()
   console.log(phone?'手机':'电脑','已到邀请页')
   return {p,scene}
  }catch(e){
   console.log('入口状态',await p.evaluate(()=>[performance.getEntriesByType('mark').map(s=>s.name),document.querySelector('#firstDesk')?.hidden,document.querySelector('#frame-scene')?.hidden]))
   throw e
  }
 }
 try{
  const host=await enter(base+'#old/meet',false)
  assert.equal(signals.length,0)
  await host.scene('Name').fill('晴天')
  await host.scene('Create').click()
  await host.scene('Code').waitFor()
  const link=await host.scene('Code').inputValue()
  assert.ok(link.startsWith(base+'#old/meet/'))
  const n=signals.length
  const guest=await enter(lite?link.replace(base,base+'?lite=1'):link,true)
  assert.equal(signals.length,n)
  await guest.scene('Name').fill('小雨')
  const face=guest.p.frameLocator('#frame-scene').locator('#issue[open]')
  await guest.scene('Dress').tap()
  await face.locator('#appearance').waitFor()
  assert.equal(await face.locator('#information').isVisible(),false)
  await face.locator('#styleSet button').nth(1).tap()
  await face.locator('#idHair').selectOption('5')
  await face.locator('#appearance .fitTabs button').nth(2).tap()
  await face.locator('#appearance [data-look="shape"][data-n="1"]').tap()
  await face.locator('#idNext').tap()
  const selected=await guest.scene('LookInfo').innerText()
  assert.match(selected,/丸子头 · 圆脸/)
  assert.equal(await guest.scene('Name').inputValue(),'小雨')
  await guest.scene('Accept').tap()
  await host.scene('Roster').getByText('小雨').waitFor()
  await host.scene('Roster').getByTitle(selected,{exact:true}).waitFor()
  await guest.scene('Room').waitFor({state:'hidden'})
  console.log('手机预先捏脸、保留昵称与电脑端同步造型通过')
  const left=host.p.frameLocator('#frame-scene'),right=guest.p.frameLocator('#frame-scene')
  if(await right.locator('body[data-pk=quick]').count()){
   await right.locator('#pkPhone[data-count="2"]').tap()
   await right.locator('#pkApps [data-run=meet]').tap()
  }else await right.locator('#friendsBtn.meetOn').tap()
  await host.scene('Roster').locator('.passTo').click()
  await left.locator('#pnText').fill('晚自习后，校门口见。')
  await left.locator('#pnSend').click()
  await right.locator('#meetInbox .pnYes').tap()
  await right.locator('#pnText').fill('好啊。')
  await right.locator('#pnGift').tap()
  // 标准版内置 N110。故意让远处的目录晚到，核对落款不会被提示盖掉。
  let release
  if(!live&&!lite){
   const wait=new Promise(resolve=>release=resolve)
   await guest.p.route('**/postcards/catalog.json',async route=>{await wait;await route.fallback()})
  }
  await right.locator('#pnMore').tap()
  await right.locator('#pnArt option[value="N110"]').waitFor({state:'attached',timeout:20000})
  await right.locator('#pnArt').selectOption('N110')
  await right.locator('#pnInfo').filter({hasText:'晴天'}).waitFor({timeout:20000})
  if(release){
   release()
   await right.locator('#pnMore').waitFor({state:'hidden'})
   assert.match(await right.locator('#pnInfo').textContent(),/晴天/)
  }
  const stamp=guest.p.waitForEvent('download',{timeout:25000})
  await right.locator('#pnSave').tap()
  const oldLite=lite&&!await guest.p.locator('#frame-scene[data-dayu-media="3"]').count()
  await require('../check-media.cjs')(guest.p,false,oldLite?right:guest.p)
  const card=await stamp
  assert.match(card.suggestedFilename(),/纪念版/)
  const png=fs.readFileSync(await card.path())
  // 2220 × 1320 的双人纪念图外加相纸边和带校徽的页脚。
  assert.equal(png.readUInt32BE(16),2316)
  assert.equal(png.readUInt32BE(20),1620)
  await right.locator('#pnClose').tap();await guest.scene('Walk').tap()
  await left.locator('#pnClose').click()
  console.log('同游沙盒 · 传纸条、切换书院画笺、本机存图')
  await host.scene('LensBtn').click()
  const lens=host.p.frameLocator('#frame-scene')
  await lens.locator('#mlOptions').click()
  await lens.locator('#mlMode').selectOption('peer')
  await lens.locator('#mlSetup .fcClose').click()
  await host.p.waitForTimeout(1200)
  const photo=host.p.waitForEvent('download',{timeout:25000})
  await host.p.frameLocator('#frame-scene').locator('#mlSnap').click()
  await host.p.frameLocator('#frame-scene').locator('#mlDownload').click()
  const download=await photo
  assert.ok(download.suggestedFilename().endsWith('.png'))
  await download.saveAs(path.resolve(__dirname,'../test-images/meet-web.png'))
  assert.deepEqual(errors,[])
  assert.ok(signals.length>=2&&signals.every(h=>h==='0.peerjs.com'))
  console.log('同游、同伴镜头和 PNG 导出通过',live?'线上':'本地站点',lite?'轻量版':'标准入口')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.replace(/[a-f0-9]{48}/g,'…').slice(0,320));process.exitCode=1})

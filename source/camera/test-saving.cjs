'use strict'
// 用本机预演的标准版和轻量版，通过触屏拍照，拦下下载，再把同一原件实际写到临时浏览器的文件系统。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
// 未指定发行目录时，仅用本次构建和一次性测试密钥生成本机站点，避免在旧版 docs 上验证新逻辑。
function localSite(){
 const {stage,createPackage,outputNames}=require('../release/stage.cjs')
 const {publicKey,privateKey}=require('node:crypto').generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 const config={...require('../release/channel.json'),key:publicKey.export({type:'spki',format:'der'}).toString('base64')}
 const local=path.resolve(__dirname,'../tmp/test-phone-save')
 const scene=fs.readFileSync(path.resolve(__dirname,'../../outputs',outputNames.scene))
 const files={scene}
 for(const key of ['atlas','guide','role'])files[key]=fs.readFileSync(path.resolve(__dirname,'../../docs',key+'.html'))
 const pkg=createPackage({config,privateKey,files,version:require('../package.json').version,revision:Date.now(),notes:'本机测试'})
 fs.mkdirSync(local,{recursive:true})
 fs.writeFileSync(path.join(local,outputNames.scene),scene)
 const dir=path.join(local,'site')
 stage(pkg,dir,local,privateKey)
 return dir
}
const root=process.env.DAYU_TEST_DOCS?path.resolve(__dirname,process.env.DAYU_TEST_DOCS):localSite()
const origin='https://dayucampus.github.io/dayu-campus/'
const agent='Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0 Mobile Safari/537.36 ArkWeb/4.1 QQ/9.1.0'
async function run(browser,lite){
 const context=await browser.newContext({viewport:{width:412,height:820},userAgent:agent,hasTouch:true,isMobile:true,
  serviceWorkers:'block',reducedMotion:'reduce',acceptDownloads:true})
 const page=await context.newPage(),errors=[],downloads=[]
 const label=lite?'lite':'full',out=path.resolve(__dirname,'../test-images')
 fs.mkdirSync(out,{recursive:true})
 const shot=k=>page.screenshot({path:path.join(out,'phone-save-'+label+'-'+k+'.jpg'),quality:92})
 page.setDefaultTimeout(36000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('download',d=>downloads.push(d.suggestedFilename()))
 await context.route('**/*',r=>{
  if(!r.request().url().startsWith(origin)||r.request().method()!=='GET')return r.abort()
  const rel=new URL(r.request().url()).pathname.slice(new URL(origin).pathname.length)||'index.html'
  const file=path.resolve(root,rel)
  return file.startsWith(root+path.sep)&&fs.existsSync(file)?r.fulfill({path:file}):r.abort()
 })
 await context.addInitScript(()=>{
  Object.defineProperties(navigator,{share:{value:undefined},canShare:{value:undefined},clipboard:{value:undefined}})
  window.blocked=[]
  document.addEventListener('click',e=>{
   const a=e.composedPath().find(x=>x?.download)
   if(a){e.preventDefault();blocked.push(a.protocol)}
  },true)
  if(window===top)window.showSaveFilePicker=async opts=>{
   if(!navigator.userActivation.isActive)throw Error('缺少触摸手势')
   window.choice=opts
   const dir=await navigator.storage.getDirectory()
   return window.savedFile=await dir.getFileHandle(opts.suggestedName,{create:true})
  }
 })
 const frame=page.frameLocator('#frame-scene'),pick=s=>frame.locator(s),tap=k=>pick('#'+k).tap()
 const panel=page.locator('#dayuSave'),button=id=>panel.locator('#'+id)
 const cdp=await context.newCDPSession(page)
 async function hold(item,move=false,opens=!move){
  await item.scrollIntoViewIfNeeded()
  const b=await item.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
  const send=(type,dy=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y+dy,id:1}]})
  if(move==='pinch')await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
   touchPoints:[{x,y,id:1},{x:x+36,y:y+36,id:2}]})
  else{
   await send('touchStart')
   if(move)await send('touchMove',-34)
  }
  await page.waitForTimeout(690)
  await send('touchEnd')
  if(opens)await panel.locator('img[src]').waitFor({timeout:7500})
 }
 const original=()=>panel.locator('img').evaluate(async img=>{await img.decode();return img.src})
 async function close(){
  await button('saveClose').tap()
  await panel.waitFor({state:'detached'})
 }
 try{
  await page.goto(origin+'?'+label+'=1&walk=1#'+(lite?'new/main':'old/east'),{waitUntil:'commit'})
  await pick('#mailYearInput').fill('2023')
  await pick('#mailName').fill('清禾')
  await tap('signMail');await pick('#arrival:not(.opening) #turnMail').tap()
  await tap('makePortrait');await tap('idNext');await pick('[name=group]').fill('3')
  await tap('idNext');await tap('idNext');await pick('#holding').waitFor();await page.waitForTimeout(1100)
  await tap('putAway');await pick('#jumpBtn').waitFor()
  await pick('[data-run=shot]:visible, #shot:visible').first().tap()
  await tap('mlSnap');await tap('mlDownload')
  await panel.locator('img[src]').waitFor()
  const saved=await original()
  assert.match(saved.slice(0,32),/^data:image\/png;base64,/)
  const bytes=Buffer.from(saved.split(',')[1],'base64')
  assert(bytes.length>50000)
  await button('saveFile').tap()
  assert.deepEqual(await page.evaluate(()=>blocked),['blob:'])
  assert.match(await button('saveState').textContent(),/已请求下载.*存到文件/)
  await shot('blocked');await close()
  await hold(pick('#mlShelf'))
  assert.equal(await original()===saved,true)
  await close()
  assert.equal(await pick('#photoAlbum').isVisible(),false)
  await tap('mlShelf')
  const tile=pick('#paList button').first()
  await tile.waitFor()
  await hold(tile,true)
  assert.equal(await panel.count(),0)
  await hold(tile,'pinch')
  assert.equal(await panel.count(),0)
  assert.equal(await pick('#paDetail').isVisible(),false)
  await hold(tile)
  assert.equal(await original()===saved,true)
  await close()
  assert.equal(await pick('#paDetail').isVisible(),false)
  await tile.tap();await pick('#paMedia img').waitFor()
  await hold(pick('#paMedia img'))
  assert.equal(await original()===saved,true)
  const photo=panel.locator('img')
  assert.equal(await photo.evaluate(img=>img.dispatchEvent(new Event('contextmenu',{cancelable:true,bubbles:true}))),true)
  await photo.tap()
  await panel.locator('dialog.large').waitFor()
  await page.waitForTimeout(450)
  // 模拟宿主不提供原生长按菜单，按住放大图时仍能看到可用的选项。
  await page.evaluate(()=>window.addEventListener('contextmenu',e=>{e.stopImmediatePropagation();e.preventDefault()},{capture:true,once:true}))
  await hold(photo,false,false)
  await button('saveState').filter({hasText:'没有弹出保存菜单'}).waitFor({timeout:4000})
  await button('saveAs').tap()
  await button('saveState').filter({hasText:'已保存并核对'}).waitFor({timeout:8000})
  const actual=await page.evaluate(async()=>[choice.startIn,choice.suggestedName,Array.from(new Uint8Array(await (await savedFile.getFile()).arrayBuffer()).slice(0,24)),(await savedFile.getFile()).size])
  assert.equal(actual[0],'pictures')
  assert.match(actual[1],lite?/新校区.*\.png$/:/老校区.*\.png$/)
  assert.deepEqual(actual[2],[...bytes.subarray(0,24)])
  assert.equal(actual[3],bytes.length)
  await shot('written')
  await button('saveScreen').tap()
  await page.locator('#photoCapture div').waitFor({state:'detached'})
  await shot('capture')
  await page.locator('#photoCapture img').tap()
  await close()
  await pick('#paMedia img').waitFor()
  await tap('paBack');await tap('paMulti')
  await hold(tile,false,false)
  assert.equal(await panel.count(),0)
  await tap('paExit')
  await tap('mlExit')
  await pick('#jumpBtn').waitFor()
  assert.deepEqual(downloads,[])
  assert.deepEqual(errors,[])
  console.log('PASS',label,bytes.length,'字节，拦截下载后长按相机、图库、小图与大图，原件写入并核对，截屏与返回')
 }catch(e){await shot('error').catch(()=>{});throw e}
 finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{for(const lite of [true,false])await run(browser,lite)}finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1})

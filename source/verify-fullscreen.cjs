'use strict'
// 本机实际点击，不替浏览器伪造全屏成功。分别检查桌面、触屏、沙盒和拒绝全屏的窗口。
const {chromium,firefox,webkit}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=path.resolve(__dirname,'../outputs/大余中学·双校区漫游3.0.html')
const here='https://localhost/'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const driver=process.argv.includes('--firefox')?firefox:process.argv.includes('--webkit')?webkit:chromium
const errors=[]
const name=driver.name()
const shot=async(p,label)=>{await wait(260);await p.screenshot({path:'test-images/full-'+name+'-'+label+'.jpg',quality:90})}
async function run(browser,mode){
 const touch=mode==='touch'
 const p=await browser.newPage({viewport:touch?{width:852,height:393}:{width:1280,height:750},isMobile:touch&&driver!==firefox,hasTouch:touch,serviceWorkers:'block'})
 try{
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,128))})
 await p.route(/^https?:/,r=>r.request().url()===here?r.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"></body></html>'}):r.abort())
 let f=p
 if(mode==='sandbox'){
  await p.goto(here)
  const launcher=fs.readFileSync('release/launcher.js','utf8')
  const policy=launcher.match(/f\.setAttribute\('sandbox','([^']+)'\)/)[1]
  const allow=launcher.match(/f\.setAttribute\('allow','([^']+)'/)[1]
  assert(launcher.includes("f.setAttribute('allowfullscreen','')"))
  await p.evaluate(([src,policy,allow])=>{
   const node=document.createElement('iframe')
   node.setAttribute('sandbox',policy);node.allow=allow+'; focus-without-user-activation';node.allowFullscreen=true
   node.style='border:0;width:100vw;height:100dvh;display:block'
   node.srcdoc=src;document.body.appendChild(node)
  },[fs.readFileSync(file,'utf8').replace('<head>','<head><meta name="campus-route" content="old/meet">'),policy,allow])
  f=p.frames().at(-1)
  await f.waitForSelector('#meetClose:visible',{timeout:90000})
  await f.click('#meetClose')
 }else{
  await require('./people/fixture.cjs')(p.context(),{classic:false})
  await p.goto(pathToFileURL(file).href+'?walk=1#old/east',{waitUntil:'domcontentloaded'})
 }
 const btn=f.locator('#pkFull')
 await btn.waitFor({timeout:90000})
 await f.waitForSelector('#loading[hidden]',{state:'attached'})
 await wait(680)
 const flip=async expected=>{
  await f.waitForFunction(expected=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen)===expected&&
   ['#pkFull','#full','#pkViews [data-run=full]'].every(id=>document.querySelector(id)?.getAttribute('aria-pressed')===String(expected)),expected,{timeout:6000})
  assert.equal(await btn.getAttribute('aria-label'),expected?'退出全屏':'全屏')
  await wait(300)
 }
 const check=async()=>{
  const out=await f.evaluate(()=>{
   const r=id=>document.getElementById(id).getBoundingClientRect()
   const [a,b,c]=['pkInfo','pkTools','pkFull'].map(r)
   return [Math.round(a.left),Math.round(b.left-a.right),Math.round(innerWidth-b.right),Math.round(c.width),Math.round(c.height),...(c.width<1?[document.body.className]:[])]
  })
  console.log(mode,p.viewportSize().width,out)
  assert(out.every(n=>n>=0)&&out[1]>=3&&out[3]>=38&&out[4]>=38)
 }
 await check()
 await flip(false)
 await shot(p,mode)
 const supported=await f.evaluate(()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled))
 await (touch?btn.tap():btn.click())
 if(touch&&!supported){
  await f.waitForSelector('#toast.active')
  assert.match(await f.textContent('#toast'),/顶栏.*浏览器/)
  await flip(false)
  await shot(p,mode+'-unsupported')
  await f.tap('#pkPhone')
  await f.waitForSelector('#pkScreen[open]')
  await f.tap('#pkClose')
  await f.waitForSelector('#pkScreen',{state:'hidden'})
  console.log('PASS',name,'系统未开放全屏，显示说明且仍可操作')
 }else{
  await flip(true)
  await shot(p,mode+'-on')
  await (touch?btn.tap():btn.click())
  await flip(false)
 }
 if(mode==='desktop'){
  await p.keyboard.press('f');await flip(true)
  await p.evaluate(()=>document.exitFullscreen());await flip(false)
  await p.click('#pkPhone');await p.click('#pkScreen [data-run=views]');await p.click('#pkViews [data-run=full]')
  await flip(true);await p.keyboard.press('f');await flip(false)
  await p.evaluate(()=>{document.documentElement.requestFullscreen=()=>Promise.reject(new TypeError('blocked'))})
  await btn.click()
  await f.waitForSelector('#toast.active')
  assert.match(await f.textContent('#toast'),/全屏/)
  await flip(false)
 }
 if(touch){
  for(const width of [720,670,570,515,430,412,393,390,375,366,360,344,320]){
   await p.setViewportSize({width,height:width>450?350:788});await wait(150)
   await check()
   if([390,320].includes(width))await shot(p,'narrow-'+width)
  }
  await p.evaluate(()=>{for(const k of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen'])Object.defineProperty(document.documentElement,k,{value:undefined,configurable:true})})
  await btn.tap();await f.waitForSelector('#toast.active');assert.match(await f.textContent('#toast'),/浏览器/)
  await flip(false);await shot(p,'declined')
 }
 console.log('PASS',name,mode)
 }catch(e){console.log('FAIL',name,mode,e.message.slice(0,320));await shot(p,mode+'-error').catch(()=>{});throw e}
 finally{await p.close()}
}
;(async()=>{
 fs.mkdirSync('test-images',{recursive:true})
 const b=await driver.launch(driver===chromium?{channel:process.env.BROWSER_CHANNEL||'chrome'}:{})
 try{
  for(const mode of process.argv.filter(s=>['desktop','touch','sandbox'].includes(s)).length?process.argv.filter(s=>['desktop','touch','sandbox'].includes(s)):['desktop','touch','sandbox'])await run(b,mode)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

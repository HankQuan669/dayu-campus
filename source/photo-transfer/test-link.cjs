'use strict'
// 在隔离浏览器里转发测试用信令。WebRTC、图片校验和下载都走正式逻辑，照片与剪贴板均为临时数据。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium,webkit}=require('playwright-core')
const {build}=require('./build.cjs')
const source=require('esbuild').buildSync({entryPoints:[require.resolve('../save-media.js')],bundle:true,format:'iife',globalName:'saver',write:false}).outputFiles[0].text
const home='https://dayucampus.github.io/dayu-campus/',destination=home+'save/get/'
const app='<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><button id="start">保存</button>'
const receiver=build(true)
const out=path.resolve(__dirname,'../test-images')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const engine=process.argv[2]||'chrome'
 const browser=await chromium.launch({channel:'chrome'}),second=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
 const peers=new Map(),events=[],requests=[],errors=[]
 const newPage=async start=>{
  const context=await (start?browser:second).newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:816},serviceWorkers:'block',acceptDownloads:true,
   ...(start?{userAgent:'Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 Mobile Safari/537.36 ArkWeb/4.1 QQ/9.1.0'}:{})})
  await context.routeWebSocket('wss://0.peerjs.com/**',ws=>{
   const id=new URL(ws.url()).searchParams.get('id')
   events.push(ws.url());peers.set(id,ws)
   ws.onClose(()=>peers.delete(id))
   ws.onMessage(frame=>{
    const data=JSON.parse(frame)
    events.push(frame)
    if(data.type==='HEARTBEAT')return
    const end=peers.get(data.dst)
    if(!end){ws.send(JSON.stringify({type:'EXPIRE',src:data.dst}));return}
    end.send(JSON.stringify({...data,src:id}))
   })
   ws.send(JSON.stringify({type:'OPEN'}))
  })
  await context.route('**/*',r=>{
   const url=r.request().url().split('#')[0]
   requests.push(url)
   if([home,destination].includes(url))return r.fulfill({contentType:'text/html;charset=utf-8',body:url===home?app:receiver})
   return r.abort()
  })
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message.slice(0,140)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  page.setDefaultTimeout(15000)
  return page
 }
 let p,r
 try{
  p=await newPage(true);r=await newPage(false)
  await p.goto(home)
  await p.addScriptTag({content:source})
  await p.evaluate(async()=>{
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async data=>{
    if(window.hangCopy)return new Promise(()=>{})
    if(!navigator.userActivation.isActive||window.denyCopy)throw Error()
    window.code=data
   }}})
   Object.defineProperties(window,{showSaveFilePicker:{value:undefined},ClipboardItem:{value:undefined}})
   document.execCommand=()=>false
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   c.width=1512;c.height=1008
   const bars=ctx.createImageData(c.width,900)
   for(let i=0;i<bars.data.length;i+=4){
    const v=Math.floor(Math.random()*130)
    bars.data[i]=28+v;bars.data[i+1]=84+v;bars.data[i+2]=72+v;bars.data[i+3]=255
   }
   ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.putImageData(bars,0,0)
   ctx.font='48px system-ui';ctx.fillStyle='#164a3a';ctx.fillText('放学后　·　老校区',45,970)
   window.photo=await new Promise(done=>c.toBlob(done))
   document.getElementById('start').onclick=()=>saver.saveMedia(photo,'校园留影.png')
  })
  const $=s=>p.locator('#dayuSave #'+s)
  await p.tap('#start')
  await p.locator('#dayuSave img[src]').evaluate(img=>img.decode())
  const original=Buffer.from((await p.locator('#dayuSave img').getAttribute('src')).split(',')[1],'base64')
  assert(original.length>1000000)
  assert.equal(events.length,0)
  await $('saveMore').tap()
  await $('quickHead').filter({hasText:'下载链接已复制'}).waitFor()
  const url=await p.evaluate(()=>window.code)
  assert(url.startsWith(destination+'#p1.')&&url.length<170)
  await p.screenshot({path:path.join(out,'quick-link.png')})
  if(!await r.evaluate(()=>typeof RTCPeerConnection==='function')){
   await r.goto(url)
   assert.match(await r.locator('#progress').textContent(),/无法直连.*照片码/)
   await $('quickLocal').tap()
   await $('saveCode').tap()
   assert(await p.evaluate(()=>window.code.startsWith('DAYUIMG1|')))
   assert.deepEqual(errors,[])
   console.log('PASS',engine,'无 WebRTC，已显示无法直连和照片码入口')
   return
  }
  const download=r.waitForEvent('download',{timeout:24000}).catch(()=>null)
  await r.goto(url)
  await r.locator('#ready').waitFor({timeout:20000})
  const file=await download
  assert(file,'收到原图后应该发起一次下载')
  assert.match(file.suggestedFilename(),/^大余中学_\d+\.png$/)
  assert(fs.readFileSync(await file.path()).equals(original))
  await $('quickHead').filter({hasText:'取图页已收到原图'}).waitFor()
  await r.screenshot({path:path.join(out,'quick-result-'+engine+'.png')})
  assert.equal(r.url(),destination)
  assert.equal(await r.evaluate(()=>localStorage.length+sessionStorage.length),0)
  const [,,room,pass,key]=new URL(url).hash.split('.')
  assert(events.some(v=>v.includes(room)))
  for(const v of events)assert(!v.includes(pass)&&!v.includes(key)&&!v.includes('data:image')&&v.length<20000)
  assert.deepEqual(requests,[home,destination])
  await r.goto(url)
  await r.locator('#retry').waitFor({timeout:21000})
  assert(await r.locator('#ready').isHidden())
  const before=events.length
  await r.goto(destination+'#bad')
  await r.locator('#progress').filter({hasText:'过期'}).waitFor()
  assert.equal(events.length,before)
  assert.match(await r.locator('#progress').textContent(),/过期|不完整/)
  await $('quickCopy').tap()
  await $('quickHead').filter({hasText:'下载链接已复制'}).waitFor()
  const secondUrl=await p.evaluate(()=>window.code)
  assert(secondUrl!==url)
  // 接收端即使拦下自动下载也必须保留原图、长按和保存入口。
  await r.addInitScript(()=>{
   window.block=0
   document.addEventListener('click',e=>{if(e.target.id==='file'){e.preventDefault();window.block++}},true)
  })
  await r.goto(secondUrl)
  await r.locator('#ready').waitFor()
  assert.equal(await r.evaluate(()=>window.block),1)
  assert(await r.locator('#capture').isVisible())
  assert.match(await r.locator('#msg').textContent(),/已收到原图并请求下载/)
  assert(Buffer.from((await r.locator('#pic').getAttribute('src')).split(',')[1],'base64').equals(original))
  await $('quickHead').filter({hasText:'取图页已收到原图'}).waitFor()
  // 模拟返回浏览器缓存。不能显示已经被清除的原图，也不能留一张空白页。
  await r.evaluate(()=>{
   for(const type of ['pagehide','pageshow'])window.dispatchEvent(new PageTransitionEvent(type,{persisted:true}))
  })
  assert(await r.locator('#ready').isHidden())
  assert.match(await r.locator('#progress').textContent(),/清除原图/)
  await p.evaluate(()=>window.denyCopy=true)
  await $('quickCopy').tap()
  await $('quickHead').filter({hasText:'下载链接已就绪'}).waitFor()
  assert((await $('quickAddress').inputValue()).startsWith(destination+'#p1.'))
  await p.evaluate(()=>{
   const now=Date.now
   Date.now=()=>now()+181000
   document.dispatchEvent(new Event('visibilitychange'))
   Date.now=now
   window.denyCopy=false
  })
  await $('quickHead').filter({hasText:'链接已过期'}).waitFor()
  assert.equal(await $('quickAddress').inputValue(),'')
  await p.evaluate(()=>window.hangCopy=true)
  await $('quickCopy').tap()
  await $('quickHead').filter({hasText:'下载链接已就绪'}).waitFor()
  assert((await $('quickAddress').inputValue()).startsWith(destination+'#p1.'))
  await p.evaluate(()=>{
   window.hangCopy=false
   window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
  })
  await $('quickHead').filter({hasText:'链接已过期'}).waitFor()
  assert.equal(await $('quickAddress').inputValue(),'')
  await $('quickCopy').tap()
  await $('quickHead').filter({hasText:'下载链接已复制'}).waitFor()
  await $('quickLocal').tap()
  await $('saveCode').tap()
  assert(await p.evaluate(()=>window.code.startsWith('DAYUIMG1|')))
  await $('saveClose').tap()
  await $('saveClose').tap()
  await p.waitForTimeout(150)
  assert(![...peers.keys()].some(id=>id.startsWith('dyp1')))
  assert.deepEqual(errors,[])
  console.log('PASS',engine,'直连下载',original.length,'字节，链接',url.length,'字符，取回后失效、过期、剪贴板拒绝与无响应、拦截下载、返回缓存页、退出及照片码')
 }catch(e){
  for(const v of [p,r])if(v)console.log(await v.evaluate(()=>[document.querySelector('#dayuSave')?.shadowRoot.getElementById('quickHead')?.textContent,document.querySelector('#progress')?.textContent,typeof RTCPeerConnection]).catch(()=>null))
  console.log('信令帧数',events.length,errors.slice(0,3))
  throw e
 }finally{await browser.close();await second.close()}
}
run().catch(e=>{console.error(e.message.slice(0,350),e.stack?.split('\n').filter(t=>t.includes('test-link.cjs')).slice(-2));process.exitCode=1})

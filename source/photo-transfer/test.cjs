'use strict'
// 仅在两个隔离测试上下文间交接内存内容，不访问系统剪贴板或网络。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {webkit,chromium,firefox}=require('playwright-core')
const {build}=require('./build.cjs')
const source=require('esbuild').buildSync({entryPoints:[path.resolve(__dirname,'../save-media.js')],format:'iife',globalName:'saver',bundle:true,write:false}).outputFiles[0].text
const url='https://dayucampus.github.io/dayu-campus/save/'
const origin='https://dayucampus.github.io/dayu-campus/'
const engine=process.argv[2]||'chrome'
const apple=engine==='webkit',fox=engine==='firefox'
const ua='Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0 Mobile Safari/537.36 ArkWeb/4.1 QQ/9.1.0'
const out=path.resolve(__dirname,'../test-images')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const b=apple?await webkit.launch():fox?await firefox.launch():await chromium.launch({channel:engine})
 try{
  const requests=[],errors=[]
  const make=async(sender)=>{
   const context=await b.newContext({viewport:{width:384,height:784},isMobile:!fox,hasTouch:true,...(sender?{userAgent:ua}:{})})
   const p=await context.newPage()
   p.setDefaultTimeout(13000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))})
   await context.route('**/*',r=>{
    requests.push(r.request().url())
    if([url,origin].includes(r.request().url()))return r.fulfill({contentType:'text/html',body:sender?'<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><button id="start">原图</button>':build()})
    return r.abort()
   })
   await p.goto(sender?origin:url)
   return p
  }
  const p=await make(true),r=await make(false)
  await p.addScriptTag({content:source})
  await p.evaluate(async()=>{
   Object.defineProperty(window,'showSaveFilePicker',{value:undefined})
   Object.defineProperty(window,'RTCPeerConnection',{value:undefined})
   Object.defineProperties(navigator,{
    canShare:{value:undefined},share:{value:undefined},
    clipboard:{value:{writeText:async value=>{if(window.deny)throw Error();window.code=value}}}
   })
   document.execCommand=()=>false
   const c=document.createElement('canvas')
   c.width=1560;c.height=1040
   const g=c.getContext('2d'),data=g.createImageData(c.width,c.height-95)
   for(let i=0;i<data.data.length;i+=4){
    const noise=Math.random()*140
    data.data[i]=40+noise;data.data[i+1]=105+noise;data.data[i+2]=98+noise;data.data[i+3]=255
   }
   g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.putImageData(data,0,0)
   g.fillStyle='#143e30';g.font='42px serif';g.fillText('江西省大余中学  ·  老校区',38,1002)
   window.original=await new Promise(done=>c.toBlob(done))
   document.getElementById('start').onclick=()=>saver.saveMedia(original,'放学回家.png')
  })
  const $=s=>p.locator('#dayuSave '+s)
  await p.tap('#start')
  await $('#saveJpg').waitFor()
  assert(await $('img').evaluate(img=>{
   const r=img.getBoundingClientRect()
   return img.parentElement.id==='dayuSave'&&img.naturalWidth===1560&&img.getRootNode()===document&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===img
  }))
  assert(!(await $('#saveShare').isVisible()))
  await $('#saveFile').evaluate(a=>a.addEventListener('click',e=>e.preventDefault()))
  await $('#saveFile').tap()
  assert.match(await $('#saveState').textContent(),/已请求下载.*换浏览器/)
  await p.screenshot({path:path.join(out,'photo-qq-'+engine+'.png')})
  await p.evaluate(()=>{document.documentElement.requestFullscreen=()=>Promise.reject(Error('浏览器不准全屏'))})
  await $('#saveScreen').tap()
  await p.locator('#photoCapture img').waitFor()
  await p.locator('#photoCapture div').waitFor({state:'detached'})
  const capture=await p.locator('#photoCapture img').boundingBox()
  assert(capture.width<=385&&capture.height<=785&&capture.height>670)
  await p.locator('#photoCapture img').tap()
  assert.equal(await p.locator('#photoCapture').count(),0)
  assert(await $('#saveClose').isVisible())
  const fullBytes=await p.evaluate(()=>original.size)
  const compressed=await $('#saveJpg').getAttribute('href')
  assert(compressed.startsWith('data:image/jpeg;base64,'))
  await $('#saveMore').tap()
  assert.equal(await $('#savePage').getAttribute('href'),url)
  await $('#saveCode').tap()
  const packet=await p.evaluate(()=>window.code)
  assert(packet.startsWith('DAYUIMG1|')&&packet.length<340000)
  await p.screenshot({path:path.join(out,'photo-pass-'+engine+'.png')})
  const paste=s=>r.evaluate(s=>{
   const el=document.getElementById('code')
   el.value=s;el.dispatchEvent(new Event('input',{bubbles:true}))
  },s)
  await paste('<img src="https://test.invalid/">')
  assert.match(await r.locator('#msg').innerText(),/请粘贴/)
  await paste(packet.slice(0,-10))
  assert.match(await r.locator('#msg').innerText(),/不完整|没有复制完整/)
  await paste(packet)
  await r.locator('#ready').waitFor()
  assert.equal(await r.locator('#pic').getAttribute('src')===compressed,true)
  await r.screenshot({path:path.join(out,'photo-restored-'+engine+'.png')})
  await r.tap('#again')
  await $('#saveTiny').tap()
  await $('#saveCode').tap()
  const tiny=await p.evaluate(()=>window.code)
  assert(tiny.startsWith('DAYUIMG1|')&&tiny.length<60000)
  await paste(tiny)
  await r.locator('#ready').waitFor()
  assert.equal(await r.locator('#pic').evaluate(img=>img.naturalWidth>0&&img.naturalWidth<=1024),true)
  await r.tap('#capture')
  await r.locator('#photoCapture img').tap()
  assert(await r.locator('#again').isVisible())
  await r.tap('#again')
  await $('#saveFull').tap()
  await $('#saveCode').tap()
  const exact=await p.evaluate(()=>window.code)
  assert(exact.startsWith('DAYUIMG1|'+fullBytes+'|data:image/png;'))
  await paste(exact)
  await r.locator('#ready').waitFor()
  assert.equal(await r.locator('#pic').getAttribute('src')===await $('img').getAttribute('src'),true)
  assert.equal(await r.evaluate(()=>localStorage.length+sessionStorage.length),0)
  await p.evaluate(()=>window.deny=true)
  await $('#saveLight').tap()
  await $('#saveCode').tap()
  await $('#saveText').waitFor()
  assert.equal((await $('#saveText').inputValue())===packet,true)
  await $('#saveClose').tap()
  assert(await $('img').isVisible())
  await $('#saveClose').tap()
  await p.locator('#dayuSave').waitFor({state:'detached'})
  assert.deepEqual(requests,[origin,url])
  assert.deepEqual(errors,[])
  console.log('PASS',engine,'QQ UA · 原图',fullBytes,'字节，轻巧码',packet.length,'字符，短码',tiny.length,'字符，跨会话还原三种图片、全屏被拒、截断拒绝、无剪贴板权限时可手动复制、未向外发出请求')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

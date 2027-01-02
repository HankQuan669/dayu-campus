'use strict'
// 不向系统真的分享文件。页面、图片、接收窗口都在本机测试上下文内。
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium,webkit,devices}=require('playwright-core')
const apple=process.argv.includes('--webkit')
const saveMobile=require('./check-media.cjs')
const source=require('esbuild').buildSync({bundle:true,entryPoints:['save-media.js'],write:false,format:'iife',globalName:'output'}).outputFiles[0].text
async function run(){
 const browser=apple?await webkit.launch():await chromium.launch({channel:'chrome'})
 try{
  const ctx=await browser.newContext({...(apple?devices['iPhone 13']:{}),acceptDownloads:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  const p=await ctx.newPage(),errors=[],requests=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   requests.push(r.request().url())
   return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><button id="open">生成</button>'})
  })
  p.setDefaultTimeout(18000)
  await p.goto('https://test.invalid/')
  await p.addScriptTag({content:source})
  await p.evaluate(async()=>{
   const c=document.createElement('canvas')
   c.width=840;c.height=600
   const g=c.getContext('2d')
   g.fillStyle='#f9f6ed';g.fillRect(0,0,840,600)
   g.fillStyle='#164a3a';g.font='42px serif';g.fillText('余中 · 放学以后',96,220)
   g.fillRect(96,260,620,3)
   g.fillText('长按这张相纸，留在手机里。',96,360)
   window.fixture=await new Promise(ok=>c.toBlob(ok))
   window.seen=[]
   window.styleOfShare='off'
   Object.defineProperties(navigator,{
    canShare:{value:()=>styleOfShare!=='off'},
    share:{value:async({files:[f]})=>{
     seen.push([f.name,f.type, f.size===fixture.size,navigator.userActivation.isActive])
     if(styleOfShare!=='ok')throw new DOMException('测试',styleOfShare)
    }}
   })
   document.querySelector('#open').onclick=()=>output.saveMedia(fixture,'原图.png')
  })
  const $=s=>p.locator('#dayuSave '+s)
  for(const [width,height,action] of [[390,844,'off'],[320,568,'AbortError'],[844,390,'NotAllowedError'],[360,740,'ok']]){
   await p.setViewportSize({width,height})
   await p.evaluate(k=>window.styleOfShare=k,action)
   await p.tap('#open')
   await $('img[src]').evaluate(img=>img.decode())
   assert.equal(await $('#saveShare').isVisible(),action!=='off')
   if(apple){
    assert.match(await $('#saveState').innerText(),/文件/)
    if(action!=='off')assert.equal(await $('#saveShare').textContent(),'分享或存图')
   }
   assert.deepEqual(await $('dialog').evaluate(d=>{
    const r=d.getBoundingClientRect()
    return [r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,d.scrollWidth<=d.clientWidth+1,d.scrollHeight<=d.clientHeight+2]
   }),[true,true,true],width+' × '+height+' 保存窗及操作区必须完整可见')
   assert.equal(await $('img').evaluate(i=>i.dispatchEvent(new Event('contextmenu',{cancelable:true,bubbles:true}))),true)
   if(action!=='off'){
    await $('#saveShare').tap()
    await $('#saveState').filter({hasText:action==='ok'?'交给系统':action==='AbortError'?'取消':'不能分享'}).waitFor()
    assert.deepEqual(await p.evaluate(()=>seen.at(-1)),['原图.png','image/png',true,true])
   }
   await p.screenshot({path:'test-images/save-'+(apple?'webkit-':'')+width+'.png'})
   const result=p.waitForEvent('download')
   await saveMobile(p)
   const file=await result
   assert.equal(file.suggestedFilename(),'原图.png')
   const bytes=fs.readFileSync(await file.path())
   assert.equal(bytes.length,await p.evaluate(()=>fixture.size))
   assert.equal(bytes.readUInt32BE(16),840)
   console.log(width,height,'分享',action,'原件',bytes.length)
  }
  await p.tap('#open')
  await $('img').tap()
  await p.setViewportSize({width:812,height:375})
  await p.waitForFunction(()=>Math.abs(document.getElementById('dayuSave').shadowRoot.querySelector('dialog').offsetWidth-812)<2)
  await p.keyboard.press('Escape')
  assert(await $('dialog').isVisible())
  await p.setViewportSize({width:320,height:568})
  await p.waitForFunction(()=>document.getElementById('dayuSave').shadowRoot.querySelector('#saveFile').getBoundingClientRect().bottom<568)
  await p.keyboard.press('Escape')
  await $('dialog').waitFor({state:'detached'})
  // 两次触摸可能送来同一张照片，也可能同名、同大小却内容不同。
  const repeated=await p.evaluate(async()=>{
   const frame=document.createElement('iframe')
   document.body.append(frame)
   const send=n=>new Promise((resolve,reject)=>{
    const {port1,port2}=new MessageChannel()
    port1.onmessage=({data})=>{
     if(data==='ready'){
      const blob=new Blob([fixture,Uint8Array.of(n)],{type:fixture.type})
      port1.postMessage({blob,name:'留影.png'})
     }else{
      port1.close()
      if(data==='shown')resolve(document.getElementById('dayuSave'))
      else reject(Error('无法保存图片'))
     }
    }
    output.receiveMedia({ports:[port2],source:frame.contentWindow},frame)
   })
   const a=await send(1),b=await send(1),c=await send(2)
   frame.remove()
   return [a===b,b!==c]
  })
  assert.deepEqual(repeated,[true,true])
  await $('#saveClose').tap()
  await $('dialog').waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,['https://test.invalid/'])
  console.log('PASS 长按、分享取消与降级、返回、下载原图、无网络上传')
 }finally{await browser.close()}
}
fs.mkdirSync('test-images',{recursive:true})
run().catch(e=>{console.error(e);process.exitCode=1})

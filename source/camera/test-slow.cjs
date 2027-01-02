'use strict'
// 只延迟送入流的第一帧。录制、保存和回放都用真实浏览器。
const {chromium}=require('playwright-core')
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')

async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true})
  await require('../people/fixture.cjs')(ctx)
  await ctx.addInitScript(()=>{
   const capture=HTMLCanvasElement.prototype.captureStream
   HTMLCanvasElement.prototype.captureStream=function(...args){
    const delayed=document.createElement('canvas')
    delayed.width=this.width;delayed.height=this.height
    const stream=capture.apply(delayed,args)
    window.deliver=()=>{
     const g=delayed.getContext('2d')
     const paint=()=>g.drawImage(this,0,0)
     paint()
     const timer=setInterval(()=>stream.active?paint():clearInterval(timer),100)
    }
    return stream
   }
  })
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const tap=id=>p.locator('#'+id).tap()
  async function shortTake(){
   await tap('mlMovie')
   await p.locator('#mlMovie[aria-pressed=true]').waitFor()
   await tap('mlMovie')
   await p.locator('#mlWaitText').filter({hasText:'等待录像首帧'}).waitFor()
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../outputs/大余中学·双校区漫游3.0.html')).href+'?walk=1#new/main',{waitUntil:'domcontentloaded'})
  await tap('shot')
  await shortTake()
  // 超过原来 2.2 秒的等待上限，再把按停时的画面给编码器。
  await p.waitForTimeout(3400)
  assert(await p.locator('#mlMovie').isDisabled())
  await p.evaluate(()=>window.deliver())
  await p.locator('#mlSavedText').filter({hasText:'录像'}).waitFor({timeout:10000})
  await tap('mlShelf')
  await p.locator('#paList button').first().tap()
  await p.waitForFunction(()=>document.querySelector('#paMedia video')?.videoWidth>0)
  await tap('paBack');await tap('paExit')
  await shortTake()
  await p.locator('#mlHint').filter({hasText:'没能录到第一帧'}).waitFor({timeout:16000})
  assert(await p.locator('#mlMovie').isEnabled())
  assert(!(await p.locator('#mlSaved').isVisible()))
  await tap('mlShelf')
  await p.locator('#paList button').first().waitFor()
  assert.equal(await p.locator('#paList button').count(),1)
  assert.deepEqual(errors,[])
  console.log('PASS 手机录像首帧延迟时可回放，首帧缺失时提示重试且不存空文件')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})

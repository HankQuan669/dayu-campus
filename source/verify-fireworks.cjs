const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=pathToFileURL(path.resolve(process.env.CAMPUS_HTML||'../outputs/大余中学·双校区漫游3.0.html')).href
const dialogue=['晓：怎么样了','邓：我这边好了好了','晓：好……准备！','晓：五……','晓：四……','晓：三……','晓：二……','晓：一……放！','晓：新年快乐！！！（大喊）','同学们：（跑出教室）哇！！']
fs.mkdirSync('test-images',{recursive:true})
async function main(){
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'})
 const errors=[]
 async function open(touch=false){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:810},isMobile:touch,hasTouch:touch,offline:true})
  await require('./people/fixture.cjs')(page)
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  await page.addInitScript(()=>{
   // 从最后一级处理器测量输出。测试浏览器的扬声器支路保持静音。
   const connect=AudioNode.prototype.connect
   window.result={lines:[],peak:0,peakBoom:0,contexts:0,first:null,samples:{},firstBuffer:null}
   // 记录实际送入 Web Audio 的每个音源。第一发从 11.13 秒升空，飞行 1.35 秒，回声距离再延迟 0.29 秒。
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    const duration=Math.round(this.buffer.duration*1000)
    result.samples[duration]=(result.samples[duration]||0)+1
    if(!result.firstBuffer)result.firstBuffer=[duration,performance.now()-result.epoch]
    return start.apply(this,args)
   }
   window.addEventListener('keydown',e=>{if(e.code==='KeyK'&&!result.epoch)result.epoch=performance.now()},true)
   AudioNode.prototype.connect=function(dest,...args){
    const c=this.context
    if(dest!==c.destination)return connect.call(this,dest,...args)
    result.contexts++
    const monitor=c.createAnalyser(),quiet=c.createGain()
    quiet.gain.value=0
    connect.call(this,monitor);connect.call(monitor,quiet);connect.call(quiet,dest)
    const a=new Float32Array(monitor.fftSize)
    function read(){
     if(c.state==='closed'){result.closed=true;return}
     monitor.getFloatTimeDomainData(a)
     let peak=0
     for(const s of a)peak=Math.max(peak,Math.abs(s))
     result.peak=Math.max(result.peak,peak)
     if(peak>.006&&result.first===null)result.first=result.lines.at(-1)
     if(result.lines.length===10)result.peakBoom=Math.max(result.peakBoom,peak)
     requestAnimationFrame(read)
    }
    read()
    return dest
   }
  })
  await page.goto(base+'?walk=1#old/ying/5/east')
  await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:55000})
  await page.waitForSelector('#nightPrompt',{timeout:10000})
  await page.evaluate(()=>{
   const line=document.getElementById('nightLine')
   new MutationObserver(()=>{
    const text=line.textContent
    if(text&&text!==result.lines.at(-1))result.lines.push(text)
   }).observe(line,{childList:true,subtree:true,characterData:true})
  })
  return page
 }
 try{
  const p=await open(),key=k=>p.keyboard.press(k),shot=s=>p.screenshot({path:'test-images/year-'+s+'.jpg',quality:95})
  await shot('entry')
  const loc=()=>p.textContent('#locationText')
  const start=await loc(),initialPhase=await p.textContent('#time span')
  assert.match(start,/萤竹楼.*五层/)
  assert.equal(await p.evaluate(()=>result.contexts),0)
  await key('k')
  await p.waitForSelector('#nightScreen')
  assert(!await p.locator('#ui').isVisible())
  assert(!await p.locator('#pins').isVisible())
  assert(!await p.locator('#aim').isVisible())
  await key('1');await key('v');await key('k')
  const waitFor=n=>p.waitForFunction(n=>result.lines.length>=n,n,{timeout:38000})
  await waitFor(4)
  await p.waitForTimeout(260);await shot('count')
  await waitFor(9)
  await p.waitForTimeout(1900);await shot('first')
  await waitFor(10)
  await p.waitForTimeout(1430);await shot('mates')
  await p.waitForTimeout(12100);await shot('finale')
  await p.waitForSelector('#nightScreen[hidden]',{state:'attached',timeout:24000})
  await p.waitForFunction(()=>result.closed)
  const events=await p.evaluate(()=>result)
  assert.deepEqual(events.lines,dialogue)
  assert.equal(events.contexts,1)
  assert.equal(events.first,dialogue[8])
  assert.deepEqual(Object.keys(events.samples).sort(),['210','2850'])
  assert.equal(events.samples[2850],26*3,'26 次炸响各有两次回声')
  assert.equal(events.firstBuffer[0],2850)
  assert(events.firstBuffer[1]>=12730,'升空阶段不播放任何声音')
  console.log('PASS 首个音源',events.firstBuffer,'ms，所有音源时长和数量',events.samples)
  assert(events.peakBoom>.035&&events.peak<1,JSON.stringify(events))
  assert.equal(await loc(),start)
  assert.equal((await p.textContent('#time span')).slice(0,2),initialPhase.slice(0,2))
  assert(await p.locator('#ui').isVisible())
  console.log('PASS 10 条字幕、完整播放、隐藏界面、回到同一楼层，合成音效峰值',events.peak.toFixed(3),'同学出门后峰值',events.peakBoom.toFixed(3))
  await key('c')
  await p.waitForSelector('#festival[aria-pressed="true"]')
  await key('k');await p.waitForSelector('#nightScreen')
  await key('m');await key('Escape');await p.waitForSelector('#nightPrompt')
  assert.equal(await p.locator('#festival').getAttribute('aria-pressed'),'true')
  assert.match(await p.textContent('#time'),/入夜/)
  assert.equal(await loc(),start)
  await key('b')
  await p.click('[data-level="4"]');await p.click('#visitNow')
  await p.waitForSelector('#nightPrompt[hidden]',{state:'attached'})
  assert.match(await loc(),/四层/)
  assert(!await p.locator('#nightScreen').isVisible())
  await key('b');await p.click('[data-level="5"]')
  await p.locator('#floorPlan button.kindS').first().click();await p.click('#visitNow')
  await p.waitForSelector('#nightPrompt',{timeout:4800})
  await key('k');await p.waitForSelector('#nightScreen')
  await key('Escape');await p.waitForSelector('#nightPrompt')
  console.log('PASS 五楼东西两梯、四楼不显示、校庆恢复和 Esc')
  await p.close()
  const m=await open(true)
  await m.tap('#nightPrompt');await m.waitForSelector('#nightScreen')
  await m.waitForFunction(()=>result.lines.length===1)
  await m.waitForTimeout(320)
  await m.screenshot({path:'test-images/year-phone.jpg',quality:93})
  await m.touchscreen.tap(184,216)
  await m.waitForSelector('#nightPrompt')
  assert.equal(await m.textContent('#locationText'),start)
  assert.deepEqual(errors,[])
  console.log('PASS 竖屏轻触进入与退出，无脚本与着色器报错、无外部请求')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

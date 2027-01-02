'use strict'
// 比较取景前后 GPU 程序数。耗时受电脑和驱动影响，只报告实测，不用秒数判定成败。
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const {chromium}=require('playwright-core')
const entry=pathToFileURL(resolve(__dirname,'../../outputs/大余中学·双校区漫游3.0.html')).href
async function run(browser,site,touch){
 const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1240,height:770},
  hasTouch:touch,deviceScaleFactor:touch?2:1,reducedMotion:touch?'reduce':'no-preference'})
 try{
  await require('../people/fixture.cjs')(ctx)
  const p=await ctx.newPage(),errors=[]
  p.setDefaultTimeout(60000)
  await p.route('https://**',r=>r.abort())
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(/WebGL: INVALID|shader error|GL_INVALID|相机特效|打开取景器/i.test(m.text()))errors.push(m.text().slice(0,160))})
  await p.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,create=gl.createProgram
   let n=0
   gl.createProgram=function(...args){n++;return create.apply(this,args)}
   const test=window.timings={status:[]}
   document.addEventListener('click',e=>{
    if(!e.target.closest('#shot')||test.ms!=null)return
    const stage=document.querySelector('#mlStage'),text=document.querySelector('#mlWaitText')
    const wait=document.querySelector('#mlWait')
    const begin=performance.now(),before=n
    const observer=new MutationObserver(()=>{
     if(!wait.hidden){
      test.status.push(text.textContent)
      if(!test.motion)test.motion=getComputedStyle(wait.querySelector('i')).animationName
     }
     if(test.ms==null&&stage.getAttribute('aria-busy')==='false'){
      test.ms=Math.round(performance.now()-begin)
      test.programs=n-before
     }
    })
    observer.observe(wait,{attributes:true,subtree:true,childList:true})
    observer.observe(stage,{attributes:true})
   },true)
  })
  const q=id=>p.locator('#'+id),press=id=>touch?q(id).tap():q(id).click()
  await p.goto(entry+'?walk=1&t=cam#'+site,{waitUntil:'domcontentloaded'})
  await q('loading[hidden]').waitFor({state:'attached',timeout:90000})
  await q('shot').waitFor()
  assert.equal(await p.locator('body.walking,body.no3d').count(),0)
  // 上一帧已经显示全校，首开相机只应新建后处理程序，不能把几十种材质逐一重编。
  await press('shot')
  await q('mlStage[aria-busy="false"]').waitFor()
  const {programs,ms,status,motion}=await p.evaluate(()=>window.timings)
  console.log(site,touch?'触屏':'桌面',ms+' ms',programs+' 个新增程序',status[0],motion)
  assert.ok(programs>=1&&programs<=6)
  assert.equal(status[0],'正在取景')
  assert.equal(motion,touch?'none':'exposePrint')
  await press('mlSnap')
  await q('mlSaved').waitFor()
  await q('mlStage[aria-busy="false"]').waitFor()
  assert.match(await q('mlSavedText').textContent(),/照片已存入网页图库/)
  assert.ok((await p.evaluate(()=>timings.status)).includes('正在保存照片'))
  const stats=await q('mlShelf i').evaluate(async icon=>{
   const img=new Image()
   img.src=icon.style.backgroundImage.slice(5,-2)
   await img.decode()
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
   canvas.width=48;canvas.height=48
   g.drawImage(img,0,0,48,48)
   const d=g.getImageData(8,8,32,28).data
   const levels=new Set()
   let light=0
   for(let i=0;i<d.length;i+=4){
    const v=(d[i]+d[i+1]+d[i+2])/3
    levels.add(Math.round(v/4))
    light+=v
   }
   return [img.width,img.height,levels.size,Math.round(light*4/d.length)]
  })
  console.log(site,'缩略图宽高、明暗级数、均值',stats)
  assert.equal(stats[1]>stats[0],touch)
  assert.ok(stats[2]>6&&stats[3]>6&&stats[3]<250)
  await press('mlExit')
  await q('meetLens').waitFor({state:'hidden'})
  // 用户在第一帧前改变主意，上一帧延迟回调也不能让取景器重新出现。
  await p.evaluate(()=>{document.querySelector('#shot').click();document.querySelector('#mlExit').click()})
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  assert.ok(await q('meetLens').isHidden()&&await q('mlWait').isHidden()&&await q('shot').isVisible())
  await press('shot')
  await q('mlStage[aria-busy="false"]').waitFor()
  assert.ok(await q('mlSnap').isEnabled())
  await press('mlExit')
  assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  await run(b,'old',false)
  await run(b,'new',true)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// 在有 H.264 解码器的 Chrome 或 Edge 中检查静态选景、按地点播放和小屏排版。
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const live=process.argv.includes('--live')
const config=require('./release/channel.json')
const file=path.resolve(process.argv.find(a=>a.endsWith('watch.html'))||'../docs/watch.html')
const root=live?'https://'+(config.siteOwner||config.owner).toLowerCase()+'.github.io/'+config.repo+'/watch.html':pathToFileURL(file).href
const dest=path.resolve('test-images')
fs.mkdirSync(dest,{recursive:true})
async function check(b,width,height,hash,details=false){
 const p=await b.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600})
 const problems=[],media=[]
 p.setDefaultTimeout(live?70000:30000)
 p.on('pageerror',e=>problems.push(e.message))
 p.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+new URL(r.url()).pathname)})
 p.on('request',r=>{if(r.url().includes('dayu-mobile.mp4'))media.push(true)})
 const still=p.locator('#still')
 async function loaded(){
  await still.evaluate(im=>im.decode())
  assert(await still.isVisible())
  assert(await p.locator('#film').evaluate(v=>v.paused))
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.equal(await p.locator('.scene[aria-pressed=true]').count(),1)
 }
 async function play(i){
  await p.click('#cover')
  await p.waitForFunction(i=>{
   const v=document.querySelector('video')
   return !v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>filmShots[i].at+.13
  },i)
  const [s,d,w,h]=await p.evaluate(()=>{
   const v=document.querySelector('video')
   v.pause()
   return [v.currentTime,v.duration,v.videoWidth,v.videoHeight]
  })
  const time=await p.evaluate(i=>filmShots[i].at,i)
  assert(Math.abs(d-240)<.2&&Math.abs(s-time)<2,'时长与镜头位置')
  assert.equal(w,1280);assert.equal(h,720)
  assert.equal(await p.inputValue('#places'),String(i))
  console.log('play',width,s.toFixed(2),'of',d)
 }
 try{
  await p.goto(root+'#'+hash)
  await loaded()
  await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
  const count=await p.locator('option').count()
  assert.equal(count,64)
  const index=id=>p.evaluate(id=>filmShots.findIndex(s=>s.id===id),id)
  assert((await p.getAttribute('#enter','href')).endsWith(hash))
  await p.screenshot({path:path.join(dest,'watch-'+width+'.png'),fullPage:true})
  if(details){
   for(let i=0;i<count;i++){
    await p.selectOption('#places',String(i))
    await loaded()
    assert.equal(await p.inputValue('#places'),String(i))
    assert.equal(await p.locator('#prev').isDisabled(),i===0)
    assert.equal(await p.locator('#next').isDisabled(),i===count-1)
    assert.equal(await p.locator('#enter').evaluate(a=>a.hash),await p.evaluate(i=>{
     const s=filmShots[i]
     return s.id==='B202'?'#B202':'#'+s.site+'/view/'+s.id
    },i))
   }
  }
  assert.equal(media.length,0,'静看不预载影片')
  if(details||width===390){
   await p.selectOption('#places','9')
   await play(9)
   await p.locator('.scene').nth(1).click()
   await loaded();await play(await p.evaluate(()=>filmShots.findIndex(s=>s.site==='new')))
   await p.locator('.scene').nth(2).click()
   await loaded();await play(await index('arcade'))
   await p.click('#next');await loaded()
   assert((await p.getAttribute('#enter','href')).endsWith('#old/view/congratulations'))
   await play(await index('congratulations'))
   await p.click('#next');await loaded()
   assert((await p.getAttribute('#enter','href')).endsWith('#old/view/reunion'))
   await play(await index('reunion'))
   await p.locator('.scene').first().click()
   await play(0)
   const fountain=await index('fountain')
   await p.locator('#film').evaluate((v,i)=>v.currentTime=filmShots[i].at+.54,fountain)
   await p.waitForFunction(i=>document.querySelector('#places').value===String(i),fountain)
   assert((await p.getAttribute('#enter','href')).endsWith('#old/view/fountain'))
  }
  assert.deepEqual(problems,[])
  console.log(width,height,'OK',hash)
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  await check(b,1366,850,'gateway',true)
  await check(b,390,844,'B202')
  await check(b,320,680,'tablet')
  await check(b,820,900,'atgate')
  await check(b,932,430,'reunion')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// 本机对照。使用临时浏览器配置，不读取用户的校牌和个人资料。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),fs=require('fs'),path=require('path')
const target=process.env.CAMPUS_START||pathToFileURL(path.resolve('../outputs/大余中学·双校区漫游3.0.html')).href
async function run(){
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
 for(let v of process.argv.slice(2).length?process.argv.slice(2):['fresh','walk','sky','new','room']){
  const mobile=!v.includes('desktop')
  const ctx=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:800},isMobile:mobile,deviceScaleFactor:1,hasTouch:mobile})
  if(!v.includes('fresh'))await require('./people/fixture.cjs')(ctx)
  const page=await ctx.newPage()
  page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('t='))console.error(m.text().slice(0,200))})
  await page.addInitScript(()=>{
   let log=window.times=[],mark=(label,value)=>log.push([label,Math.round(performance.now()),value])
   let opened=false,ready=false,frame=false
   document.addEventListener('DOMContentLoaded',()=>mark('dom'))
   new PerformanceObserver(l=>l.getEntries().forEach(x=>mark('block',Math.round(x.duration)))).observe({type:'longtask',buffered:true})
   new MutationObserver(()=>{
    if(!opened&&document.querySelector('#issue[open]')){
     opened=true;mark('issue');requestAnimationFrame(()=>requestAnimationFrame(()=>{mark('portrait');window.painted=1}))
    }
    if(!ready&&document.querySelector('#loading.ready')){
     ready=true;mark('campus');requestAnimationFrame(()=>requestAnimationFrame(()=>{mark('painted');window.entered=1}))
    }
    if(!frame&&document.querySelector('#idBtn:not([hidden])')){frame=true;mark('student')}
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['class','open','hidden']})
  })
  const cd=await ctx.newCDPSession(page)
  if(process.env.SLOW_CPU)await cd.send('Emulation.setCPUThrottlingRate',{rate:+process.env.SLOW_CPU})
  let path=v.startsWith('new')?'#new/main':v.startsWith('room')?'#A303':v.startsWith('walk')?'#old/east':''
  await page.goto(target+path,{timeout:85000,waitUntil:'commit'})
  await page.waitForFunction(f=>f?window.painted:window.entered,v.includes('fresh'),{timeout:60000})
  if(v.includes('fresh')){
   await page.locator('#mailYearInput').fill('2023')
   await page.locator('#mailName').fill('同学')
   await page.evaluate(()=>performance.mark('typed'))
   if(process.env.FINISH_VISIT){
    await require('./people/sign.cjs')(page,'同学',2023,mobile)
    await page.locator('#idNext').click()
    await page.locator('[name=group]').fill('8')
    await page.locator('#idNext').click();await page.locator('#idNext').click()
    await page.waitForFunction(()=>window.entered,null,{timeout:65000})
   }
  }
  await page.waitForTimeout(700)
  console.log(v,await page.evaluate(()=>JSON.stringify({events:times,nav:Math.round(performance.getEntriesByType('navigation')[0].responseEnd),marks:performance.getEntriesByType('mark').map(x=>[x.name,Math.round(x.startTime)]),mb:Math.round(performance.memory.usedJSHeapSize/1048576)})))
  await ctx.close()
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

// 本机分段发送标准网页，真实等待八秒。确认每一步只需一份签收单和一个三维画面。
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const dir=path.resolve(__dirname,'../../docs')
const pageBytes=fs.readFileSync(path.join(dir,'dayu-campus.html'))
const links=[],errors=[]
async function run(){
 const hold=[]
 const server=http.createServer((req,res)=>{
  const uri=new URL(req.url,'http://localhost')
  const name=uri.pathname.slice(1)
  links.push(decodeURIComponent(req.url))
  if(!name){
   const head=pageBytes.indexOf(uri.searchParams.has('early')?'<div id="firstDesk"':'<div id="standby"')
   assert(head>0&&head<310000)
   res.writeHead(200,{'Content-Length':pageBytes.length,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
   res.write(pageBytes.subarray(0,head))
   hold.push(()=>res.end(pageBytes.subarray(head)))
   return
  }
  if(!/^(?:mobile\/(?:views\/)?[\w.-]+|play\.html)$/.test(name)){
   res.writeHead(404);res.end();return
  }
  if(name==='mobile/studio-01.bin'&&links.filter(s=>s.includes(name)).length<=3){
   res.end('模拟分段传输损坏');return
  }
  res.setHeader('Content-Type',name==='play.html'?'text/html; charset=utf-8':name.endsWith('.bin')?'application/octet-stream':'image/webp')
  res.end(fs.readFileSync(path.join(dir,name)))
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const site='http://127.0.0.1:'+server.address().port+'/'
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  for(const early of [true,false]){
   const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'})
   await ctx.route('https://**/*',r=>r.abort())
   const p=await ctx.newPage()
   p.setDefaultTimeout(25000)
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   const pick=p.locator('#streamGate #choose'),prompt=p.locator('#streamGate #prompt')
   const $=sel=>p.frameLocator('#frame-scene').locator(sel)
   const shot=async name=>p.screenshot({path:'test-images/wait-'+name+'.jpg',quality:91,timeout:10000})
   try{
    await p.goto(site+(early?'?early=1':'?play=3#old'),{waitUntil:'commit'})
    const finish=hold.shift()
    await p.waitForFunction(()=>window.dayuLoading)
    assert.equal(await p.locator('iframe').count(),0)
    if(early){
     await pick.waitFor()
     assert((await p.evaluate(()=>performance.now()))>=7900)
     assert.equal(await pick.textContent(),'切换轻量版')
     await shot('early')
     await p.locator('#streamGate #later').tap()
     assert(await prompt.evaluate(node=>node.classList.contains('fold')))
     assert.equal(await p.locator('iframe').count(),0)
     finish()
     await $('#issue[open] #signMail').waitFor()
     await p.locator('#firstDesk').waitFor({state:'detached'})
     assert(!await prompt.isVisible())
     assert.equal(await p.locator('#frame-scene').getAttribute('src'),null)
     console.log('PASS 首屏慢网，手动继续等待，标准版接手')
     continue
    }
    await p.waitForFunction(()=>performance.getEntriesByName('receipt-interactive').length)
    const key=k=>p.keyboard.press(k)
    await key('Tab');await p.keyboard.type('2019');await key('Enter')
    await p.keyboard.insertText('晨露');await key('Enter')
    await key('Tab');await key('Enter')
    await key('Tab');await key('Tab');await key('Enter')
    const time=Date.now()
    await p.waitForTimeout(900);await shot('one')
    await p.waitForTimeout(6000);await shot('two')
    assert(!await prompt.isVisible())
    await pick.waitFor()
    assert(Date.now()-time>=7750)
    assert.equal(await pick.textContent(),'切换轻量版')
    assert.equal(await p.locator('iframe').count(),0)
    await shot('choice')
    await pick.tap()
    await $('.snapActions button').waitFor()
    await shot('retry')
    assert.equal(links.filter(s=>s.includes('studio-01.bin')).length,3)
    await $('.snapActions button').tap()
    await $('#appearance').waitFor()
    assert.equal(links.filter(s=>s.includes('studio-00.bin')).length,1)
    assert.equal(links.filter(s=>s.includes('studio-01.bin')).length,4)
    console.log('PASS 人物分段校验失败，重试只补缺失部分')
    assert.equal(await $('[name=nickname]').inputValue(),'晨露')
    assert.equal(await $('[name=entry]').inputValue(),'2019')
    await $('#idNext').tap()
    await $('[name=group]').fill('2')
    await $('#idNext').tap();await $('#idNext').tap()
    await $('#putAway').waitFor()
    await p.waitForTimeout(1200)
    await $('#putAway').tap()
    await $('#jumpBtn').waitFor()
    assert(!await prompt.isVisible())
    const active=p.frames().find(f=>f.url().includes('/play.html'))
    const canvas=await active.locator('canvas').first().elementHandle()
    assert.equal(await p.evaluate(()=>document.readyState),'loading')
    console.log('PASS 标准版仍停在首批数据，姓名和年份已带到轻量版并进校')
    await shot('playing')
    finish()
    await pick.waitFor()
    assert.equal(await pick.textContent(),'启用标准版')
    await shot('ready')
    await pick.tap()
    await p.locator('#bar').waitFor()
    assert(!await prompt.isVisible())
    assert(await canvas.evaluate(c=>c.isConnected))
    assert.equal(await p.locator('#frame-scene').count(),1)
    assert.equal(await active.locator('#campus-pictures').count(),1)
    assert(links.every(url=>!url.includes('晨露')&&!url.includes('2019')))
    assert.deepEqual(errors,[])
    console.log('PASS 标准版就绪后由用户切换，原场景未重载，地址中无姓名和年份')
   }catch(e){await shot('failure').catch(()=>{});throw e}
   finally{await ctx.close()}
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

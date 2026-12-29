// 先发首屏并停住，签收单仍能输入。此处只在临时浏览器和环回网卡上使用虚构信息。
const assert=require('node:assert/strict')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const folder=path.resolve(__dirname,'../../docs')
const trials=new Map()
async function run(){
 const server=http.createServer((req,res)=>{
  const t=trials.get(req.url)
  if(!t){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Content-Length':t.bytes.length,'Cache-Control':'no-store'})
  res.write(t.bytes.subarray(0,t.head));t.finish=()=>res.end(t.bytes.subarray(t.head))
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const origin='http://127.0.0.1:'+server.address().port
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  for(const [shell,send,phone] of [[false,true,false],[true,true,false],[true,false,true]]){
   const bytes=fs.readFileSync(path.join(folder,shell?'dayu-campus.html':'scene.html'))
   const head=bytes.indexOf(shell?'<div id="standby"':'<script id="album-slides"')
   assert(head>0&&head<320000,'首屏大小 '+head)
   const key='/'+trials.size,trial={bytes,head}
   trials.set(key,trial)
   const ctx=await b.newContext({serviceWorkers:'block',reducedMotion:'reduce',hasTouch:phone,isMobile:phone,
    viewport:phone?{width:390,height:844}:{width:1100,height:720}})
   const page=await ctx.newPage()
   await page.route('https://**/*',r=>r.abort())
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(18000)
   await page.goto(origin+key,{waitUntil:'commit'})
   await page.waitForFunction(shell=>shell?performance.getEntriesByName('receipt-interactive').length:document.querySelector('#issue[open] #signMail'),shell)
   assert.equal(await page.evaluate(()=>document.readyState),'loading')
   if(shell){
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'firstDesk')
   }else await page.focus('#mailYearInput')
   await page.keyboard.type('2023');await page.keyboard.press('Enter')
   await page.keyboard.insertText('清风')
   if(send)await page.keyboard.press('Enter')
   else await page.keyboard.press('ArrowLeft')
   await page.screenshot({path:'test-images/prelude-'+(shell?phone?'phone':'shell':'scene')+'.jpg'})
   const clock=await page.evaluate(()=>Math.round(performance.now()))
   trial.finish()
   const scope=shell?page.frameLocator('#frame-scene'):page
   if(shell)await page.locator('#firstDesk').waitFor({state:'detached'})
   if(!send){
    assert.equal(await scope.locator('#mailName').inputValue(),'清风')
    assert.equal(await scope.locator('#mailYearInput').inputValue(),'2023')
    assert.deepEqual(await scope.locator('#mailName').evaluate(el=>[document.activeElement===el,el.selectionStart,el.selectionEnd]),[true,1,1])
    await page.keyboard.insertText('和')
    assert.equal(await scope.locator('#mailName').inputValue(),'清和风')
    await scope.locator('#signMail').tap()
   }
   await scope.locator('#turnMail').waitFor()
   assert.match(await scope.locator('#noticeText').textContent(),send?/清风同学/:/清和风同学/)
   assert.equal(await scope.locator('#turnMail').evaluate(()=>performance.getEntriesByName('renderer').length),0)
   assert.deepEqual(errors,[])
   console.log('PASS',key,shell?'shell':'direct',phone?'phone':'desktop',send?'queued signature':'draft',head,'of',bytes.length,'typed before download in',clock,'ms')
   await ctx.close()
  }
 }finally{await b.close();server.closeAllConnections();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

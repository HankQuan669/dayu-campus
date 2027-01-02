const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const model=buildSync({entryPoints:['people/mailFlow.js'],platform:'node',bundle:true,write:false,format:'cjs'})
const src={}
new Function('module',model.outputFiles[0].text)(src)
const {allowedYear,yearOf,noticeCopy}=src.exports
assert.equal(yearOf(' ２０２０ 级 '),'2020')
for(const year of ['1922','20','abcd','0123','2100'])assert(!allowedYear(year))
for(let year=1923;year<=new Date().getFullYear()+2;year++){
 const {ageText,english,lines}=noticeCopy(String(year),'小余')
 assert.equal(ageText,year===1923?'建校元年':'建校'+(year-1923)+'周年')
 const expected=String(year).split('').map(i=>'零一二三四五六七八九'[+i]).join('')
 assert(lines[2].includes(expected+'级新生'))
 assert.equal(lines.at(-1),expected+'年八月')
 assert(!lines.join('').includes('undefined'))
 if(year===2023)assert(english.includes('CENTENARY')&&lines[3].includes('百年'))
 if(year===2026)assert(english.includes('103RD')&&lines[3].includes('一百零三载'))
}
const file=process.env.CAMPUS_HTML||'../outputs/大余中学·双校区漫游3.0.html'
const target=file.startsWith('https:')?file:pathToFileURL(path.resolve(file)).href
fs.mkdirSync('test-images',{recursive:true})
async function run(browser,mobile){
 const ctx=await browser.newContext({offline:target.startsWith('file:'),viewport:mobile?{width:390,height:844}:{width:1366,height:800},deviceScaleFactor:1,reducedMotion:mobile?'reduce':'no-preference',isMobile:mobile,hasTouch:mobile})
 const p=await ctx.newPage(),errors=[]
 try{
  p.setDefaultTimeout(39000)
  p.on('request',r=>{if(/^https?:/.test(r.url())&&(target.startsWith('file:')||r.method()!=='GET'||!r.url().startsWith(new URL(target).origin)))errors.push(r.method()+' '+r.url().slice(0,104))})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  const find=s=>p.locator(s),tap=s=>mobile?find(s).tap():find(s).click(),show=s=>find(s).waitFor()
  const input=(s,v)=>p.fill(s,v)
  const snap=async id=>{await p.waitForTimeout(mobile?160:280);await p.screenshot({path:'test-images/envelope-'+Number(mobile)+'-'+id+'.jpg',quality:92})}
  const key=k=>p.keyboard.press(k)
  const fit=async()=>{
   const overflow=await p.evaluate(()=>{
    const keys=['packet','receipt','postHeading','mailYearInput','mailName','signMail','noticePaper','turnMail','resign','makePortrait']
    const credit=document.querySelector('#arrival .postByline').getBoundingClientRect()
    return keys.filter(id=>{
     const el=document.getElementById(id)
     if(!el.offsetWidth)return false
     const r=el.getBoundingClientRect()
     return r.left<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5||
      (credit.left<r.right&&credit.top<r.bottom&&credit.bottom>r.top&&credit.right>r.left)
    })
   })
   assert.deepEqual(overflow,[],JSON.stringify(p.viewportSize()))
  }
  await p.goto(target+'?walk=1#old/ying/5/east',{timeout:87000,waitUntil:'domcontentloaded'})
  await show('#receipt')
  assert.equal(await p.evaluate(()=>performance.getEntriesByName('renderer').length),0)
  if(!mobile)await p.waitForTimeout(500)
  await fit();await snap('first')
  assert.equal(await p.innerText('.postByline'),'作者@送你一朵小冰花')
  await key('Escape');await show('#signMail')
  await input('#mailYearInput','1900');await tap('#signMail');assert.match(await p.innerText('#postError'),/1923/)
  await input('#mailYearInput','２０２３级');await tap('#signMail');assert.match(await p.innerText('#postError'),/姓名/)
  await input('#mailName','小余');await tap('#signMail');await show('#arrival:not(.opening) #turnMail')
  assert(await find('#makePortrait').isHidden());assert.equal(await find('#coverAge').textContent(),'建校100周年')
  await fit();await snap('cover')
  // 模拟实机拖动，静止的纸面锚点、角度变化与点击翻面分别检查。
  const anchor=()=>find('#letterRest').boundingBox()
  const before=await anchor(),x=Math.round(before.x+before.width*.46),y=Math.round(before.y+before.height*.5)
  const finger=mobile&&await ctx.newCDPSession(p)
  const press=(type,x,y)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  if(mobile){
   await press('touchStart',x,y);await press('touchMove',x+44,y+26);await press('touchMove',x+84,y+46)
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+120,y+56,{steps:7})
  }
  await show('#paperTilt.tilting')
  assert.deepEqual(await anchor(),before)
  assert.match(await find('#paperTilt').evaluate(el=>el.style.transform),/rotateX\(.*deg\) rotateY\(.*deg\)/)
  await snap('tilt')
  if(mobile)await press('touchEnd');else await p.mouse.up()
  await p.waitForTimeout(670)
  assert.equal(await find('#paperTilt').evaluate(el=>el.style.transform),'')
  assert(!await find('#noticePaper.turned').count())
  await tap('#noticePaper')
  assert.equal(await find('#noticePaper.turned').count(),0)
  await tap('#turnMail');if(!mobile)await p.waitForTimeout(960)
  assert(await find('#noticePaper.turned').isVisible());await fit();await snap('back')
  for(const delta of [1,-1]){
   if(mobile){
    await press('touchStart',x,y);await press('touchMove',x+37*delta,y+10)
    await press('touchMove',x-54*delta,y-45)
   }else{
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x+124*delta,y+53,{steps:4});await p.mouse.move(x-106*delta,y-51,{steps:5})
   }
   await show('#paperTilt.tilting')
   assert.equal(await find('#noticePaper').evaluate(el=>getComputedStyle(el).filter),'none')
   if(mobile)await press('touchEnd');else await p.mouse.up()
   await p.waitForTimeout(310)
   await show('#noticePaper.turned')
   assert.equal(await find('#turnMail').getAttribute('aria-pressed'),'true')
   assert.deepEqual(await anchor(),before)
  }
  if(!mobile){
   await p.setViewportSize({width:846,height:835});await p.waitForTimeout(200);await fit()
   await snap('embedded')
   await p.setViewportSize({width:1366,height:800})
  }
  assert.equal(await p.evaluate(()=>performance.getEntriesByName('renderer').length),0)
  const text=()=>find('#mailLines').textContent()
  assert.match(await text(),/小余同学.*二零二三级新生.*百年.*二零二三年八月/)
  if(mobile){
   for(const [width,height] of [[320,568],[360,640],[430,910],[844,390],[768,1024],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(175);await fit()
   }
  }
  await tap('#noticePaper');await show('#noticePaper.turned')
  await tap('#turnMail');await show('#noticePaper:not(.turned)');await tap('#turnMail');await show('#noticePaper.turned')
  await tap('#resign');assert.equal(await p.inputValue('#mailName'),'小余')
  if(mobile){
   for(const [width,height] of [[320,568],[360,640],[412,915],[820,945],[852,393],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(179);await fit()
   }
  }
  await input('#mailYearInput','2026年');await input('#mailName','小满')
  await tap('#signMail');await show('#arrival:not(.opening) #turnMail')
  assert.equal(await find('#coverAge').textContent(),'建校103周年')
  assert.equal(await find('#coverYear').textContent(),'2026')
  assert.match(await text(),/小满同学.*二零二六级新生.*一百零三载.*二零二六年八月/)
  assert.doesNotMatch(await text(),/小余|二零二三/)
  await tap('#turnMail');await tap('#makePortrait')
  await show('#faceMode');assert.match(await p.innerText('#earlyPhoto p'),/本机.*不会上传/)
  await tap('#idBack');await show('#noticePaper.turned');await tap('#makePortrait')
  if(!mobile){
   await p.setInputFiles('#passport',path.resolve('art/favicon.png'))
   await show('#picView');await find('#magnify').fill('142')
  }
  await tap('#idNext')
  assert.equal(await p.inputValue('[name=nickname]'),'小满')
  assert.equal(await p.inputValue('[name=entry]'),'2026')
  await input('[name=group]','8')
  await tap('#idNext');await tap('#idNext')
  await tap('#putAway');await show('#nightPrompt')
  const read=erase=>p.evaluate(erase=>new Promise((resolve,reject)=>{
   const r=indexedDB.open('dayu-personal')
   r.onerror=()=>reject(r.error)
   r.onsuccess=()=>{
    const db=r.result,t=db.transaction('saved',erase?'readwrite':'readonly'),s=t.objectStore('saved'),res=s.get('student')
    res.onsuccess=()=>{if(erase){const v=res.result;delete v.admission;s.put(v,'student')}}
    t.oncomplete=()=>{db.close();resolve(res.result)}
    t.onabort=()=>reject(t.error)
   }
  }),erase)
  const first=await read(false)
  assert.equal(first.admission,1)
  assert.equal(!!first.photo,!mobile)
  const legacy=await read(true)
  assert.equal(legacy.admission,undefined)
  const refresh=()=>p.reload({timeout:81000,waitUntil:'domcontentloaded'})
  await refresh();await show('#signMail')
  assert.equal(await p.inputValue('#mailName'),'小满')
  assert.equal(await p.inputValue('#mailYearInput'),'2026')
  assert(await find('#closeMail').isHidden())
  await key('Escape');await show('#signMail')
  await input('#mailName','临时更改');await tap('#signMail')
  await show('#noticeBox')
  await refresh()
  await show('#signMail')
  assert.equal(await p.inputValue('#mailName'),'小满')
  assert.deepEqual(await read(false),legacy)
  await require('./people/sign.cjs')(p,'小溪',2021,mobile)
  await tap('#idNext');assert.equal(await p.inputValue('[name=group]'),'8')
  await tap('#idNext');await tap('#idNext');await tap('#putAway')
  const saved=await read(false)
  assert.equal(saved.name,'小溪')
  assert.equal(saved.year,'2021')
  assert.equal(saved.admission,1)
  assert.equal(saved.created,first.created)
  assert.equal(saved.photo,first.photo)
  assert.deepEqual(saved.look,first.look)
  await refresh();await show('#continueMail');await fit();await snap('return')
  assert.equal(await find('#returnName').textContent(),'小溪同学')
  await tap('#modifyMail');await show('#closeMail')
  await input('#mailName','小云');await tap('#closeMail');await show('#continueMail')
  assert.equal(await find('#returnName').textContent(),'小溪同学')
  await tap('#continueMail');await show('#nightPrompt')
  assert(!await find('#holding').isVisible());assert.deepEqual(await read(false),saved)
  await tap('#pkPhone');await tap('#pkApps [data-run=help]')
  await tap('#pkScreen [data-run=replay]');await show('#signMail')
  assert.equal(await p.inputValue('#mailName'),'小溪')
  await tap('#closeMail');await show('#pkScreen[open][data-app=help]');await tap('#pkScreen .pxClose:visible');await show('#nightPrompt')
  await p.goto(target+'?mail=1&walk=1#old/ying/5/east',{timeout:81000,waitUntil:'domcontentloaded'})
  await show('#signMail');await tap('#closeMail');await show('#nightPrompt')
  assert.deepEqual(await read(false),saved)
  assert.deepEqual(errors,[])
  console.log('PASS admission',mobile?'touch':'mouse','signature, cover + name, tilt, repeat, legacy migration, photo, saved and replay')
 }catch(e){
  await p.screenshot({path:'test-images/envelope-'+Number(mobile)+'-failure.jpg',quality:88}).catch(()=>{})
  throw e
 }finally{await ctx.close()}
}
async function lowSpace(browser){
 const ctx=await browser.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'})
 const p=await ctx.newPage()
 try{
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>{
   for(const method of ['add','put']){
    const original=IDBObjectStore.prototype[method]
    IDBObjectStore.prototype[method]=function(value,key){
     if(this.transaction.db.name==='dayu-personal'&&key==='student'&&window.refuseSave)
      throw new DOMException('空间不足','QuotaExceededError')
     return original.apply(this,arguments)
    }
   }
  })
  const sign=async name=>{
   await require('./people/sign.cjs')(p,name,2020,true)
   await p.tap('#idNext');await p.fill('[name=group]','2');await p.tap('#idNext')
   await p.evaluate(()=>{window.refuseSave=true})
   await p.tap('#idNext');await p.waitForSelector('#idTemporary')
   assert.match(await p.innerText('#idError'),/重试/)
   assert(await p.locator('#idNext').isEnabled())
  }
  const again=()=>p.reload({waitUntil:'domcontentloaded'})
  await p.goto(target,{waitUntil:'domcontentloaded'})
  await sign('临时访客')
  await p.tap('#idTemporary');await p.tap('#putAway')
  await p.tap('#pkPhone');await p.waitForSelector('#pkScreen[open]')
  await again()
  await sign('原校牌')
  await p.evaluate(()=>{window.refuseSave=false})
  await p.tap('#idNext');await p.tap('#putAway');await p.waitForSelector('#pkPhone')
  await again()
  await p.tap('#modifyMail');await sign('仅本次')
  await p.tap('#idTemporary')
  await p.tap('#putAway');await p.waitForSelector('#pkPhone');await again()
  await p.waitForSelector('#continueMail')
  assert.match(await p.innerText('#returnName'),/原校牌/)
  const {outputFiles}=buildSync({entryPoints:['storage.js'],bundle:true,write:false,format:'iife',globalName:'checkSpace'})
  await p.addScriptTag({content:outputFiles[0].text})
  const result=await p.evaluate(async()=>{
   const mb=1024*1024,store=navigator.storage
   Object.defineProperty(store,'estimate',{configurable:true,value:async()=>({quota:256*mb,usage:248*mb})})
   const limits=[await checkSpace.roomFor(mb),await checkSpace.roomFor(mb,true),await checkSpace.roomFor(9*mb,true)]
   Object.defineProperty(store,'estimate',{configurable:true,value:async()=>{throw Error('unavailable')}})
   return [...limits,await checkSpace.roomFor(mb)]
  })
  assert.deepEqual(result,[false,true,false,true])
  console.log('PASS 校牌保存失败可临时入校、重试写入、临时编辑保留原校牌，空间有限时优先留给个人作品')
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  if(target.startsWith('file:'))await lowSpace(b)
  for(const mobile of [false,true])await run(b,mobile)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const file=process.env.CAMPUS_HTML||'../outputs/大余中学·双校区漫游3.0.html'
const target=/^https?:/.test(file)?file:pathToFileURL(path.resolve(file)).href
fs.mkdirSync('test-images',{recursive:true})
async function check(browser,route,width,height){
 const phone=width<800,url=target+'?walk=1#old/code/C507'
 const ctx=await browser.newContext({viewport:{width,height},offline:target.startsWith('file:'),hasTouch:phone,isMobile:phone})
 try{
  const p=await ctx.newPage(),errors=[],logs=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(/校牌|读取失败/.test(m.text()))logs.push(m.text())})
  p.setDefaultTimeout(32000)
  await ctx.addInitScript(route=>{
   if(window!==window.top||!['file:','http:','https:'].includes(location.protocol))return
   // 检查 WebGL 实际上传的舞台画布，避免只改了切换按钮上的年份。
   const fill=CanvasRenderingContext2D.prototype.fillText
   CanvasRenderingContext2D.prototype.fillText=function(text,...args){
    if(typeof text==='string'&&text.endsWith('届高三成人礼'))window.stageCaption=text
    return fill.call(this,text,...args)
   }
   if(route!=='db')Object.defineProperty(window,'indexedDB',{get(){throw Error('blocked')}})
   if(route==='memory'){Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});return}
   const cv=document.createElement('canvas');cv.width=192;cv.height=247
   const c=cv.getContext('2d');c.fillStyle='#538bbe';c.fillRect(0,0,192,247);c.fillStyle='#fff';c.fillRect(32,32,124,160)
   const original={schema:'dayu.student.1',admission:1,name:'小雨',year:'2020',grade:'8',created:1600012345678,kind:3,shell:2,look:{style:0,kit:1,skin:2,glasses:3,hair:2,build:77},photo:cv.toDataURL('image/jpeg',.91)}
   const key='dayu.local.v1.student'
   if(route==='local'){
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(original))
    window.saved=()=>JSON.parse(localStorage.getItem(key))
    return
   }
   const db=new Promise((ok,fail)=>{
    const req=indexedDB.open('dayu-personal',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('saved')
    req.onerror=()=>fail(req.error)
    req.onsuccess=()=>{
     const t=req.result.transaction('saved','readwrite'),s=t.objectStore('saved'),r=s.get('student')
     r.onsuccess=()=>{if(!r.result)s.add(original,'student')}
     t.oncomplete=()=>ok(req.result)
    }
   })
   window.saved=async()=>{const d=await db;return new Promise(ok=>{const q=d.transaction('saved').objectStore('saved').get('student');q.onsuccess=()=>ok(q.result)})}
  },route)
  const tap=async sel=>phone?p.tap(sel):p.click(sel)
  const ready=async()=>{
   await p.locator('#loading[hidden]').waitFor({state:'attached'})
   await p.locator('#idBtn:not([hidden])').waitFor({state:'attached'})
   if(await p.locator('body[data-pk=quick]').count()){
    await tap('#pkPhone');await tap('#pkApps [data-run=help]')
    await p.selectOption('#pkScreen [data-link=pocketScheme]','classic')
    await tap('#pkScreen .pxClose:visible')
   }
   await p.locator('#idBtn').waitFor()
  }
  const q=()=>p.evaluate(()=>saved())
  const open=async(held=false)=>{
   await tap(held?'#holdingHelp':'#help')
   await tap('#editProfile')
   await p.waitForSelector('#issue[open][data-page="1"]')
  }
  const cancel=async()=>{
   await tap('#idCancel')
   await p.waitForSelector('#about[open]')
   await tap('#closeHelp')
  }
  const finish=async()=>{
   await tap('#idNext');assert.equal(await p.innerText('#idNext'),'保存修改')
   await tap('#idNext')
   await p.waitForSelector('#about',{state:'hidden'});await p.waitForSelector('#issue',{state:'hidden'})
  }
  const info=async(name,year,group)=>{
   assert.equal(await p.inputValue('[name=nickname]'),name)
   assert.equal(await p.inputValue('[name=entry]'),year)
   assert.equal(await p.inputValue('[name=group]'),group)
  }
  const size=async id=>{
   const bad=await p.evaluate(()=>['issue','makeID','steps','confirmBar','idDesk'].filter(k=>{
    const e=document.getElementById(k),r=e.getBoundingClientRect()
    return e.scrollWidth>e.clientWidth+3||r.left< -2||r.right>innerWidth+2
   }))
   await p.screenshot({path:'test-images/edit-'+width+'-'+id+'.jpg',quality:84})
   assert.deepEqual(bad,[],width+' '+id)
  }
  await p.goto(url,{timeout:75000})
  if(route==='memory'){
   await require('./people/sign.cjs')(p,'小雨',2020,phone)
   await tap('#idNext');await p.fill('[name=nickname]','小雨');await p.fill('[name=entry]','2020');await p.fill('[name=group]','8')
   await tap('#idNext');await tap('#idNext');await tap('#putAway')
  }else await tap('#continueMail')
  await ready()
  const original=route!=='memory'&&await q()
  await open();await info('小雨','2020','8')
  await size('info')
  if(original){
   for(const [k,i] of [['shellSet',2],['warmSet',2],['pictureSet',1]])assert.equal(await p.locator('#'+k+' button').nth(i).getAttribute('aria-pressed'),'true')
  }
  await p.fill('[name=nickname]','未保存')
  await cancel()
  if(original)assert.deepEqual(await q(),original)
  await open()
  await info('小雨','2020','8')
  await p.fill('[name=nickname]','阿春')
  await p.fill('[name=entry]','18');await tap('#idNext');assert.match(await p.innerText('#idError'),/四位/)
  await p.fill('[name=entry]','2021级');await p.fill('[name=group]','12班')
  await tap('#shellSet button:nth-child(4)');await tap('#boardSet button:first-child')
  await finish()
  if(original){
   const item=await q()
   assert(item.photo===original.photo,'untouched photo bytes must not change');assert.equal(item.created,original.created)
   assert(item.updated>original.created)
   assert.equal(item.shell,3);assert.equal(item.kind,0)
   assert.deepEqual([item.name,item.year,item.grade],['阿春','2021','12'])
  }
  if(route==='db'){
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>document.querySelector('#locationText').innerText.includes('男厕'),null,{timeout:6500})}
   finally{await p.keyboard.up('w')}
  }
  await open();await info('阿春','2021','12')
  await tap('#idBack')
  await size('look')
  await p.locator('#styleSet button',{hasText:'女生'}).click();await tap('#idNext')
  if(original)await tap('#forget')
  await p.fill('[name=nickname]','阿晓')
  await finish()
  if(route==='db'){
   await p.waitForFunction(()=>document.querySelector('#locationText').innerText.includes('五层')&&!document.querySelector('#locationText').innerText.includes('男厕'))
   await p.screenshot({path:'test-images/edit-exit.jpg'})
   assert.equal((await q()).photo,null)
   await tap('#idBtn');await open(true);await p.fill('[name=nickname]','回退')
   await p.keyboard.press('Escape');await p.waitForSelector('#issue',{state:'hidden'})
   assert(await p.isVisible('#about'))
   await tap('#closeHelp');await tap('#putAway')
  }
  if(original){await p.goto('about:blank');await p.goto(url,{timeout:75000});await tap('#continueMail');await ready()}
  await open();await info('阿晓','2021','12')
  await tap('#idNext');assert.match(await p.innerText('#readBack'),/女生/)
  await size('check');await cancel()
  if(route==='db'){
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>document.querySelector('#locationText').innerText.includes('女厕'),null,{timeout:6500})}
   finally{await p.keyboard.up('w')}
  }
  if(route==='db'||width===390){
   await tap('#new');await p.waitForSelector('#new[aria-pressed=true]');await ready()
   const expectStage=async year=>{
    const label=year+' 届高三成人礼'
    await p.waitForFunction(label=>window.stageCaption==='江西省大余中学 '+label&&document.querySelector('#festival').title.includes(label),label)
   }
   await tap('#festival');await expectStage(2024)
   await open();await p.fill('[name=entry]','2019');await finish()
   await expectStage(2022)
   await p.waitForTimeout(750)
   await p.screenshot({path:'test-images/ceremony-'+width+'.jpg',quality:94})
   await tap('#festival');await tap('#festival');await expectStage(2022)
   await p.goto(target+'?still=1#new/view/comingofage',{timeout:75000})
   if(await p.locator('#continueMail').isVisible())await tap('#continueMail')
   await ready();await expectStage(2022)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(logs,[])
  console.log('OK',route,width,'edit repeatedly, cancel, photo, avatar, layout, local save')
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{for(const args of [['db',1280,790],['local',390,844],['memory',320,610],['local',753,380]]){
  if(!process.env.PROFILE_WIDTH||+process.env.PROFILE_WIDTH===args[1])await check(b,...args)
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const target=pathToFileURL(path.resolve('../outputs/大余中学·双校区漫游3.0.html')).href
const root='test-images/';fs.mkdirSync(root,{recursive:true})
async function check(){
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 const errors=[]
 try{
 for(let w of (process.argv.includes('quick')?[1280]:[1280,390,320,753])){
  const mobile=w!==1280
  const context=await b.newContext({offline:true,viewport:{width:w,height:w===320?610:w===753?380:mobile?844:800},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile})
  const p=await context.newPage();p.setDefaultTimeout(26000)
  if(!mobile)await p.setViewportSize({width:800,height:1280})
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('校牌未载入')){console.log(m.text().slice(0,320));errors.push(m.text().slice(0,300))}})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('联网 '+r.url())})
  p.on('dialog',dlg=>dlg.dismiss())
  const $=s=>p.locator(s),press=k=>p.keyboard.press(k),click=s=>mobile?$(s).tap():$(s).click()
  const shot=async n=>{await p.waitForTimeout(260);await p.screenshot({path:root+'card-'+w+'-'+n+'.jpg',quality:94})}
  const fit=async()=>{const v=await $('#issue').evaluate(e=>e.scrollWidth-e.clientWidth);assert(v<2,'overflow '+w+':'+v)}
  await p.goto(target+(w===390?'#new/westclass/3/3':w===753?'#old/guang/3/3':''))
  await $('#issue[open]').waitFor()
  if(!mobile)await p.setViewportSize({width:1280,height:800})
  await fit()
  await press('Escape');assert(await $('#issue').isVisible())
  await require('./sign.cjs')(p,'小满',2020,mobile)
  await click('#styleSet button:nth-child(2)')
  await $('#idGlasses').selectOption('2')
  await $('#slim').fill('70')
  const kit=w===753?1:w===390?0:2
  const styles=await $('#kitSet button').evaluateAll(bs=>bs.map(b=>[b.getAttribute('aria-label'),b.scrollWidth<=b.clientWidth+1]))
  assert.deepEqual(styles,[['老款 · 藏青领',true],['中间款 · 藏青袖',true],['最新款 · 薄荷青',true]])
  await click('#kitSet button:nth-child('+([1,2,0].indexOf(kit)+1)+')')
  assert.equal(await $('#kitSet button[aria-pressed=true]').getAttribute('aria-label'),['最新款 · 薄荷青','老款 · 藏青领','中间款 · 藏青袖'][kit])
  await shot('figure')
  await click('#idNext');await fit();await $('[name=nickname]').fill('');await click('#idNext')
  assert((await $('#idError').innerText()).includes('昵称'))
  await $('[name=nickname]').fill('小满')
  await $('[name=entry]').fill('2020')
  await $('[name=group]').fill('16')
  if(mobile){
   await click('#boardSet button:nth-child(2)')
   await click('#shellSet button:nth-child(4)')
   if(w===390){
    const png=await p.evaluate(()=>{let cv=document.createElement('canvas');cv.width=530;cv.height=400;let c=cv.getContext('2d');c.fillStyle='#2b7267';c.fillRect(0,0,530,400);c.fillStyle='white';c.font='bold 42px sans-serif';c.fillText('TEST',205,210);return cv.toDataURL().split(',')[1]})
    await $('#passport').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
    await $('#crop').waitFor();await $('#magnify').fill('127')
    await $('#horiz').fill('7');await fit()
   }
  }
  await shot('edit');await click('#idNext')
  await fit();assert((await $('#readBack').textContent()).includes('2020级16班'))
  await click('#idBack');await click('#idNext');await shot('verify')
  await click('#idNext')
  await $('#holding').waitFor()
  await p.waitForTimeout(1040)
  await shot('gate')
  const snap=p.waitForEvent('download');await click('#captureID')
  if(mobile)await require('../check-media.cjs')(p)
  const q=await snap
  assert(q.suggestedFilename().includes('校牌合影'));await q.saveAs(root+'card-photo-'+w+'.png')
  const data=fs.readFileSync(root+'card-photo-'+w+'.png')
  const aspect=await p.evaluate(()=>innerWidth/innerHeight)
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20)
  const photo=await p.evaluate(()=>new Promise((ok,no)=>{
   const db=indexedDB.open('dayu.photographs')
   db.onerror=no
   db.onsuccess=()=>{
    const r=db.result.transaction('cards').objectStore('cards').getAll()
    r.onsuccess=()=>{ok(r.result[0]);db.result.close()}
    r.onerror=no
   }
  }))
  assert.deepEqual([photo.w,photo.h,photo.code],[width,height,''])
  // 照片的取景比例保持不变，底部另有校徽、校名和网址。
  const even=n=>Math.ceil(n*.5)*2
  assert(Array.from({length:64},(_,i)=>8+i*2).some(pad=>{
   const x=width-pad*2,y=height-pad-even(x*.084)
   return pad===even(Math.max(8,Math.min(x,y)*.026))&&Math.abs(x/y-aspect)<.004
  }),'相框内的合影比例应与转屏后的画面一致')
  await click('#changeHand');await click('#enlargeID');await shot('close')
  if(mobile)await click('#putAway')
  else await press('i')
  assert(await $('#holding').isHidden());await shot('walk')
  if(w===1280||w===390){
   await p.reload();await click('#continueMail')
   await $('#pkPhone').waitFor();assert(!await $('#issue').isVisible())
   assert(!await $('#holding').isVisible())
   const q0=await p.evaluate(()=>new Promise(ok=>{const db=indexedDB.open('dayu-personal');db.onsuccess=()=>{let r=db.result.transaction('saved').objectStore('saved').get('student');r.onsuccess=()=>ok(r.result)}}))
   assert.equal(q0.year,'2020');assert.equal(q0.look.kit,kit);assert.equal(q0.name,'小满')
   assert.equal(!!q0.photo,mobile);assert.equal(q0.kind,mobile?1:0)
   await click('#pkPhone');await click('#pkApps [data-run=idBtn]');await $('#holding').waitFor()
   await p.waitForTimeout(850);await shot('reloaded')
   await click('#putAway')
   if(!mobile){
    await press('2');await p.waitForSelector('#loading[hidden]',{state:'attached'})
    await press('i');await $('#holding').waitFor();await press('Escape')
    assert(await $('#holding').isHidden());assert(!await $('#issue').isVisible())
   }
  }
  console.log('校牌',w,'OK');await context.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
check().catch(e=>{console.error(e.stack);process.exitCode=1})

'use strict'
const {run}=require('./dev.cjs')
const assert=require('node:assert/strict')

async function check(touch){
 await run(async({page,call,shot})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(18000)
  const hit=q=>touch?page.tap(q):page.click(q)
  const waitForGrip=()=>page.waitForFunction(()=>{
   const {viewer:v,camera}=art.session()
   return !v.doorsMoving&&v.grip&&camera().hand?.tilt===.056&&document.querySelector('#pkScreen.pkPalm[open][data-shape=phone]')
  })
  const putAway=()=>page.waitForFunction(()=>!document.querySelector('#pkScreen[open]')&&!art.session().camera().hand)
  const style=+touch
  const {x,y,z,s}=await page.evaluate(style=>{
   art.access(style)
   return art.session().w.cubicles.find(d=>d.study&&d.s===(style?-1:1))
  },style)
  const yaw=-s*Math.PI/2
  await call('view',x-s*1.2,z-.406,yaw,-.58,y,73)
  await page.waitForFunction(()=>!document.querySelector('#sit').offsetWidth)
  await call('view',x-s*.70,z-.406,yaw,-.51,y,73)
  await page.waitForFunction(()=>document.querySelector('#sit').offsetWidth&&!art.session().viewer.doorsMoving)
  assert(!await page.locator('#pkScreen').isVisible())
  await shot(touch?'stall-door-touch':'stall-door')
  if(touch)await hit('#sit')
  else await page.keyboard.press('e')
  await waitForGrip()
  const ready=await page.evaluate(()=>{
   const {foot:f,camera,viewer:v}=art.session(),p=camera(),d=f.seat.stall
   const phone=document.querySelector('#pkScreen'),box=phone.getBoundingClientRect()
   return [d.closed,Math.sign(Math.sin(f.seat.direction))===d.s,Math.abs(p.z-d.z+.406)<.01,
    box.height<innerHeight*.79&&box.width<innerWidth*.78,Math.abs(box.left+box.width/2-p.hand.x)<1,
    !v.avatar.arms[0].hand.visible&&v.avatar.arms[1].hand.visible,
    !phone.matches(':modal'),!document.pointerLockElement]
  })
  assert(ready.every(Boolean),JSON.stringify(ready))
  await shot(touch?'stall-hand-touch':'stall-hand')
  for(const id of ['places','help','campusBoard']){
   await hit('#pkApps [data-run='+id+']')
   if(id==='campusBoard'){
    await page.waitForSelector('#postOffice[open]')
    assert(await page.evaluate(()=>document.querySelector('#postOffice').getBoundingClientRect().height<innerHeight*.81))
    await shot(touch?'stall-welcome-touch':'stall-welcome')
    await hit('#closeDesk')
   }
   await page.waitForSelector('#pkScreen.pkPalm[data-app='+id+']')
   if(id==='places')await shot(touch?'stall-map-touch':'stall-map')
   await hit('.pxNav [data-run=back]')
   await page.waitForSelector('#pkScreen.pkPalm:not([data-app]) #pkApps')
  }
  for(const [app,dlg,exit] of [['floors','levels','closeLevels'],['gallery','photoAlbum','paExit'],['friendsBtn','club','clubClose'],['meet','meetRoom','meetClose']]){
   const q='#pkApps [data-run='+app+']'
   assert(!await page.isDisabled(q),app)
   await hit(q)
   await page.waitForSelector('#'+dlg+'[open]')
   const bounds=await page.evaluate(id=>{
    const d=document.getElementById(id)
    return [d.scrollWidth-d.clientWidth,d.getBoundingClientRect().height/innerHeight]
   },dlg)
   console.log('in hand',dlg,bounds)
   await shot('stall-'+dlg+(touch?'-touch':''))
   assert(bounds[1]<.81&&bounds[0]<=2)
   await hit('#'+exit)
   await waitForGrip()
  }
  await hit('#pkClose')
  await putAway()
  if(touch)await hit('#pkPhone')
  else await page.keyboard.press('o')
  await waitForGrip()
  if(touch){
   await page.setViewportSize({width:844,height:390})
   await page.waitForFunction(()=>art.session().camera().hand?.x>410)
   await hit('#pkApps [data-run=help]')
   await hit('.pxNav [data-run=back]')
   await shot('stall-hand-landscape')
   await hit('#sit')
  }else await page.keyboard.press('e')
  await putAway()
  assert(!await page.evaluate(()=>!!art.session().foot.seat))
  // 邻间没有桌椅。先到门口，再进入，关上后才会自动举起。
  await call('view',x-s*.45,z-.406+1.136,yaw,-.24,y,68)
  await page.waitForFunction(()=>{
   const {w,viewer}=art.session()
   return !viewer.doorsMoving&&w.cubicles.some(d=>!d.study&&!d.closed)
  })
  assert(!await page.locator('#pkScreen').isVisible())
  await page.evaluate(s=>art.session().moveBy(s*.97,0),s)
  await waitForGrip()
  assert(!await page.locator('#sit').isVisible())
  await shot(touch?'stall-other-touch':'stall-other')
  if(touch)await page.evaluate(s=>art.session().moveBy(-s*1.31,0),s)
  else{
   await page.keyboard.down('s')
   try{await page.waitForFunction(x=>art.session().foot.x<x-.48,x)}
   finally{await page.keyboard.up('s')}
  }
  await putAway()
  if(touch)await hit('#pkPhone')
  else await page.keyboard.press('o')
  await page.waitForSelector('#pkScreen:modal:not(.pkPalm)')
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'触屏竖横屏':'键鼠','入座、门扇、应用返回、起身、相邻普通隔间、出门与常规手机')
 },{enrol:async p=>{
  p.setDefaultTimeout(45000)
  await require('./people/sign.cjs')(p,'小雨',2022,touch)
  await p.locator('#styleSet button',{hasText:touch?'女生':'男生'}).click()
  await p.click('#idNext')
  await p.fill('[name=group]','8')
  await p.click('#idNext')
  await p.click('#idNext')
  await p.click('#putAway')
  await p.locator('#idBtn:not([hidden])').waitFor({state:'attached'})
 },width:touch?390:1198,height:touch?844:744,layout:'quick',hash:'?walk=1#old/code/C200',settings:{hasTouch:touch,isMobile:touch}})
}
check(false).then(()=>check(true)).catch(e=>{console.error(e);process.exitCode=1})

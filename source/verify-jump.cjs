const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,ready})=>{
 for(const site of ['old','new']){
  if(site==='new'){await call('site',site);await ready()}
  const result=await page.evaluate(()=>{
   const {w,stepY}=art.session()
   const b=w.benches.find(b=>[1.55,-1.55].every(d=>w.walk(b.x+d*b.s,b.z+d*b.c,.23)))
   const {x,z,s,c,angle}=b
   art.view(x+s*1.55,z+c*1.55,angle)
   const {foot,tickManual,moveBy}=art.session()
   const key=(code,down)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
   const tick=n=>{for(let i=0;i<n;i++)tickManual(.01,performance.now())}
   const distance=()=>(foot.x-x)*s+(foot.z-z)*c
   const start={...foot}
   const reset=()=>Object.assign(foot,start,{jump:null})
   // Use the full bench for the high obstacle and a low rail at the same site.
   key('Space',true);key('Space',false);tick(27)
   const peak=art.session().camera().y-start.y
   moveBy(-s*3,-c*3)
   const stopped=distance()>0
   tick(30);reset()
   const parts=w.obs.filter(o=>Math.hypot(o.x-x,o.z-z)<.3)
   const originals=parts.map(o=>({...o}))
   for(const o of parts)Object.assign(o,{x,z,d:.08,h:foot.level+.56})
   moveBy(-s*3,-c*3)
   const blocked=distance()
   reset()
   moveBy(-s*.51,-c*.51)
   key('Space',true);key('KeyW',true)
   tick(54)
   const crossed=distance()
   key('KeyW',false)
   tick(27)
   const second=foot.jump?.height
   tick(54)
   const third=foot.jump?.height
   key('Space',false);tick(35)
   const landed=!foot.jump
   reset()
   key('Space',true);key('Space',false);tick(27)
   moveBy(-s*1.55,-c*1.55);tick(50)
   const top=foot.jump?.height
   moveBy(-s*1.55,-c*1.55);tick(60)
   const clear=!foot.jump&&stepY(w,foot.x,foot.z,foot.level)!=null
   parts.forEach((o,i)=>Object.assign(o,originals[i]))
   reset()
   key('Space',true);key('Space',false);tick(15)
   const before=foot.jump.speed
   key('Space',true);key('Space',false)
   const noBoost=before===foot.jump.speed
   tick(60)
   return {peak,noBoost,stopped,blocked,crossed,second,third,landed,top,clear}
  })
  console.log(site,result)
  assert(result.noBoost&&result.stopped)
  assert(result.blocked>0&&result.crossed<-.55)
  assert(result.peak>.38&&result.peak<.42)
  assert(result.second>.7&&result.third>.7&&result.landed)
  assert(result.top>.4&&result.clear)
 }
 // Check real multi-touch input independently of the keyboard simulation.
 page.setDefaultTimeout(6000)
 await page.touchscreen.tap(195,420)
 await call('jump','main')
 const client=await page.context().newCDPSession(page)
 const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 const center=async(selector,id)=>{
  const b=await page.locator(selector).boundingBox()
  return {id,x:b.x+b.width/2,y:b.y+b.height/2}
 }
 const button=page.locator('#jumpBtn')
 await button.tap()
 await page.waitForFunction(()=>art.pose().jump?.height>.1)
 await page.waitForFunction(()=>!art.pose().jump)
 const left=await center('#stick',1),right=await center('#jumpBtn',2)
 const start=await call('pose')
 await touch('touchStart',left)
 const forward={...left,y:left.y-36}
 await touch('touchMove',forward)
 await touch('touchStart',forward,right)
 await page.waitForFunction(()=>art.pose().jump?.speed<0)
 await page.waitForFunction(()=>art.pose().jump?.speed>0)
 const moved=await call('pose')
 assert(Math.hypot(start.x-moved.x,start.z-moved.z)>1)
 await touch('touchMove',{...left,x:left.x+36},right)
 await page.waitForFunction(x=>Math.abs(art.pose().x-x)>.25,moved.x)
 await touch('touchEnd',right)
 await page.waitForFunction(()=>!art.pose().jump)
 assert.equal(await button.getAttribute('aria-pressed'),'false')
 assert((await page.locator('#thumb').getAttribute('style')).includes('translate'))
 await touch('touchEnd')
 await page.setViewportSize({width:812,height:375})
 await touch('touchStart',await center('#jumpBtn',1))
 await page.waitForFunction(()=>art.pose().jump?.height>.1)
 await touch('touchCancel')
 await page.waitForFunction(()=>!art.pose().jump)
 assert.equal(await button.getAttribute('aria-pressed'),'false')
 console.log('PASS touch tap, hold, simultaneous steering, release and cancellation')
 // 在两校区的开阔路面按同样的时间步长比对摇杆、Shift 与第三人称动作。
 for(const [site,x,z,walk] of [['new',0,42,5.25],['old',205,-9,4.4]]){
  if(site==='old'){
   await page.setViewportSize({width:390,height:844})
   await call('site','old');await ready()
   // 上一轮按 W 会自动切到键鼠，像玩家一样轻触画面切回触屏。
   await page.touchscreen.tap(195,420)
  }
  await call('view',x,z,0)
  const view=page.locator('#perspective')
  if(await view.getAttribute('aria-pressed')!=='true')await view.tap()
  const c=await center('#stick',1),r=(await page.locator('#paceRing').boundingBox()).width/2
  const sample=()=>page.evaluate(([x,z])=>{
   art.view(x,z,0)
   const {foot,tickManual,advanceGait,camera}=art.session()
   for(let i=0;i<20;i++){
    const {x,z}=foot
    tickManual(.01,performance.now())
    advanceGait(.01,foot,x,z)
   }
   return {speed:Math.hypot(foot.x-x,foot.z-z)/.2,run:camera().follow.run}
  },[x,z])
  const push=async(dx,dy,run)=>{
   await touch('touchMove',{...c,x:c.x+r*dx,y:c.y+r*dy})
   await page.waitForFunction(on=>document.querySelector('#stick').classList.contains('sprinting')===on,run)
   return sample()
  }
  await touch('touchStart',c)
  const slow=await push(0,-.73,false),fast=await push(0,-1.8,true)
  const diagonal=await push(.8,-.8,true),back=await push(0,-.64,false)
  await touch('touchCancel')
  await page.waitForFunction(()=>!document.querySelector('#stick.sprinting'))
  assert.equal((await sample()).speed,0)
  await page.keyboard.down('KeyW')
  const normal=await sample()
  await page.keyboard.down('ShiftRight')
  const shift=await sample()
  await page.keyboard.up('ShiftRight');await page.keyboard.up('KeyW')
  assert(Math.abs(normal.speed-walk)<1e-5&&Math.abs(shift.speed-2*walk)<1e-5)
  assert(Math.abs(slow.speed-walk*.73)<.04&&Math.abs(back.speed-walk*.64)<.04)
  assert(Math.abs(fast.speed-shift.speed)<1e-5&&Math.abs(diagonal.speed-shift.speed)<1e-5)
  assert(fast.run>.9&&diagonal.run>.9&&back.run<.1)
  console.log('PASS',site,'walk / stick sprint / Shift',normal.speed,fast.speed,shift.speed)
 }
},{width:390,height:844,settings:{isMobile:true,hasTouch:true}}).catch(e=>{console.error(e);process.exitCode=1})

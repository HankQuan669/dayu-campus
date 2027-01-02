'use strict'
// 读取交给 Three 的视点、人物和实际后期参数。操作来自键盘或真实的触点事件。
const assert=require('node:assert/strict'),{chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const school=pathToFileURL(path.resolve(__dirname,'../../outputs/大余中学·双校区漫游3.0.html')).href
const shots=path.resolve(__dirname,'../test-images')
function observe(ctx){
 return ctx.addInitScript(()=>{
  const hook=window.__THREE_DEVTOOLS__=new EventTarget(),seen=new WeakSet()
  window.readout={frames:0,blur:0,peak:0}
  hook.addEventListener('observe',({detail:s})=>{
   if(!s.isScene)return
   const render=s.onBeforeRender
   s.onBeforeRender=function(r,w,c,...args){
    if(!seen.has(r)){
     const draw=r.render
     r.render=function(subject,...rest){
      const u=subject.material?.uniforms
      if(u?.travel&&u?.pan){
       readout.model=u.kind.value
       readout.blur=u.travel.value.length()+u.pan.value.length()
       readout.peak=Math.max(readout.blur,readout.peak)
      }
      return draw.call(this,subject,...rest)
     }
     seen.add(r)
    }
    if(c.isPerspectiveCamera){
     readout.frames++
     readout.camera=[c.position.x,c.position.z,c.rotation.y,c.fov]
     readout.people=this.children.filter(a=>a.name==='同游角色'&&a.visible).map(a=>[a.position.x,a.position.z,a.rotation.y])
    }
    return render.call(this,r,w,c,...args)
   }
  })
 })
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a[2]-b[2]),Math.cos(a[2]-b[2])))
// 缩窄和旋转屏幕后，机位图应无截断，要求各触控目标的中心能收到真实点击。
async function checkFit(p,fixed){
 const home=p.viewportSize()
 for(const [width,height] of [[320,568],[568,320],[852,393],[820,1180]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const blocked=await p.evaluate(fixed=>{
   const actions=['Stick','Tripod','Snap','Exit','Near','Far','Timer',...(fixed?['Map','TurnLeft','TurnRight','Face']:['Flip'])]
   return actions.filter(id=>{
    const node=document.getElementById('ml'+id)
    if(!node?.offsetWidth)return true
    const r=node.getBoundingClientRect()
    if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)return true
    return id!=='Map'&&!node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })
  },fixed)
  assert.deepEqual(blocked,[],width+'×'+height+' 取景与走位')
 }
 await p.setViewportSize(home)
}
async function run(b,touch){
 const ctx=await b.newContext({offline:true,hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1200,height:740}})
 await require('../people/fixture.cjs')(ctx,{classic:false})
 await observe(ctx)
 const p=await ctx.newPage(),name=touch?'touch':'desktop',errors=[]
 const send=touch?await ctx.newCDPSession(p):null
 const wait=id=>p.waitForSelector(id,{timeout:60000})
 const tap=q=>touch?p.tap(q):p.click(q)
 const read=()=>p.evaluate(()=>readout)
 const shot=id=>p.screenshot({path:path.join(shots,'finder-'+name+'-'+id+'.jpg'),quality:92})
 const pose=()=>p.evaluate(()=>document.querySelector('#mlMap').toDataURL())
 const settle=()=>p.waitForTimeout(460)
 const press=async(key='w')=>{
  await p.evaluate(()=>readout.peak=0)
  if(!touch||!await p.isVisible('#mlStick'))await p.keyboard.down(key)
  else{
   const {x,y,width:w,height:h}=await p.locator('#mlStick').boundingBox()
   const data=(dx,dy)=>[{x:x+w*(.5+dx),y:y+h*(.5+dy),id:0}]
   await send.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:data(0,0)})
   await send.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:key==='w'?data(0,-.4):data(.4,0)})
  }
  await p.waitForTimeout(560)
  if(!touch||!await p.isVisible('#mlStick'))await p.keyboard.up(key)
  else await send.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await settle()
  return read()
 }
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.message))
 try{
  await p.goto(school+'?walk=1#old/east',{waitUntil:'domcontentloaded',timeout:90000})
  await wait('#pkDock [data-run=shot]')
  if(!touch)await p.keyboard.press('y')
  await tap('#pkDock [data-run=shot]')
  await wait('#mlFlip:visible')
  await p.waitForFunction(()=>readout.model===0)
  await settle()
  assert.equal(await p.inputValue('#mlMode'),'walk')
  assert.equal(await p.isVisible('#mlStick'),touch)
  const rear=await read()
  assert.deepEqual(rear.people,[])
  if(!touch){
   await p.selectOption('#mlTimer','3')
   await p.focus('#mlTimer')
   await p.keyboard.press('ArrowDown')
   assert.equal(await p.inputValue('#mlTimer'),'5','方向键仍可切换倒计时')
  }
  const step=await press()
  if(!touch)await p.selectOption('#mlTimer','0')
  assert(dist(rear.camera,step.camera)>.09,'后置镜头跟着人物走')
  assert(turn(rear.camera,step.camera)<.01)
  assert.equal(step.peak,0)
  await shot('rear')
  await tap('#mlFlip')
  await p.waitForFunction(()=>readout.people.length===1)
  const front=await read()
  assert.equal(await p.inputValue('#mlMode'),'front')
  assert(turn(front.camera,step.camera)>2.5)
  if(!touch){
   await p.selectOption('#mlNames','self')
   await p.focus('#mlNames')
  }
  const selfie=await press()
  assert(dist(front.camera,selfie.camera)>.09&&dist(front.people[0],selfie.people[0])>.09,'自拍时人物和镜头同步位移')
  assert(turn(front.camera,selfie.camera)<.01,'连续自拍移动不会来回翻转')
  assert.equal(selfie.peak,0)
  await shot('selfie')
  await tap('[data-camera="ccd"]')
  await p.waitForFunction(()=>readout.model===1)
  assert.equal(await p.inputValue('#mlMode'),'walk')
  assert(!await p.isVisible('#mlFlip'))
  assert.equal(await p.isVisible('#mlStick'),touch)
  const base=await read()
  const ccd=await press('d')
  assert(dist(ccd.camera,base.camera)>.09,'CCD 可边走边拍')
  assert(ccd.peak>0,'移动中 CCD 有快门拖影')
  await p.waitForFunction(()=>readout.blur===0)
  await shot('ccd')
  await tap('[data-camera="slr"]')
  await p.waitForFunction(()=>readout.model===2)
  assert(!await p.isVisible('#mlFlip'))
  assert(!await p.isVisible('#mlStick'))
  const slr=await read(),still=await press()
  assert(dist(slr.camera,still.camera)<1e-5,'单反手持不移动')
  assert.equal(still.peak,0)
  await tap('#mlTripod');await wait('#mlMap:visible')
  await settle()
  const tripod=await read(),dial=await pose()
  const fixed=await press()
  assert(dist(fixed.camera,tripod.camera)<1e-5&&turn(fixed.camera,tripod.camera)<1e-5)
  assert(await pose()!==dial,'机位图跟随人物')
  const shifted=await pose()
  await tap('#mlNear');await settle()
  assert(await pose()!==shifted,'取景扇区跟随变焦')
  await press()
  await tap('#mlFace')
  await settle()
  await shot('fixed')
  if(touch)await checkFit(p,true)
  await tap('#mlExit')
  await wait('#pkPhone')
  await tap('#pkDock [data-run=shot]')
  await wait('#mlFlip:visible')
  assert.equal(await p.inputValue('#mlMode'),'walk')
  if(touch)await checkFit(p,false)
  assert.deepEqual(errors,[])
  console.log('PASS',name,'后置、自拍、CCD 拖影、单反固定、人物走位、机位图、重开默认后置')
 }catch(e){await shot('failed').catch(()=>{});console.log(name,errors,await read().catch(()=>{}));throw e}
 finally{await ctx.close()}
}
;(async()=>{
 fs.mkdirSync(shots,{recursive:true})
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  if(!process.argv.includes('--phone'))await run(b,false)
  if(!process.argv.includes('--desk'))await run(b,true)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

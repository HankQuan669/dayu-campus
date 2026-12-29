'use strict'
const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
const src=require('esbuild').buildSync({stdin:{
 contents:"export * from './paperFlight.js';export * from './binPlan.js'",resolveDir:__dirname
},bundle:true,platform:'node',write:false,format:'cjs'}).outputFiles[0].text
const mod={exports:{}}
new Function('module',src)(mod)
const {advancePaper,toss,preview,lidBoxes,powerAt,verdict,chargeTime,binWorld,binYaw,bins,mouth,radius,throwDistance}=mod.exports
const lids=lidBoxes(bins.map(b=>b.small?b.open:b.closed))
const aim=(power,yaw=0,pitch=-.107,aspect=1.51)=>({power,yaw,pitch,eye:1.685,aspect})
const finish=(p,dt=1/60,panels=lids)=>{
 for(let i=0;!p.done&&i<=4/dt;i++)advancePaper(p,dt,[],panels)
 assert(p.done&&Number.isFinite(p.x+p.y+p.z))
 return p
}
function physics(){
 assert.deepEqual(Array.from({length:6},(_,i)=>verdict(i)),['菜就多练','菜就多练','菜就多练','哎呦不错哦','算你厉害','狗运'])
 assert.equal(powerAt(-12),0);assert.equal(powerAt(500*chargeTime),.5);assert.equal(powerAt(2000),1)
 const from=(x,y,z,vx,vy,vz)=>({...toss(aim(0)),x,y,z,vx,vy,vz})
 const contact=p=>{for(let i=0;i<200&&!p.contact;i++)advancePaper(p,1/300,[],lids);return p.contact}
 assert.equal(contact(from(0,.62,.71,0,0,-10)),'side')
 assert.equal(contact(from(0,1.357,.12,0,0,-7)),'lid')
 assert.equal(contact(from(mouth.w+.02,1.42,0,0,-6,0)),'rim')
 assert.equal(contact(from(-1.46,1.86,.73,0,-6,0)),'lid')
 assert.equal(contact(from(-2.26,1.86,.73,0,-6,0)),'skip')
 assert(!finish(from(0,1.8,0,0,-2,0),.12,lidBoxes(bins.map(b=>b.closed))).hit)
 for(const sign of [-1,1]){
  assert(finish(from(sign*(mouth.w-radius-.002),1.58,0,0,-8,0)).hit)
  assert(!finish(from(sign*(mouth.outerW-.01),1.58,0,0,-8,0)).hit)
  // 后沿贴着立起的盖板，此处单测口沿，盖板弹入另测。
  assert(!finish(from(0,1.55,sign*(mouth.d+.014),0,-7,0),.12,[]).hit)
  assert(!finish(from(sign*.8,.67,0,-sign*10,0,0)).hit)
 }
 const bounce=finish(toss(aim(.71)))
 assert(bounce.hit&&['lid','liner'].includes(bounce.contact))
 for(const aspect of [.46,1.54,2.2]){
  for(const [power,angle,ok] of [[0,0,false],[.46,0,false],[.58,0,true],[.58,.123,false],[.58,-.105,false],[1,0,false]]){
   const a=aim(power,angle,-.107,aspect),p=finish(toss(a))
   assert.equal(p.hit,ok,JSON.stringify(a))
   for(const dt of [1/240,1/30,.12]){
    const q=finish(toss(a),dt)
    assert.deepEqual([q.hit,q.x,q.y,q.z],[p.hit,p.x,p.y,p.z])
   }
  }
 }
 for(const power of [0,.48,1]){
  const a=aim(power),points=preview(a),p=toss(a),start={...p}
  assert(points.length===9)
  for(let j=0;j<63&&points.length;j++){
   const before=Math.hypot(p.vx,p.vz)
   advancePaper(p,1/300,[],lids)
   assert(Math.hypot(p.vx,p.vz)<before)
   if(p.y===points[0][1]){
    assert.deepEqual(points.shift(),[p.x,p.y,p.z])
    assert(Math.hypot(start.x-p.x,start.y-p.y,start.z-p.z)<1&&p.z>throwDistance-1.75)
   }
  }
  assert.equal(points.length,0,'提示必须是真实出手段')
 }
 assert.notDeepEqual(preview(aim(.2)).at(-1),preview(aim(.83)).at(-1))
 // 朝任意方向瞄准，轨迹只在离手端出现，不泄露桶边或远处的落点。
 for(const yaw of [-3,-1,0,.4,2.6])for(const pitch of [-1.31,-.8,-.1,.3,1.31])for(const power of [0,.3,.6,.8,1]){
  const a=aim(power,yaw,pitch,.46),p=toss(a)
  for(const [x,y,z] of preview(a)){
   assert(Math.hypot(x-p.x,y-p.y,z-p.z)<=1&&y>radius)
   assert(Math.hypot(x,z-throwDistance)<1.75)
  }
 }
 console.log('PASS 五投评分、短弧线、空气阻力、帧率、开合盖、落袋、擦边、撞桶、反弹、偏出')
}
physics()

async function check({page,call,wait,ready}){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const pt=async(x,z,angle=0,pitch=-.32)=>{
  const p=binWorld(x,z)
  await call('view',p.x,p.z,binYaw+angle,pitch,0,68)
  await call('still');await wait(200)
 }
 const phase=name=>page.waitForFunction(name=>art.session().viewer.paper?.round?.phase===name,name,{timeout:24000})
 const lid=(i,v)=>page.waitForFunction(([i,v])=>art.session().viewer.paper.lids[i].progress===v,[i,v],{timeout:8000})
 const report=()=>page.evaluate(()=>{
  const s=art.session(),p=s.viewer.paper,r=p?.round
  return {phase:r?.phase,results:r?.results,charge:!!r?.charge,lids:p?.lids.map(o=>o.raised),pos:[s.foot?.x,s.foot?.z,s.foot?.yaw],power:r?.aim?.power}
 })
 const action=page.locator('#binAction')
 const press=k=>page.keyboard.press(k)
 await pt(0,8)
 assert(await action.isHidden())
 await pt(bins[0].x,2.55)
 await action.waitFor({state:'visible'})
 await press('e');await lid(0,1)
 assert.deepEqual((await report()).lids,[true,false,false])
 await pt(bins[1].x,2.45,0,-.26)
 await page.mouse.click(540,330);await lid(1,1)
 assert.deepEqual((await report()).lids,[true,true,false])
 await action.click();await lid(1,0)
 await pt(bins[0].x,2.55);await press('e');await lid(0,0)
 await pt(0,1.6);await press('y');await press('e')
 await phase('ready')
 const p=binWorld(0,throwDistance),r=await report()
 assert.deepEqual(r.lids,[false,false,true])
 assert(Math.hypot(p.x-r.pos[0],p.z-r.pos[1])<1e-6)
 assert.equal(await page.evaluate(()=>!!art.session().camera().follow),false)
 assert.equal(await page.textContent('#paperNote'),'把手里的废纸团丢进小桶')
 await page.keyboard.down('w');await wait(165);await page.keyboard.up('w')
 assert.deepEqual((await report()).pos,r.pos)
 await page.keyboard.down('f');await wait(165)
 assert((await report()).power>0)
 await press('Space');await press('ArrowLeft')
 const adjusted=await report()
 assert(adjusted.charge&&adjusted.pos[2]>r.pos[2],'其他键松开不能抢先投出，方向键可微调')
 assert.deepEqual(adjusted.pos.slice(0,2),r.pos.slice(0,2))
 await press('ArrowRight')
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await page.keyboard.up('f')
 assert(!(await report()).charge)
 assert.deepEqual((await report()).results,[])
 await page.mouse.move(480,335);await page.mouse.down()
 await page.mouse.move(440,330,{steps:4});await page.mouse.up()
 assert.notEqual((await report()).pos[2],r.pos[2])
 await call('look',binYaw,-.107)
 // 保留真实按键事件，仅控制按下的时间戳，使慢速软件绘制也能重复相同的五投。
 for(const [i,power] of [.58,0,.58,1,.58].entries()){
  await page.keyboard.down('f')
  await page.evaluate(ms=>{
   const r=art.session().viewer.paper.round
   r.charge.start=performance.now()-ms
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}))
  },power*1000*chargeTime)
  await page.keyboard.up('f')
  await phase(i===4?'end':'ready')
  assert.equal((await report()).results.length,i+1)
 }
 assert.deepEqual((await report()).results,[true,false,true,false,true])
 assert.equal(await page.textContent('#paperVerdict'),'哎呦不错哦')
 await press('f');assert.equal((await report()).results.length,5)
 await press('e');await lid(2,0)
 assert(await page.isHidden('#paperHUD'))
 assert.equal(await page.textContent('#toast'),'爱护环境请勿抛物丢垃圾哟')
 assert(await page.evaluate(()=>!!art.session().camera().follow))
 await press('y')
 const client=await page.context().newCDPSession(page)
 const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 await page.setViewportSize({width:390,height:844})
 await pt(0,1.65);await action.tap({timeout:5500})
 await phase('ready')
 const b=await page.locator('#paperHold').boundingBox(),finger={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
 assert(finger.x<195,'竖屏按钮要让出捧纸的手')
 await touch('touchStart',finger);await wait(190);assert((await report()).charge)
 const before=(await report()).pos[2]
 await touch('touchStart',finger,{x:290,y:358,id:2})
 await touch('touchMove',finger,{x:257,y:368,id:2})
 await wait(130)
 assert.notEqual((await report()).pos[2],before)
 assert((await report()).charge)
 await touch('touchCancel')
 await wait(90);assert(!(await report()).charge)
 assert.deepEqual((await report()).results,[])
 const initialYaw=(await report()).pos[2]
 await touch('touchStart',finger);await wait(135)
 await touch('touchMove',{...finger,x:finger.x+32,y:finger.y-8});await wait(90)
 assert((await report()).pos[2]<initialYaw,'按住蓄力键时应能单指滑动瞄准')
 await touch('touchEnd')
 await phase('ready')
 assert.deepEqual((await report()).results,[false])
 await page.setViewportSize({width:774,height:375})
 await page.locator('#paperExit').tap({timeout:5500})
 await lid(2,0);assert(await page.isHidden('#paperHUD'))
 await pt(0,1.65);await press('e');await phase('ready')
 await page.keyboard.down('f');await press('Escape');await page.keyboard.up('f')
 assert(await page.isHidden('#paperHUD'))
 await pt(0,1.65);await press('e');await phase('ready')
 await call('site','new');await ready()
 assert(await page.isHidden('#paperHUD')&&await action.isHidden())
 assert.equal(await page.evaluate(()=>art.session().viewer.paper),null)
 assert.deepEqual(errors,[])
 console.log('PASS 大箱独立开合、五投、退场、视角还原、失焦、单指拖动、多指瞄准、取消、转屏、跨校区')
}
if(!process.argv.includes('--physics'))run(check,{width:1080,height:660,settings:{hasTouch:true}}).catch(e=>{console.error(e);process.exitCode=1})

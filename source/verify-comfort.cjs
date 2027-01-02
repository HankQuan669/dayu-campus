const {run}=require('./dev.cjs')
const assert=require('node:assert/strict')
run(async({page,call,wait})=>{
 const key=k=>page.keyboard.press(k),hold=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
 const look=async()=>page.evaluate(()=>{
  const {foot,viewer,w,camera}=art.session()
  const {x,y,z,yaw,pitch,fov}=camera()
  return {x,y,z,yaw,pitch,fov,bob:foot.bob||0,time:viewer.time,event:!!w.celebration}
 })
 const dist=(x,y)=>Math.hypot(x.x-y.x,x.z-y.z)
 const viewMode=m=>page.evaluate(m=>{
  let p=document.querySelector('#motion');p.value=m;p.dispatchEvent(new Event('change'))
 },m)
 assert.equal(await page.inputValue('#motion'),'stable')
 // 用浏览器实际步进检查穿堂两侧的梯口、转角和楼板接缝，包含原路返回。
 await page.evaluate(()=>{
  const b=art.session().buildings.find(o=>o.id==='li')
  for(const s of b.stairs){
   const e=b.lobby
   art.view(s.entry.approach,e.aisle,0)
   const {moveBy,foot,route3,w}=art.session()
   const path=route3(w,[s.entry.approach,e.aisle,b.y(0)],[b.x,e.exit,b.y(1)])
   if(!path.some(q=>Math.abs(q[0]-s.entry.start)<.01&&Math.abs(q[1]-e.aisle)<.01))throw Error('missing inner entry')
   if(!path.some(q=>Math.abs(q[0]-s.entry.mid)<.01&&Math.abs(q[1]-e.top)<.01&&Math.abs(q[2]-b.y(1))<.001))throw Error('missing four stairs to corridor')
   for(const pts of [path,path.slice().reverse()])for(const [x,z,h] of pts){
    moveBy(x-foot.x,z-foot.z)
    if(Math.hypot(x-foot.x,z-foot.z,h-foot.level)>.01)throw Error('stair '+s.index+' failed at '+[x,z,h]+' reached '+[foot.x,foot.z,foot.level])
   }
  }
 })
 console.log('PASS both first-floor corridor stairs in both directions')
 const boom=await page.evaluate(()=>[204,198,193.55,183,193.55,204].map(x=>{
  art.view(x,-8.95,Math.PI/2)
  art.still()
  return art.session().viewer.model.getObjectByName('东门 · 黄黑道闸').rotation.x
 }))
 assert(boom[0]===0&&boom[1]>0&&boom[1]<1.5&&boom[2]>1.5&&boom[3]===0&&boom[4]>1.5&&boom[5]===0,'东门双向抬杆 '+boom)
 // 用相同的模拟时长比较手动移动量，避免把不同设备的帧率当成速度差。
 const samples=await page.evaluate(()=>[1,.5,1.3,2,2.5].map(rate=>{
  art.view(205,-9,Math.PI/2)
  const {foot,tickManual}=art.session(),slider=document.getElementById('speedMove')
  slider.value=rate;slider.dispatchEvent(new Event('input'))
  const key=(type,code)=>document.getElementById('view').dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))
  const x=foot.x,yaw=foot.yaw
  for(const code of ['ArrowUp','KeyZ']){
   key('keydown',code)
   for(let i=0;i<10;i++)tickManual(.025,performance.now())
   key('keyup',code)
  }
  return [x-foot.x,foot.yaw-yaw]
 }))
 for(const [i,scale] of [1,.5,1.3,2,2.5].entries()){
  assert(Math.abs(samples[i][0]/samples[0][0]-scale)<1e-6)
  assert(samples[i][1]>0&&Math.abs(samples[i][1]-samples[0][1])<1e-6,'移动倍速不能带动镜头加速')
 }
 assert(Math.abs(samples[0][0]-.25*4.4)<.025,'default outdoor pace')
 await page.evaluate(()=>document.getElementById('resetLook').click())
 // 方向键与 WASD 同速。斜向归一化，同向不叠加，释放时按物理键区分。
 const dirs=await page.evaluate(()=>{
  const key=(type,code,target=document.getElementById('view'))=>target.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
  function trial(codes,release,target){
   art.view(205,-9,0)
   const {foot,tickManual}=art.session()
   for(const code of codes)key('keydown',code,target)
   if(release)key('keyup',release)
   for(let i=0;i<10;i++)tickManual(.025,performance.now())
   for(const code of codes)key('keyup',code)
   return [foot.x-205,foot.z+9,foot.yaw]
  }
  const list=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'].map(k=>trial([k]))
  list.push(trial(['ArrowUp','ArrowRight']),trial(['ArrowUp','KeyW','KeyD']),trial(['ArrowLeft','KeyA'],'KeyA'),
   trial(['ArrowLeft','KeyD']),trial(['ArrowUp','ShiftLeft']),trial(['ArrowLeft'],null,document.getElementById('roomCode')))
  return list
 })
 const delta=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
 const stride=4.4*.25
 for(const [i,d] of [[0,-stride,0],[0,stride,0],[-stride,0,0],[stride,0,0]].entries()){
  assert(delta(dirs[i],d)<1e-6&&delta(dirs[i+4],d)<1e-6)
 }
 assert(delta(dirs[8],[stride/Math.SQRT2,-stride/Math.SQRT2,0])<1e-6)
 assert.deepEqual(dirs[8],dirs[9]);assert.deepEqual(dirs[10],dirs[2])
 for(const i of [11,13])assert.equal(Math.hypot(...dirs[i]),0)
 assert(delta(dirs[12],[0,-.25*8.8,0])<1e-6)
 console.log('PASS 箭头平移、WASD 混用、斜走、Shift、文本框')
 await call('view',205,-9,Math.PI/2,0)
 await page.focus('#view')
 const start=await look()
 await hold('w');await wait(640)
 let moving=await look();await up('w')
 let stop=await look();await wait(360)
 assert.equal(moving.bob,0)
 assert.equal(moving.fov,start.fov)
 assert(dist(start,stop)>.04&&dist(start,stop)<4)
 assert.equal(dist(stop,await look()),0)
 await viewMode('still')
 await hold('w');let a=await look();await hold('w');await wait(376);await up('w')
 assert(Math.abs(dist(a,stop)-.96)<.001)
 assert.deepEqual(await look(),a)
 await key('ArrowRight')
 const right=await look()
 assert(Math.abs(a.yaw-right.yaw)<.0001&&Math.abs(dist(a,right)-.96)<.001)
 await key('ArrowLeft')
 assert(dist(a,await look())<.0001)
 await key('x')
 assert(Math.abs(a.yaw-(await look()).yaw-Math.PI/6)<.0001)
 await page.mouse.move(496,314)
 await page.mouse.click(496,314)
 assert(!(await page.evaluate(()=>!!document.pointerLockElement)))
 await call('position','reunion')
 let r=await look()
 assert.equal(r.time,2);assert.equal(r.event,true)
 await key('c')
 let d=await look()
 assert.equal(d.time,0);assert.equal(d.event,false)
 await key('c');await key('t')
 assert(await page.locator('#clockLive').isVisible())
 assert.equal((await look()).time,2)
 await key('t')
 assert(await page.locator('#clockLive').isHidden())
 await key('Shift+t')
 assert.equal((await look()).time,0);assert.equal((await look()).event,true)
 await call('position','fountain');await call('position','gateway')
 assert.equal((await look()).time,0);assert.equal((await look()).event,false)
 const tablet=()=>page.evaluate(()=>{
  const {w,viewer}=art.session(),walls=viewer.model.children.filter(o=>o.name==='东大门 · 百年校史墙')
  return [walls.length,walls[0]?.visible,walls[0]?.children.filter(o=>o.material?.map).length,w.walk(192,-35),w.walk(193.2,-18)]
 })
 assert.deepEqual(await tablet(),[1,true,3,false,true])
 await call('position','tablet')
 assert.deepEqual(await tablet(),[1,true,3,false,false])
 const check=await page.evaluate(()=>{let {w}=art.session();return [w.clear([211,-9],[186,-9]),w.clear([204,-9],[204,-36]),w.walk(193.2,-18),w.walk(192,-35),w.walk(192,-4.6)]})
 assert.deepEqual(check,[true,true,false,false,false])
 await key('c')
 assert.deepEqual(await tablet(),[1,true,3,false,true])
 await key('g')
 let t=await look()
 await wait(710)
 assert.deepEqual(await look(),t)
 await key('Escape');await key('m')
 assert(await page.evaluate(()=>document.querySelector('#atlas').open))
 const inMap=await look()
 await key('ArrowDown')
 assert.deepEqual(await look(),inMap)
 await key('Escape')
 await wait(320)
 await viewMode('classic')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dayu.preview.classic.control.v1')).viewMode),'classic')
 await page.evaluate(()=>{const slider=document.querySelector('#speedMove');slider.value='1.8';slider.dispatchEvent(new Event('input'))})
 await viewMode('still');await page.reload()
 await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:55000})
 assert.equal(await page.inputValue('#motion'),'still')
 assert(await page.locator('#speedWrap').getAttribute('hidden')!==null)
 await viewMode('stable')
 assert.equal(await page.inputValue('#speedMove'),'1.8')
 console.log('PASS stable walk, manual stop, step only, no mouse lock, tour, atlas pause, gate clearance, five centenary views, persistent setting')
},{width:1120,height:680,hash:'#old/east'}).catch(err=>{console.error(err);process.exitCode=1})

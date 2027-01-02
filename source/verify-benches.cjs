const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,wait,click,ready})=>{
 const visible=()=>page.locator('#sit').isVisible()
 async function checkPose(bench){
  const out=await page.evaluate(()=>{
   const {viewer,foot,camera}=art.session(),seat=foot.seat
   const yaw=foot.yaw
   const inspect=(offset)=>{
    art.look(seat.direction+Math.PI+offset,-1.325)
    art.still()
    const v=camera(),{root,head}=viewer.avatar
    let meshes=0
    root.traverseVisible(o=>{if(o.isMesh)meshes++})
    return {meshes,hiddenHead:!head.visible,angle:root.rotation.y,dir:seat.direction,
     pos:root.position.toArray(),pitch:v.pitch,hasBench:!!seat.bench}
   }
   const shots=[inspect(0),inspect(.4),inspect(Math.PI)]
   art.look(yaw,-.02)
   return shots
  })
  const [front,side,back]=out
  assert(front.hasBench===bench&&front.hiddenHead&&front.meshes>=14)
  assert(front.pitch<-1.3&&back.pitch>-.2)
  assert.equal(front.angle,front.dir)
  assert.equal(front.angle,side.angle)
  assert.deepEqual(front.pos,side.pos)
  assert.deepEqual(front.pos,back.pos)
 }
 for(const site of ['old','new']){
  if(site==='new'){await call('site','new');await ready()}
  const benches=await page.evaluate(()=>{
   const {w}=art.session()
   return w.benches.map(({x,z,base,c,s,angle})=>({x,z,base,c,s,angle}))
  })
  assert(benches.length>10)
  for(const [i,b] of benches.entries()){
   const t=[-.69,0,.69][i%3],x=b.x+t*b.c+b.s*.956,z=b.z-t*b.s+b.c*.956
   await call('view',x,z,b.angle,0)
   const pos=await page.evaluate(()=>{const a=art.session();a.syncLevel();return [a.foot.level,a.stepY(a.w,a.foot.x,a.foot.z,a.foot.level)]})
   assert.notEqual(pos[1],null,site+' '+i+' outside')
   assert(await visible(),site+' '+i+' seat missing')
   if(i===1)await click('sit')
   else await page.keyboard.press('e')
   const q=await page.evaluate(()=>{const {camera}=art.session();const {x,y,z,yaw}=camera();return [x,y,z,yaw]})
   const expect=[b.x+t*b.c+b.s*.044,b.base+1.385,b.z-t*b.s+b.c*.044]
   assert(Math.hypot(...expect.map((u,j)=>q[j]-u))<.002,site+' '+i+' position '+q)
   assert(Math.cos(q[3]-b.angle)<-.99)
   assert.equal(await page.textContent('#sit'),'起身')
   if(i===0)await checkPose(true)
   if(i===1)await click('sit')
   else if(i%2)await page.evaluate(()=>art.session().moveBy(.18,0))
   else await page.keyboard.press('e')
   const back=await page.evaluate(()=>{const a=art.session();a.syncLevel();return {x:a.foot.x,z:a.foot.z,seat:!!a.foot.seat}})
   assert(!back.seat)
   if(i===0)assert(await page.evaluate(()=>{art.still();return !art.session().viewer.avatar.root.visible}))
   assert(Math.hypot(back.x-x,back.z-z)<.21)
  }
  console.log(site,benches.length,'benches, correct seat, yaw and exit')
  const id=site==='old'?'guang':'westclass'
  await call('jump',id,2,3)
  await click('sit')
  await checkPose(false)
  await page.keyboard.press('e')
  assert(await page.evaluate(()=>{art.still();return !art.session().viewer.avatar.root.visible}))
  await page.evaluate(()=>{const {c}=art.session(),p=c.points.find(p=>p.id==='track')||c.points[0];art.view(p.vx,p.vz,0)})
  await click('perspective')
  await page.waitForFunction(()=>{const a=art.session().viewer.avatar;return a.root.visible&&a.head.visible})
  await click('perspective')
  await page.waitForFunction(()=>!art.session().viewer.avatar.root.visible)
  console.log(site,'PASS 长椅、课桌、转头、起身和第三人称恢复')
 }
 await call('view',0,0,0,0)
 await page.locator('#sit').waitFor({state:'hidden',timeout:5000})
 assert(!await visible())
 console.log('PASS E, button, walk away')
}).catch(e=>{console.error(e);process.exitCode=1})

const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,click,ready,shot})=>{
 for(const site of ['old','new']){
  if(site==='new'){
   await call('site',site);await ready()
   await page.setViewportSize({width:375,height:812})
  }
  await page.evaluate(()=>{
   const p=art.session().c.points.find(p=>p.id==='track')||art.session().c.points[0]
   art.view(p.vx,p.vz,0)
  })
  const button=page.locator('#perspective')
  await button.waitFor()
  assert.equal(await button.getAttribute('aria-pressed'),'false')
  const location=()=>page.evaluate(()=>{const {x,y,z,yaw}=art.session().foot;return [x,y,z,yaw]})
  const start=await location()
  await click('perspective')
  await page.waitForFunction(()=>art.session().viewer.avatar?.root.visible)
  assert.deepEqual(await location(),start)
  assert(await page.evaluate(()=>{
   const {camera,w,foot}=art.session()
   const solid=w.solid
   try{
    w.solid=(x,z)=>Math.hypot(x-foot.x,z-foot.z)>1.6
    const near=camera().follow
    w.solid=()=>true
    return near&&Math.hypot(near.x-foot.x,near.z-foot.z)<=1.6&&!camera().follow
   }finally{w.solid=solid}
  }))
  await shot('follow-'+site)
  assert(await page.evaluate(()=>{
   const aim=document.querySelector('#aim')
   const hidden=aim.hidden
   aim.hidden=false
   const invisible=getComputedStyle(aim).display==='none'
   aim.hidden=hidden
   return invisible
  }))
  const wall=await page.evaluate(()=>{
   const {buildings,camera,moveBy}=art.session()
   const b=buildings[0],room=b.levels[1].rooms.find(r=>r.unit)||b.levels[1].rooms[0]
   art.view(room.x,b.hall,Math.PI,0,b.y(1))
   const {foot}=art.session()
   const start=performance.now()
   let min=Infinity
   for(let i=0;i<500;i++){
    foot.yaw=Math.PI+.4*Math.sin(i*.04)
    const v=camera()
    min=Math.min(min,(v.follow||v).z-b.front)
   }
   const ms=(performance.now()-start)/500
   moveBy(0,-3)
   return {min,body:foot.z-b.front,ms}
  })
  console.log('2F classroom clearance and camera ms',wall)
  assert(wall.min>.18&&wall.body>.21)
  if(site==='old'){
   const result=await page.evaluate(()=>{
    const {buildings,w,inspectFloor,moveBy,camera}=art.session()
    const b=buildings.find(b=>b.id==='guang'),s=b.stairs[0]
    const x=s.x+s.dir*1.06,z=b.B-.45
    const floor=inspectFloor(w,x,z,b.y(1))
    art.view(x,z,s.dir*Math.PI/2,0,floor.high)
    const {foot}=art.session(),edge=s.w/2
    const cam=camera().follow
    moveBy(s.dir*2,0)
    return {cam:cam&&Math.abs(cam.x-s.x),body:Math.abs(foot.x-s.x),edge}
   })
   console.log('Guanghua 2F stair',result)
   assert(result.cam>1.06&&result.cam<result.edge-.18)
   assert(result.body>1.06&&result.body<result.edge-.21)
  }else{
   const bank=await page.evaluate(()=>{
    // 停车场西沿的空车位，跟随镜头后方紧贴草坡。
    art.view(59.038344,-324.390762,-Math.PI/3,0)
    const {camera,w,foot,viewer}=art.session(),v=camera()
    viewer.frame(v,1)
    return {clear:v.follow.y-w.height(v.follow.x,v.follow.z),level:foot.level,feet:viewer.avatar.root.position.y}
   })
   console.log('Parking bank and shoes',bank)
   assert(bank.clear>=.249)
   assert(Math.abs(bank.feet-bank.level-.074)<.002)
   await page.setViewportSize({width:451,height:812})
   assert(await page.evaluate(()=>document.querySelector('#brand').getBoundingClientRect().right<document.querySelector('#utilities').getBoundingClientRect().left))
  }
  await page.keyboard.press('y')
  await page.waitForFunction(()=>!art.session().viewer.avatar.root.visible)
  assert.equal(await button.getAttribute('aria-pressed'),'false')
  console.log(site,'PASS')
 }
})

const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,wait,click,ready})=>{
 const visible=()=>page.locator('#sit').isVisible()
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
   if(i===1)await click('sit')
   else if(i%2)await page.evaluate(()=>art.session().moveBy(.18,0))
   else await page.keyboard.press('e')
   const back=await page.evaluate(()=>{const a=art.session();a.syncLevel();return {x:a.foot.x,z:a.foot.z,seat:!!a.foot.seat}})
   assert(!back.seat)
   assert(Math.hypot(back.x-x,back.z-z)<.21)
  }
  console.log(site,benches.length,'benches, correct seat, yaw and exit')
 }
 await call('view',0,0,0,0)
 await page.locator('#sit').waitFor({state:'hidden',timeout:5000})
 assert(!await visible())
 console.log('PASS E, button, walk away')
}).catch(e=>{console.error(e);process.exitCode=1})

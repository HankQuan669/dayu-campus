'use strict'
// 从 Three 的开发工具事件读最终交给渲染器的相机和人物，避免只检查控件开关。
const assert=require('node:assert/strict')
function observe(ctx){
 return ctx.addInitScript(()=>{
  const hook=window.__THREE_DEVTOOLS__=new EventTarget()
  hook.addEventListener('observe',({detail:scene})=>{
   if(!scene.isScene)return
   const render=scene.onBeforeRender
   scene.onBeforeRender=function(renderer,world,cam,...args){
    const people=this.children.filter(q=>q.name==='同游角色'&&q.visible)
    if(people.length&&cam.isPerspectiveCamera){
     window.tripodFrame={
      camera:[...cam.position.toArray(),...cam.quaternion.toArray()],
      actors:people.map(({position:p,rotation:r})=>[p.x,p.z,r.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
     }
    }
    return render.call(this,renderer,world,cam,...args)
   }
  })
 })
}
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
function sameCamera(before,after){
 assert(before.camera.every((v,i)=>Math.abs(v-after.camera[i])<.00001),'人物移动和转身不应改变固定机位')
}
async function sample(p,n){
 await p.waitForFunction(n=>window.tripodFrame?.actors.length===n,n,{timeout:10000})
 return p.evaluate(()=>window.tripodFrame)
}
async function solo(p,mobile){
 const pause=()=>p.waitForTimeout(560)
 await pause()
 const start=await sample(p,1)
 await p.keyboard.down('d');await p.waitForTimeout(360);await p.keyboard.up('d')
 await pause()
 const moved=await sample(p,1)
 const [x,z,yaw]=moved.actors[0],[a,b]=start.actors[0]
 sameCamera(start,moved)
 assert(Math.hypot(x-a,z-b)>.05,'站位应能改变')
 assert(Math.abs(delta(yaw,Math.atan2(x-a,z-b)))<.06,'停下后保留最后的行走方向')
 if(mobile)await p.tap('#mlFace')
 else await p.keyboard.press('y')
 await pause()
 const face=await sample(p,1)
 assert(Math.abs(delta(face.actors[0][2],Math.atan2(face.camera[0]-x,face.camera[2]-z)))<.01,'主动面向镜头')
 if(mobile)await p.tap('#mlTurnLeft')
 else await p.keyboard.press('z')
 await pause()
 const turned=await sample(p,1)
 sameCamera(start,turned)
 assert(Math.abs(delta(turned.actors[0][2],face.actors[0][2])-Math.PI/12)<.005,'左转 15 度后不自动转回')
 if(mobile)await p.tap('#mlTurnRight')
 else await p.keyboard.press('x')
 await pause()
 const end=await sample(p,1)
 sameCamera(start,end)
 assert(Math.abs(delta(end.actors[0][2],face.actors[0][2]))<.005,'右转恢复')
 console.log('固定机位，移动、停留、主动面向镜头、左右转身均通过')
}
async function pair(a,b){
 // 以各自朝向镜头为起点。一端左转、另一端右转，等待联机插值结束后核对两台设备。
 const [before,guestBefore]=await Promise.all([sample(a,2),sample(b,2)])
 await a.click('#mlNpc')
 assert.equal(await a.getAttribute('#mlNpc','aria-pressed'),'true')
 assert.equal(await b.getAttribute('#mlNpc','aria-pressed'),'false')
 // 不沿用开关切换前读出的角色，两端下一帧都要重新看到两位同学。
 for(const p of [a,b])await p.evaluate(()=>{window.tripodFrame=null})
 sameCamera(before,await sample(a,2))
 sameCamera(guestBefore,await sample(b,2))
 console.log('隐藏 NPC 只影响本机，合影两端均保留玩家与同伴')
 await a.click('#mlNpc')
 await a.keyboard.press('z');await b.click('#mlTurnRight')
 const ok=pair=>{
  const [one,two]=pair
  const turns=one.actors.map(([x,z,yaw])=>delta(yaw,Math.atan2(one.camera[0]-x,one.camera[2]-z))).sort((a,b)=>a-b)
  return Math.abs(turns[0]+Math.PI/12)<.025&&Math.abs(turns[1]-Math.PI/12)<.025&&
   one.actors.every(([x,z,yaw])=>two.actors.some(([u,v,angle])=>Math.hypot(x-u,z-v)<.035&&Math.abs(delta(yaw,angle))<.025))
 }
 let pair
 for(let attempt=0;attempt<24;attempt++){
  await a.waitForTimeout(320)
  pair=await Promise.all([sample(a,2),sample(b,2)])
  if(ok(pair))break
 }
 assert(ok(pair),'合影各自朝向应在两端一致 '+JSON.stringify(pair))
 sameCamera(before,pair[0])
 console.log('双人固定机位，双方独立转身，两台设备方向一致')
}
module.exports={observe,solo,pair}

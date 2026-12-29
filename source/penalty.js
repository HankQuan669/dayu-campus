import {trackSite as track,oldGoal as goal,clamp} from './data.js'

// 物理量均为米、秒。进球以整只球从场内越过门线为准。
const cos=Math.cos(track.angle),sin=Math.sin(track.angle)
export const radius=.125, chargeTime=1.15
export const spotPitch=-.322, maxLoft=Math.PI/3
// 白点默认姿态保留原先约 7.5° 的低平球。抬高视角可挑传，向下看则能贴地推球。
export const kickAngle=(pitch=spotPitch)=>clamp(Math.PI/24+pitch-spotPitch,0,maxLoft)
const {z:line,half,post,bar,brace,spot}=goal
const plane=line+.0625+radius,reach=2.05
export function fieldPoint(x,z){
 return {x:track.x+x*cos+z*sin,z:track.z-x*sin+z*cos}
}
export function penaltyPose(){
 const p=fieldPoint(0,spot-1.94),aim=fieldPoint(0,line)
 return {vx:p.x,vz:p.z,tx:aim.x,tz:aim.z,pitch:spotPitch}
}
export function localPlayer(foot){
 const x=foot.x-track.x,z=foot.z-track.z
 return {x:x*cos-z*sin,z:x*sin+z*cos,yaw:foot.yaw-track.angle,pitch:foot.pitch??spotPitch,jump:foot.jump?.height||0}
}
export const atSpot=p=>!!p&&Math.hypot(p.x,p.z-spot)<=reach
export const canKick=(b,p)=>!!p&&p.jump<.34&&b.y<.86&&Math.hypot(p.x-b.x,p.z-b.z)<=reach
export const powerFor=seconds=>clamp(seconds/chargeTime,0,1)
export function turf(x,z){
 const d=z-track.L/2
 return d<0?.093:d<=4.01*(1-Math.abs(x)/track.r)?.115:.108
}
export function kickoff(){
 return {x:0,y:turf(0,spot)+radius,z:spot,vx:0,vy:0,vz:0,onGround:true,armed:true}
}
export function kick(b,yaw,power,angle=kickAngle()){
 const k=clamp(power,0,1),speed=Math.hypot(4+17*k,.5+2.28*k)
 const loft=clamp(angle,0,maxLoft),flat=speed*Math.cos(loft)
 b.vx=-Math.sin(yaw)*flat
 b.vz=-Math.cos(yaw)*flat
 b.vy=Math.sin(loft)*speed
 b.onGround=false
}
// 在副本上走一小段真实轨迹。遇到第一次落地反弹、撞门框或出界时截断。
export const guideCount=10
export function kickGuide(ball,yaw,power,angle){
 const b={...ball},points=[]
 kick(b,yaw,power,angle)
 const interval=(1.1+1.65*clamp(power,0,1))/Math.hypot(b.vx,b.vy,b.vz)/guideCount
 for(let i=0;i<guideCount;i++){
  const {vx,vy,vz}=b
  if(advanceBall(b,interval,null)||b.vy>Math.max(0,vy)+.001||Math.abs(vx*b.vz-vz*b.vx)>.001||vx*b.vx+vz*b.vz<=0)break
  points.push([b.x,b.y,b.z])
 }
 return points
}
// 立柱、横梁和两根斜撑按有厚度的线段处理。沿接触法向分离并反弹。
function rebound(b,x,y,z,r){
 const dx=b.x-x,dy=b.y-y,dz=b.z-z,d=Math.hypot(dx,dy,dz)
 if(d>=r+radius||!d)return
 const nx=dx/d,ny=dy/d,nz=dz/d,gap=r+radius-d
 b.x+=nx*gap;b.y+=ny*gap;b.z+=nz*gap
 const dv=1.68*Math.min(0,b.vx*nx+b.vy*ny+b.vz*nz)
 b.vx-=dv*nx;b.vy-=dv*ny;b.vz-=dv*nz
}
function frame(b){
 if(Math.abs(b.x)>half+.23||b.z<line-.23||b.z>line+brace+.23)return
 const x=b.x<0?-half:half
 rebound(b,x,clamp(b.y,.09,bar),line,post)
 rebound(b,clamp(b.x,-half,half),bar,line,.0625)
 const rise=bar-.124,t=clamp(((b.z-line)*brace+(bar-b.y)*rise)/(brace*brace+rise*rise),0,1)
 rebound(b,x,bar-rise*t,line+brace*t,.041)
}
function dribble(b,px,pz,vx,vz){
 const dx=b.x-px,dz=b.z-pz,d=Math.hypot(dx,dz)
 if(d>.29+radius||d<1e-6||b.y>.66)return
 const nx=dx/d,nz=dz/d,approach=(vx-b.vx)*nx+(vz-b.vz)*nz
 // 站在点上复位时，静止的脚不会把球再弹走。
 if(approach<=0)return
 b.x=px+nx*(.29+radius);b.z=pz+nz*(.29+radius)
 b.vx+=1.34*approach*nx;b.vz+=1.34*approach*nz
}

// 传入两帧之间的脚步轨迹。速度越大，子步越短，保持单步小于半个球半径。
export function advanceBall(b,dt,p,prev=p){
 if(dt<=0)return false
 let vx=0,vz=0,scored=false
 if(p&&prev){
  const dx=p.x-prev.x,dz=p.z-prev.z,dist=Math.hypot(dx,dz)
  if(dist<1.1){
   const k=Math.min(1/dt,8/Math.max(dist,.001))
   vx=dx*k;vz=dz*k
  }else prev=p
 }
 if(!vx&&!vz&&!b.vx&&!b.vy&&!b.vz&&b.onGround)return false
 const steps=Math.ceil(Math.max(100,Math.hypot(b.vx,b.vy,b.vz,vx,vz)/.05)*dt)
 const h=dt/steps
 for(let i=1;i<=steps;i++){
  const last=b.z
  if(p&&prev&&p.jump<.32)dribble(b,prev.x+(p.x-prev.x)*i/steps,prev.z+(p.z-prev.z)*i/steps,vx,vz)
  b.x+=b.vx*h;b.z+=b.vz*h
  b.vy-=9.81*h;b.y+=b.vy*h
  frame(b)
  const floor=turf(b.x,b.z)+radius
  b.onGround=b.y<=floor&&b.vy<=0
  if(b.onGround){
   b.y=floor
   b.vy=b.vy<-.81?-b.vy*.44:0
   b.onGround=!b.vy
  }
  if(b.armed&&last<plane&&b.z>=plane&&Math.abs(b.x)+radius<half-post&&b.y+radius<bar-.056){
   b.armed=false;scored=true
  }
  if(b.z<line-radius-.07)b.armed=true
  const v=Math.hypot(b.vx,b.vz)
  if(v){
   const drag=b.onGround?1.64+.43*v:.15*v
   const k=Math.max(0,1-drag*h/v)
   if(k){b.vx*=k;b.vz*=k}
   else {b.vx=0;b.vz=0}
  }
  // 跑道以外不让球滚进围墙、看台或宿舍。
  const edgeZ=b.z-clamp(b.z,-track.L/2,track.L/2)
  const dist=Math.hypot(b.x,edgeZ),limit=track.r+6.6
  if(dist>limit){
   const nx=b.x/dist,nz=edgeZ/dist
   const speed=1.26*Math.max(0,b.vx*nx+b.vz*nz)
   b.x-=nx*(dist-limit);b.z-=nz*(dist-limit)
   b.vx-=nx*speed;b.vz-=nz*speed
  }
 }
 return scored
}

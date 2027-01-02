// 图上 1 格为一个坐标单位。矩形统一用 [左,上,右,下]，人物与视线共用同一组边界。
export const width=26,height=40
export const court=[8.6,.62,17.4,5.54],bins=[10,35.1,16,39.49]
export const cover=[
 [2.9,6.8,8.8,9.4],[16.4,7.1,22.9,9.2],
 [1.14,13.91,5.39,16.96],[10.5,12,15.1,15.3],[19.93,14.76,24.74,17],
 [6.17,21.91,10.1,24.63],[16.24,21.37,21.93,24.67],
 [1.29,27.3,4.66,30.39],[11.35,27.49,15.19,31.56],[21.47,28.6,24.76,32.26]
]
const eps=1e-8,pi=Math.PI
export const route=[[5.27,19.4],[18.39,19.4],[18.39,10.86],[13.73,10.86],[18.39,10.86],[18.39,19.4],[12.8,19.4],[12.8,26.12],[5.27,26.12]]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
let duration=0
const legs=route.map(([x,y],i)=>{
 const [a,b]=route[(i+1)%route.length],v=Math.atan2(b-y,a-x)
 const last=route[(i+route.length-1)%route.length],old=Math.atan2(y-last[1],x-last[0])
 const wait=i===3?.39:i===1||i===6?.24:.09,turn=i===3?.47:.32
 const start=duration,end=start+wait+turn+Math.hypot(b-y,a-x)/(i===7?3.35:2.75)
 duration=end
 return {start,end,x,y,dx:a-x,dy:b-y,v,old,wait,turn}
})
export const roundTrip=duration
export function patrolAt(t){
 t=((t+.48)%duration+duration)%duration
 const j=legs.find(q=>q.end>t)||legs[0]
 const d=t-j.start-j.wait,u=Math.max(0,Math.min(d/j.turn,1)),f=Math.max(0,(d-j.turn)/(j.end-j.start-j.wait-j.turn))
 return {x:j.x+j.dx*f,y:j.y+j.dy*f,angle:j.old+wrap(j.v-j.old)*u*u*(3-2*u)}
}

// 射线无距离上限，先遇到的墙面或地图边界就是终点。平行线直接排除相应轴。
export function stopAt(x,y,dx,dy,walls=cover){
 const ix=Math.abs(dx)<eps?0:1/dx,iy=Math.abs(dy)<eps?0:1/dy
 let end=Math.min(ix?(dx>0?width-x:-x)*ix:Infinity,iy?(dy>0?height-y:-y)*iy:Infinity)
 for(const r of walls){
  if(!ix&&(x<r[0]||x>r[2])||!iy&&(y<r[1]||y>r[3]))continue
  let enter=0,exit=end
  if(ix){enter=Math.max(0,(r[dx>0?0:2]-x)*ix);exit=Math.min(exit,(r[dx>0?2:0]-x)*ix)}
  if(enter>exit)continue
  if(iy){enter=Math.max(enter,(r[dy>0?1:3]-y)*iy);exit=Math.min(exit,(r[dy>0?3:1]-y)*iy)}
  if(enter<=exit)end=enter
 }
 return end
}
const corners=[...cover,[0,0,width,height]].flatMap(([a,b,c,d])=>[[a,b],[a,d],[c,b],[c,d]])
// 在每个遮挡物角点两侧各补一条射线，避免窄缝漏光。画面和输赢都读取这一个多边形。
export function vision({x,y,angle}){
 const spread=pi/3,angles=[-spread,spread]
 for(const [u,v] of corners){
  const a=wrap(Math.atan2(v-y,u-x)-angle)
  if(Math.abs(a)<spread)angles.push(Math.max(-spread,a-.000002),a,Math.min(spread,a+.000002))
 }
 angles.sort((a,b)=>a-b)
 const polygon=[[x,y]]
 for(let a of angles){
  const dx=Math.cos(a+angle),dy=Math.sin(a+angle),l=stopAt(x,y,dx,dy)
  polygon.push([x+dx*l,y+dy*l])
 }
 return polygon
}
const radius=.71
export function arrow({x,y,angle}){
 return [0,2.375,-2.375].map(a=>[x+radius*Math.cos(angle+a),y+radius*Math.sin(angle+a)])
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const intersects=(a,b,c,d)=>Math.min(a[0],b[0])<=Math.max(c[0],d[0])+eps&&Math.max(a[0],b[0])+eps>=Math.min(c[0],d[0])&&
 Math.min(a[1],b[1])<=Math.max(c[1],d[1])+eps&&Math.max(a[1],b[1])+eps>=Math.min(c[1],d[1])&&
 cross(a,b,c)*cross(a,b,d)<=eps&&cross(c,d,a)*cross(c,d,b)<=eps
function inside(p,poly){
 let result=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i]
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])result=!result
 }
 return result
}
export function touched(triangle,cone){
 if(inside(triangle[0],cone)||inside(cone[0],triangle))return true
 for(let i=0,j=cone.length-1;i<cone.length;j=i++){
  const a=cone[j],b=cone[i]
  for(let k=0;k<3;k++)if(intersects(a,b,triangle[k],triangle[(k+1)%3]))return true
 }
 return false
}
export function open(x,y){
 if(Math.min(x,y,width-x,height-y)<radius)return false
 return !cover.some(([a,b,c,d])=>Math.max(0,a-x,x-c)**2+Math.max(0,b-y,y-d)**2<radius**2)
}
export function start(){
 const guard=patrolAt(0)
 return {time:0,x:13,y:37.34,angle:-pi/2,guard,cone:vision(guard),speed:0,back:false,result:'',elapsed:0,started:false}
}
const tick=1/75
export function advance(s,dt,dx,dy,fast=false){
 const size=Math.hypot(dx,dy)
 if(size>.05)s.started=true
 if(!s.started||s.result)return
 s.elapsed+=Math.min(dt,.12)
 while(s.elapsed>=tick&&!s.result){
  s.elapsed-=tick
  s.time+=tick
  s.guard=patrolAt(s.time)
  s.cone=vision(s.guard)
  const v=Math.min(size,1)*(fast?7.77:4.46)
  s.speed+=Math.max(-35*tick,Math.min(v-s.speed,18*tick))
  if(size>.05){
   const a=Math.atan2(dy,dx)
   if(Math.cos(s.angle-a)<-.4)s.speed=Math.min(s.speed,3.4)
   s.angle=a
  }
  const x=s.x+Math.cos(s.angle)*s.speed*tick,y=s.y+Math.sin(s.angle)*s.speed*tick
  if(open(x,s.y))s.x=x
  if(open(s.x,y))s.y=y
  const [l,t,r,b]=s.back?bins:court
  if(touched(arrow(s),s.cone))s.result='caught'
  else if(s.x>=l&&s.x<=r&&s.y>=t&&s.y<=b){
   if(s.back)s.result='home'
   else s.back=true
  }
 }
}

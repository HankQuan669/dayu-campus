import {bins,binLocal,binYaw,mouth,throwDistance,lidParts} from './binPlan.js'
import {clamp} from './data.js'

export const radius=.063,chargeTime=1.45,attempts=5
export const verdict=hits=>['菜就多练','菜就多练','菜就多练','哎呦不错哦','算你厉害','狗运'][hits]
const g=9.81,drag=.75,dt=1/300
const decay=Math.exp(-drag*dt),travel=(1-decay)/drag
export const powerAt=ms=>clamp(ms/(chargeTime*1000),0,1)

// 握持和离手都以镜头为参照。右手向视线前方送出，视角向哪转，整个投掷平面就跟着转。
export function handPoint(aim,reach=0){
 const {yaw,pitch,power,aspect,eye}=aim
 const offset=(.195+.009*power-.052*reach)*Math.min(1,aspect*1.17)
 const up=-.167-.02*power+reach*(.045+.02*power),forward=.608-.036*power+reach*(.063+.036*power)
 const along=forward*Math.cos(pitch)-up*Math.sin(pitch)
 return {x:offset*Math.cos(yaw)-along*Math.sin(yaw),
  y:eye+forward*Math.sin(pitch)+up*Math.cos(pitch),
  z:throwDistance-offset*Math.sin(yaw)-along*Math.cos(yaw)}
}
export function toss(aim){
 const {power,yaw,pitch}=aim
 const lift=power**3
 const elevation=clamp(pitch+.4+.16*power+.22*lift,-1.48,1.49)
 const v=3.7+4.4*power+2.9*lift,h=v*Math.cos(elevation)
 const start=handPoint(aim,1)
 // 抵消右手与视线的横向间距，在固定的前向距离处交会，不跟踪桶口。
 const side=start.x*Math.cos(yaw)-(start.z-throwDistance)*Math.sin(yaw)
 const angle=yaw+Math.atan2(side,3.5)
 return {...start,vx:-Math.sin(angle)*h,vy:Math.sin(elevation)*v,vz:-Math.cos(angle)*h,
  t:0,remainder:0,hit:false,done:false,entry:false,contact:''}
}
// 恒定重力与线性空气阻力的解析积分。水平速度按指数衰减，上升和下落不对称。
function fly(p){
 p.x+=p.vx*travel;p.z+=p.vz*travel
 p.y+=(p.vy+g/drag)*travel-dt*g/drag
 p.vx*=decay;p.vz*=decay;p.vy=(p.vy+g/drag)*decay-g/drag
 p.t+=dt
}
export function preview(aim){
 const p=toss(aim),dots=[]
 // 只取离手一侧的前 0.21 秒，弧长封顶一米。视角朝下也不画到地里。
 const n=Math.min(63,Math.floor(.99/(dt*Math.hypot(p.vx,p.vy,p.vz))))
 let length=0
 for(let i=1;i<=n;i++){
  const {x,y,z}=p
  fly(p)
  length+=Math.hypot(p.x-x,p.y-y,p.z-z)
  if(length>1||p.y<=radius)break
  if(i===Math.round((dots.length+1)*n/9))dots.push([p.x,p.y,p.z])
 }
 return dots
}

// 以实际校墙和树干的有向包围盒为准。三只桶另用中空结构，不能拿阻挡行人的实心盒判入袋。
export function surroundings(obs){
 const boxes=[]
 for(const o of obs){
  const {x,z}=binLocal(o.x,o.z)
  if(Math.hypot(x,z-throwDistance)>11+Math.hypot(o.w,o.d)||bins.some(b=>Math.hypot(x-b.x,z-b.z)<.002))continue
  const a=Math.atan2(o.s,o.c)-binYaw
  boxes.push({x,z,y:(o.h+o.b)/2,w:o.w,d:o.d,h:(o.h-o.b)/2,c:Math.cos(a),s:Math.sin(a)})
 }
 return boxes
}
export function lidBoxes(angles){
 return bins.map((b,i)=>{
  const c=Math.cos(angles[i]),s=Math.sin(angles[i])
  return {x:b.x,y:b.hingeY,z:b.z+b.hingeZ,c,s,parts:lidParts(b)}
 })
}
function bounce(p,nx,ny,nz,dist,type,cor=.31){
 if(dist>=radius)return
 const depth=radius-dist+.00005
 p.x+=nx*depth;p.y+=ny*depth;p.z+=nz*depth
 const vn=p.vx*nx+p.vy*ny+p.vz*nz
 if(vn>=0)return
 const k=(.74+cor)*vn
 p.vx=.74*p.vx-k*nx;p.vy=.74*p.vy-k*ny;p.vz=.74*p.vz-k*nz
 p.contact=type
}
function boxContact(x,y,z,w,h,d,resolve){
 const u=x-clamp(x,-w,w),v=y-clamp(y,-h,h),t=z-clamp(z,-d,d)
 const l=Math.hypot(u,v,t)
 if(l>0&&l<radius)resolve(u/l,v/l,t/l,l)
}
function solids(p,objects,lids){
 for(const o of objects){
  if(p.y>o.y+o.h+radius||p.y<o.y-o.h-radius)continue
  const x=p.x-o.x,z=p.z-o.z
  boxContact(x*o.c-z*o.s,p.y-o.y,x*o.s+z*o.c,o.w,o.h,o.d,
   (u,v,t,l)=>bounce(p,u*o.c+t*o.s,v,t*o.c-u*o.s,l,'wall'))
 }
 for(const lid of lids){
  if(Math.abs(p.x-lid.x)>.72||Math.abs(p.z-lid.z)>.8)continue
  const {c,s}=lid
  for(const [x,y,z,w,h,d] of lid.parts){
   const v=p.y-lid.y,t=p.z-lid.z
   boxContact(p.x-lid.x-x,v*c+t*s-y,t*c-v*s-z,w/2,h/2,d/2,
    (u,j,k,l)=>bounce(p,u,j*c-k*s,k*c+j*s,l,'lid',.23))
  }
 }
 for(const b of bins){
  if(b.small||Math.abs(p.x-b.x)>1.13||Math.abs(p.z-b.z)>.76)continue
  const x=p.x-b.x,z=p.z-b.z
  boxContact(x,p.y-.568,z,b.w,.388,b.d,(u,v,t,l)=>bounce(p,u,v,t,l,'skip'))
  // 大箱前后两块斜顶，开盖时可以落入箱中，但不计作小桶命中。
  for(const side of [-1,1]){
   const c=Math.cos(b.closed),s=Math.sin(b.closed),h=p.y-1.15,u=z*side-.38
   const along=c*u-s*h
   if(side===1&&Math.abs(x)<.55-radius&&Math.abs(along)<.249-radius)continue
   boxContact(x,h*c+u*s,along,1.01,.018,.326,(a,j,k,l)=>bounce(p,a,j*c-k*s,side*(k*c+j*s),l,'skip'))
  }
  boxContact(x,p.y-1.373,z,1.02,.017,.145,(u,v,t,l)=>bounce(p,u,v,t,l,'skip'))
 }
}
// 圆角矩形的有符号距离与外法线。负值在内，纸团必须连半径一起越过内沿。
function outline(x,z,w,d,r){
 const a=Math.abs(x)-w+r,b=Math.abs(z)-d+r,u=Math.max(a,0),v=Math.max(b,0),l=Math.hypot(u,v)
 return {gap:l+Math.min(0,Math.max(a,b))-r,nx:Math.sign(x)*(l?u/l:+(a>b)),nz:Math.sign(z)*(l?v/l:+(a<=b))}
}
const lip=mouth.y+.01
function basket(p,prevY){
 if(p.y>lip+radius||Math.abs(p.x)>.4||Math.abs(p.z)>.44)return
 const {w,d,r,outerW,outerD}=mouth
 const inner=outline(p.x,p.z,w,d,r)
 if(p.y>=lip-.056){
  const outer=outline(p.x,p.z,outerW,outerD,r),inside=inner.gap<0
  const border=inside?inner:outer,dx=inside?inner.gap:Math.max(0,outer.gap)
  const dy=Math.max(0,p.y-lip),dist=Math.hypot(dx,dy)
  if(dist>1e-8)bounce(p,border.nx*dx/dist,dy/dist,border.nz*dx/dist,dist,'rim',.28)
  if(prevY>=lip&&p.y<lip&&p.vy<0&&outline(p.x,p.z,w,d,r).gap<=-radius+1e-5)p.entry=true
  if(p.y>=lip)p.entry=false
 }
 if(p.y<lip&&p.entry){
  // 穿过口面之后仍受内壁约束。斜入或擦边时不允许纸团从桶背穿出。
  const gap=outline(p.x,p.z,w-.055*(lip-p.y),d-.055*(lip-p.y),r)
  bounce(p,-gap.nx,0,-gap.nz,-gap.gap,'liner',.12)
  if(p.y<=lip-radius&&p.vy<0)p.hit=true
  if(p.hit){
   p.vx*=.96;p.vz*=.96
   if(p.y<=.22){p.y=.22;p.done=true}
  }
 }else if(p.y<lip-.05){
  const h=clamp(p.y/.94,0,1),body=outline(p.x,p.z,.226+.056*h,.252+.073*h,.045)
  bounce(p,body.nx,0,body.nz,body.gap,'side',.23)
 }
}
export function advancePaper(p,seconds,objects,lids){
 p.remainder+=seconds
 // 最快时每步约 3 厘米，小于纸团半径，慢帧也不会跳过桶沿或盖板。
 while(!p.done&&p.remainder+1e-10>=dt){
  p.remainder-=dt
  const prevY=p.y
  fly(p)
  if(!p.hit)solids(p,objects,lids)
  basket(p,prevY)
  if(p.y<=radius||p.t>=3){
   p.y=Math.max(radius,p.y);p.done=true
  }
 }
 return p
}

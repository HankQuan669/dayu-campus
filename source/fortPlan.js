import {brickHouse as b} from './dimensions.js'

// 烽火台东壁。从教学楼一侧向北走，转过平台向西上台顶。
// 台高沿用原模型，级数、转角宽度据校友圈定的草地和白墙间距估算。
const edge=b.width/2,start=8.33,knee=.53,back=-1.81,out=7.88,top=1.9
const center=6.4,turn=(knee+back)/2,deck=7.453,lower=26,upper=12
const rise=deck/(lower+upper),shelf=rise*lower
export const flight={edge,start,knee,back,out,top,center,turn,deck,lower,upper,rise,shelf}
const c=Math.cos(b.angle),s=Math.sin(b.angle)
export const fortPoint=(x,z,y=0)=>[b.x+x*c+z*s,b.z-x*s+z*c,y]
export const fortLocal=(x,z)=>[(x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c]
export function nearFort(w,x,z){
 return w?.fort&&Math.abs(x-b.x)<13&&Math.abs(z-b.z)<22
}

// 草地与台顶的投影重叠。普通地图落点始终停在地面，只允许沿着两段砖梯连续走上去。
export function fortSurface(w,x,z,r=0){
 if(!nearFort(w,x,z))return null
 const [u,v]=fortLocal(x,z)
 if(u<top-1.18||u>out-.26-r||v<back+r||v>start+.43)return null
 if(v>knee){
  if(u<edge+r)return null
  return shelf*Math.max(0,start-v)/(start-knee)
 }
 if(u>=edge&&Math.hypot(u-edge,knee-v)>=r)return shelf
 if(v>knee-r)return null
 return shelf+(deck-shelf)*Math.min(1,(edge-u)/(edge-top))
}
export function atSummit(w,p){
 return p?.level>=deck-.0001&&fortSurface(w,p.x,p.z)===deck
}
// 一次登顶只掷一次。回到下一阶再登顶才重新计算，避免在台沿轻微移动时反复触发。
export class FortVisit{
 constructor(random=Math.random){this.random=random;this.rolled=false}
 arrive(w,p){
  if(!atSummit(w,p)){
   if(this.rolled&&(!p||p.level<=deck-rise+.0001||fortSurface(w,p.x,p.z)==null))this.rolled=false
   return false
  }
  if(this.rolled)return false
  this.rolled=true
  return this.random()<.6666
 }
}
export function atStairFoot(w,x,z){
 if(!nearFort(w,x,z))return false
 const [u,v]=fortLocal(x,z)
 return u>=edge-.5&&u<out+.92&&v>=start-.08&&v<start+5.3
}
export const stairBase=fortPoint(center,start+.86),summit=fortPoint(top-.46,turn,deck)
// 把踏步、转台、台顶分段。寻路只在各自的平面上连线，避免抄近路切进灰砖台身。
const joints=[fortPoint(center,start),fortPoint(center,knee,shelf),fortPoint(center,turn,shelf),
 fortPoint(edge,turn,shelf),fortPoint(top,turn,deck)]
function section(w,[x,z,h]){
 const y=fortSurface(w,x,z)
 if(y==null||Math.abs(h-y)>.13)return -1
 const [u,v]=fortLocal(x,z)
 return v>start?0:v>knee?1:u>edge?(v>turn?2:3):u>top?4:5
}
function steps(p,i,q,j){
 if(i>j)return steps(q,j,p,i).reverse()
 return [p,...joints.slice(i,j),q]
}
export function alongFort(w,a,d,ground){
 const i=section(w,a),j=section(w,d)
 if(i<0&&j<0)return ground(w,a,d)
 if(i>=0&&j>=0)return steps(a,i,d,j)
 const path=ground(w,i<0?a:stairBase,j<0?d:stairBase)
 if(!path)return null
 return i<0?[...path.slice(0,-1),...steps(stairBase,0,d,j)]:[...steps(a,i,stairBase,0),...path.slice(1)]
}
// 仰视也能点选上方台阶。只有在台阶入口和梯道上才接收，背面的墙体不透点击。
export function stairRay(w,o,dir,r){
 if(!(atStairFoot(w,o.x,o.z)||fortSurface(w,o.x,o.z)!=null))return null
 for(let t=.15;t<=18;t+=.05){
  const x=o.x+dir.x*t,z=o.z+dir.z*t,y=o.y+dir.y*t
  const h=fortSurface(w,x,z,r)
  if(h!=null&&h>0&&y<=h+.12&&y>h-.075)return [x,z,h]
  if(y<-.06)break
 }
 return null
}

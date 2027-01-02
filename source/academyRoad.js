import {crossZ,crossWidth,yardRoads,roadAxes,yardXY} from './fitnessPlan.js'
import {hillScale} from './dimensions.js'
/* 两条路共用中心线里程。圆弧与直线相切，横断面左右共用一个标高。 */
function alignment(x,z){
 const points=[]
 function add(x,z,angle){
  const p=points.at(-1)
  points.push({x,z,nx:Math.cos(angle),nz:Math.sin(angle),s:p?p.s+Math.hypot(x-p.x,z-p.z):0})
 }
 add(x,z,0)
 function bend(cx,cz,r,start){
  for(let i=start?0:1;i<=20;i++){
   const a=(start+i/20)*Math.PI/2
   add(cx-r*Math.cos(a),cz-r*Math.sin(a),a)
  }
 }
 return {points,add,bend}
}
const low=alignment(-132,crossZ)
low.add(-132,-232,0)
low.bend(-82,-232,50,0)
low.add(-47,-282,Math.PI/2)
const high=alignment(-97,crossZ)
for(let d=144;d<=224;d+=4)high.add(-97,-d,0)
high.add(-97,-225,0)
high.bend(-69,-225,28,0)
high.bend(-38,-225,28,1)
high.bend(-30,-213.75,20,2)
// 出弯后向西接平台，沿用弯末法线，左右路缘保持平行于前进方向。
for(let x=-31;x>=-36;x--)high.add(x,-193.75,3*Math.PI/2)
export const courtRoad=low.points,academyRoad=high.points
const length=academyRoad.at(-1).s
for(const p of courtRoad){p.h=0;p.half=3.6}
// 接书院侧梯上平台，入口和平台前后缓坡过渡。
for(const p of academyRoad){
 // 最后 14 米平滑收窄至平台净宽。
 const u=Math.min(1,(length-p.s)/14)
 p.half=1.7+1.9*u*u*(3-2*u)
 const t=(p.s+10*Math.min(1,p.s/16))/(length+10)
 // 提高中段路面，内坡放缓、外坡变陡，两端标高和切线保持不变。
 // 接入正面阶席的最后 24 米沿用原断面。
 const lift=Math.min(1,Math.max(0,(length-p.s-24)/28))
 p.h=6.942*hillScale*t*t*(3-2*t)+1.65*Math.sin(Math.PI*t)**2*lift
}
const sections=[courtRoad,academyRoad].map(path=>path.slice(1).map((b,i)=>{
 const a=path[i],dx=b.x-a.x,dz=b.z-a.z
 return {a,dx,dz,dh:b.h-a.h,inv:1/(dx*dx+dz*dz)}
}))
export function roadSection(x,z,index){
 let best=Infinity,h=0
 for(const {a,dx,dz,dh,inv} of sections[index]){
  const u=x-a.x,v=z-a.z,t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv))
  const d=(u-t*dx)**2+(v-t*dz)**2
  if(d<best){best=d;h=a.h+t*dh}
 }
 return {distance:Math.sqrt(best),h}
}

// 东园挡墙与坡顶共用书院局部坐标。下面的断面以向北为正深度。
export const gardenRim=[[23.5,-21],[26,-17],[28,-12],[31,-7],[32.5,-1],[33,5],[32.5,10],[31,14],[28,18],[23.5,21]]
const topEdge=[[-76.5,203],[-76.5,245],...gardenRim.map(([x,z])=>[x-53,224-z])]
const westToe=courtRoad.map(p=>[p.x+p.half*p.nx,-p.z-p.half*p.nz])
// 坡脚沿球场路、宿舍横路、健身场西侧和教学区纵路的内缘连续展开。
const lowerRoad=[yardXY(-102,-43),[-38,-280],...yardRoads.west.slice(0,2),...yardRoads.teaching.slice().reverse()]
const axes=roadAxes(lowerRoad)
const curb=[...westToe,...lowerRoad.map(([x,z],i)=>[x+2.8*axes[i][0],-z-2.8*axes[i][1]])]
const end=-crossZ+crossWidth/2
curb[0][1]=end
const last=curb.at(-1),prev=curb.at(-2)
last[0]+=(prev[0]-last[0])*(end-last[1])/(prev[1]-last[1])
last[1]=end
const normals=roadAxes(curb)
export const walkWidth=5,walkRise=.2
export const walkEdge=offset=>curb.map(([x,d],i)=>[x-offset*normals[i][0],-(d-offset*normals[i][1])])
const toeLine=walkEdge(walkWidth).map(([x,z])=>[x,-z])
export const walkOutline=[...walkEdge(0),...walkEdge(walkWidth).reverse()]
export const westFoot=toeLine[0][0]

// 从弯心沿半径求与院墙、路缘或坡脚折线的交点。
function intercept(cx,cd,u,v,points){
 for(let i=1;i<points.length;i++){
  const [x,d]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-d
  const det=u*dy-v*dx
  if(Math.abs(det)<1e-10)continue
  const t=((x-cx)*v-(d-cd)*u)/det
  if(t< -1e-8||t>1+1e-8)continue
  const r=((x-cx)*dy-(d-cd)*dx)/det
  if(r>=0)return r
 }
 return Infinity
}
function profile(r,top,inner,outer,toe,h,crest){
 if(r<inner)return h+(crest-h)*Math.min(1,(inner-r)/(inner-top))
 if(r>outer)return h*Math.max(0,(toe-r)/(toe-outer))
 return h
}
// 北墙处保留路肩，草坡在墙脚收口。西端切齐墙面，东端逐渐接回转弯段。
export function wallFoot(x,d,h){
 if(d<245||d>249.4||x<=-84||x>=-29.5)return h
 const t=Math.min(1,(-29.5-x)/3)
 const road=roadSection(x,-d,1)
 return h-t*Math.max(0,h-road.h-Math.max(0,road.distance-3.6)*.28)
}
export function academyBank(x,d,crest){
 if(d<=225){
  if(x<=-38)return crest
  const top=intercept(-38,d,1,0,topEdge)
  if(x+38<=top)return crest
  // 东侧直路及接入正面平台的短弯。
  const offset=Math.max(0,213.75-d)
  const inner=Math.sqrt(16.4**2-offset**2)-30,outer=Math.sqrt(23.6**2-offset**2)-30
  const edge=Math.max(inner,Math.min(outer,x))
  return profile(x,top-38,inner,outer,intercept(0,d,1,0,toeLine),roadSection(edge,-d,1).h,crest)
 }
 if(x>=-69&&x<=-38)return profile(d,245,249.4,256.6,intercept(x,225,0,1,toeLine)+225,roadSection(x,-253,1).h,crest)
 const west=x< -69,cx=west?-69:-38
 const r=Math.hypot(x-cx,d-225),u=(x-cx)/r,v=(d-225)/r
 const top=intercept(cx,225,u,v,topEdge)
 if(r<=top)return crest
 const toe=intercept(cx,225,u,v,toeLine)
 // 每个直角弯由 20 段弦拼成，按弦求实际路缘，路内保留道路纵坡。
 const step=Math.PI/40,offset=Math.atan2(v,Math.abs(u))%step-step/2
 const scale=Math.cos(step/2)/Math.cos(offset)
 const inner=24.4*scale,outer=31.6*scale
 const edge=28*scale
 const h=roadSection(cx+edge*u,-225-edge*v,1).h
 return profile(r,top,inner,outer,toe,h,crest)
}

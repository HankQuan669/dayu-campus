import {at,face,ell} from './world.js'
import {TAU,rng} from './data.js'

// 在萤竹楼与梅国楼相接处向东南看。距离与高度按四楼所见的山脊和塔影比例拟合。
export const kuixing={x:592,z:280,foot:91,spire:55.9}
const dark='#55312d',tile='#424747',plaster='#e3d7b9'
function slope(){
 const random=rng(2708),n=44
 let prev
 for(const [d,h] of [[0,-.02],[17,-.02],[33,-3.8],[66,-13.2],[118,-35],[170,-62],[234,-108]]){
  const row=[]
  for(let j=0;j<n;j++){
   const a=j*TAU/n,r=d*(1+.10*Math.sin(3*a)+.031*Math.cos(7*a))
   const y=h+(d>20?(Math.sin(a*5)*4.1+Math.cos(a*9)*1.8+random()*3)*Math.min(d/90,1):0)
   const x=r*Math.cos(a),z=r*Math.sin(a)
   row.push([x*.86-z*.77,y,x*.37+z*1.05])
   if(d>=33&&d<=118&&j%2===0)ell(row[j][0],y-2,row[j][2],5+random()*6,3.7+random()*2.4,6.9,'#41614c','canopy','grove')
  }
  if(prev)for(let j=0;j<n;j++){
   let k=(j+1)%n,col=['#445f53','#436459','#486356','#405e50'][Math.floor(random()*4)]
   if(d>17)face([prev[j],prev[k],row[k]],col,'grass')
   face([prev[j],row[k],row[j]],col,'grass')
  }
  prev=row
 }
}
// 每一面檐口取五个点，转角翘起，四层折线从檐口收进上层塔身。
const edge=(j,t,r,y,h=0)=>{
 const a=TAU*j/8,b=a+TAU/8
 return [r*((1-t)*Math.cos(a)+t*Math.cos(b)),y+h*(2*t-1)**4,r*((1-t)*Math.sin(a)+t*Math.sin(b))]
}
function band(base,top,color,material='flat',segments=1){
 for(let j=0;j<8;j++)for(let k=0;k<segments;k++){
  const l=k/segments,r=(k+1)/segments
  face([edge(j,l,...base),edge(j,l,...top),edge(j,r,...top),edge(j,r,...base)],color,material)
 }
}
function roof(y,r,inner,s){
 const rim=[r,y,.78*s],mid=[r*.83,y+.22*s,.35*s],high=[inner,y+1.54*s,.09*s]
 band([inner,y-.53*s],[r,y-.54*s,.78*s],dark,'flat',4)
 band([r,y-.54*s,.78*s],rim,'#aa5839','towerGold',4)
 band(rim,mid,'#4c4642','flat',4)
 band(mid,high,tile,'flat',4)
 band(high,[inner*.88,y+1.66*s],'#95704e','flat',4)
}
function body(y,r,h,base=false){
 band([r,y],[r*.98,y+h],base?dark:plaster,base?'flat':'towerWall')
 for(let j=0;j<8;j++){
  const e=(t,v)=>edge(j,t,r*1.012,y+v)
  face([e(.374,.32),e(.374,h*.67),e(.5,h*.82),e(.626,h*.67),e(.626,.32)],'#291e20')
  for(const t of [.03,.88])face([e(t,0),e(t,h),e(t+.09,h),e(t+.09,0)],'#963d2a')
 }
}
export function distantPagoda(){
 const {x,z,foot,spire}=kuixing
 at(x,z,.11,()=>{
  slope()
  band([15,0],[14.2,1.16],'#b8b5a9','towerStone')
  band([14.2,1.16],[10,1.48],'#918273')
  body(1.46,9.23,3.85,true)
  roof(5.36,13.92,6.71,1.59)
  let y=7.85
  for(let i=0;i<8;i++){
   const r=6.3-i*.403,h=5.89-i*.224
   band([r*1.103,y],[r*1.087,y+.78],'#e4e2cf','towerStone')
   band([r*1.087,y+.78],[r,y+.84],dark)
   body(y+.83,r,h-2)
   roof(y+h-1.51,r+1.73,i===7?.59:r-.17,1.03-i*.022)
   y+=h
  }
  band([.77,y-.69],[.4,spire-.86],'#b58543','towerGold')
  band([.45,spire-.86],[.035,spire],'#a0703d','towerGold')
  for(let i=0;i<6;i++)band([.96-i*.077,y+i*.72],[.67-i*.056,y+i*.72+.32],'#c68b48','towerGold')
 },foot)
}

import {W,face,polyMark,beam,item,loc} from './world.js'
import {walkEdge,walkWidth,walkRise,courtRoad} from './academyRoad.js'
import {academyStairs} from './newPlan.js'
import {ground,rng} from './data.js'

const outer=walkEdge(0),inner=walkEdge(walkWidth)
const mouths=academyStairs.map(p=>p.runs.at(-1))
function nearSteps([x,z]){
 return mouths.some(r=>{
  const s=Math.max(0,Math.min(r.exit,(x-r.x)*r.dx+(z-r.z)*r.dz))
  return distance([x,z],r.point(s))<2.15
 })
}
const lerp=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const tones=['#ce1833','#ffcf36','#fff9eb']

// 沿折线累计里程，跨过接缝仍保持株距，梯口留出栏杆和转身空间。
export function rosePlants(){
 const rand=rng(15235),plants=[]
 const line=walkEdge(walkWidth+.54)
 let next=.4
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],length=distance(a,b)
  for(;next<length;next+=.8){
   const p=lerp(a,b,next/length)
   if(nearSteps(p))continue
   plants.push({x:p[0],z:p[1],height:.5+rand()*.5,color:tones[Math.floor(rand()*3)]})
  }
  next-=length
 }
 return plants
}
export function roseWalk(){
 W.part='道源书院 · 水泥步道'
 // 球场路和生活区道路的铺面厚度分别为 10.8、11.1 厘米。
 const at=(p,y=walkRise+(p[0]<=courtRoad.at(-1).x?.108:.111))=>[p[0],y,p[1]]
 for(let i=1;i<outer.length;i++){
  const a=outer[i-1],b=outer[i],c=inner[i],d=inner[i-1]
  face([a,b,c,d].map(p=>at(p)),'#c9c6ba','ground')
  for(const [u,v] of [[a,b],[c,d],...(i===1?[[d,a]]:[]),...(i===outer.length-1?[[b,c]]:[])]){
   face([at(u,-.06),at(v,-.06),at(v),at(u)],'#aba99f','stone')
  }
  polyMark([a,b,c,d],'#dedacc',2)
  const n=Math.ceil(distance(a,b)/3)
  for(let j=0;j<n;j++)beam(at(lerp(a,b,j/n)),at(lerp(d,c,j/n)),.012,'#96978e','stone',4)
 }
 W.part='道源书院 · 三色月季'
 const rand=rng(69201)
 for(const {x,z,height:h,color} of rosePlants()){
  const y=ground(x,z,'new')-.05,a=rand()*Math.PI*2
  const leaf=['#386539','#52763b','#325e38','#617c39'][Math.floor(rand()*4)]
  beam([x,y-.06,z],[x,y+h-.07,z],.012,'#426336','bark',4)
  const spread=.78+.65*rand(),buds=2+Math.floor(rand()*4)
  item('roseLeaves','petal',leaf,loc(x,y,z),[spread,h,spread*.9],a)
  // 从主枝不同高度分叉，侧枝各有独立的叶簇。
  for(let k=0;k<buds;k++){
   const angle=a+k*2.4+rand()*.45,u=Math.cos(angle),v=Math.sin(angle),r=k?spread*(.1+.11*rand()):0
   const X=x+r*u,Z=z+r*v,size=.052+.047*rand(),Y=y+h-size-(k?h*(.08+.26*rand()):0)
   if(k){
    const low=y+h*(.18+rand()*.18),q=.4+rand()*.34
    const bx=x+u*r*q,bz=z+v*r*q,by=low+(Y-low)*.44
    beam([x,low,z],[bx,by,bz],.011,'#497036','bark',4)
    beam([bx,by,bz],[X,Y,Z],.008,'#497036','bark',4)
    item('roseLeaves','petal',leaf,loc(bx,by-.05,bz),[spread*.5,Y-by,.48+rand()*.25],angle)
   }
   for(const s of [-1,1])item('glossLeaf','petal',leaf,loc(X,Y-.083,Z),[.123,.11,.075],angle+s*.81)
   const tilt=.12+rand()*.65
   item('gardenRose','petal',color,loc(X,Y,Z),[size,size,size],0,[u*tilt,Math.sqrt(1-tilt*tilt),v*tilt])
  }
 }
}

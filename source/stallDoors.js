import * as T from 'three'
import {doorParts} from './washroom.js'

// 一批实例绘制所有隔间。通常朝里开，有椅背的两扇向过道开。
export function stallDoors(doors,group,material,geometry){
 if(!doors?.length)return null
 const list=doors.map(d=>({...d,source:d,parts:doorParts(d.s),angle:0}))
 const mesh=new T.InstancedMesh(geometry,material,list.length*list[0].parts.length)
 mesh.name='萤竹楼 · 隔间门'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const m=new T.Object3D(),color=new T.Color()
 for(const [i,o] of list.entries()){
  o.base=i*o.parts.length
  o.parts.forEach((p,j)=>mesh.setColorAt(o.base+j,color.set(p[6])))
  place(o)
 }
 mesh.computeBoundingSphere()
 mesh.boundingSphere.radius+=1
 group.add(mesh)
 function place(o){
  o.source.closed=Math.abs(o.angle)<.025
  let c=Math.cos(o.angle),s=Math.sin(o.angle)
  m.rotation.y=o.angle
  o.parts.forEach(([u,t,d,w,h,l],j)=>{
   m.position.set(o.x+c*u-s*d,o.y+t,o.z-u*s-c*d)
   m.scale.set(w,h,l)
   m.updateMatrix()
   mesh.setMatrixAt(o.base+j,m.matrix)
  })
 }
 let prev=0
 return (p,t,fast)=>{
  let dt=Math.max(.011,Math.min(.1,t-prev)),changed=false
  prev=t
  let moving=false
  for(let o of list){
   let dx=(p.x-o.x)*o.s,dz=Math.abs(p.z-o.z+.4)
   // 先让开入口，再回弹。相邻排与楼上楼下的门互不影响。
   const near=p.seat?.stall!==o.source&&Math.abs(p.y-o.y-1.68)<1.17&&dx>-.951&&dx<.406&&dz<.94
   const goal=near?(o.study?o.s:-o.s)*Math.PI/2:0
   if(o.angle===goal)continue
   o.angle=fast||Math.abs(goal-o.angle)<.008?goal:o.angle+(goal-o.angle)*(1-Math.exp(-dt*(near?21:11)))
   place(o);changed=true
   moving||=o.angle!==goal
  }
  if(changed)mesh.instanceMatrix.needsUpdate=true
  return moving
 }
}

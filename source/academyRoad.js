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
const low=alignment(-132,-132)
low.add(-132,-246,0)
low.bend(-109,-246,23,0)
low.add(-47,-269,Math.PI/2)
const high=alignment(-102,-132)
for(let d=136;d<=220;d+=4)high.add(-102,-d,0)
high.bend(-69,-220,33,0)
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
 const t=p.s/length
 p.h=6.942*t*t*(3-2*t)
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

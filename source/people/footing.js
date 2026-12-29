// 路面和球场有独立的铺装厚度。只修正角色的显示位置，不改变行走、楼层或起跳高度。
const surfaces=['asphalt','ground','paving','sport','floor','terrazzo','grass','stone']
export function shoeFloor(w){
 // 移出附近 6 米才重选一次候选面，步行时不必逐帧对整座校园做射线检测。
 let cx=Infinity,cz=Infinity
 const pads=[],triangles=[]
 function nearby(x,z){
  cx=x;cz=z;pads.length=triangles.length=0
  for(const mat of surfaces){
   for(const [[u,y,v],[a,h,b],,angle] of w.batches['box:'+mat]||[]){
    if(h>.55||Math.min(a,b)<.26)continue
    const limit=6+(a+b)*.5
    if(Math.abs(u-x)>limit||Math.abs(v-z)>limit)continue
    pads.push({x:u,z:v,y:y+h*.5,a:a*.5,b:b*.5,c:Math.cos(angle),s:Math.sin(angle)})
   }
   const mesh=w.faces[mat]
   if(!mesh)continue
   const {p,i}=mesh
   for(let j=0;j<i.length;j+=3){
    const a=3*i[j],b=3*i[j+1],c=3*i[j+2]
    if(Math.max(p[a],p[b],p[c])<x-6||Math.min(p[a],p[b],p[c])>x+6||
       Math.max(p[a+2],p[b+2],p[c+2])<z-6||Math.min(p[a+2],p[b+2],p[c+2])>z+6)continue
    const u=p[b]-p[a],v=p[b+2]-p[a+2],r=p[c]-p[a],s=p[c+2]-p[a+2],det=u*s-v*r
    if(Math.abs(det)<1e-7)continue
    triangles.push({x:p[a],z:p[a+2],y:p[a+1],dy:p[b+1]-p[a+1],ey:p[c+1]-p[a+1],u,v,r,s,det})
   }
  }
 }
 return (x,z,level)=>{
  if(Math.abs(x-cx)>6||Math.abs(z-cz)>6)nearby(x,z)
  let top=-Infinity
  for(const p of pads){
   if(p.y<=top||p.y<level-.10||p.y>level+.21)continue
   const u=x-p.x,v=z-p.z
   if(Math.abs(u*p.c-v*p.s)<=p.a&&Math.abs(u*p.s+v*p.c)<=p.b)top=p.y
  }
  for(const t of triangles){
   const dx=x-t.x,dz=z-t.z
   const a=(dx*t.s-dz*t.r)/t.det,b=(dz*t.u-dx*t.v)/t.det
   if(a<-.00001||b<-.00001||a+b>1.00001)continue
   const y=t.y+a*t.dy+b*t.ey
   if(y>top&&y>=level-.10&&y<=level+.21)top=y
  }
  return top===-Infinity?level:top
 }
}

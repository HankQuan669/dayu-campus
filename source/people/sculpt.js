import * as T from 'three'
import {loft,consolidate} from './figure.js'

export function sculpt(){
 const root=new T.Group(),joints=[root],inks=new Map()
 function joint(parent,x=0,y=0,z=0){
  const a=new T.Group()
  a.position.set(x,y,z);parent.add(a);joints.push(a)
  return a
 }
 function mesh(parent,g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(!inks.has(color))inks.set(color,new T.MeshStandardMaterial({color,roughness:.81}))
  const a=new T.Mesh(g,inks.get(color))
  a.position.set(x,y,z);a.rotation.set(rx,ry,rz);parent.add(a)
  return a
 }
 const ball=(p,c,x,y,z,w,h,d,rx,ry,rz,n=20)=>mesh(p,new T.SphereGeometry(1,n,Math.ceil(n*.72)).scale(w,h,d),c,x,y,z,rx,ry,rz)
 const shape=(p,c,rows,n=36)=>mesh(p,loft(rows,n),c)
 function curve(p,c,r,pts,n=16){
  const line=new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)))
  return mesh(p,new T.TubeGeometry(line,n,r,8),c)
 }
 // 锥形曲线沿切线的法向截面成形，发梢和袖口可以单独收细。
 function sweep(p,c,pts,radii,n=24,m=16){
  const path=new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)))
  const {normals,binormals}=path.computeFrenetFrames(n,false)
  const data=[],indices=[]
  for(let i=0;i<=n;i++){
   const u=i/n,v=u*(radii.length-1),j=Math.min(radii.length-2,Math.floor(v))
   const r=T.MathUtils.lerp(radii[j],radii[j+1],v-j),a=path.getPointAt(u)
   for(let k=0;k<m;k++){
    const phi=k*2*Math.PI/m
    const q=a.clone().addScaledVector(normals[i],r*Math.cos(phi)).addScaledVector(binormals[i],r*Math.sin(phi))
    data.push(q.x,q.y,q.z)
    if(i<n){
     const b=i*m+k,t=i*m+(k+1)%m
     indices.push(b,t,b+m,t,t+m,b+m)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex(indices);g.computeVertexNormals()
  return mesh(p,g,c)
 }
 function finish(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
  for(const p of joints)consolidate(p,mat)
  const used=new Set()
  root.traverse(o=>{if(o.material)used.add(o.material)})
  for(const m of inks.values())if(!used.has(m))m.dispose()
 }
 return {root,joint,mesh,shape,ball,curve,sweep,finish}
}

export function contact(parent,x,y,z,w,d,alpha){
 const cv=document.createElement('canvas');cv.width=cv.height=96
 const g=cv.getContext('2d'),gradient=g.createRadialGradient(48,48,0,48,48,48)
 gradient.addColorStop(0,'rgba(32,16,18,.89)');gradient.addColorStop(.49,'rgba(26,15,17,.56)');gradient.addColorStop(1,'rgba(29,21,18,0)')
 g.fillStyle=gradient;g.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 mat.userData.free=true
 const plane=new T.Mesh(new T.PlaneGeometry(w,d),mat)
 plane.rotation.x=-Math.PI/2;plane.position.set(x,y,z);parent.add(plane)
}

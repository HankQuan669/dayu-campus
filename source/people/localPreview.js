// 只给办卡的单个人物使用。浏览器没有可用的 WebGL 上下文时，
// 复用人物的关节、顶点颜色与相机，按深度写入小幅证件照。
import {Matrix3, Matrix4, Vector3} from 'three'

export function localPreview(canvas){
 const w=canvas.width,h=canvas.height
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
 const pixels=image.data,depth=new Float32Array(w*h)
 const vp=new Matrix4(),mvp=new Matrix4(),normal=new Matrix3()
 const light=new Vector3(-2,3,4).normalize(),a=new Vector3(),b=new Vector3()
 const srgb=Float32Array.from({length:1025},(_,k)=>{
  const x=k/1024
  return 255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)
 })
 let v=new Float32Array(0)
 const shade=x=>srgb[Math.min(1024,Math.max(0,Math.round(x*1024)))]
 function draw(mesh){
  if(!mesh.isMesh)return
  const {position:p,normal:n,color:c}=mesh.geometry.attributes
  const color=mesh.material.color
  mvp.multiplyMatrices(vp,mesh.matrixWorld)
  normal.getNormalMatrix(mesh.matrixWorld)
  if(p.count*6>v.length)v=new Float32Array(p.count*6)
  for(let i=0,j=0;i<p.count;i++,j+=6){
   a.fromBufferAttribute(p,i).applyMatrix4(mvp)
   b.fromBufferAttribute(n,i).applyNormalMatrix(normal)
   v[j]=(a.x+1)*w*.5;v[j+1]=(1-a.y)*h*.5;v[j+2]=a.z
   const k=.58+.105*b.y+.685*Math.max(0,b.dot(light))+.19*Math.max(0,.57*b.x+.35*b.y-.75*b.z)
   v[j+3]=shade(k*(c?c.getX(i):color.r))
   v[j+4]=shade(k*(c?c.getY(i):color.g))
   v[j+5]=shade(k*(c?c.getZ(i):color.b))
  }
  const ix=mesh.geometry.index?.array,count=ix?.length||p.count
  for(let t=0;t<count;t+=3){
   const i=(ix?ix[t]:t)*6,j=(ix?ix[t+1]:t+1)*6,k=(ix?ix[t+2]:t+2)*6
   const x=v[i],y=v[i+1],x1=v[j],y1=v[j+1],x2=v[k],y2=v[k+1]
   const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,area=ux*vy-uy*vx
   if(area>=-1e-7)continue
   const l=Math.max(0,Math.ceil(Math.min(x,x1,x2)-.5)),r=Math.min(w-1,Math.max(x,x1,x2)-.5)
   const top=Math.max(0,Math.ceil(Math.min(y,y1,y2)-.5)),bot=Math.min(h-1,Math.max(y,y1,y2)-.5)
   if(l>r||top>bot)continue
   const stepB=vy/area,stepC=-uy/area
   for(let py=top;py<=bot;py++){
    let B=((l+.5-x)*vy-(py+.5-y)*vx)/area,C=((py+.5-y)*ux-(l+.5-x)*uy)/area
    for(let px=l,id=py*w+l;px<=r;px++,id++,B+=stepB,C+=stepC){
     const A=1-B-C
     if(A<0||B<0||C<0)continue
     const z=A*v[i+2]+B*v[j+2]+C*v[k+2]
     if(z>=depth[id])continue
     depth[id]=z
     for(let q=0;q<3;q++)pixels[id*4+q]=A*v[i+3+q]+B*v[j+3+q]+C*v[k+3+q]
     pixels[id*4+3]=255
    }
   }
  }
 }
 return {render(scene,cam){
  cam.updateMatrixWorld();scene.updateMatrixWorld()
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  depth.fill(Infinity);pixels.fill(0)
  scene.traverseVisible(draw)
  ctx.putImageData(image,0,0)
 }}
}

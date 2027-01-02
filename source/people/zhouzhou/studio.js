import * as T from 'three'
import {zhouzhouNPC} from './index.js'

// 与角色一起摆放的软接触影仅用于独立查看，不会写进模型。
function shadow(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),alpha=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [k,a] of [[0,.85],[.24,.69],[.55,.35],[.85,.055],[1,0]])alpha.addColorStop(k,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=alpha;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(canvas),group=new T.Group()
 const plane=new T.PlaneGeometry(1,1)
 function layer(opacity,w,d,x,z){
  const mat=new T.MeshBasicMaterial({color:0x25463c,transparent:true,map:tex,opacity,depthWrite:false})
  const o=new T.Mesh(plane,mat)
  o.rotation.x=-Math.PI/2
  o.scale.set(w,d,1);o.position.set(x,0,z)
  group.add(o)
  return o
 }
 layer(.14,1.1,.71,.048,-.059)
 layer(.22,.77,.49,0,.035)
 const feet=[-1,1].map(s=>layer(.67,.197,.4,s*.091,.057))
 return {group,feet}
}

export function studio(canvas,hi=false){
 const actor=zhouzhouNPC.make(),scene=new T.Scene()
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:hi})
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
 const ground=shadow(),orbit=new T.Group()
 orbit.add(actor.root,ground.group);scene.add(orbit)
 const ankles=['Ankle_R','Ankle_L'].map(k=>actor.root.getObjectByName(k))
 function spot(hex,intensity,x,y,z){
  const lamp=new T.DirectionalLight(hex,intensity)
  lamp.position.set(x,y,z)
  scene.add(lamp);return lamp
 }
 const key=spot(0xffefdc,2.26,-3.4,4.5,4.6)
 spot(0xe7f4ff,.66,4,.6,3.1)
 spot(0xdaf6ff,2.26,3,2.6,-4.5)
 scene.add(new T.HemisphereLight(0xfffafa,0xe0ecf5,1.32))
 // 柔光照到眼镜、下颌和衣领，在近景中保留层次。
 if(hi||matchMedia('(min-width:760px)').matches){
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  key.shadow.mapSize.setScalar(hi?2048:1024)
  Object.assign(key.shadow.camera,{top:1.12,bottom:-1.12,left:-.93,right:.93,near:3,far:10})
  key.shadow.normalBias=.0017;key.shadow.bias=-.00033;key.shadow.radius=2.1;key.shadow.intensity=.66
  key.target.position.set(0,.9,0);scene.add(key.target)
  actor.root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 }
 let aspect=1
 const foot=new T.Vector3()
 function size(w,h,ratio){
  aspect=w/h
  renderer.setPixelRatio(ratio)
  renderer.setSize(w,h,false)
 }
 function show(angle,height,center,elevation=.075){
  const half=height/2
  camera.left=-half*aspect;camera.right=half*aspect
  camera.top=half;camera.bottom=-half
  camera.position.set(0,center+5*Math.sin(elevation),5*Math.cos(elevation))
  camera.lookAt(0,center,0)
  camera.updateProjectionMatrix()
  orbit.rotation.y=angle
  for(let i=0;i<2;i++){
   const a=ankles[i]
   foot.set(0,-.078,.057)
   orbit.worldToLocal(a.localToWorld(foot))
   const contact=ground.feet[i]
   contact.position.set(foot.x,0,foot.z)
   contact.material.opacity=.65*Math.max(0,1-4*foot.y)
  }
  renderer.render(scene,camera)
 }
 return {actor,size,show}
}

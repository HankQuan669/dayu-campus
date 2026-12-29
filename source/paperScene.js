import * as T from 'three'
import {bins,binWorld,binYaw,lidParts} from './binPlan.js'
import {handPoint,preview,radius,surroundings} from './paperFlight.js'
import {clamp,mix,smooth,rng} from './data.js'

// 一个桶盖合成一个网格，绕背面的真实转轴转动。
function makeLid(b){
 const unit=new T.BoxGeometry().toNonIndexed(),pos=unit.getAttribute('position')
 const points=[],colors=[]
 for(const [x,y,z,w,h,d,col] of lidParts(b)){
  const paint=new T.Color(col)
  for(let i=0;i<pos.count;i++){
   points.push(x+w*pos.getX(i),y+h*pos.getY(i),z+d*pos.getZ(i))
   colors.push(paint.r,paint.g,paint.b)
  }
 }
 unit.dispose()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const lid=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 lid.position.set(b.x,b.hingeY,b.z+b.hingeZ)
 lid.rotation.x=b.closed
 return {lid,raised:false,progress:0}
}

// 一张有横线的旧草稿纸。折痕两侧共用顶点位置，法线逐面分开，揉皱后仍能看出纸纹。
function scrap(){
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=384
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fffdf4';ctx.fillRect(0,0,768,384)
 const random=rng(2027)
 for(let y=12;y<384;y+=26){
  ctx.fillStyle='#a9c5d8';ctx.fillRect(0,y,768,1.6)
  for(let j=0;j<4;j++){
   const x=random()*710
   ctx.strokeStyle='#65738298';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y-3)
   for(let i=0;i<15;i++)ctx.lineTo(x+4*i,y-3-random()*11)
   ctx.stroke()
  }
 }
 ctx.fillStyle='#d4a396';ctx.fillRect(148,0,1.8,384)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const g=new T.IcosahedronGeometry(1,4),pos=g.getAttribute('position'),colors=[]
 const folds=new Map()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const key=[x,y,z].map(a=>Math.round(10000*a)).join(',')
  if(!folds.has(key))folds.set(key,random())
  const n=folds.get(key),r=radius*(.72+.32*n)
  pos.setXYZ(i,x*r*1.06,y*r,z*r)
  const tone=.57+.43*n
  colors.push(tone,tone,tone)
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=new T.MeshLambertMaterial({vertexColors:true,map,emissive:0x31302e,side:T.DoubleSide})
 mat.userData.free=true
 const mesh=new T.Mesh(g,mat)
 mesh.name='废纸团'
 return mesh
}

// 手心在纸团下方，四指从外侧收拢，拇指留在视线这一侧。
function rightHand(){
 const hand=new T.Group(),sphere=new T.SphereGeometry(1,16,10),yAxis=new T.Vector3(0,1,0)
 const skin=new T.MeshLambertMaterial({color:0xe9b084,emissive:0x211207})
 const white=new T.MeshLambertMaterial({color:0xe8f0ed})
 const blue=new T.MeshLambertMaterial({color:0x28496b})
 const nail=new T.MeshLambertMaterial({color:0xf6c5a3})
 function part(mat,geo,center){
  const m=new T.Mesh(geo,mat);m.position.set(...center);hand.add(m);return m
 }
 function bulb(x,y,z,w,h,d,mat=skin){
  const m=part(mat,sphere,[x,y,z]);m.scale.set(w,h,d);return m
 }
 function link(a,b,r,t,mat=skin){
  const delta=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a))
  const m=part(mat,new T.CylinderGeometry(t,r,delta.length(),14),a.map((x,i)=>(x+b[i])/2))
  m.quaternion.setFromUnitVectors(yAxis,delta.normalize())
 }
 const wrist=[.04,-.094,.068],end=[.195,-.257,.287],along=t=>wrist.map((x,i)=>mix(x,end[i],t))
 link([.018,-.064,.03],along(.27),.039,.036)
 link(along(.17),end,.053,.084,blue)
 link(along(.158),along(.205),.051,.054,white)
 link(along(.227),along(.245),.055,.056,white)
 bulb(.014,-.057,.012,.059,.034,.057).rotation.z=.24
 for(let i=0;i<4;i++){
  const x=-.025+i*.023,y=-.012-i*.004,z=-.059+i*.004,r=.012-.0006*i
  const a=[x+.012,-.061,-.017],b=[x,-.043,z],tip=[x-.007,y,z-.004]
  link(a,b,r,r);bulb(...b,r,r,r)
  link(b,tip,r,r*.88);bulb(...tip,r*.9,r*.94,r*.9)
 }
 bulb(.045,-.037,.036,.025,.036,.029).rotation.z=-.36
 link([.05,-.032,.036],[.045,-.003,.05],.017,.014)
 bulb(.045,-.004,.05,.014,.017,.014)
 bulb(.045,-.003,.062,.008,.01,.002,nail)
 return hand
}

function makeThrow(parent){
 const ball=scrap(),hand=rightHand()
 const shadow=new T.Mesh(new T.CircleGeometry(.09,16),new T.MeshBasicMaterial({color:0x142515,opacity:.28,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2
 const dots=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial(),9)
 dots.frustumCulled=false
 for(let i=0;i<9;i++)dots.setColorAt(i,new T.Color(0xfff8db).lerp(new T.Color(0xffb329),i/8))
 const dot=new T.Object3D()
 parent.add(ball,hand,dots,shadow)
 return (round,cam)=>{
  const {phase,aim,flight,time}=round
  const hold=phase==='ready'||phase==='flick'
  const lift=phase==='flick'?smooth(time/.105):0
  hand.visible=hold||phase==='flight'&&time<.19
  ball.visible=hold||!!flight
  dots.visible=phase==='ready'
  shadow.visible=!!flight&&!flight.hit
  if(hand.visible){
   const p=handPoint(aim,flight?1:lift)
   hand.position.set(p.x,p.y,p.z)
   hand.rotation.set(cam.rotation.x,cam.rotation.y-binYaw,0,'YXZ')
   if(flight){
    const t=smooth(time/.19)
    hand.translateY(-t*.36);hand.translateX(t*.135);hand.rotateX(-.5*t)
   }
   if(hold)ball.position.copy(hand.position)
  }
  if(flight){
   ball.position.set(flight.x,flight.y,flight.z)
   shadow.position.set(flight.x,.014,flight.z)
   shadow.material.opacity=clamp(.46-flight.y*.18,.06,.44)
  }
  const spin=flight?.t||0
  ball.rotation.set(.43+spin*9,spin*5,.31+spin*2.8)
  if(dots.visible){
   const points=preview(aim)
   dots.count=points.length
   points.forEach((p,i)=>{
    dot.position.set(...p)
    dot.scale.setScalar(.0064-.00022*i)
    dot.updateMatrix();dots.setMatrixAt(i,dot.matrix)
   })
   dots.instanceMatrix.needsUpdate=true
  }
 }
}

export function paperScene(parent,w){
 const root=new T.Group(),props=new T.Group(),origin=binWorld(0,0)
 root.name='梅国楼后 · 箱盖和纸团'
 root.position.set(origin.x,0,origin.z);root.rotation.y=binYaw
 const lids=bins.map(makeLid)
 root.add(...lids.map(s=>s.lid),props);parent.add(root)
 props.visible=false
 let draw=null
 return {
  lids,round:null,objects:surroundings(w.obs),
  pick(cam,x,y){
   const cast=new T.Raycaster(),point=new T.Vector3()
   cast.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},cam)
   const ray=cast.ray.applyMatrix4(root.matrixWorld.clone().invert())
   let idx=-1,dist=Infinity
   bins.forEach((b,i)=>{
    const height=mix(b.small?1.04:1.4,b.hingeY+b.length,lids[i].progress)
    const box=new T.Box3(new T.Vector3(b.x-b.w,0,b.z-b.d),new T.Vector3(b.x+b.w,height,b.z+b.d))
    if(!ray.intersectBox(box,point))return
    const d=point.distanceTo(ray.origin)
    if(d<dist){idx=i;dist=d}
   })
   return idx
  },
  move(dt,instant){
   let changed=false
   for(let i=0;i<lids.length;i++){
    const s=lids[i],b=bins[i]
    if(s.progress===+s.raised)continue
    s.progress=instant?+s.raised:clamp(s.progress+(s.raised?1:-1)*dt/.42,0,1)
    s.lid.rotation.x=mix(b.closed,b.open,smooth(s.progress))
    changed=true
   }
   return changed
  },
  frame(cam){
   props.visible=!!this.round
   if(!props.visible)return
   if(!draw)draw=makeThrow(props)
   draw(this.round,cam)
  }
 }
}

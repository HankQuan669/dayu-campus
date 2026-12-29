import * as T from 'three'
import {TAU,clamp,mix,smooth} from './data.js'
import {brickHouse} from './dimensions.js'
import {flight,fortLocal,fortPoint} from './fortPlan.js'
import {notify} from './newYear.js'

// 台顶局部坐标。鞋头朝西，小蛇沿石坪从树丛下游向台阶。
function shapes(root,night){
 const materials=new Map(),sphere=new T.SphereGeometry(1,20,14)
 function mat(color){
  if(!materials.has(color)){
   const m=new T.MeshLambertMaterial({color})
   m.emissive.copy(m.color).multiplyScalar(night?.32:.055)
   materials.set(color,m)
  }
  return materials.get(color)
 }
 function add(parent,geometry,color,x,y,z){
  const obj=new T.Mesh(geometry,typeof color==='string'?mat(color):color)
  obj.position.set(x,y,z);parent.add(obj)
  return obj
 }
 const oval=(p,x,y,z,a,b,d,c)=>{
  const o=add(p,sphere,c,x,y,z)
  o.scale.set(a,b,d)
  return o
 }
 const line=(p,a,b,r,c,end=r)=>{
  const u=new T.Vector3(...a),v=new T.Vector3(...b),m=u.clone().lerp(v,.5)
  const obj=add(p,new T.CylinderGeometry(end,r,u.distanceTo(v),10),c,m.x,m.y,m.z)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  return obj
 }
 const shadow=new T.MeshBasicMaterial({color:0x171d17,transparent:true,opacity:.28,depthWrite:false})
 const circle=new T.CircleGeometry(1,18)
 const pool=(x,z,a,b)=>{
  const o=add(root,circle,shadow,0,.004,0)
  o.rotation.x=-Math.PI/2;o.position.set(x,.004,z);o.scale.set(a,b,1)
  return o
 }
 return {add,oval,line,pool}
}
function trainer(root,{oval,line,pool}){
 const group=new T.Group(),blue='#254567',white='#e8e7d8',ink='#263238'
 root.add(group)
 pool(-.069,0,.187,.072)
 line(group,[0,.095,0],[0,.251,0],.039,white,.046)
 line(group,[.003,.195,0],[.038,.89,0],.057,blue,.081)
 line(group,[.002,.167,0],[.003,.22,0],.052,'#253950',.057)
 for(const k of [-1,1]){
  line(group,[.004,.212,k*.056],[.041,.92,k*.081],.008,white)
  line(group,[.023,.212,k*.053],[.066,.92,k*.077],.0024,'#abb4c4')
 }
 oval(group,-.072,.025,0,.142,.023,.054,ink)
 oval(group,-.073,.038,0,.142,.026,.055,white)
 oval(group,-.126,.055,0,.084,.034,.054,'#afa995')
 oval(group,-.038,.072,0,.105,.056,.052,white)
 oval(group,-.166,.059,0,.04,.022,.049,white)
 oval(group,-.058,.099,0,.064,.024,.031,blue).rotation.z=.42
 for(let i=0;i<5;i++)line(group,[-.105+i*.014,.088+i*.009,-.027],[-.111+i*.014,.088+i*.009,.027],.0038,white)
 for(const k of [-1,1]){
  line(group,[-.055,.054,k*.051],[-.006,.105,k*.041],.008,blue)
  line(group,[-.029,.057,k*.049],[.012,.101,k*.04],.004,blue)
 }
 return group
}
function makeHead(root,{oval,line}){
 const head=new T.Group(),jaw=new T.Group(),tongue=new T.Group()
 root.add(head);head.add(jaw,tongue)
 oval(head,.013,.009,0,.062,.028,.042,'#67823f')
 oval(head,.035,.006,0,.047,.021,.035,'#89a547')
 oval(head,.033,-.003,0,.049,.009,.035,'#c59e60')
 oval(head,.033,-.01,0,.047,.006,.031,'#a65044')
 oval(jaw,.032,-.017,0,.05,.012,.032,'#dfcd87')
 oval(jaw,.035,-.009,0,.044,.005,.03,'#9d3c37')
 for(const side of [-1,1]){
  line(head,[-.024,.004,.034*side],[.051,.008,.028*side],.007,'#2d4026',.005)
  oval(head,.036,.016,side*.031,.009,.009,.007,'#f3c358')
  oval(head,.037,.017,side*.036,.004,.007,.003,'#1c220f')
  oval(head,.039,.019,side*.039,.0017,.0017,.0017,'#fffee0')
  oval(head,.072,.014,.014*side,.0025,.0023,.002,'#364322')
  line(head,[.069,-.01,.018*side],[.064,-.026,.017*side],.0033,'#ede6ca',.0007)
  line(tongue,[.119,-.014,0],[.143,-.016,side*.009],.0026,'#9f2925',.0005)
 }
 line(tongue,[.064,-.01,0],[.12,-.014,0],.0028,'#9f2925')
 return {head,jaw,tongue}
}

// 椭圆截面沿脊线平移。按弧长采样，蛇摆动和抬头时不会拉长身上的花纹。
function snake(root,draw,night){
 const {head,jaw,tongue}=makeHead(root,draw)
 const segments=72,sides=16,count=(segments+1)*sides
 const geom=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3)
 pos.setUsage(T.DynamicDrawUsage)
 const colors=[],ix=[],spine=[]
 // 投影跟随身体的弯曲，随离地高度变淡，边缘透明。
 const shade=new T.BufferGeometry(),sx=[],tints=[]
 const shadowPos=new T.BufferAttribute(new Float32Array((segments+1)*3*3),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<=segments;i++){
  spine.push(new T.Vector3())
  tints.push(1,1,1,0, 1,1,1,.34, 1,1,1,0)
  if(i<segments)for(const j of [i*3,i*3+1])sx.push(j,j+1,j+3,j+1,j+4,j+3)
  for(let j=0;j<sides;j++){
   const index=i*sides+j,next=i*sides+(j+1)%sides
   const v=Math.sin(j*TAU/sides)
   const band=(i+Math.round(2*Math.abs(v)))%9
   const c=v<-.34?'#e7d48b':band<2?'#284831':band===2?'#a6ae50':v<.15?'#a6be5d':i%3===0?'#5e7d3f':'#729044'
   colors.push(...new T.Color(c).toArray())
   if(i<segments)ix.push(index,next,index+sides,next,next+sides,index+sides)
  }
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geom.setAttribute('position',pos);geom.setIndex(ix)
 const tint=new T.Float32BufferAttribute(tints,4).setUsage(T.DynamicDrawUsage)
 shade.setIndex(sx);shade.setAttribute('position',shadowPos);shade.setAttribute('color',tint)
 const cast=draw.add(root,shade,new T.MeshBasicMaterial({
  color:0x101711,vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
 }),0,.007,0)
 cast.frustumCulled=false
 const skin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:night?0x19200a:0x040501})
 const body=draw.add(root,geom,skin,0,0,0)
 body.frustumCulled=false
 const tangent=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 function frame(t){
  const dash=Math.min(1,t/1.04),coil=smooth((t-.89)/.28)
  const strike=smooth((t-1.187)/.163),pull=smooth((t-1.46)/.33)
  const x=-2.76+2.17*dash+.062*coil+.412*strike-.43*pull
  const lift=(.032+.148*coil-.061*strike)*(1-.57*pull)
  const open=smooth((t-1.126)/.15)*(1-smooth((t-1.34)/.084))
  const wave=d=>(.076+.012*Math.sin(d*7+t*2))*Math.sin(10.65*d-18*t)
  for(let i=0;i<=segments;i++){
   const s=i/segments,d=s*1.085
   const v=spine[i],front=1-smooth(d/.37),neck=smooth(d/.247)
   const y=.034+lift*front-.028*s**4
   const z=wave(d)*(.36+.64*neck)*(1-(1-neck)*coil)+.038*(1-neck)
   if(!i)v.set(x,y,z)
   else{
    const last=spine[i-1],a=1.1/segments
    const dz=clamp(z-last.z,-.81*a,.81*a),dy=y-last.y
    v.set(last.x-Math.sqrt(Math.max(.000012,a*a-dy*dy-dz*dz)),y,last.z+dz)
   }
  }
  for(let i=0;i<=segments;i++){
   const s=i/segments,v=spine[i],r=(.025+.011*smooth(s*4))*(1-.96*s**3.53)
   tangent.subVectors(spine[Math.max(0,i-1)],spine[Math.min(segments,i+1)]).normalize()
   right.set(-tangent.z,0,tangent.x).normalize()
   up.crossVectors(right,tangent)
   for(let j=0;j<sides;j++){
    const a=TAU*j/sides,w=r*Math.cos(a),h=.896*r*Math.sin(a)
    pos.setXYZ(i*sides+j,v.x+right.x*w+up.x*h,v.y+up.y*h,v.z+right.z*w+up.z*h)
   }
   const gap=clamp((v.y-.036)/.138,0,1),radius=r*(1.57+gap)
   for(let j=-1;j<=1;j++)shadowPos.setXYZ(i*3+1+j,v.x+right.x*radius*j,0,v.z+right.z*radius*j)
   tint.setW(i*3+1,.42-.32*gap)
  }
  pos.needsUpdate=shadowPos.needsUpdate=tint.needsUpdate=true
  geom.computeVertexNormals()
  head.position.copy(spine[0])
  head.rotation.set(0,mix(.29*Math.sin(t*16),.207,coil),.089+.21*coil-.25*strike,'YXZ')
  jaw.rotation.z=-.643*open
  tongue.visible=t<.921&&Math.sin(t*31)>.17
  return spine[0]
 }
 return frame
}

export function fortEncounter(viewer,foot,quiet){
 const scene=viewer.scene,group=new T.Group()
 const {deck,top,turn}=flight,z0=clamp(fortLocal(foot.x,foot.z)[1],turn-.46,turn+.46)
 const x0=top-.39,[x,z]=fortPoint(x0,z0)
 group.position.set(x,deck,z);group.rotation.y=brickHouse.angle
 group.name='烽火台 · 台顶'
 scene.add(group)
 const draw=shapes(group,viewer.time===2)
 const shoe=trainer(group,draw),slither=snake(group,draw,viewer.time===2)
 const veil=document.getElementById('nightScreen'),label=veil.getAttribute('aria-label')
 const warning=document.getElementById('fortWarning')
 let prev=null,elapsed=0,done=false,blackAt=null
 function frame(now){
  if(prev!=null)elapsed+=clamp((now-prev)/1000,0,.099)
  prev=now
  const t=elapsed
  veil.style.setProperty('--night-fade',smooth((t-1.53)/.103))
  if(t>=1.65){
   if(blackAt===null){
    blackAt=t
    warning.hidden=false
    veil.setAttribute('aria-label',warning.innerText+'。点一下或按 Esc 回到东大门')
   }
   return t-blackAt<3.55
  }
  const p=slither(t),portrait=innerWidth/innerHeight<.86
  const jolt=smooth((t-1.414)/.15)
  shoe.position.set(jolt*.076,jolt*.06,0)
  shoe.rotation.z=-.11*jolt
  const chase=t<.865
  const approach=quiet?0:smooth(t/.98)
  // 第一镜从台阶口看树下，第二镜靠近鞋边，咬合一次后立即切黑。
  const u=chase?.254:-.292,v=chase?.29:portrait?1.007:.923
  const h=chase?1.23-.42*approach:.393
  const tx=chase?p.x-.121:-.33,ty=chase?.062:.133
  const [cx,cz]=fortPoint(x0+u,z0+v)
  const yaw=brickHouse.angle+Math.atan2(u-tx,v)
  const pitch=Math.atan2(ty-h,Math.hypot(u-tx,v))+(quiet?0:.068*jolt)
  const fov=chase?(portrait?53:36):(portrait?78:41)
  viewer.frame({x:cx,y:deck+h,z:cz,yaw,pitch,fov,ground:true},now/1000)
  return true
 }
 viewer.inStory=true
 document.body.classList.add('inStory')
 veil.classList.add('atFort')
 warning.hidden=true
 veil.setAttribute('aria-label','台顶的小蛇。点一下或按 Esc 回到东大门')
 veil.style.setProperty('--night-fade','0')
 veil.hidden=false;veil.focus({preventScroll:true})
 notify(true)
 return {
  frame,backToGate:true,
  pause(){prev=null},
  close(){
   if(done)return
   done=true
   scene.remove(group)
   const assets=new Set()
   group.traverse(o=>{if(o.isMesh){assets.add(o.geometry);assets.add(o.material)}})
   for(const a of assets)a.dispose()
   viewer.inStory=false
   veil.hidden=true
   warning.hidden=true
   veil.style.removeProperty('--night-fade')
   veil.classList.remove('atFort')
   veil.setAttribute('aria-label',label)
   document.body.classList.remove('inStory')
   notify(false)
  }
 }
}

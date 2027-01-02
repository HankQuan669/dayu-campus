import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {zhouzhouNPC,syllables} from './index.js'

const {smoothstep}=T.MathUtils
// 五个动作都从同一套关节实时采样。走路保持原地循环，世界坐标由游戏决定。
const actions=[
 ['Idle',4,()=>({})],
 ['Nod',4,t=>({nod:smoothstep(t,.22,.56)*smoothstep(1.15-t,0,.59)})],
 ['Wave',4,t=>({greet:smoothstep(t,.16,.87)*smoothstep(2.91-t,0,.72)})],
 ['Speak',4,t=>({nod:.51*smoothstep(t,0,.32)*smoothstep(.91-t,0,.59),
  talk:syllables(t,1.17)+syllables(t-1.44,2.35)})],
 ['Walk',1,()=>({step:true})]
]
function clip(actor,[name,seconds,action]){
 const props=[],times=[],keys=[]
 actor.animate(0,{still:true})
 actor.root.traverseVisible(node=>{
  if(!node.name)return
  const take=(prop,Type,read)=>props.push({path:node.name+'.'+prop,Type,read,rest:read(),v:[]})
  if(node.isGroup){
   take('position',T.VectorKeyframeTrack,()=>node.position.toArray())
   take('scale',T.VectorKeyframeTrack,()=>node.scale.toArray())
   take('quaternion',T.QuaternionKeyframeTrack,()=>node.quaternion.toArray())
  }
  if(node.morphTargetInfluences)take('morphTargetInfluences',T.NumberKeyframeTrack,()=>node.morphTargetInfluences.slice())
 })
 const last=seconds*30
 for(let i=0;i<=last;i++){
  const t=i===last?0:i/30
  actor.animate(t,action(t))
  times.push(i/30)
  for(const {v,read} of props){
   const a=read()
   // 相邻四元数保持同半球，防止软件把很短的手腕摆动插值成整周。
   if(a.length===4&&v.length&&a.reduce((n,x,j)=>n+x*v[v.length-4+j],0)<0){
    for(let j=0;j<4;j++)a[j]*=-1
   }
   v.push(...a)
  }
 }
 for(const {path,Type,v,rest} of props){
  if(v.some((x,i)=>Math.abs(x-rest[i%rest.length])>1e-6))keys.push(new Type(path,times,v).optimize())
 }
 return new T.AnimationClip(name,seconds,keys)
}

export async function buildModel(){
 const actor=zhouzhouNPC.make(),{root}=actor
 root.userData={name:zhouzhouNPC.name,lines:zhouzhouNPC.lines,kit:1}
 const animations=actions.map(act=>clip(actor,act))
 actor.animate(0,{still:true})
 // 无贴图的衣物无需 UV。圆心和缝合边的重合顶点沿用同一表面的相邻法线。
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  g.deleteAttribute('uv')
  for(const attr of [g.attributes.normal,...(g.morphAttributes.normal||[])]){
   const v=new T.Vector3()
   for(let i=0;i<attr.count;i++){
    v.fromBufferAttribute(attr,i)
    if(v.lengthSq()>.00001)continue
    for(let j=1;j<attr.count&&v.lengthSq()<.00001;j++){
     if(i>=j)v.fromBufferAttribute(attr,i-j)
     if(v.lengthSq()<.00001&&i+j<attr.count)v.fromBufferAttribute(attr,i+j)
    }
    v.normalize()
    attr.setXYZ(i,v.x,v.y,v.z)
   }
  }
 })
 const data=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,onlyVisible:true,animations})
 actor.dispose()
 // 读回实际字节，逐个播放。检查导出器有没有丢掉关节、眼睑、透明镜片或口型。
 const file=await new GLTFLoader().parseAsync(data,'')
 const find=n=>file.scene.getObjectByName(n),mixer=new T.AnimationMixer(file.scene)
 const check=(v,s)=>{if(!v)throw Error(s)}
 check(find('洲洲')?.userData.lines?.length===zhouzhouNPC.lines.length,'台词丢失')
 check(find('NavyPolo')&&find('Lens_R')?.material.transparent&&find('Lens_L')?.material.transparent,'校服或镜片丢失')
 check(file.animations.length===actions.length,'动作缺失')
 const stats={}
 for(const a of file.animations){
  const action=mixer.clipAction(a).play()
  let lip=0,lid=1,hand=0,step=0,minY=10,maxY=-10,top=0
  const soles=['Ankle_L','Ankle_R'].map(find)
  for(let j=0;j<60;j++){
   mixer.setTime(j/60*a.duration)
   file.scene.updateMatrixWorld(true)
   const ground=Math.min(...soles.map(o=>new T.Box3().setFromObject(o,true).min.y))
   minY=Math.min(minY,ground);maxY=Math.max(maxY,ground)
   top=Math.max(top,new T.Box3().setFromObject(find('Head'),true).max.y)
   lip=Math.max(lip,find('Mouth').morphTargetInfluences[0])
   lid=Math.min(lid,find('Eye_L').scale.y)
   hand=Math.max(hand,find('Hand_R').position.y)
   step=Math.max(step,Math.abs(find('Hip_L').rotation.x))
   for(const s of ['L','R']){
    const get=k=>find(k+'_'+s).position
    check(Math.abs(get('UpperArm').distanceTo(get('Forearm'))-.295)<.005,'肩肘错位 '+a.name)
    check(Math.abs(get('Forearm').distanceTo(get('Hand'))-.255)<.005,'肘腕错位 '+a.name)
   }
  }
  check(minY>-.032&&maxY<.032&&top>1.68&&top<1.92,'落脚或身高异常 '+[a.name,minY,maxY,top])
  if(a.name==='Idle')check(lid<.28,'眨眼未导出')
  if(a.name==='Wave')check(hand>.6,'未抬手')
  if(a.name==='Walk')check(step>.25,'未迈步')
  if(a.name==='Speak')check(lip>.6,'未开口')
  stats[a.name]=[a.tracks.length,...[minY,maxY,top,lip,lid,hand,step].map(x=>+x.toFixed(4))]
  action.stop()
 }
 const src=await new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject
  reader.readAsDataURL(new Blob([data]))
 })
 return {src,stats}
}

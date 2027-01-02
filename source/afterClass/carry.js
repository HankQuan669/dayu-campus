import * as T from 'three'
import {classBin} from '../art/classBin.js'
import {sculpt,contact} from '../people/sculpt.js'
import {colors} from '../people/profile.js'
import {figure} from '../people/figure.js'

// 握拳随提环走，手腕在掌根处与人物的小臂相接。+Z 是两人前进的方向。
const palm=[.022,.067,-.008]
function grip(q,s){
 const {root,sweep,ball,finish}=sculpt()
 const skin=colors.skin[q.skin],nail=['#f9c9ac','#f4b795','#df9f78','#bb805e'][q.skin]
 root.name=s>0?'右手提桶':'左手提桶'
 const strip=(pts,r,n=16)=>sweep(root,skin,pts.map(([x,y,z])=>[s*x,y,z]),r,n)
 ball(root,skin,s*palm[0],palm[1],palm[2],.033,.033,.033)
 strip([palm,[.026,.048,-.006],[.031,.029,-.004],[.029,.012,.002]],[.032,.031,.029,.025])
 ball(root,skin,.027*s,.022,.002,.023,.039,.043,.06,0,s*.12)
 for(let i=0;i<4;i++){
  const z=i*.0175-.0263,l=Math.abs(i-1.45)*.003
  strip([[.029,.005,z],[.023,-.015+l,z],[.003,-.023+l,z],[-.014,-.016+l,z],[-.017,.005-l,z]],[.012,.011,.01,.009,.008],14)
  ball(root,skin,-.017*s,.005-l,z,.008,.009,.008)
  ball(root,nail,-.024*s,.005-l,z,.0015,.006,.005,0,0,s*.08,9)
 }
 strip([[.026,.029,.005],[.015,.03,.03],[-.006,.023,.034],[-.018,.016,.012]],[.019,.017,.014,.011])
 ball(root,skin,-.018*s,.016,.012,.011,.011,.011)
 ball(root,nail,-.025*s,.023,.014,.005,.003,.008,0,0,s*.72)
 finish()
 root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 return root
}

function snack(){
 const {root,curve,ball,sweep,finish}=sculpt()
 curve(root,'#f7e7bd',.007,[[-.08,-.095,0],[-.064,-.045,0],[0,0,0],[.056,-.032,0],[.077,-.095,0]])
 sweep(root,'#eee0bf',[[0,-.083,0],[0,-.148,0],[0,-.236,0],[0,-.261,0]],[.082,.096,.098,.012])
 for(const s of [-1,1]){
  ball(root,s<0?'#da4a31':'#efb24e',s*.041,-.098,0,.045,.068,.037,.45,.1,s*.35)
 }
 finish()
 return root
}

export function carryScene(look){
 const root=new T.Group(),load=new T.Group(),bucket=classBin()
 const other={...look,skin:2,hair:look.style?4:9,glasses:0,bag:0}
 // 提环上横边的中心是两人共同的提拉轴。桶绕这条轴摆动，握点始终贴在环上。
 const loop=bucket.getObjectByName('折叠提环')
 // 搬运时按垂手高度等比取桶的尺寸，给桶底留出离地的余量。
 bucket.scale.setScalar(.7)
 const people=[],wrists=[]
 let full=false,bag=null
 root.add(load);load.add(bucket)
 bucket.traverse(item=>{
  if(item.name==='折叠提环')item.rotation.x=-2.55
  if(item.name==='内壁与桶底'||item.name==='外壳与翻边'){
   // 塑料桶底来自敞口的散射光逐渐减弱。
   const g=item.geometry,p=g.attributes.position,shades=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
    const a=p.getY(i)/.85
    const shade=item.name==='内壁与桶底'?.36+.58*a:.84+.16*a
    shades.fill(shade,i*3,i*3+3)
   }
   g.setAttribute('color',new T.BufferAttribute(shades,3))
   item.material.vertexColors=true
  }
 })
 const {x:handleX,y:handHeight}=loop.localToWorld(new T.Vector3(0,-.085,.004))
 bucket.position.y=-handHeight
 // 加强圈、提环也共用外壳材质。
 bucket.traverse(o=>{
  if(o.material?.vertexColors&&!o.geometry.attributes.color)o.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(3*o.geometry.attributes.position.count).fill(1),3))
 })
 function addPerson(q,x){
  const f=figure(q,true)
  f.root.position.set(x,.021,0)
  people.push(f);root.add(f.root)
  contact(f.root,0,.025,0,1.13,.84,.6)
  return f
 }
 // 玩家在行进方向的左侧，右手提桶。同学在右侧，用左手提。
 for(const s of [1,-1]){
  const q=s>0?look:other
  const actor=addPerson(q,0)
  const hand=grip(q,s)
  hand.position.x=s*Math.abs(handleX)
  load.add(hand)
  const wrist=new T.Vector3(s*palm[0],palm[1],palm[2]).add(hand.position)
  wrists.push(wrist)
  actor.root.position.x=wrist.x+s*actor.shoulderOffset
 }
 contact(root,0,.034,0,.77,.78,.46)
 function overhead(withFriend){
  if(full)return
  full=true
  if(withFriend){
   const friend=addPerson({...look,hair:look.style?6:1,glasses:1,skin:1,bag:1},1.43)
   bag=snack();friend.root.add(bag)
  }
 }
 const wrist=new T.Vector3(),axis=new T.Vector3(),right=new T.Vector3(1,0,0)
 const rests=[new T.Vector3(),new T.Vector3()]
 function move(t,weight,quiet){
  const walk=t*6.9,step=quiet?0:weight
  people.forEach((f,i)=>{
   f.locomotion(quiet&&!weight?0:t+i*1.5,{firstPerson:i===0&&!full,carrying:i<2,weight,phase:walk+i*2.85,turn:0,landing:0,run:0,flight:0,bend:0,quiet})
   if(i<2)f.hangingWrist(i?1:-1,rests[i])
   else{
    f.root.position.z=-.34+(quiet?0:.132*Math.sin(t*2))
    bag.position.set(.29,.805,quiet?0:.1*Math.sin(walk))
   }
  })
  // 先求两肩正下方的自然落腕点，再让两只提环共用一条刚性轴。
  // 桶身随步伐绕提环轻摆，手臂不跟着桶底向前伸。
  axis.subVectors(rests[0],rests[1]).normalize()
  load.quaternion.setFromUnitVectors(right,axis)
  load.rotateX(-.094*Math.sin(walk-.35)*step)
  load.position.lerpVectors(rests[0],rests[1],.5)
   .sub(wrist.set(0,palm[1],palm[2]).applyQuaternion(load.quaternion))
  load.updateMatrix()
  for(let i=0;i<2;i++)people[i].carry(i?1:-1,wrist.copy(wrists[i]).applyMatrix4(load.matrix))
 }
 function closeUp(aspect,short,quiet,t,weight){
  // 眼睛在自己这侧，低头时头部稍朝右前方探。竖屏把视线收回提环之间。
  const {clamp,smoothstep,degToRad}=T.MathUtils
  const wide=smoothstep(aspect,.5,1.48),nod=quiet?1:smoothstep(t,0,.67)
  const dy=quiet?0:Math.sin(t*13.8)*.006*weight
  const eye=[wrists[0].x+.05,1.526*people[0].root.scale.y+dy+.018*(1-nod),.269]
  const yaw=degToRad(58+8*wide)
  const pitch=degToRad(70+(short?3:0)-6*(1-nod))
  const target=[eye[0]-Math.sin(yaw),eye[1]-Math.tan(pitch),eye[2]-Math.cos(yaw)]
  const fov=clamp(2*Math.atan(.374/aspect)*180/Math.PI,short?65:56,94)
  return {eye,target,fov}
 }
 return {root,overhead,move,closeUp,dispose(){
  root.removeFromParent()
  const free=new Set()
  root.traverse(o=>{
   if(o.isMesh){
    free.add(o.geometry);free.add(o.material)
    if(o.material.map)free.add(o.material.map)
   }
  })
  for(const a of free)a.dispose()
 }}
}

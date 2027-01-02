import * as T from 'three'
import {sculpt,contact} from '../sculpt.js'
import {zhouzhou,syllables} from './index.js'
import {watch,controller} from './devices.js'

const V=T.Vector3,{smoothstep}=T.MathUtils
function student(actor,tagY,move){
 const {root,base,chest,head}=actor
 const inv=new T.Matrix4()
 root.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.receiveShadow=true})
 let since=-Infinity,length=0
 return {
  root,tagY,
  speak(t,text){since=t;length=T.MathUtils.clamp(Array.from(text).length*.18,.8,2.85)},
  frame(t,age,angle,still){
   const u=still?0:t
   base.updateMatrix()
   chest.updateMatrix()
   inv.multiplyMatrices(base.matrix,chest.matrix).invert()
   move(u,still,inv)
   // 绕颈部而非头的中心俯仰。低头看表时下巴随之向前移动。
   head.position.set(0,.106,.01).applyQuaternion(head.quaternion)
   head.position.y+=.64
   actor.expression(u,Number.isFinite(age)?syllables(t-since,length):0,still)
  }
 }
}
function pointer(parts,face){
 const {joint,ball,sweep}=parts,skin=0xf5c9ac
 const palm=joint(face)
 palm.name='右手点按'
 // 从手背看，右手的拇指在食指左边。横过来时拇指贴近胸口，小指朝桌外。
 palm.rotation.z=.32
 parts.shape(palm,skin,[[-.02,.026,.024],[-.006,.032,.03],[.012,.036,.028],
  [.034,.041,.024],[.066,.043,.021],[.078,.041,.016],[.087,.032,.01],[.09,.014,.005]],26)
 ball(palm,skin,0,0,0,.033,.028,.032)
 for(let i=0;i<3;i++){
  const x=-.006+.019*i,y=.115-.008*i
  const finger=joint(palm,x,.061,-.001)
  finger.name=['右手中指','右手无名指','右手小指'][i]
  sweep(finger,skin,[[0,-.001,0],[0,.018,.005],[0,y-.069,.001],[0,y-.061,-.02],
   [-.002,y-.067,-.033],[-.003,y-.082,-.038],[-.003,y-.091,-.035]],
   [.0105,.0105,.0095,.009,.009,.008,.003],20,12)
  ball(finger,skin,-.003,y-.088,-.036,.0078,.008,.0075)
  ball(finger,0xf3c1a1,-.003,y-.081,-.045,.005,.005,.001)
 }
 const thumb=joint(palm,-.029,.028,-.005)
 thumb.name='右手拇指'
 sweep(thumb,skin,[[.009,0,0],[-.012,.012,-.005],[-.026,.026,-.014],[-.034,.043,-.024],[-.034,.055,-.027]],
  [.018,.016,.013,.011,.006],18,12)
 ball(thumb,skin,-.034,.05,-.026,.0115,.013,.011,-.31)
 ball(thumb,0xf4b795,-.042,.051,-.0195,.004,.007,.005,-.31,-.43)
 const index=joint(palm,-.026,.072,.002)
 index.name='右手食指'
 sweep(index,skin,[[0,-.013,-.001],[0,.006,0],[0,.031,-.006],[0,.057,-.023],[0,.075,-.044]],
  [.011,.011,.0105,.009,.0086],18,12)
 const tip=joint(index,0,.075,-.044)
 tip.name='指腹'
 ball(tip,skin,0,0,0,.009,.009,.009)
 ball(tip,0xf4b795,0,.004,.007,.0056,.007,.00155,-.81)
 // 关节处于零角度时，指腹恰好落在表面。表盘移动会带动手腕和右臂。
 palm.position.copy(index.position).add(tip.position).applyQuaternion(palm.quaternion).negate()
 palm.position.z+=.00922
 palm.updateMatrix()
 return {palm,index}
}
export function watchStudent(){
 const actor=zhouzhou(),{root,base,chest,arms,head}=actor
 actor.sit(0,0,0,0,false,true)
 root.position.set(0,0,0)
 base.position.z=-.38
 chest.rotation.x=.153
 const left=arms.find(a=>a.s>0),right=arms.find(a=>a.s<0)
 right.hand.visible=false
 const parts=sculpt()
 left.hand.add(parts.root)
 const {face,glass}=watch(parts,parts.root)
 const {palm,index}=pointer(parts,face)
 parts.finish()
 face.updateMatrix();face.parent.updateMatrix()
 contact(root,0,.793,-.082,.55,.31,.26)
 const wrist=new V(),direction=new V(),normal=new V(),side=new V(),basis=new T.Matrix4()
 const leftPole=new V(.8,-.72,-.45),rightPole=new V(-.84,-.45,-.6)
 const invRotation=chest.quaternion.clone().invert()
 return student(actor,1.56,(t,still,inv)=>{
  const beat=t%4
  const tap=still?1:1-smoothstep(Math.min(Math.abs(beat-.82),Math.abs(beat-1.41)),.064,.266)
  const breath=Math.sin(t*1.53)
  head.rotation.set(.795+.018*breath+.012*tap,.067+.029*Math.sin(t*1.12),-.035,'YXZ')
  wrist.set(-.014,.883+.004*breath,.045).applyMatrix4(inv)
  actor.solve(left,wrist,leftPole,[0,0,0])
  direction.subVectors(left.hand.position,left.fore.position).normalize()
  normal.set(0,1,-.45).applyQuaternion(invRotation)
  normal.addScaledVector(direction,-normal.dot(direction)).normalize()
  side.crossVectors(normal,direction)
  left.hand.quaternion.setFromRotationMatrix(basis.makeBasis(side,direction,normal.negate()))
  left.hand.rotateY(.035*Math.sin(t*2.4))
  left.hand.updateMatrix()
  wrist.copy(palm.position).applyMatrix4(face.matrix).applyMatrix4(face.parent.matrix).applyMatrix4(left.hand.matrix)
  actor.solve(right,wrist,rightPole,[0,0,0])
  index.rotation.x=.29*(1-tap)
  glass.material.map.offset.x=beat>=.82&&beat<1.41?.5:0
 })
}

export function pilotStudent(){
 const actor=zhouzhou(),{root,arms,chest,head}=actor
 const parts=sculpt(),device=parts.root
 root.add(device)
 const grips=controller(parts)
 for(const g of grips){
  g.arm=arms.find(a=>a.s===g.s)
  g.arm.hand.visible=false
  g.pole=new V(.85*g.s,-.84,-.84)
 }
 parts.finish()
 contact(root,0,.006,.04,.62,.38,.39)
 const wrist=new V()
 chest.rotation.x=.023
 return student(actor,1.93,(t,still,inv)=>{
  const breath=Math.sin(t*1.61),phase=t%9
  const sky=smoothstep(phase,4.1,5.1)*(1-smoothstep(phase,7,7.92))
  head.rotation.set(.581-.74*sky+.019*breath,.16*sky*Math.sin(t*1.09),.022*breath,'YXZ')
  device.position.set(0,1.145+.004*breath,.346-.008*sky)
  device.rotation.set(-.94+.05*sky+.012*breath,Math.PI+.028*breath,.018*Math.sin(t*1.35),'YXZ')
  device.updateMatrix()
  for(const {arm,s,pole,grip,stick} of grips){
   wrist.copy(grip.position).applyMatrix4(device.matrix).applyMatrix4(inv)
   actor.solve(arm,wrist,pole,[0,0,0])
   stick.rotation.set(.088*Math.sin(t*2.8+s),.085*Math.sin(t*2.29-s),0)
  }
 })
}

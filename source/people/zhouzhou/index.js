import * as T from 'three'
import {figure} from '../figure.js'
import {portrait} from './face.js'
import lines from './lines.json'

const pi=Math.PI
const {smoothstep,clamp}=T.MathUtils
const look={style:0,kit:1,hair:1,glasses:3,build:41,skin:1,bag:0}
const side=s=>s<0?'R':'L'
const headShape={
 draw:portrait,
 neck:[[.49,.086,.083],[.537,.077,.074],[.568,.066,.066],[.607,.064,.063,-.001],
  [.648,.069,.069,-.002],[.683,.074,.073,-.002],[.7,.005,.005]]
}

// 保留原校服、步态与骨架。角色不绑定场地，位置和朝向由使用它的场景给出。
export function zhouzhou(){
 const actor=figure(look,true,headShape)
 const {root,chest,head,base,clothes,arms,legs}=actor
 root.name='洲洲'
 head.scale.set(.856,.85,.85)
 head.position.set(0,.746,.01)
 base.name='Hips';chest.name='Chest';head.name='Head';clothes.name='NavyPolo'
 for(const {s,upper,fore,hand} of arms){
  upper.name='UpperArm_'+side(s);fore.name='Forearm_'+side(s);hand.name='Hand_'+side(s)
 }
 for(const {s,hip,knee,leg,ankle} of legs){
  hip.name='Hip_'+side(s);knee.name='Knee_'+side(s);leg.name='Shin_'+side(s);ankle.name='Ankle_'+side(s)
 }
 const nodes=(...names)=>names.map(n=>root.getObjectByName(n))
 const eyes=nodes('Eye_L','Eye_R'),lips=nodes('Mouth','LowerLip')
 const right=arms.find(a=>a.s<0)
 const resting=new T.Quaternion(),wrist=new T.Vector3(),pole=new T.Vector3()
 function wave(t,strength){
  const {hand}=right
  const swing=Math.sin(t*7.2)*strength
  resting.copy(hand.quaternion)
  // 腕部绕身体外侧画弧，肘点用与漫游相同的双骨求解。
  wrist.set(-.374+.044*swing,.624+.014*strength,.199).lerp(hand.position,1-strength)
  const arc=Math.sin(strength*pi)
  wrist.x-=.14*arc;wrist.z+=.176*arc
  pole.set(-.238-.35*strength,.04-1.04*strength,-.75+.56*strength)
  actor.solve(right,wrist,pole,[.04,.09,.39*swing+.14])
  hand.quaternion.slerp(resting,1-strength)
 }
 function animate(t,{step=false,greet=0,nod=0,yaw=0,talk=0,still=false}={}){
  const u=still?0:t,breath=Math.sin(u*pi/2)
  if(step&&!still){
   actor.locomotion(u,{phase:u*2*pi,weight:1,run:0,flight:0,bend:0,landing:0,quiet:true})
  }else{
   for(const {s,hip,knee,leg,ankle} of legs){
    hip.rotation.set(-.03,0,0)
    knee.rotation.set(.057,0,0)
    leg.rotation.set(0,s*.1,0)
    ankle.rotation.set(-.027,0,0)
   }
   base.position.set(0,0,0)
   actor.pose(u*pi/3.78,0,still)
   if(greet>0)wave(u,greet)
   chest.position.y=.835+.0031*breath
   chest.rotation.set(0,.021*breath,.009*breath)
   head.rotation.set(.011*breath+.14*nod,-.028*breath+clamp(yaw,-.52,.52),.014*breath+.024*greet,'YXZ')
  }
  expression(u,talk,still)
 }
 function expression(u,talk,still){
  for(const eye of eyes)eye.scale.y=still?1:.045+.955*smoothstep(Math.abs(u%4-1.82),.014,.115)
  for(const lip of lips)lip.morphTargetInfluences[0]=still?0:clamp(talk,0,1)
 }
 function frame(t,age,angle,still){
  const nod=age>.08&&age<.94?Math.sin(pi*(age-.08)/.86)**2:0
  const yaw=angle*.52*(1-smoothstep(Math.abs(angle),1.68,2.65))
  animate(t,{still,nod:still?0:nod,yaw:still?0:yaw,talk:syllables(age,1.3)})
 }
 animate(0,{still:true})
 return {...actor,animate,expression,frame,tagY:1.95}
}

// 每段开口前后留出停顿，不依赖帧率。
export function syllables(t,duration){
 if(t<=0||t>=duration)return 0
 const fade=smoothstep(t,0,.13)*smoothstep(duration-t,0,.16)
 return fade*(.1+.82*Math.sin(13.1*t+.33*Math.sin(7*t))**2)*(.8+.2*Math.cos(5*t))
}
export const zhouzhouNPC={name:'洲洲',make:zhouzhou,range:3.35,lines}

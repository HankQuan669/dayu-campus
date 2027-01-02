import * as T from 'three'
import {clamp,smooth,mix} from './data.js'
import {figure} from './people/figure.js'
import {fireSounds} from './newYearAudio.js'
import {pyrotechnics,roof} from './newYearFire.js'

const lines=[
 [.56,1.85,'晓','怎么样了'],
 [2.0,3.62,'邓','我这边好了好了'],
 [3.8,5.57,'晓','好……准备！'],
 [5.82,6.7,'晓','五……'],
 [6.82,7.7,'晓','四……'],
 [7.82,8.7,'晓','三……'],
 [8.82,9.7,'晓','二……'],
 [9.82,10.98,'晓','一……放！'],
 [11.07,13.39,'晓','新年快乐！！！（大喊）'],
 [13.51,16.8,'同学们','（跑出教室）哇！！']
]
const $=id=>document.getElementById(id)

export function landing(w,p){
 if(w?.data.id!=='old'||!p||p.seat)return false
 const b=w.buildings.find(b=>b.id==='ying')
 return !!b&&Math.abs(p.level-b.y(4))<.18&&p.z>=b.B&&p.z<=b.F+.06&&
   b.stairs.some(s=>p.x>s.l-.35&&p.x<s.r+.35)
}

// 一条通廊向东延伸至梅国楼。人物从可见的教室门跑出来，转向东门屋顶。
function schoolmates(w,group){
 const b=w.buildings.find(b=>b.id==='mei')
 const run=[
  [0,-1,13.36,-1.76,-1.01,4],[0,1,13.24,-1.51,-.67,1],
  [1,-1,13.49,-1.65,.07,3],[1,1,13.68,-2.08,-.45,2],
  [0,-1,13.98,.06,.13,0],[0,1,14.15,-.14,-1.05,5]
 ].map(([i,side,start,dx,dz,hair],k)=>{
  const room=b.levels[4].rooms[i],x=room.x+side*room.door
  const actor=figure({kit:1,style:hair>2?1:0,hair,glasses:k===1?2:0,skin:k%3},true)
  actor.root.visible=false
  group.add(actor.root)
  return {actor,start,dx,dz,x,phase:k*1.44,cheer:k===0||k===2}
 })
 return {
  frame(t){
   for(const {actor,start,dx,dz,x,phase,cheer} of run){
    const s=t-start
    actor.root.visible=s>=0
    if(s<0)continue
    const towardRail=smooth((s-.13)/1.06),turn=smooth((s-.36)/.42),look=smooth((s-.61)/.76)
    const u=mix(x,x+dx,smooth((s-.26)/1.05))
    const z=mix(b.front-.66,b.F-.52+dz,smooth(s/1.24))
    actor.root.position.set(u,b.y(4),z)
    const dir=Math.atan2(roof[0]-u,roof[2]-z)
    actor.root.rotation.y=mix(Math.atan2(dx,2.68)*turn,dir,look)
    actor.run(s+phase,(1-smooth((s-.81)/.55)),look,phase+11.7*s-.58*towardRail,cheer)
   }
  },
  dispose(){for(const {actor} of run)actor.dispose()}
 }
}
import {notify} from './people/storyMode.js'
export {notify} from './people/storyMode.js'

export function newYear(viewer,w){
 const sound=fireSounds(),group=new T.Group()
 const savedTime=viewer.illumination,party=!!viewer.festival?.visible
 const veil=$('nightScreen'),subtitle=$('nightLine')
 const school=schoolmates(w,group)
 viewer.inStory=true
 if(party)viewer.celebrate(false)
 viewer.setTime(2)
 const display=pyrotechnics(viewer,group,sound)
 viewer.scene.add(group)
 const b=w.buildings.find(b=>b.id==='ying')
 const origin=b.stairs[1].x
 let elapsed=0,prev=null,current=null,done=false,muted=false
 function frame(now){
  if(prev!==null)elapsed+=clamp((now-prev)/1000,0,.35)
  prev=now
  const t=elapsed,aspect=innerWidth/innerHeight
  const portrait=aspect<.89,wide=smooth((aspect-.9)/.64)
  // 横屏向前探到柱子东侧，竖屏让出楼檐，保持视线稳定。
  const view={x:portrait?origin-.83:b.stairs[1].r+.28,
   z:portrait?b.F+.23:b.F-.152,y:b.y(4)+1.685,
   pitch:portrait?.322:mix(.278,.251,wide),yaw:portrait?-2.043:mix(-2.009,-1.877,wide),
   ground:true,fov:portrait?clamp(43.28/aspect,71,92):mix(73,60.6,wide)}
  veil.style.setProperty('--night-fade',1-smooth(t/.52)*smooth((31.64-t)/1.34))
  const item=lines.find(([a,b])=>t>=a&&t<b)
  if(item!==current){
   $('nightVoice').textContent=item?item[2]+'：':''
   $('nightWords').textContent=item?.[3]||''
   subtitle.classList.toggle('shout',item===lines[8])
   current=item
  }
  subtitle.style.opacity=item?Math.min(1,(t-item[0])*9,(item[1]-t)*9):0
  school.frame(t)
  display.frame(t,view)
  viewer.frame(view,t)
  return t<31.64
 }
 document.body.classList.add('inStory')
 veil.style.setProperty('--night-fade',1)
 veil.hidden=false;veil.focus({preventScroll:true})
 notify(true)
 return {
  frame,
  pause(hidden){prev=null;sound?.pause(hidden)},
  mute(){muted=!muted;sound?.mute(muted)},
  close(){
   if(done)return
   done=true;sound?.close()
   viewer.scene.remove(group)
   school.dispose();display.dispose()
   viewer.inStory=false;viewer.setTime(savedTime)
   if(party)viewer.celebrate(true)
   veil.hidden=true;document.body.classList.remove('inStory')
   notify(false)
  }
 }
}

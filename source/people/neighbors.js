import {orangeSpot} from '../dimensions.js'
import {nameTag,tagRadius} from './nameTag.js'
import {orange} from './orange.js'
import {coralDesk,frogSpot} from '../decks.js'
import {milkFrog} from './milkFrog.js'
import {coral} from './coral.js'
import {smooth} from '../data.js'

const casts={
 old:[
  {name:'小珊瑚',make:coral,place:coralDesk,range:2.86,lines:['zzz','zzZ','zZZ','我不要吃酸甜的鸡…']},
  {name:'王怀信',make:milkFrog,place:frogSpot,range:3.25,lines:[
   '你说人类为什么要学材料学呢…','位错是晶体中的…','晶界是相邻晶粒…','过冷度是理论结…','固溶强化是指溶质…','再结晶是变形金属…'
  ]}
 ],
 new:[{name:'小橙子',make:orange,place:orangeSpot,range:3.78,lines:['泥嚎哇','想吃黄氏鸭脖']}]
}

// 遮挡物挡住视线时不隔墙触发。教室里的课桌不算隔墙。
function reachable(w,p,v,d){
 if(p.balcony)return v.z>p.b.front&&v.z<p.b.F&&v.x<p.b.x-p.b.lobby.porch.shoulder
 if(p.r)return v.x>p.r.l&&v.x<p.r.r&&v.z>p.b.N&&v.z<p.b.front
 for(let i=.53;i<d;i+=.14){
  if(w.solid(p.x+(v.x-p.x)*i/d,p.z+(v.z-p.z)*i/d,.035,p.y+1.055))return false
 }
 return true
}

export function neighbors(w,scene){
 const cast=casts[w.data.id]?.map(spec=>neighbor(w,scene,spec))
 if(!cast?.length)return null
 const toggle=on=>document.body.classList.toggle('nearNpc',on)
 return {
  frame(...args){
   let near=false
   for(const person of cast)if(person.frame(...args))near=true
   toggle(near)
  },
  shoulder:v=>Math.max(...cast.map(person=>person.shoulder(v))),
  active:v=>cast.some(person=>person.active(v)),
  dispose(){toggle(false);for(const person of cast)person.dispose()}
 }
}
function neighbor(w,scene,{name,place:p,make,range,lines}){
 const line=document.getElementById('npcLine')
 let person,tag,timer,close=false,since=-Infinity
 const distance=v=>v?.ground&&Math.abs((v.level??v.y-1.685)-p.y)<.45?Math.hypot(v.x-p.x,v.z-p.z):Infinity
 // 只有面对同层、无遮挡的角色时才让出画面中央。触发距离始终按玩家位置算。
 function shoulder(v){
  const d=distance(v)
  if(d>=tagRadius||!reachable(w,p,v,d))return 0
  const ahead=((v.x-p.x)*Math.sin(v.yaw)+(v.z-p.z)*Math.cos(v.yaw))/Math.max(.55,d)
  return smooth((tagRadius-d)/(tagRadius-range))*smooth((ahead-.15)/.72)
 }
 function silence(){
  clearTimeout(timer)
  if(line?.textContent.startsWith(name+'：')){line.hidden=true;line.textContent=''}
 }
 function say(t){
  since=t;close=true
  if(!line)return
  line.textContent=name+'：'+lines[Math.floor(Math.random()*lines.length)]
  line.hidden=false;clearTimeout(timer)
  timer=setTimeout(silence,3680)
 }
 function frame(view,t,allow,still){
  const d=distance(view)
  const near=d<tagRadius&&reachable(w,p,view,d)
  if(!near||d>range+1.38){
   if(close){close=false;since=-Infinity;silence()}
  }else if(allow&&!close&&d<=range)say(t)
  // 廊外只看得到角色，不触发楼上的名字和对白。
  const below=p.balcony&&view.ground&&view.level<p.y&&Math.hypot(view.x-p.x,view.z-p.z)<34
  if(d>28&&!below){if(person){person.root.visible=false;tag.sprite.visible=false}return false}
  if(!person){
   person=make()
   const {root,tagY}=person
   root.name=name
   root.position.set(p.x,p.y,p.z)
   root.rotation.y=p.dir
   tag=nameTag(name);tag.sprite.position.y=tagY;root.add(tag.sprite)
   scene.add(root)
  }
  person.root.visible=true
  tag.update(view,d,allow&&near)
  const angle=Math.atan2(view.x-p.x,view.z-p.z)-p.dir
  person.frame(t,t-since,d<7?Math.atan2(Math.sin(angle),Math.cos(angle)):0,still)
  return near&&allow
 }
 return {frame,shoulder,active:v=>distance(v)<11,dispose:silence}
}

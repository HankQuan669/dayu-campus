import {orangeSpot} from '../dimensions.js'
import {nameTag,tagRadius} from './nameTag.js'
import {orange} from './orange.js'
import {coralDesk,orangeDesk,skySpot,frogSpot,bearSpot,zhouDesk,zhouHall} from '../decks.js'
import {siesta,skyWatcher} from './schoolmates.js'
import {conversation} from './dialogue.js'
import {milkFrog} from './milkFrog.js'
import {bearBug} from './bearBug.js'
import {coral} from './coral.js'
import {zhouzhouNPC} from './zhouzhou/index.js'
import {watchStudent,pilotStudent} from './zhouzhou/campus.js'
import {smooth} from '../data.js'

const casts={
 old:[
  {name:'小橙子',make:siesta,place:orangeDesk,range:2.86,lines:[
   'zzz','zzZ…','zZzZ…','我不要学行政管理…','南昌大学一点都不好玩…','回到高中就好了…','嘿嘿，鸭脖好好吃…'
  ]},
  {name:'芷',make:skyWatcher,place:skySpot,range:3.25,lines:[['要是能有个调色盘…','把天空的颜色取下来就好了…']]},
  {name:'小珊瑚',make:coral,place:coralDesk,range:2.86,lines:['zzz','zzZ','zZZ','我不要吃酸甜的鸡…']},
  {...zhouzhouNPC,make:watchStudent,place:zhouDesk,remember:true},
  {name:'王怀信',make:milkFrog,place:frogSpot,range:3.25,lines:[
   '你说人类为什么要学材料学呢…','位错是晶体中的…','晶界是相邻晶粒…','过冷度是理论结…','固溶强化是指溶质…','再结晶是变形金属…'
  ]},
  {name:'蒋KY',make:bearBug,place:bearSpot,range:3.45,lines:[
   '旺仔水饺！',['余中地方','自古以来','大小考试不断'],'80分对60分，优势在我','数学分析…','高等代数…','数论…'
  ]}
 ],
 new:[
  {name:'小橙子',make:orange,place:orangeSpot,range:3.78,lines:['泥嚎哇','想吃黄氏鸭脖']},
  {...zhouzhouNPC,make:pilotStudent,place:zhouHall,remember:true}
 ]
}

// 遮挡物挡住视线时不隔墙触发。教室里的课桌不算隔墙。
function reachable(w,p,v,d){
 if(p.balcony){
  const {b}=p,t=b.terrace
  // 连廊加宽后，合影阳台的触发范围仍只限于阳台本身。
  if(t)return v.z>t.back&&v.z<t.front&&v.x>t.left&&v.x<t.right
  const end=b.lobby?.porch?b.x-b.lobby.porch.shoulder:b.right
  return v.z>b.front&&v.z<b.F&&v.x>b.left&&v.x<end
 }
 if(p.r)return v.x>p.r.l&&v.x<p.r.r&&v.z>p.b.N&&v.z<p.b.front
 for(let i=.53;i<d;i+=.14){
  if(w.solid(p.x+(v.x-p.x)*i/d,p.z+(v.z-p.z)*i/d,.035,p.y+1.055))return false
 }
 return true
}

export function neighbors(w,scene,light){
 const cast=casts[w.data.id]?.map(spec=>neighbor(w,scene,spec,light))
 if(!cast?.length)return null
 const toggle=on=>document.body.classList.toggle('nearNpc',on)
 // 同一间教室可能有两位同学，名牌可以同时出现，字幕只留给身边的一位。
 let speaker=null
 return {
  frame(view,t,allow,still,shown=true){
   let next=null,best=Infinity,near=false
   if(allow&&shown)for(const person of cast){
    const d=person.rangeTo(view,person===speaker)
    if(d<best){best=d;next=person}
   }
   if(next!==speaker)speaker?.silence()
   speaker=next
   for(const person of cast)if(person.frame(view,t,allow,still,shown,person===speaker))near=true
   toggle(near)
  },
  shoulder:v=>Math.max(...cast.map(person=>person.shoulder(v))),
  active:v=>cast.some(person=>person.active(v)),
  dispose(){toggle(false);for(const person of cast)person.dispose()}
 }
}
function neighbor(w,scene,{name,place:p,make,range,lines,remember},light){
 const line=document.getElementById('npcLine')
 let person,tag,now=0,since=-Infinity
 const speech=conversation(name,lines,line,()=>{since=now},{remember,onPart:text=>person?.speak?.(now,text)})
 function silence(){since=-Infinity;speech.leave()}
 const distance=v=>v?.ground&&Math.abs((v.level??v.y-1.685)-p.y)<.45?Math.hypot(v.x-p.x,v.z-p.z):Infinity
 // 只有面对同层、无遮挡的角色时才让出画面中央。触发距离始终按玩家位置算。
 function shoulder(v){
  const d=distance(v)
  if(d>=tagRadius||!reachable(w,p,v,d))return 0
  const ahead=((v.x-p.x)*Math.sin(v.yaw)+(v.z-p.z)*Math.cos(v.yaw))/Math.max(.55,d)
  return smooth((tagRadius-d)/(tagRadius-range))*smooth((ahead-.15)/.72)
 }
 function rangeTo(view,current){
  const d=distance(view)
  if(d>=tagRadius||d>range+(current?1.38:0)||!reachable(w,p,view,d))return Infinity
  // 交界处给正在说话的同学留 15 厘米余量，避免小幅挪动反复触发。
  return current?d-.15:d
 }
 function frame(view,t,allow,still,shown,speaking){
  const d=shown?distance(view):Infinity
  const near=d<tagRadius&&reachable(w,p,view,d)
  now=t
  // 廊外只看得到角色，不触发楼上的名字和对白。
  const below=shown&&p.balcony&&view.ground&&view.level<p.y&&Math.hypot(view.x-p.x,view.z-p.z)<34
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
  if(speaking)speech.enter()
  light(person.root)
  person.root.visible=true
  tag.update(view,d,allow&&near)
  const angle=Math.atan2(view.x-p.x,view.z-p.z)-p.dir
  person.frame(t,t-since,d<7?Math.atan2(Math.sin(angle),Math.cos(angle)):0,still)
  return near&&allow
 }
 return {frame,shoulder,rangeTo,silence,active:v=>distance(v)<11,dispose:silence}
}

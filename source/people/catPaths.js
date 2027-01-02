const home={
 tabby:'花花',grey:'小梨花',socks:'白手套',tuxedo:'黑猫警长',
 calico:'小三花',black:'咪咪',white:'小白',orange:'胖菊'
}
// 同坐标的节点相连。巷口有时掉头，长路分段，以便沿途停下来观望。
const oldPaths=[
 [[[-139,-2.3],[-79,-2.3],[-4,-2.3],[109,-2.3]],[[-79,-48],[-79,-2.3],[-79,49]],[[-4,-49],[-4,-2.3],[-4,42]]],
 [[[-71,-57.32],[-16.45,-57.32],[-4,-57.2],[11,-56.59],[17.75,-56.28],[28,-56.58],[45,-56.42]]],
 [[[8,51],[39.5,51],[48,61.8],[75,55.42],[102,48.97],[121,44.48]]],
 [[[-136,2.35],[-104,2.35],[-81.1,2.35],[-25,2.35]],[[-81.1,2.35],[-81.1,45]]],
 [[[104.1,2.15],[67.4,2.15],[40,2.15],[6.2,2.15]]]
]
// 正门往校训石走的直线上，碰撞范围与两只猫的躯干共用坐标。
export const gateCats=[[-.24,-16.36],[.88,-16.36]]
const newPaths=[
 [[[-132,-10],[-67,-10]]],
 [[[-43.1,-14],[-43.1,-72],[-43.1,-124]],[[-43.1,-72],[30,-72]]],
 [[[44,-120],[44,-72],[44,-14]]],
 [[[135,-17],[135,-107],[135,-131],[135,-201]]],
 [[[-118,-132],[-25,-132],[30,-132],[107,-132]]],
 // 经过田径场东侧入口时留在平路上，避开台阶顶端的闸机和护栏。
 [[[-138.3,-14],[-137.25,-50],[-137.25,-76],[-138.15,-123]]],
 [[[62,-10],[126,-10]]]
]
export function routes(site){return site==='old'?oldPaths:newPaths}
// 标在一楼外廊的墙边，避开门扇、楼梯口和洗手间。正角度朝走廊右前方。
const corners={
 old:{
  guang:[-146.42,-135.06,-123.02,-110.61,-98.6,-88.12],
  li:[-66.44,-43.03,-41.02,-19.27],
  ying:[11.05,13.75,66.49,69.08],
  mei:[83.08,88.81,90.31,116.61,120.21,126.53],
  library:[-58.63,-32.98,-31.36,-23.69,-19.65],
  lab1:[55.09,79.5,80.88,89.69],
  dining:[7.62,18.75,23.08,45.79]
 },
 new:{
  westclass:[-125.21,-115.39,-101.8,-90.79,-79.78,-68.68,-63.22],
  westclassN:[-125.21,-115.39,-101.8,-90.79,-79.78,-68.68,-63.22],
  eclass:[62.35,68.68,79.72,90.72,101.72,115.31,125.18],
  eclassN:[62.35,68.68,79.72,90.72,101.72,115.31,125.18],
  emei:[55.35,61.68,72.72,83.72,94.72,108.31,118.18],
  emeiN:[55.35,61.68,72.72,83.72,94.72,108.31,118.18]
 }
}
export function dryCorners(w){
 const spots=[]
 for(const b of w.buildings){
  for(const x of corners[w.data.id][b.id]||[]){
   const z=b.front+.56
   const dir=w.solid(x+.78,z,.23)?-.63:.63
   if(w.walk(x,z,.27))spots.push({x,z,y:b.y(0)+.004,dir,roof:b.id})
  }
 }
 return spots
}
const fixed=(x,z,y,dir)=>({x,z,y,dir})
export function residents(w,random=Math.random){
 const pick=list=>list[Math.floor(random()*list.length)]
 const covered=dryCorners(w)
 const corner=x=>covered.find(p=>p.x===x)
 const outside=(x,z,dir)=>fixed(x,z,w.height(x,z),dir)
 if(w.data.id==='old'){
  const street=['grey','socks','tuxedo','calico','black']
  const restA=pick(['grey','calico','black']),restB=pick(street.filter(k=>k!==restA))
  const patrol=['tabby',...street.filter(k=>k!==restA&&k!==restB)]
  const list=patrol.map((id,i)=>({id,roads:oldPaths[i===3&&random()>.5?4:i]}))
  list.push({id:restA,pose:'curl',spot:corner(13.75)},{id:restB,pose:'loaf',spot:corner(-41.02)},
   {id:'white',pose:'crouch',spot:fixed(92.615,6.747,.049,-Math.PI/2),pair:true},
   {id:'orange',pose:'arch',spot:fixed(91.38,6.747,.049,Math.PI/2),pair:true},
   {id:'honey',pose:'stretch',spot:corner(-88.12)},
   {id:'silver',pose:'side',spot:outside(-25.76,53.59,-.64)},
   {id:'cocoa',pose:'loaf',spot:outside(48.71,6.73,2.79)},
   {id:'smoke',pose:'curl',spot:outside(165.5,3.79,2.62)})
  return list.map(o=>({...o,name:home[o.id]}))
 }
 const rivals=['calico','tuxedo']
 const roads=newPaths.slice(),keys=Object.keys(home).filter(id=>!rivals.includes(id))
 const one=arr=>arr.splice(Math.floor(random()*arr.length),1)[0]
 const list=Array.from({length:4},()=>({id:one(keys),roads:one(roads)}))
 list.push({id:one(keys),pose:pick(['curl','loaf']),spot:corner(-68.68)},
  {id:'honey',pose:'stretch',spot:corner(68.68)},
  {id:'silver',pose:'curl',spot:corner(61.68)},
  {id:'cocoa',pose:'side',spot:outside(-85.34,-60.55,.94)},
  {id:'smoke',pose:'loaf',spot:outside(24.4,-25.61,-.66)},
  {id:'apricot',pose:'stretch',spot:outside(6.12,8.94,-.75)})
 for(const [i,[x,z]] of gateCats.entries()){
  list.push({id:rivals[i],pose:i?'arch':'crouch',spot:fixed(x,z,.055,i?-Math.PI/2:Math.PI/2),pair:true})
 }
 return list
}

const angle=n=>Math.atan2(Math.sin(n),Math.cos(n))
export function patrol(paths,random=Math.random){
 const destinations=new Map()
 function node(x,z){
  const k=x+' '+z
  if(!destinations.has(k))destinations.set(k,{x,z,next:[]})
  return destinations.get(k)
 }
 for(let path of paths){
  let start=node(...path[0])
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i],a=start.x,b=start.z,count=Math.ceil(Math.hypot(x-a,z-b)/13)
   for(let j=1;j<=count;j++){
    const end=j===count?node(x,z):node(a+(x-a)*j/count,b+(z-b)*j/count)
    end.next.push(start);start.next.push(end);start=end
   }
  }
 }
 let from=[...destinations.values()][Math.floor(random()*destinations.size)],to=null
 let length,step=0,wait=0,speed=0,dist=0,lastDir=0
 const p={x:from.x,z:from.z,dir:0,stride:0,phase:0}
 function choose(){
  const next=from.next
  const pool=next.length>1&&random()>.08?next.filter(d=>d!==to):next
  to=pool[Math.floor(random()*pool.length)]
  length=Math.hypot(to.x-from.x,to.z-from.z)
  speed=.48+random()*.54
  step=0
  lastDir=Math.atan2(to.x-from.x,to.z-from.z)
 }
 choose();p.dir=lastDir
 function tick(dt){
  if(wait>0){
   const pause=Math.min(wait,dt)
   wait-=pause;dt-=pause
  }
  const delta=angle(lastDir-p.dir)
  p.dir+=Math.min(1,dt*4.5)*delta
  const inc=Math.min(length-step,Math.max(0,Math.cos(delta))*speed*dt)
  step+=inc;dist+=inc
  p.phase=dist*2*Math.PI/.316
  p.stride=Math.min(1,Math.min(step,length-step)*5)
  p.x=from.x+(to.x-from.x)*step/length
  p.z=from.z+(to.z-from.z)*step/length
  if(step>=length-.000001){
   const old=from
   from=to;to=old
   choose()
   if(random()<.38)wait=1.66+random()*6.2
  }
 }
 return {p,advance(dt){
  dt=Math.min(dt,28)
  while(dt>0){const step=Math.min(.2,dt);tick(step);dt-=step}
  return p
 }}
}

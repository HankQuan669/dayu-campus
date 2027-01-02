import {Navigator} from '../nav.js'
import {floorY} from '../storey.js'
import {patrol,dryCorners,residents} from './catPaths.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const close=(p,v)=>v.ground&&distance(p,v)<21&&Math.abs((v.level??v.y-1.685)-(p.y||0))<.85

// 雨雪来临时，按此刻所在位置分配最近的空角。屋檐下熟睡的猫原地留着。
export function refuge(w,random=Math.random){
 const pack=residents(w,random).map(spec=>{
  const route=spec.roads?patrol(spec.roads,random):null
  const home=spec.spot||route.advance(2.2+random()*11)
  return {...spec,home,route,p:home,seed:random()*22,state:spec.pose||'walk'}
 })
 const corners=dryCorners(w).filter(s=>!pack.some(a=>a.home.roof&&distance(a.home,s)<.86))
 let wet=null,enabled=true
 function gate(clear){
  if(!w.gatePair||!!w.gateClear===clear)return
  w.gateClear=clear
  w.nav?.occ.fill(0)
 }
 function arrive(a,target){
  a.p=target
  a.path=null
  a.state=target===a.home?a.pose||'walk':'sit'
 }
 function travel(a,target,instant,view){
  // 首次进校、简化动态或两端都在视野外时，不为看不到的过程求路。
  if(instant||distance(a.p,target)<.18||!close(a.p,view)&&!close(target,view)){
   arrive(a,target)
   return
  }
  const nav=w.nav??=new Navigator(w)
  const path=nav.route([a.p.x,a.p.z],[target.x,target.z])
  if(!path){arrive(a,target);return}
  a.state='walk'
  a.p={...a.p,phase:a.p.phase||0,stride:0}
  a.path={path,index:1,target}
 }
 function change(next,view,still){
  const instant=wet===null||still
  wet=next
  gate(true)
  const open=corners.slice()
  for(const a of pack){
   if(a.home.roof)continue
   let dest=a.home
   if(wet){
    let best=0
    for(let i=1;i<open.length;i++)if(distance(a.p,open[i])<distance(a.p,open[best]))best=i
    dest=open.splice(best,1)[0]
   }
   travel(a,dest,instant,view)
  }
 }
 function advance(a,dt,still){
  const track=a.path,p=a.p
  if(still){arrive(a,track.target);return}
  let remaining=Math.min(35,dt)*(wet?3.25:1.78)
  while(remaining>0){
   const [x,z]=track.path[track.index],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   if(d>.00001){
    const step=Math.min(d,remaining)
    p.dir=Math.atan2(dx,dz)
    p.x+=dx*step/d;p.z+=dz*step/d
    p.phase+=step*2*Math.PI/.69;p.stride=Math.min(1,4*distance(p,track.target))
    remaining-=step
    if(step<d)break
   }
   if(++track.index===track.path.length){arrive(a,track.target);break}
  }
 }
 function frame(v,lighting,dt,still,allow){
  const next=!!lighting.snow||lighting.rain>.015
  if(next!==wet)change(next,v,still)
  for(const a of pack){
   if(a.path)advance(a,dt,still)
   else if(!wet&&!still&&a.route)a.route.advance(dt)
   const p=a.p
   if(!p.roof&&v.ground&&Math.abs(p.x-v.x)<21&&Math.abs(p.z-v.z)<21)p.y=floorY(w,p.x,p.z)
  }
  enabled=!wet&&!pack.some(a=>a.pair&&a.path)
  gate(!enabled||!allow)
 }
 return {pack,frame,get paired(){return enabled}}
}

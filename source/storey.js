import {diningWing,diningCell,diningStep,diningFlight,inFoodStair} from './diningPlan.js'
import {fortSurface,alongFort,stairRay} from './fortPlan.js'
import {wrongSide} from './washroomPlan.js'
import {libraryWing,libraryCell} from './libraryPlan.js'
import {skyFloor,skyY,onLink} from './skyway.js'
import {homeY,allWings,roomPose,firstRise,corridorZ,labWing} from './decks.js'
import {len,clamp,mix} from './data.js'
import {Navigator,BODY,GUARD} from './nav.js'
import {W,block} from './world.js'

// 每层的平面包含走廊、门洞和室内家具。楼梯使用两个反向坡段，半层平台把两段连接起来。
const pitch=1.06
const check=(o,x,z,r)=>{
 let u=Math.abs(o.x-x)-o.w,v=Math.abs(o.z-z)-o.d
 return u<r&&v<r&&(u<=0||v<=0||u*u+v*v<r*r)
}
export function initDecks(){
 const campus=W.data.id
 W.buildings=campus==='old'?[...allWings.old,libraryWing(homeY),diningWing(homeY),labWing()]:allWings[campus]
 W.washWing=W.buildings.find(b=>b.id==='ying')
 W.decks=W.buildings.map(b=>({b,levels:b.levels.map(l=>({...l,obs:[],spatial:{}}))}))
 if(campus==='old')for(let [point,wing,slot] of [['class','guang',3],['study','ying',2]]){
  let v=W.data.points.find(a=>a.id===point),b=W.buildings.find(t=>t.id===wing)
  const {x,z,vx,vz,tx,tz,block,f,fy}=roomPose(b,0,b.levels[0].rooms.find(k=>k.index===slot))
  Object.assign(v,{x,z,vx,vz,tx,tz,block,f,fy,slot})
 }
 W.portals=[]
 W.floorGrids=new Map()
}
export function barrier(b,f,x,z,w,d){
 if(w<=0||d<=0)return
 if(f===0)block(x,z,w,d,b.H+homeY,0)
 let l=W.decks.find(d=>d.b===b).levels[f]
 let o={x,z,w:w*.5,d:d*.5}
 l.obs.push(o)
 for(let i=Math.floor((x-w*.5-.65)/3);i<=Math.floor((x+w*.5+.65)/3);i++)
  for(let j=Math.floor((z-d*.5-.65)/3);j<=Math.floor((z+d*.5+.65)/3);j++)
   (l.spatial[i*4096+j]??=[]).push(o)
}
export function stairFlight(b,s,f){
 if(b.dining)return diningFlight(b,s,f)
 let left=s.x+s.dir*pitch,right=s.x-s.dir*pitch,a=b.B,t=b.T,y=b.y(f),up=y+b.H,h=y+firstRise(b,s,f)
 if(s.entry&&f===0){
  const {outer,inner}=s.entry,{aisle,start,knee,turn,rise,merge,join,top,exit}=b.lobby
  return [[outer,aisle,y],[outer,start,y],[outer,knee,y+rise],[outer,turn,y+rise],
   [inner,turn,y+rise],[inner,knee,y+rise],[inner,start,y+merge],[inner,join,y+merge],
   [b.x,join,y+merge],[b.x,start,y+merge],[b.x,top,up],[b.x,exit,up]]
 }
 return [[left,corridorZ(b,f,left),y],[left,a,y],[left,t,h],[left,t-1.14,h],[right,t-1.14,h],[right,t,h],[right,a,up],[right,b.hall,up]]
}
export function wingAt(w,x,z,r=0){
 return w.decks?.find(({b})=>x>=b.left-r&&x<=b.right+r&&z>=b.N-r&&
  (z<=b.F+r||b.lobby&&Math.abs(x-b.x)<=b.lobby.porch.half+r&&z<=b.lobby.porch.front+r||
   b.terrace&&x<=b.terrace.right+r&&z<=b.terrace.front+r))?.b
}
const onTerrace=(b,f,x,z,r=0)=>b.terrace&&f>=b.terrace.first&&f<=b.terrace.last&&
 x>=b.terrace.left-r&&x<=b.terrace.right+r&&z<=b.terrace.front+r
// 穿堂、圆窗平台和二层过道的平面投影有交叠，按脚底高度选面。
// segment 对应 stairFlight 的线段，导航从任意踏步重新起步时也沿同一条路线走。
function entrySurface(b,x,z,y,r=0){
 const e=b.lobby
 if(!e||z<e.back+r||z>e.porch.front-.467-r||y>b.y(1)+.25)return null
 const dx=Math.abs(x-b.x),s=b.stairs[+(x>b.x)],u=(x-s.entry.split)*s.dir
 const {extent}=s.entry
 const at=(h,segment)=>({s,high:homeY+h,segment})
 if(y>homeY+e.merge-.66&&dx<=b.stairs[1].entry.split-b.x-.074-r){
  if(z>=e.start-.00001){
   if(z<e.start+r+.04&&dx>=e.half-r-.04&&dx<=e.half+r+.04)return null
   return at(e.merge,z<e.join&&dx<e.half?8:z<e.join&&u>0&&u<extent?6:7)
  }
  if(dx<e.half-r-.04&&z>e.top-.39){
   return z<=e.top?at(b.H,10):at(mix(e.merge,b.H,(e.start-z)/(e.start-e.top)),9)
  }
  if(dx>e.half+r+.04&&u>extent+r+.04&&z>=e.top+r+.04)return at(e.merge,7)
 }
 if(Math.abs(u)>extent-r||z>=e.start-.00001)return null
 if(z<e.knee-r-.08)return at(e.rise,3)
 if(Math.abs(u)<r+.085)return null
 const t=clamp((e.start-z)/(e.start-e.knee),0,1)
 return u<0?at(t*e.rise,z<e.knee?2:1):at(e.merge-t*e.rise,z<e.knee?4:5)
}
export function inspectFloor(w,x,z,y,tolerance=.21){
 let b=wingAt(w,x,z,.12)
 if(!b)return null
 let q=(y-homeY)/b.H
 let f=clamp(Math.round(q),0,b.n-1)
 if(b.dining){
  if(inFoodStair(b,x,z)){
   const hit=diningStep(b,x,z,y)
   return hit&&Math.abs(hit.high-y)<tolerance*b.H?hit:null
  }
  return Math.abs(y-b.y(f))>tolerance*b.H?null:{b,f,r:diningCell(b,f,x,z),high:b.y(f)}
 }
 const a=entrySurface(b,x,z,y)
 if(a&&Math.abs(a.high-y)<tolerance*b.H)return {b,f:0,top:(a.high-homeY)/b.H,...a}
 if(b.lobby&&f>0&&z>b.F+.12)return null
 if(b.terrace&&z>b.F+.12&&!onTerrace(b,f,x,z,.12))return null
 let s=b.stairs.find(s=>Math.abs(x-s.x)<=s.w/2&&z<b.B-.00001)
 if(s){
  let side=(x-s.x)*s.dir>0?0:1,t=clamp((b.B-z)/(b.B-b.T),0,1)
  // 首层门洞、半层平台和上层梯段投影重叠，按脚底实际高度识别。
  if((s.rear&&(side||z<=b.T)||s.entry)&&Math.abs(q)<.105)return {b,f:0,high:homeY,under:true}
  for(let j=Math.max(0,f-1);j<=Math.min(f,b.n-2);j++){
   if(s.entry&&j===0)continue
   const rise=firstRise(b,s,j)/b.H,k=side?1-t*(1-rise):t*rise
   if(Math.abs(q-j-k)<tolerance)return {b,s,f:j,top:j+k,high:b.y(j+k),side,landing:z<=b.T}
  }
 }
 if(Math.abs(f-q)>tolerance)return null
 let l=b.levels[f]
 if(x<l.left-.1||x>l.right+.1)return null
 let r=b.interior?libraryCell(b,f,x,z):z<b.front?l.cells.find(o=>x>=o.l&&x<=o.r):null
 return {b,f,r,high:b.y(f)}
}
function levelWalk(w,b,f,x,z,r){
 let l=w.decks.find(d=>d.b===b).levels[f]
 if(!l||x<l.left||x>l.right||z>b.F&&!onTerrace(b,f,x,z)||z<b.N||wrongSide(w,x,z))return false
 if(b.dining?inFoodStair(b,x,z):z<b.B-.00001&&b.stairs.some(s=>Math.abs(x-s.x)<s.w/2))return false
 let obs=l.spatial[Math.floor(x/3)*4096+Math.floor(z/3)]
 return !obs?.some(o=>check(o,x,z,r))
}
function bridgeAt(w,x,z,y,r){
 if(w.data.id!=='old'||x<w.buildings[2].right-.04||x>w.buildings[3].left+.04)return false
 let b=w.buildings[2],f=Math.round((y-homeY)/b.H)
 return f<5&&f>=0&&Math.abs(b.y(f)-y)<.26&&z>b.front+r+.19&&z<b.F-r-.17
}
// 返回与上一步脚底高度相接的表面。即使上下层投影重叠，也不能穿过楼板。
export function stepY(w,x,z,y,r=BODY,landing=null){
 if(!w.buildings)return w.walk(x,z,r)?w.height(x,z):null
 let b=wingAt(w,x,z)
 if(!b) {
  const stair=fortSurface(w,x,z,r)
  if(stair!=null)return Math.abs(stair-y)<.3?stair:null
  if(onLink(w,x,z,y,r))return skyY
  if(bridgeAt(w,x,z,y,r))return w.buildings[2].y(Math.round((y-homeY)/w.buildings[2].H))
  let h=w.height(x,z)
  // 仅室外地面允许跨越低障碍，楼梯、连廊和室内仍按原通行规则判断。
  if(landing)landing.ground=h
  return Math.abs(h-y)<.33&&w.walk(x,z,r,landing)?h:null
 }
 if(b.dining){
  const s=b.stairs[0]
  if(inFoodStair(b,x,z)){
    const p=diningStep(b,x,z,y,r)
    return p&&Math.abs(p.high-y)<.3?p.high:null
  }
  const f=clamp(Math.round((y-homeY)/b.H),0,b.n-1)
  if(Math.abs(y-b.y(f))>.31)return null
  if(z>b.B-r-.04&&x>s.l-r&&x<s.r+r){
    if(Math.abs(x-s.x)<r+.09||x<s.l+r+.03||x>s.r-r-.03)return null
    if(f===0&&x<s.x||f===b.n-1&&x>s.x)return null
  }
  return (f?levelWalk(w,b,f,x,z,r):w.walk(x,z,r))?b.y(f):null
 }
 const entry=entrySurface(b,x,z,y,r)
 if(entry&&Math.abs(entry.high-y)<.3)return entry.high
 let s=b.stairs.find(s=>Math.abs(s.x-x)<s.w/2&&z<b.B-.00001)
 if(s){
  if(s.entry&&Math.abs(y-homeY)<.31)return w.walk(x,z,r)?homeY:null
  if(s.rear&&((x-s.x)*s.dir<0||z<=b.T)&&Math.abs(y-homeY)<.31){
    if(Math.abs(x-s.x)>s.w/2-r-.118)return null
    return w.walk(x,z,r)?homeY:null
  }
  if(z<b.N+r+.14||Math.abs(x-s.x)>s.w/2-r-.118)return null
  if(z>b.T-r-.074&&Math.abs(x-s.x)<r+.101)return null
  let a=inspectFloor(w,x,z,y,.082)
  return a?.s&&Math.abs(a.high-y)<.3?a.high:null
 }
 let f=Math.round((y-homeY)/b.H)
 if(f<0||f>=b.n||Math.abs(b.y(f)-y)>.32)return null
 if(z<b.B+r*.94&&z>=b.B&&b.stairs.some(q=>(f>0||!q.entry&&!q.rear)&&Math.abs(q.x-x)<r+.08))return null
 if(z<b.B+r&&f===0&&b.stairs.some(q=>!q.entry&&!q.rear&&x>=q.l&&x<=q.r&&(x-q.x)*q.dir<=0))return null
 if(z<b.B+r&&f===b.n-1&&b.stairs.some(q=>x>=q.l&&x<=q.r&&(x-q.x)*q.dir>=0))return null
 if(f===0)return w.walk(x,z,r)?homeY:null
 return levelWalk(w,b,f,x,z,r)?b.y(f):null
}
export function floorY(w,x,z){
 return wingAt(w,x,z)?homeY:w.height(x,z)
}
export function groundNode(w,p){
 return [p[0],p[1],floorY(w,p[0],p[1])]
}
function localNav(w,b,f){
 const k=b.group+'/'+f
 if(w.floorGrids.has(k))return w.floorGrids.get(k)
 let group=w.buildings.filter(u=>u.group===b.group&&u.n>f)
 let min=Math.min(...group.map(u=>u.left)),max=Math.max(...group.map(u=>u.right))
 let north=Math.min(...group.map(u=>u.N))
 let south=Math.max(...group.map(t=>f===0&&t.lobby?t.lobby.porch.front:t.terrace?.front??t.F))
 let flat={
  bounds:[min-1,north-1,max+1,south+(f===0?2.6:1)],
  data:{id:'floor'},plan:group.map(k=>({pts:[[k.left,k.hall],[k.right,k.hall]],paint:'#fff',w:1.25,layer:1})),
  walk:(x,z,r)=>{
   if(z<north||z>south+(f===0?1.9:0)||x<min||x>max)return false
   if(f===0)return w.walk(x,z,r)
   let a=group.find(u=>x>=u.left&&x<=u.right)
   return a?levelWalk(w,a,f,x,z,r):bridgeAt(w,x,z,b.y(f),r)
  },
  clear:(a,b,r)=>{
   let n=Math.ceil(len(a,b)/.113)
   for(let j=0;j<=n;j++)if(!flat.walk(mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),r))return false
   return true
  }
 }
 // 阅览桌的椅背和墙柱之间只有一条窄道，细网格避免越过整条走道。
 const reading=f===0&&group.find(u=>u.id==='ying')
 if(reading){
  // 连通的六个开间按同一空间计算，避免点到下一排窗边却绕到室外走廊。
  const sections=reading.levels[0].rooms.filter(r=>r.kind==='R')
  if(sections.length)flat.plan.push({pts:sections.map(r=>[r.x,r.cz]),w:reading.front-reading.N+2,layer:1})
 }
 let nav=new Navigator(flat,reading?.165:group.includes(w.washWing)?.18:.235)
 w.floorGrids.set(k,nav)
 return nav
}
function flatRoute(w,a,d,b,f){
 let src=a.slice(0,2),dest=d.slice(0,2)
 let nav=b?localNav(w,b,f):(w.nav??=new Navigator(w))
 let path=nav.route(src,dest)
 if(!path)return null
 return path.map(p=>[...p,b&&f?b.y(f):floorY(w,...p)])
}
function exitStair(a,st,goingUp){
 const {b,s,f,side,landing}=st
 let p=stairFlight(b,s,f)
 if(st.segment!=null){
  const i=st.segment,m=p[i],n=p[i+1]
  const on=[m[0]===n[0]?m[0]:a[0],m[1]===n[1]?m[1]:a[1],a[2]]
  return [a,on,...(goingUp?p.slice(i+1):p.slice(0,i+1).reverse())]
 }
 if(landing){
  let target=p[goingUp?4:3]
  let on=[a[0],Math.min(a[1],b.T-.53),target[2]]
  return [a,on,target,...(goingUp?p.slice(5):p.slice(0,3).reverse())]
 }
 if(!side)return goingUp?[a,[s.x+s.dir*pitch,a[1],a[2]],...p.slice(2)]:[a,[s.x+s.dir*pitch,a[1],a[2]],p[1],p[0]]
 return goingUp?[a,[s.x-s.dir*pitch,a[1],a[2]],p[6],p[7]]:[a,[s.x-s.dir*pitch,a[1],a[2]],...p.slice(0,6).reverse()]
}
function join(a,b){return a&&b?[...a,...b.slice(1)]:null}
function stack(w,from,to,b,fa,fd,force=null){
 if(fa===fd)return flatRoute(w,from,to,b,fa)
 let up=fa<fd,sgn=up?1:-1
 let ss=w.buildings.filter(t=>t.group===b.group&&t.n>Math.max(fa,fd)).flatMap(t=>t.stairs.map(s=>({s,b:t})))
 let metric=({s,b:t})=>Math.abs(from[0]-s.x)+Math.abs(to[0]-s.x)+.28*Math.abs(from[0]-s.x)+(t===b?0:1)
 ss.sort((p,q)=>metric(p)-metric(q))
 for(let {b:t,s} of ss){
  if(force&&force!==s)continue
  let path=null
  for(let i=fa;i!==fd;i+=sgn){
    let flight=up?stairFlight(t,s,i):stairFlight(t,s,i-1).reverse()
    if(!path)path=flatRoute(w,from,flight[0],b,fa)
    else path.push(flight[0])
    if(!path)break
    path.push(...flight.slice(1))
  }
  if(!path)continue
  let end=flatRoute(w,path.at(-1),to,t,fd)
  if(end)return join(path,end)
 }
 return null
}
// 只在三层可行面内寻路。两侧北楼经芷宾楼相通，梅国楼仍只在本组内换楼。
function galleryPath(w,a,b){
 if(!w.galleryNav){
  const bounds=w.sky.flatMap(s=>s.parts)
  const edge=Math.max(...bounds.map(p=>p[1]))+1
  const walk=(x,z,r)=>!!onLink(w,x,z,skyY,r)
  const clear=(p,q,r)=>{
   const n=Math.max(1,Math.ceil(len(p,q)/.09))
   for(let i=0;i<=n;i++)if(!walk(mix(p[0],q[0],i/n),mix(p[1],q[1],i/n),r))return false
   return true
  }
  w.galleryNav=new Navigator({
   bounds:[-edge,Math.min(...bounds.map(p=>p[2]))-1,edge,Math.max(...bounds.map(p=>p[3]))+1],
   data:{id:'gallery'},plan:[],walk,clear
  },.23)
 }
 const u=a.slice(0,2),v=b.slice(0,2)
 if(w.galleryNav.w.clear(u,v,BODY))return [a,b]
 return w.galleryNav.route(u,v)?.map(([x,z])=>[x,z,skyY])??null
}
function newRoute(w,a,d,A,B){
 // 庭院外廊只从南楼进入。先回到对应的三层走廊，再决定是否需要换楼。
 const S=onLink(w,...a,.21),T=onLink(w,...d,.21)
 if(S?.b&&S===T)return [a,d]
 if(S?.b)return join([a,[S.main,a[1],skyY],S.entry],openRoute(w,S.entry,d))
 if(T?.b)return join(openRoute(w,a,T.entry),[T.entry,[T.main,d[1],skyY],d])
 const network=K=>K&&w.sky.find(s=>s.branches.some(t=>t.b===K.b))
 const left=S||network(A),right=T||network(B)
 function access(p,K,v,side){
   if(v)return [p]
   const link=side.branches.find(t=>t.b===K.b)
   return join(stack(w,p,link.entry,K.b,K.f,skyFloor),[link.entry,link.knee])
 }
 if(left&&right&&(left===right||left.office&&right.office)&&(S||T||A.b!==B.b&&A.f>0&&B.f>0)){
   const first=access(a,A,S,left),last=access(d,B,T,right)
   if(first&&last){
    const path=galleryPath(w,first.at(-1),last.at(-1))
    if(path)return join(join(first,path),last.reverse())
   }
 }
 function leave(p,v){
   const local=v.branches.slice().sort((a,b)=>Math.abs(a.b.hall-p[1])-Math.abs(b.b.hall-p[1]))[0]
   return join(galleryPath(w,p,local.knee),[local.knee,local.entry])
 }
 if(S){
   const section=leave(a,S)
   return section&&join(section,openRoute(w,section.at(-1),d))
 }
 if(T){
   const section=leave(d,T)
   return section&&join(openRoute(w,a,section.at(-1)),section.reverse())
 }
 return null
}
export function inPassage(w,x,z,y){
 if(wingAt(w,x,z))return false
 return onLink(w,x,z,y,.21)||bridgeAt(w,x,z,y,.23)
}
function openRoute(w,a,d){
 let A=inspectFloor(w,...a),B=inspectFloor(w,...d)
 if(w.data.id==='old'){
   function onEdge(p,t){
    if(!bridgeAt(w,...p,.21))return t
    let b=w.buildings[2],f=Math.round((p[2]-homeY)/b.H)
    return {b,f}
   }
   A=onEdge(a,A);B=onEdge(d,B)
 }
 if(A?.s){
  let dir=B?.b.group===A.b.group?(B.top??B.f)>A.top:false
  let p=exitStair(a,A,dir)
  return join(p,openRoute(w,p.at(-1),d))
 }
 if(B?.s){
  let dir=A?.b.group===B.b.group?(A.top??A.f)>B.top:false
  let p=exitStair(d,B,dir)
  return join(openRoute(w,a,p.at(-1)),p.reverse())
 }
 if(w.sky){
   let route=newRoute(w,a,d,A,B)
   if(route)return route
 }
 if(A&&B&&A.b.group===B.b.group){
  let local=stack(w,a,d,A.b,A.f,B.f)
  if(local)return local
 }
 if(A&&A.f>0){
   let {b,f}=A
   const x=clamp(d[0],b.left+2,b.right-2)
   let p=stack(w,a,b.dining?[b.stairs[0].x,b.hall,homeY]:[x,corridorZ(b,0,x),homeY],b,f,0)
   if(!p)return null
   return join(p,openRoute(w,p.at(-1),d))
 }
 if(B&&B.f>0){
   let {b,f}=B
   const x=clamp(a[0],b.left+2,b.right-2)
   let p=stack(w,d,b.dining?[b.stairs[0].x,b.hall,homeY]:[x,corridorZ(b,0,x),homeY],b,f,0)
   if(!p)return null
   return join(openRoute(w,a,p.at(-1)),p.reverse())
 }
 // 进入首层狭窄门洞时，在屋内改用更细的格网。
 if(A&&!A.b.interior&&a[1]<A.b.front-.02){
   let b=A.b,exit=[a[0],b.hall,homeY]
   let path=flatRoute(w,a,exit,b,0)
   if(path)return join(path,openRoute(w,exit,d))
 }
 if(B&&!B.b.interior&&d[1]<B.b.front-.02){
   let b=B.b,exit=[d[0],b.hall,homeY]
   let path=flatRoute(w,d,exit,b,0)
   if(path)return join(openRoute(w,a,exit),path.reverse())
 }
 return flatRoute(w,a,d,null,0)
}
export function route3(w,a,d){
 if(!a||!d||wrongSide(w,d[0],d[1])||wrongSide(w,a[0],a[1]))return null
 if(a.length<3)a=groundNode(w,a)
 if(d.length<3)d=groundNode(w,d)
 let path=alongFort(w,a,d,openRoute)
 if(!path)return null
 path=path.filter((p,i)=>!i||len(p,path[i-1])>.00001)
 return path.length>1?path:[a,d]
}
export function roomRay(w,o,dir,y){
 const stair=stairRay(w,o,dir,GUARD)
 if(stair)return stair
 if(!w.buildings||dir.y>-.021)return null
 let last=o.y-y
 let here=inspectFloor(w,o.x,o.z,y)
 for(let t=.1;t<42;t+=.073){
  let x=o.x+t*dir.x,z=o.z+t*dir.z,rayY=o.y+t*dir.y
  let block=wingAt(w,x,z)
  let link=inPassage(w,x,z,y)
  if(!block&&!here&&!link)continue
  let H=block?.H??here?.b.H
  let s=!block?.dining&&block?.stairs.find(q=>z<=block.B&&x>=q.l&&x<=q.r)
  let f=block?clamp(Math.round((y-homeY)/H),0,block.n-1):0
  let top=block?block.y(f):link?y:floorY(w,x,z)
  const a=block?.lobby&&entrySurface(block,x,z,rayY)
  if(block?.dining&&inFoodStair(block,x,z)){
   const stair=diningStep(block,x,z,rayY)
   if(!stair)continue
   top=stair.high
  }
  else if(a&&Math.abs(a.high-rayY)<.33)top=a.high
  else if(s&&z<=block.B&&!((s.rear&&((x-s.x)*s.dir<0||z<=block.T)||s.entry)&&y<.52&&rayY<2.25)){
   let u=clamp((block.B-z)/(block.B-block.T),0,1),first=(x-s.x)*s.dir>0
   let j=clamp(Math.floor((rayY-homeY)/H-(first?.5*u:1-.5*u)+.12),0,block.n-2)
   if(s.entry&&j===0)continue
   let rise=firstRise(block,s,j)/H
   top=block.y(j+(first?u*rise:1-u*(1-rise)))
  }
  if(rayY-top<.041&&last>=-.051&&Math.abs(rayY-top)<.16){
   if(wrongSide(w,x,z)||!block&&!link&&y>1.3)return null
   for(let r=0;r<1.35;r+=.15)for(let a=0;a<Math.PI*2;a+=r?.72:7){
    let u=x+r*Math.cos(a),v=z+r*Math.sin(a),h=stepY(w,u,v,top,GUARD)
    if(h!==null&&Math.abs(h-top)<.16)return [u,v,h]
   }
   return null
  }
  last=rayY-top
 }
 return null
}

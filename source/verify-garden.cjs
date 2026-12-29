const esbuild=require('esbuild')
const src=`
import assert from 'node:assert/strict'
import {dormAxis,dormFront} from './heritage.js'
import {oldSite} from './old.js'
import {yardRoofs,shelterTrees} from './cycleShelters.js'
import {newSite} from './new.js'
import {groundBase} from './landscape.js'
import {BODY,GUARD,Navigator} from './nav.js'
import {shots} from './viewpoints.js'
import {tallMagnolia} from './flowerBeds.js'
import {homeRooms} from './rooms/homerooms.js'
import {ceremonySeats,fieldZ} from './ceremonyPlan.js'
import {use,envelopes} from './world.js'
import {campuses,flagCourt,flagTrees,flagPoint,trackRoad,courtEast,oldCourt,sportsFlag,ground,trackSite,diningRoad,oldEdge,inside} from './data.js'
import {brickHouse,oldHalls,diningWestZ} from './dimensions.js'
import {fortLine,bankLine,parapet} from './historicWall.js'
import {fortPoint,fortSurface,atSummit,flight,stairBase,summit} from './fortPlan.js'
import {frames} from './exerciseYard.js'
import {desk} from './brushDesk.js'
import {riverDeck,historicBank} from './riverWalls.js'
import {arrive,groupNames} from './rooms/doors.js'
import {byCode} from './rooms/catalog.js'
import {recollections} from './rooms/memories.js'
import {stepY,floorY,route3,stairFlight} from './storey.js'
import {yardLevel,yardRoads,yardXY,roadAxes,lot,outsideParking} from './fitnessPlan.js'
import {homeY,roomPose} from './decks.js'
let failures=[]
const check=(v,...message)=>{if(!v)failures.push(message)}
function test(id){
 const w=use(campuses[id]);groundBase(w.data)
 if(id==='old')oldSite();else newSite()
 w.nav=new Navigator(w)
 const areas=envelopes(w)
 let tested=0,overlaps=0
 for(let [key,group]of Object.entries(w.batches)){
  let [tag,mat]=key.split(':')
  if(!['leaves','canopy','bark'].includes(mat))continue
  for(const [[x,y,z],[sx,sy,sz],,,q]of group){
   let r=Math.max(sx,sz)*(tag==='plane'?.5:1)
   let dx=r+(q?Math.abs(q[0])*sy*.5:0),dz=r+(q?Math.abs(q[2])*sy*.5:0)
   for(const [l,e,n,s,h]of areas){
    tested++
    if(x+dx>l&&x-dx<e&&z+dz>n&&z-dz<s&&y-sy>0&&y-sy<h)overlaps++
   }
  }
 }
 console.log(id,'plant bounds tested',tested,'adjusted',w.trimCount,'overlaps',overlaps)
 check(!overlaps,'trees',id,overlaps)
 const views=shots.filter(s=>s.site===id)
 for(const q of views){
  w.celebration=!!(q.ceremony||q.party)
  for(const [x,z] of [q.walk,q.portrait].filter(Boolean)){
   const h=q.level??floorY(w,x,z)
   check(stepY(w,x,z,h,GUARD)!=null,'view inside obstacle',q.id,x,z,h)
  }
 }
 w.celebration=false
 assert(w.batches['camellia:petal'].length>270)
 if(id==='new'){
  const {u0,u1,u2,u3,v0,v1,v2,v3,depth}=lot,mid=(u1+u2)/2
  const at=(u,v)=>w.height(...yardXY(u,v))
  for(const [k,p] of Object.entries(yardRoads)){
   const axes=roadAxes(p)
   for(const r of [-2.25,0,2.25]){
    const lane=p.map(([x,z],j)=>[x+r*axes[j][0],z+r*axes[j][1]])
    traverse(lane,'生活区道路 '+k+' '+r,.032)
   }
  }
  for(const u of [mid-2,mid,mid+2]){
   const path=[[0,v0-3.71],[u,v0-3.71],[u,v0],[u,v1],[u,v2],[u,v3],[u,v3+3.71],[0,v3+3.71]]
   traverse(path.map(p=>yardXY(...p)),'停车场两端坡道 '+u,.021)
   for(const [a,b] of [[v0,v1],[v3,v2]])for(let j=0;j<=10;j++)
    assert(Math.abs(at(u,a+(b-a)*j/10)-(yardLevel-depth*j/10))<1e-5,'车道坡面须与行走高度一致')
  }
  traverse([[-34,7],[-12,7],[-12,38],[-34,27],[-34,7]].map(p=>yardXY(...p)),'健身操场')
  for(let v=v0+.1;v<v3;v+=.51){
   assert(!w.walk(...yardXY(u0-.24,v),BODY),'不能穿过护栏')
   assert(w.walk(...yardXY(u0-1.28,v),GUARD),'护栏内侧应能通行')
  }
  assert.equal(w.clear(yardXY(0,0),yardXY(mid,0)),false,'护栏隔开上层车道和低处停车场')
  assert(Math.abs(at(mid,0)-at(0,0)+depth)<1e-6)
  const area=p=>Math.abs(p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-z*u},0)/2)
  const tile=[[28,-370],[28,-246],[125,-246],[125,-370]]
  const kept=outsideParking(tile).reduce((s,p)=>s+area(p),0)
  assert(Math.abs(area(tile)-kept-(u3-u0)*(v3-v0))<1e-6,'停车场上方不能残留草地')
  assert(w.nav.route(yardXY(0,0),yardXY(mid,0))?.length>2,'步行导航应绕过护栏')
  assert.equal(homeRooms.length,96)
  assert.equal(new Set(homeRooms.map(r=>r.room)).size,96)
  assert.equal(new Set(homeRooms.map(r=>r.label)).size,96)
  assert.equal(homeRooms.find(r=>r.room==='XA305').label,'高二（8）班')
  for(const item of homeRooms)assert(byCode(item.room)?.building.site==='new',item.room)
  const total=desk=>ceremonySeats.filter(q=>q.desk===desk).reduce((n,t)=>n+t.rows*t.cols,0)
  assert.deepEqual([total(false),total(true)],[3426,16])
  w.celebration=true
  for(let i=0;i<1760;i++)check(w.walk(-236.79+i*.05,fieldZ,GUARD),'central aisle',i)
  for(const s of ceremonySeats)check(!w.walk(s.x,s.z,BODY),'seating block',s.x,s.z)
  w.celebration=false
  for(const s of ceremonySeats)check(w.walk(s.x,s.z,BODY),'stale seating block',s.x,s.z)
  return
 }
 for(const [a,b] of [tallMagnolia,...shelterTrees.map(k=>[k.x,k.z])]){
  check(w.trees.filter(([x,z])=>Math.hypot(x-a,z-b)<.01).length===1,'plan tree',a,b)
  check(!w.walk(a,b,BODY),'tree collision',a,b)
 }
 assert.equal(w.batches['magnolia:petal'].length,1375)
 const tender=w.batches['glossLeaf:petal'].filter(([[x,y,z]])=>Math.hypot(x-tallMagnolia[0],z-tallMagnolia[1])<5.5&&y>4.7)
 assert(tender.length>50&&tender.length<220)
 assert(w.batches['osmanthus:petal'].length>360)
 function pass(x,start,end,title,y0=floorY(w,x,start)){
  let y=y0,N=Math.ceil(Math.abs(end-start)/.074)
  for(let i=0;i<=N;i++){
   let z=start+(end-start)*i/N
   const p=stepY(w,x,z,y,BODY)
   if(p==null||Math.abs(p-y)>.249||Math.abs(p-y0)>.34){let bars=w.obs.filter(o=>Math.abs(x-o.x)<o.w+BODY&&Math.abs(z-o.z)<o.d+BODY).map(o=>[o.x,o.z,o.w,o.d,o.b,o.h].map(v=>+v.toFixed(3)))
    failures.push([title,'blocked',x,z,y,p,JSON.stringify(bars)]);return}
   y=p
  }
 }
 // 按步行的碰撞半径双向试走，不只比较模型和地图上的端点。
 function traverse(pts,title,limit=.26){
  for(const path of [pts,pts.slice().reverse()]){
   let y=path[0][2]??floorY(w,...path[0])
   for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z,n=Math.ceil(Math.hypot(dx,dz)/.1)
    for(let k=1;k<=n;k++){
     const u=x+dx*k/n,v=z+dz*k/n,h=stepY(w,u,v,y,BODY)
     if(h==null||Math.abs(h-y)>limit){failures.push([title,u,v,y,h,...w.obs.filter(o=>Math.abs(u-o.x)<o.w+BODY&&Math.abs(v-o.z)<o.d+BODY)]);return}
     y=h
    }
   }
  }
 }
 assert.equal(oldCourt.drop,1)
 assert.equal(oldCourt.steps,4)
 for(const [x,z] of [[-120,-80],[-115,-127],[-115,-139],[-117,-158],[-93.78,-138.98],[-92.4,-156],[trackSite.x,trackSite.z]])assert(Math.abs(ground(x,z,'old')+1)<1e-8)
 for(const z of [-123,-96,-82,-44,-35]){
  const x=courtEast(z)
  traverse([[x+1,z],[x-3,z]],'court east')
  for(let j=0;j<=4;j++)assert.equal(w.height(x-(j+.5)*oldCourt.run/4,z)+j/4,0)
 }
 for(const x of [-145,-121,-99])traverse([[x,-29],[x,-36]],'court south')
 traverse(trackRoad,'corner slope',.025)
 traverse([[-92,-124],[-113,-131],[-109,-142]],'level court link',.001)
 // 站在乒乓区朝南看，左低右高的肋木在东，双杠另靠近篮球场。
 assert.deepEqual(frames.map(p=>p.id),['ladder','monkey','single','pair','parallel'])
 const [low,over,bar,pair,parallel]=frames
 assert(low.x>over.x&&over.x>bar.x&&bar.x>pair.x)
 assert(parallel.z>low.z+2.6)
 for(const {x,z} of frames)assert(x>-131.32&&x<-101.46&&z>-138.65&&z<-130.17)
 const post=(x,z)=>w.obs.some(o=>Math.abs(o.x-x)<.0001&&Math.abs(o.z-z)<.0001&&o.w<.066)
 for(const [x,z,h]of [[low.x+1.57,low.z,2.19],[low.x-1.57,low.z,3.14],[bar.x-.87,bar.z,2.315],[pair.x+1.78,pair.z,2.49],[pair.x-1.78,pair.z,1.989]]){
  assert(post(x,z)&&w.obs.some(o=>Math.abs(o.x-x)<.001&&Math.abs(o.z-z)<.001&&Math.abs(o.h-(h-oldCourt.drop+.126))<.001))
 }
 for(const u of [-1,1])for(const v of [-1,1]){
  assert(post(over.x+u*2.05,over.z+v*.551))
  assert(post(parallel.x+u*.86,parallel.z+v*.3))
 }
 assert(!w.walk(low.x+.62,low.z,BODY))
 traverse([[-130.9,-133.34],[-102,-133.34]],'两排器械间')
 for(const p of [over,bar,pair])pass(p.x+.52,-136.7,-133.41,'平梯和单杠下')
 // 校友圈出的墙段在食堂后相交。禁止从地图落到墙或台顶。

 const b=brickHouse
 assert(bankLine.includes(fortLine.at(-1)))
 for(const points of [fortLine,bankLine])for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-x,v-z)*10)
  for(let k=0;k<=steps;k++){
   const xx=x+(u-x)*k/steps,zz=z+(v-z)*k/steps
   check(w.solid(xx,zz,.14),'closed wall',xx,zz)
   if(points===bankLine)check(w.solid(xx,zz,.14,parapet-.002),'continuous top',xx,zz)
  }
 }
 for(let dx=-4;dx<=4;dx+=.5)for(let dz=-7.5;dz<=7.5;dz+=.5){
  assert(!w.walk(b.x+dx,b.z+dz,BODY))
  assert.equal(stepY(w,b.x+dx,b.z+dz,0,BODY),null)
  if(fortSurface(w,b.x+dx,b.z+dz)==null)assert.equal(stepY(w,b.x+dx,b.z+dz,flight.deck,BODY),null)
 }
 assert.equal(w.signs.filter(q=>q.t==='禁止攀登').length,1)
 const {edge,start,back,out,knee,center,turn,shelf,top,deck}=flight
 for(const ofs of [-.81,0,.81]){
  const p=fortPoint(center+ofs,start+1.3)
  const q=fortPoint(top-.47,turn+ofs,deck)
  const path=[p,fortPoint(center+ofs,turn+ofs,shelf),q]
  traverse(path,'烽火台两跑砖阶')
  const planned=route3(w,p,q)
  assert(planned&&planned.length>=6)
  traverse(planned,'沿阶上行和返回')
  for(const point of planned){
   const down=route3(w,point,stairBase)
   const up=route3(w,point,summit)
   assert(up&&down)
   traverse(down,'从半途下台阶')
   traverse(up,'从半途登台')
  }
  assert(atSummit(w,{x:q[0],z:q[1],level:deck}))
  assert(!atSummit(w,{x:q[0],z:q[1],level:0}))
 }
 for(let j=1;j<=26;j++){
   const z=start-(start-knee)*j/26,h=shelf*j/26
   assert.equal(stepY(w,...fortPoint(edge-.08,z,h),BODY),null)
   assert.equal(stepY(w,...fortPoint(out-.17,z,h),BODY),null)
   assert.equal(stepY(w,...fortPoint(center,z,deck),BODY),null)
 }
 for(let x=top;x<edge;x+=.12){
  const h=fortSurface(w,...fortPoint(x,turn))
  assert.equal(stepY(w,...fortPoint(x,back-.1,h),BODY),null)
  assert.equal(stepY(w,...fortPoint(x,knee+.1,h),BODY),null)
 }
 assert(w.trees.some(([x,z])=>Math.abs(x-b.x)<4&&Math.abs(z-b.z)<7))
 assert.equal(w.signs.filter(s=>s.part.includes('练字台')).map(s=>s.t).join(''),'博学审问慎思明辨笃行')
 assert(!w.signs.some(s=>s.t.includes('慎 思')))
 for(let z=desk.z-5.6;z<=desk.z+5.6;z+=.1){
  assert(w.solid(desk.x-.61,z,.01))
  assert(w.walk(desk.x-1.53,z,BODY))
 }

 check(!w.steps.some(({p:[x,z]})=>x>b.x&&x<b.x+20&&Math.abs(z-b.z-4)<2.8),'no stair at bastion')
 check(!w.steps.some(({p:[x,z]})=>Math.hypot(x+118.24,z+191.24)<9),'stage without stairs')
 traverse([...riverDeck.slice(1),[126,-60],[140,-56.7],[165,-51],[192,-45]],'river wall and ramp',.1)
 assert.equal(w.height(...riverDeck[3])-w.height(trackSite.x,trackSite.z),3)
 check(w.obs.some(o=>Math.abs(o.h-1.51)<.001&&Math.abs(o.x-historicBank[0][0])<5),'historic riverside wall')
 traverse([[-16,-57.32],[-16,-80]],'dorm gate')
 const {dormK:K,dormL:L,dormM:M,dormN:N}=oldHalls
 assert.equal(N.z,K.z)
 assert(Math.abs(L.z-K.z-21.3)<.1&&Math.abs(K.z-M.z-15.7)<.1)
 const lastDoor=M.z+1.9
 for(const x of [dormAxis,dormAxis-.74,dormAxis+.74])traverse([[x,96],[x,lastDoor]],'south gate to last dorm')
 traverse([[-34,-79.9],[-24,-79.9]],'east partition arch')
 traverse([[-68,-99.8],[-35,-99.8]],'riverside dorm gap')
 traverse([[-73,-57.32],[8,-57.32]],'outside dorm wall')
 traverse([[-16.64,-57.32],[-16.64,-61.12],[-10,-61.12],[-4,-62.31]],'gate house side door')
 traverse([[-16.64,-63.6],[-13,-79],[-6,diningWestZ],[6,diningWestZ],[6,-86.62],[41.98,-86.62]],'courtyard to dining west door and north aisle')
 check(!w.walk(2.18,-86.95,BODY),'former west entrance closed by window')
 for(const dz of [-1.45,0,1.45])traverse([[-4,diningWestZ+dz],[7,diningWestZ+dz]],'west entrance clearance')
 for(let x=-19.8;x<=-13.04;x+=.2)check(w.clear([x,-58],[x,-64.6],BODY),'open beside gate house',x)
 for(let x=-12.5;x<=2.2;x+=.1)check(!w.clear([x,-58],[x,-64.6],BODY),'gap beside gate house',x)
 check(!w.walk(-12.52,-62.67,BODY),'west window of gate house')
 traverse([[-71,-61.43],[-30,-61.43]],'inside dorm wall')
 check(!w.walk(-33,dormFront,BODY)&&!w.walk(-52,dormFront,BODY),'solid dorm walls')
 check(!w.walk(-76,-90,BODY)&&!w.walk(-24,dormFront,BODY),'dorm perimeter')
 check(!w.plan.some(p=>p.paint==='#fcfbef'&&p.pts?.some(([x,z])=>x> -73&&x< -15&&z< -112&&z> -130)),'unverified dorm back road')
 let count=0
 for(let b of w.buildings)for(let s of b.stairs)if(s.rear){
   count++
   for(let k of [-.22,0,.22]){
    const x=s.x-s.dir*1.06+k
    const stop=b.id==='guang'?b.hall:b.F+1
    pass(x,b.N-4,stop,b.id+' rear')
    pass(x,stop,b.N-4,b.id+' return')
   }
   for(const d of [-1,0,1])pass(s.x+d,b.N-1,b.T-.36,b.id+' full opening')
   const under=b.T-.7
   traverse([[s.x-1.06,under],[s.x+1.06,under]],b.id+' under the landing')
   check(stepY(w,s.x+s.dir,b.T+.49,homeY,BODY)==null,b.id,'low stair soffit')
 }
 assert.equal(count,7)
 let li=w.buildings.find(b=>b.id==='li')
 for(const key of ['south','library','li'])assert.equal(w.zones.find(a=>a.id===key).p[0],dormAxis)
 assert(Math.abs(li.levels[0].rooms.find(r=>r.kind==='P').x-dormAxis)<1e-6)
 assert(Math.abs(li.stairs[1].x-li.x-5.70)<.1&&Math.abs(li.stairs[0].x-li.x+5.70)<.1)
 const {porch,merge}=li.lobby,roundY=li.y(0)+merge
 assert(porch.front-li.F>3.5&&porch.front<-5.6,'南穿堂伸出外廊，止于主路边线以内')
 for(let d of [0,-2.694,2.694])pass(li.x+d,li.N-2,porch.front+1,'B103')
 traverse([[li.x-10.61,li.F+.98],[li.x+10.61,li.F+.98]],'三拱门后侧横穿')
 traverse([[li.x-4.65,porch.front-.9],[li.x+4.65,porch.front-.9]],'平口内侧横穿')
 for(const side of [-1,1])for(const offset of [1.71,4.36])assert.equal(stepY(w,li.x+side*offset,porch.front-porch.recess,homeY,BODY),null,'穿堂拱柱阻挡')
 traverse([[li.x-5.19,porch.front-1,roundY],[li.x+5.19,porch.front-1,roundY]],'圆窗下整座平台')
 assert.equal(stepY(w,li.x,porch.front-.433,roundY,BODY),null,'圆窗前止步')
 assert.equal(stepY(w,li.x,porch.front-1,li.y(1),BODY),null,'圆窗后无悬空二楼')
 for(const side of [-1,1])assert.equal(stepY(w,li.x+side*(porch.half-.14),li.F+1.92,homeY,BODY),null,'门厅侧墙封闭')
 for(const z of [li.N+.75,li.N+2.56,li.lobby.back-.55]){
  traverse([[li.x-6.84,z],[li.x+6.84,z]],'open B103 rear hall')
 }
 for(const k of [-1,1]){
  for(const dz of [.78,1.73,4.47])traverse([[li.x+k*2.7,li.N+dz],[li.x+k*4.35,li.N+dz+.79]],'no partition in B103')
 }
 for(const s of li.stairs){
  check(!w.clear([s.x,porch.front+1],[s.x,li.hall],BODY),'solid wall in front of stair',s.x)
  const first=stairFlight(li,s,0),upper=stairFlight(li,s,1)
  assert.equal(first.filter((p,i)=>i&&p[2]>first[i-1][2]).length,3)
  const {aisle,exit,join}=li.lobby
  assert(Math.abs(first[1][0]-li.x)>Math.abs(s.x-li.x),'outer first')
  assert(Math.abs(first[5][0]-li.x)<Math.abs(s.x-li.x),'inner return')
  assert(first[2][1]<first[1][1]&&first[6][1]>first[5][1],'turn at rear')
  assert(upper[1][0]===upper[2][0]&&upper[2][1]<upper[1][1])
  assert.equal(first[8][0],li.x)
  assert.equal(first[8][1],join)
  assert.deepEqual(first.slice(8),stairFlight(li,li.stairs[1-s.index],0).slice(8))
  traverse([[s.l,aisle],[s.r,aisle]],'clear outside stair')
  traverse([[li.x,porch.front+2],[li.x,aisle],...first,...upper],'both levels')
  traverse([[s.entry.pass,li.N-2],[s.entry.pass,aisle],[li.x,aisle],[li.x,porch.front+2]],'through side door')
  traverse([...first.slice(0,8),[s.entry.inner,porch.front-1,roundY],[li.x,porch.front-1,roundY],...first.slice(8)],'转台走到圆窗前再上楼')
  traverse([[li.x,exit,li.y(1)],[s.x-s.dir*.98,exit,li.y(1)],[s.x-s.dir*.98,li.hall,li.y(1)]],'second floor cross aisle')
 }
 for(const k of [-1,1]){
  const end=k<0?li.left:li.right
  for(let d=11.84;d<26.9;d+=.133)assert.equal(stepY(w,li.x+k*d,li.F,homeY,BODY),null,'丽泽一层水泥栏板')
  traverse([[end+k*1.33,li.hall],[end-k*1.51,li.hall],[li.x+k*12,li.hall]],'丽泽东西端入口')
 }
 for(const [id,directions] of [['li',[-1,1,-1,-1,1]],['guang',[1,-1,-1,-1,1]],['ying',[-1,-1,-1,1,-1,-1]]]){
  const wing=w.buildings.find(b=>b.id===id)
  for(const l of wing.levels)for(const r of l.rooms)if(['C','B'].includes(r.kind)){
   const dir=directions[r.index],pose=roomPose(wing,l.f,r)
   assert.equal(Math.sign(r.boardX-r.x),dir)
   assert.equal(Math.sign(pose.tx-pose.vx),dir)
  }
 }
 const yingBlock=w.buildings.find(b=>b.id==='ying')
 {
  const {terrace:t}=yingBlock,x=(t.left+t.right)/2
  for(let f=t.first;f<=t.last;f++){
   const h=yingBlock.y(f)
   for(const u of [t.left+.65,t.left+1.55,x,t.right-1.23,t.right-.58])
    traverse([[u,yingBlock.hall,h],[u,t.front-1,h],[x,t.front-1,h]],'萤竹楼西端外廊 '+(f+1)+' 层')
   for(const [u,v] of [[x,t.front-.12],[t.left+.1,t.front-1],[t.right-.1,t.front-1],[t.right,t.back]])
    assert.equal(stepY(w,u,v,h,BODY),null,'外廊栏杆和端柱')
   // 低于腰线的装饰横条不参加寻路，另查开口的实体几何。
   for(const [key,items] of Object.entries(w.batches))if(key.startsWith('box:')){
    for(const [[u,y,z],[dw,dh,dd],,angle] of items){
     if(angle||Math.abs(z-t.back)>.21+dd/2||y+dh/2<h+.035||y-dh/2>h+2.4)continue
     assert(u+dw/2<=t.left+.3||u-dw/2>=t.right-.2,'走廊与阳台间应畅通 '+[f+1,key,u,y,z])
    }
   }
  }
  assert.equal(stepY(w,x,t.front-1,yingBlock.y(t.last+1),BODY),null,'五楼不能走到外廊顶面')
 }
 for(const l of yingBlock.levels.slice(1)){
  const [a,b]=[3,4].map(i=>l.rooms.find(r=>r.index===i))
  assert(Math.abs(a.r-b.l)<1e-5&&Math.abs(a.boardX-b.boardX)<.65,'萤竹楼四五列共墙')
 }
 for(let x of [dormAxis,dormAxis-4.17,dormAxis+4.17])pass(x,42.9,22,'library')
 // 三跨在柱间横向连通，不能被纵深方向的实墙隔断。
 for(const z of [26.1,31.05,36]){
  for(let i=-44;i<=44;i++){
   const x=dormAxis+i*.1
   check(stepY(w,x,z,floorY(w,x,z),BODY)!=null,'library cross aisle',x,z)
  }
 }
 const lib=w.buildings.find(b=>b.id==='library')
 for(const x of [dormAxis-9,dormAxis-15]){
  pass(x,30.7,34.77,'library interior')
  assert.equal(stepY(w,x,lib.F-.125,homeY,BODY),null,'no exterior doors')
  traverse([[x,lib.z,lib.y(1)],[x,lib.z+3.51,lib.y(1)]],'团委内廊')
 }
 for(const key of ['F104','F105','F204','F205']){
  const q=arrive(w,byCode(key))
  assert.equal(q.fy,lib.y(Number(key[1])-1))
  assert.equal(q.vx,lib.x-(key.endsWith('5')?15:9))
  assert.equal(q.vz<lib.F,true)
 }
 for(const s of lib.stairs){
  const path=[0,1,2].flatMap(f=>stairFlight(lib,s,f))
  traverse([[lib.x,lib.F+2],[lib.x,lib.z],[s.x,lib.hall],...path],'图书馆四层内梯')
 }
 // 食堂东侧五块招牌朝西，面向窗口从左到右即从北到南。
 const menus=['口口鲜','正宗兰州拉面','关东水煮','石磨肠粉','老台門']
 const stalls=w.signs.filter(s=>s.part==='食堂 · 一层'&&menus.includes(s.t)).sort((a,b)=>a.p[2]-b.p[2])
 assert.deepEqual(stalls.map(s=>s.t),menus)
 for(const s of stalls)check(s.p[0]>40&&Math.sin(s.a)<-.99,'east counter',s.t,s.p,s.a)
 // 正门直通餐厅中轴，西门对着宿舍，东门在两排侧窗的院子一端。南面两旁原来的门已复原为窗。
 pass(24.5,-54.1,-89.5,'main dining entrance')
 for(const z of [-57.2,-56.5,-54.1])check(w.clear([0,z],[76,z],BODY),'road in front of dining hall',z)
 for(const [x,n] of yardRoofs)if(x<=47)check(n+59.66>=6,'canopy clearance',x,n)
 for(const x of [10.9,38.1])check(!w.walk(x,-62.244,BODY),'south window open',x)
 for(const s of stalls)check(Math.abs(s.p[0]-42.484)<.001,'counter on former yellow line',s.t)
 check(w.clear([24.5,-77],[53,-77],BODY),'east dining passage')
 check(route3(w,[-6,diningWestZ],[51,-77]),'west entrance to east courtyard')
 for(const x of [52,56.5,57.4])pass(x,-77,-56.5,'open yard outside east door')
 // 同一片棚下的车列应始终留出中线。13 号有实拍的树池，绕行走邻棚。
 traverse(diningRoad,'food hall to east gate')
 // 梅国楼后：两只勾臂箱、小桶从墙角依次向外，三只后沿贴同一段右墙。
 const bins=[[107.224,-65.270,1.39],[107.600,-63.113,1.39],[108.117,-61.721,1.048]].map(([x,z,h])=>{
  const bin=w.obs.find(o=>Math.hypot(o.x-x,o.z-z)<.01&&Math.abs(o.h-h)<.01)
  assert(bin&&w.solid(x,z,.01,h-.05),'missing riverside bin '+x)
  return bin
 })
 const right=w.obs.find(o=>Math.hypot(o.x-108.498,o.z+64.161)<.01)
 for(const b of bins){
  const back=(b.x-right.x)*right.s+(b.z-right.z)*right.c-b.d-right.d
  check(Math.abs(b.s-right.s)<1e-6&&Math.abs(b.c-right.c)<1e-6&&back>=0&&back<.04,'bin alignment',b,back)
 }
 const binLabels=w.signs.filter(o=>o.part==='梅国楼后 · 临河垃圾箱').map(o=>o.t)
 assert.deepEqual(binLabels,['大余中学欢迎您','大余中学欢迎您','厨余垃圾'])
 traverse([[105,-65.6],[105.44,-62.8],[106.1,-60.5],[108,-60.2]],'path in front of riverside bins')
 traverse([[.7,-21.53],[78.8,-21.53],[81,-20.28],[112.8,-20.28]],'narrow passage behind classrooms')
 for(const [x,,z] of yardRoofs){
  const gap=(x<79?-20.42:-19.08)-z
  check(gap>1.8&&gap<2.5,'rear clearance',x,gap)
 }
 check(!w.walk(122.06,-33.34,BODY),'stones at bend')
 assert.equal(yardRoofs.length,18)
 const roofs=w.plan.filter(p=>p.layer===3.25&&p.w)
 assert.equal(roofs.length,26)
 for(const {x:[x,z],r,w:width,d} of roofs){
  const c=Math.cos(r),s=Math.sin(r)
  const local=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  for(const a of [-1,1])for(const b of [-1,1])check(inside(oldEdge,...local(a*width/2,b*d/2)),'roof outside wall',x,z)
  if(width<4||x<0||x>130){
   const u=width<4?-.91:0
   traverse([local(u,-d/2),local(u,d/2)],'shelter aisle '+x)
  }
 }
 for(const [x,n,s,width,number] of yardRoofs){
  if(number!==13&&!(width<4))pass(x,n+.3,s-.3,'bike aisle')
 }
 check(w.trees.some(([x,z,r])=>x>14&&x<21&&z< -58.5&&z> -60.35&&r>=8),'camphor on right of dining exit')
 check(w.trees.some(([x,z,r])=>Math.hypot(x+73.75,z+56.14)<3&&r>=12),'large camphor beside court')
 for(const [x,z] of w.trees)for(const [u,n,s,width=4.9,number] of yardRoofs){
   if(Math.abs(x-u)<width/2&&z>n&&z<s)
    check(number===13&&Math.abs(x-u)<.1||shelterTrees.some(t=>t.roof===u&&Math.hypot(t.x-x,t.z-z)<.005),'tree through roof',x,z)
 }
 pass(28.625,-89.5,-63.5,'dining cross aisle')
 pass(42.15,-87.5,-67.5,'counter queue')
 check(route3(w,[28.625,-77],[49,-77]),'route from dining aisle through raised shutter to yard')
 // 中间过道穿过卷帘门直达东墙外，另一条通至售卖窗前。
 for(const [z,end] of [[-77,49],[-79.5,42.15]])for(let i=0;i<=Math.ceil((end-28.625)*10);i++){
   const x=Math.min(end,28.625+i*.1)
   check(stepY(w,x,z,floorY(w,x,z),BODY)!=null,'east dining aisle',x,z)
 }
 const labels=groupNames(recollections,'')
 assert.equal(labels.size,52)
 for(let [key,label]of labels){
  let p=arrive(w,byCode(key),true)
  check(p&&stepY(w,p.vx,p.vz,p.fy??floorY(w,p.vx,p.vz),BODY)!=null,key,'approach',p?.vx,p?.vz)
 }
 assert.equal(w.flags.filter(f=>f[4]==='school').length,2)
 assert.equal(w.flags.filter(f=>f[4]==='national').length,2)
 // 踩点核对两张圈注，保留中间斜穿的沥青路。裁过边的砖仍按米铺贴，转角不断纹。
 for(const [key,spots]of [['labStone',[[64,46],[84,37],[103,42],[108,18],[111,38]]],['ringTile',[[116,11],[123,6],[125,30.1],[121,39],[138,30]]]]){
  const {p,i,u}=w.faces[key],tris=[]
  for(let j=0;j<i.length;j+=3)tris.push(i.slice(j,j+3).map(k=>[p[k*3],p[k*3+2]]))
  for(let j=0;j<p.length/3;j++){
   assert(Math.abs(u[j*2]-p[j*3]+82.19)<1e-5)
   assert(Math.abs(u[j*2+1]+p[j*3+2]-25.91)<1e-5)
  }
  for(const [x,z]of spots)assert(tris.some(q=>inside(q,x,z)),key+' 缺砖 '+x+','+z)
  for(const [x,z]of [[112,20],[114,31],[115,40],[122,1],[100,50]])assert(!tris.some(q=>inside(q,x,z)),key+' 压住路面 '+x+','+z)
 }
 const stage=w.zones.find(s=>s.id==='flags')
 assert(Math.abs(stage.a+.884)<.012)
 const poles=w.flags.filter(([p])=>Math.hypot(p[0]-flagCourt.x,p[2]-flagCourt.z)<4)
 assert.equal(poles.length,3)
 for(const [side,teal] of [[-1,false],[1,true]]){
  const [x,z]=flagPoint(side*flagCourt.spacing,0)
  assert(poles.some(([[u,,v],,,,kind,t])=>Math.hypot(u-x,v-z)<.001&&kind==='school'&&teal===t))
 }
 for(const j of [-1,0,1]){
  const [x,z]=flagPoint(j*flagCourt.spacing,0)
  assert(poles.some(([p,,,,kind])=>Math.hypot(p[0]-x,p[2]-z)<.01&&kind===(j?'school':'national')))
 }
 for(const [x,z]of flagTrees)assert(w.trees.some(([u,v])=>Math.hypot(u-x,v-z)<.03))
 for(const d of [-2.45,2.4])traverse([flagPoint(-4.35,d),flagPoint(4.35,d)],'旗台两侧')
 traverse([[117,0],[126,-1.1],[141,.8],[155,-1.5]],'旗台主路')
 traverse([[138.75,.4],[142,12],[142,22]],'旗台南侧支路')
 assert(w.walk(124.6,11.05,BODY))
 const ft=sportsFlag
 assert(w.flags.some(([p,,,,kind])=>kind==='national'&&Math.hypot(p[0]-ft.x,p[2]-ft.z)<.05))
 assert(Math.abs(w.height(ft.x+1,ft.z)-.514)<.02)
 assert(w.trees.some(([x,z])=>Math.hypot(x+49.193,z+36.317)<.02))
 traverse([[ft.x-5,ft.z+1],[ft.x+3,ft.z+1]],'square flag terrace')
 traverse([[ft.x-4,ft.z-3],[ft.x+4,ft.z-3]],'beside flag terrace')
}
test('old');test('new')
if(failures.length){console.log(failures.slice(0,28));throw Error(failures.length+' failures')}
console.log('PASS rear, steps, ramp, bastion, river, dorm, arch, library, flags, trees, desks, memories, balconies, fitness yard and parking')
`
eval(esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',platform:'node'}).outputFiles[0].text)

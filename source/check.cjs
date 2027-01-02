const esbuild=require('esbuild'),fs=require('node:fs')
const src=`import {campuses,len,ground,pingSite} from './data.js'
import {lanes} from './newPlan.js'
import {courtRoad,academyRoad,roadSection} from './academyRoad.js'
import {use} from './world.js'
import {Navigator,guidePath,BODY} from './nav.js'
import {route3} from './storey.js'
import {groundBase} from './landscape.js'
import {oldSite} from './old.js'
import {newSite} from './new.js'
let failed=0
function check(ok,...notes){if(!ok){console.log("FAIL",...notes);failed++}}
function testRoute(w,route,label,details){
 check(route,label,"unreachable")
 if(!route)return
 let total=0,hchange=0
 for(let j=1;j<route.length;j++) {
  let a=route[j-1],b=route[j],d=len(a,b)
  total+=d
  check(w.clear(a,b,BODY-.001),label,"clip",a,b)
  let n=Math.ceil(d/.11),h=w.height(...a)
  for(let f=1;f<=n;f++){
   let u=a[0]+(b[0]-a[0])*f/n,v=a[1]+(b[1]-a[1])*f/n
   if(!w.walk(u,v,BODY-.006)){check(false,label,"partial clip",a,b);break}
   let g=w.height(u,v)
   hchange=Math.max(hchange,Math.abs(g-h));h=g
  }
 }
 if(details)console.log(label,Math.round(total)+' m',route.length+' nodes',Math.round(hchange*100)+' cm',process.argv.includes('show')?JSON.stringify(route.map(pt=>pt.map(n=>Math.round(n*10)/10))):"")
}
for(let id of ['old','new']){
 let c=campuses[id],w=use(c);groundBase(c);if(id==='old')oldSite();else newSite()
 let props=Object.values(w.batches).flat()
 console.log(id,c.points.length,'points',props.length,'models',w.obs.length,'colliders')
 const ok=t=>t.every(n=>Number.isFinite(n))
 check(props.every(t=>ok([...t[0],...t[1],t[3]])),id,'invalid models')
 check(Object.values(w.faces).every(f=>ok(f.p)&&ok(f.u)),id,'faces')
 check(w.plan.every(t=>!t.x||ok([...t.x,t.w,t.d,t.r])&&t.w>0&&t.d>0),id,'plan')
 if(id==='new'){
  for(const p of [[-191.2,-62],[-191.2,-152],[-191.2,28],[-239.2,-62],[-142,-62]])
   check(w.height(...p)===-.5,'操场与看台底标高',p)
  for(const z of [-98,-34,-75]){
   check(w.clear([-141.2,z],[-135,z],BODY),'台阶、塑胶坡和草坡通行',z)
   for(let i=0;i<=16;i++)check(Math.abs(w.height(-140.94+1.5*i/16,z)-(-.5+i/32))<.08,'东侧坡面高度',z,i)
  }
  for(const s of [-1,1]){
   check(w.solid(-191.2+3.66,-62+s*49.6)&&!w.solid(-191.2+3.66,-62+s*52),'球门内收',s)
  }
  check(w.solid(-191.2,-4)&&w.clear([-195.2,-7],[-187.2,-7],BODY),'南侧器材室与球网间通道')
  for(const s of [-1,1]){
   const from=[-191.2+s*23.6,-117.95],to=[-191.2+s*10,-120]
   check(w.plan.some(p=>p.round>0&&p.w===2*p.round&&p.d===p.w&&len(p.x,from)<.01),'铅球圆形水泥地',s)
   check(w.clear(from,to,BODY)&&w.height(...from)===w.height(...to),'北侧铅球平台与沙地齐平',s)
  }
  const {x,z,a,d,ramp,h}=pingSite
  const local=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
  const tables=w.plan.filter(p=>p.w===2.74&&p.d===1.525)
  check(tables.length===6&&tables.every(p=>w.solid(...p.x)),'六张乒乓球桌')
  for(const u of [-4.2,4.2])for(const v of [-5.3,0,5.3])check(w.solid(...local(u,v)),"球桌中心",local(u,v))
  for(let i=0;i<=80;i++){
   const v=(2*i/80-1)*(d/2+ramp+2),p=local(0,v)
   check(w.walk(...p)&&Math.abs(w.height(...p)-Math.max(ground(...p,id),h*Math.min(1,1-(Math.abs(v)-d/2)/ramp)))<.001,'乒乓区草坡',p)
  }
  check(w.plan.filter(p=>p.w===7.8&&p.d===17).length===2,'网球场数量')
  // 按当前蓝线核对，包含泳馆、食堂与各排宿舍。
  for(const road of lanes){
   for(let i=1;i<road.length;i++)check(w.clear(road[i-1],road[i],BODY),'蓝线道路',road[i])
  }
  const apron=w.plan.find(p=>p.w===18.64)
  check(apron&&Math.abs(apron.x[1]+apron.d/2+170.55)<1e-6&&w.solid(-223,-169.36)&&w.walk(-223,-166.1),'球场南沿齐平')
  for(const z of [-212.5,-182.5])check(w.solid(-222.92,z)&&w.walk(-222.92,z+2)&&w.walk(-222.92,z-2),'网球网',z)
  const level=(x,z)=>ground(x,z,id)
  for(const [x,z] of [[-187,-207],[91,-189],[-117,-320],[-14,-303],[-115,-532],[30,-290],[-66,-282],[-29,-280],[-17,-279],[16,-258],[42,-220]]){
   check(level(x,z)===0,'山脚外场地应与篮球场同高',x,z)
  }
  // 原先的平地现在位于两条道路之间，全段应有坡度。
  for(const x of [-66,-29,-22,-16])check(level(x,-266)>level(x,-270)&&level(x,-270)>0&&level(x,-276)===0,'北侧外坡未接到路边',x)
  check(level(-53,-269)>0&&level(-53,-276)<level(-53,-269),"北梯折返处填土收坡")
  for(const x of [-76,-65,-53,-36,-30]){
   check(level(x,-245)>7,'书院北墙下方缺土',x)
   for(let d=245;d<(x===-53?262:265);d++){
    // 南北采样线斜穿弯道时沿路有纵坡，路内单独核对路面标高。
    const a=roadSection(x,-d,1),b=roadSection(x,-d-1,1)
    if(a.distance<=3.6&&b.distance<=3.6){
     check(Math.abs(level(x,-d)-a.h)<.025&&Math.abs(level(x,-d-1)-b.h)<.025,'书院弯道路面',x,d)
    }else check(level(x,-d)+.02>=level(x,-d-1),'书院北坡反坡',x,d)
   }
  }
  for(const d of [165,190,215]){
   for(let x=-126;x<-78;x++)check(level(x,-d)<=level(x+1,-d)+.01,'环路西侧凹陷',x,d)
  }
  check(!w.plan.some(p=>p.pts?.some(([x,z])=>x===9&&z===-206)),'办公楼后支路仍在地图上')
  for(const path of [courtRoad,academyRoad]){
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],n=Math.ceil((b.s-a.s)*2)
    check(b.h>=a.h,'下坡',b)
    const dx=b.x-a.x,dz=b.z-a.z
    check(Math.abs(dx*b.nx+dz*b.nz)<.05*(b.s-a.s),'路缘横断面偏离法线',b)
    for(let i=0;i<=n;i++){
     const mix=(u,v)=>u+(v-u)*i/n
     const x=mix(a.x,b.x),z=mix(a.z,b.z),h=mix(a.h,b.h)
     const offset=mix(a.half,b.half)-.2
     for(const k of [-offset,0,offset]){
      const u=x+k*mix(a.nx,b.nx),v=z+k*mix(a.nz,b.nz)
      if(path===courtRoad)check(h===0&&!(u<=-142&&v>=-240&&v<=-164),'球场路',u,v)
      check(Math.abs(w.height(u,v)-h)<.025,'路面标高',u,v,h,w.height(u,v))
      if(!k)check(w.walk(u,v,BODY),'路中障碍',u,v)
     }
    }
   }
  }
 }
 let nav=w.nav=new Navigator(w),start=c.start.slice(0,2),index=new Map(c.points.map(p=>[p.id,p]))
 console.time(id)
 for(let p of c.points){
  let b=[p.vx,p.vz]
  check(w.walk(...b,BODY),p.id,"not walkable")
  testRoute(w,route3(w,start,b),id+' → '+p.id,process.argv.includes('show'))
  testRoute(w,route3(w,b,start),p.id+' → '+id,false)
 }
 let last=start
 for(let key of c.tour){
  let p=index.get(key)
  testRoute(w,guidePath(w,last,p),'tour '+p.id,true)
  last=[p.vx,p.vz]
 }
 if(process.argv.includes('all'))for(let p of c.points)for(let q of c.points)if(p!==q)testRoute(w,route3(w,[p.vx,p.vz],[q.vx,q.vz]),p.id+' → '+q.id,false)
 console.timeEnd(id)
}
if(failed)throw Error(failed+' checks failed')
console.log('PASS')
`
eval(esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',platform:'node'}).outputFiles[0].text)

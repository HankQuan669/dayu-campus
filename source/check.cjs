const esbuild=require('esbuild'),fs=require('node:fs')
const src=`import {campuses,len,ground} from './data.js'
import {courtRoad,academyRoad} from './academyRoad.js'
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
  const level=(x,z)=>ground(x,z,id)
  for(const [x,z] of [[-187,-207],[-199,-62],[91,-189],[-117,-320],[-14,-303],[-115,-532],[30,-290],[-53,-269],[-29,-269],[-22,-262.22],[-16,-259.22],[42,-220]]){
   check(level(x,z)===0,'山脚外场地应与球场同高',x,z)
  }
  for(const x of [-76,-53,-30]){
   check(level(x,-245)>7,'书院北墙下方缺土',x)
   for(let d=245;d<265;d++)check(level(x,-d)+.02>=level(x,-d-1),'书院北坡反坡',x,d)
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

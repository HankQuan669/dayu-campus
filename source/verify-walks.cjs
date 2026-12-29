const src=`
import assert from 'node:assert/strict'
import {campuses} from './data.js'
import {use} from './world.js'
import {groundBase} from './landscape.js'
import {Navigator,BODY} from './nav.js'
import {oldSite} from './old.js'
import {stepY,floorY} from './storey.js'
import {campusWalks,trailPath} from './walks.js'
import {schoolAxis} from './dimensions.js'
const w=use(campuses.old)
groundBase(w.data)
oldSite()
w.nav=new Navigator(w)
const bad=[]
for(const [id,list] of Object.entries(campusWalks)){
 const path=[[list[0].vx,list[0].vz]]
 for(let i=1;i<list.length;i++)path.push(...trailPath(path.at(-1),list[i]).slice(1))
 for(const [j,[x,z]] of path.entries())if(id==='axis'){
  assert.equal(x,schoolAxis)
  if(j)assert(z<path[j-1][1])
 }
 for(const d of id==='axis'?[0,.74,-.74]:[0,.27,-.27]){
  for(const line of [path,[...path].reverse()]){
   let total=0,n=0,y=floorY(w,...line[0])
   for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],[c,e]=line[j],len=Math.hypot(c-a,e-b),num=Math.ceil(len/.045)
    total+=len
    for(let i=0;i<=num;i++){
     const t=i/num,x=a+(c-a)*t+(e-b)*d/len,z=b+(e-b)*t-(c-a)*d/len
     const g=stepY(w,x,z,y,BODY)
     n++
     if(g==null||Math.abs(g-y)>.249||Math.abs(g-floorY(w,x,z))>.20){
      bad.push({id,j,d,x,z,g,y,floor:floorY(w,x,z)});break
     }
     y=g
    }
   }
   console.log(id,total.toFixed(2),'m',n,'samples, offset',d)
  }
 }
}
if(bad.length){console.log(bad.slice(0,8));throw Error('blocked '+bad.length)}
console.log('PASS both routes at walking height, both directions')
`
eval(require('esbuild').buildSync({stdin:{contents:src,resolveDir:__dirname},bundle:true,platform:'node',format:'iife',write:false}).outputFiles[0].text)

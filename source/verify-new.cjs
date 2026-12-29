const src=`
import {strict as assert} from 'node:assert'
import {campuses,len} from './data.js'
import {use} from './world.js'
import {groundBase} from './landscape.js'
import {Navigator,guidePath,BODY} from './nav.js'
import {stepY,route3} from './storey.js'
import {newSite} from './new.js'
const c=campuses.new,w=use(c)
groundBase(c);newSite()
w.nav=new Navigator(w)
function follow(path,desc){
 assert(path?.length,desc)
 let y=w.height(...path[0]),count=0,max=0
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],n=Math.ceil(len(a,b)/.067)
  for(let i=0;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
   const next=stepY(w,x,z,y,BODY)
   assert(next!=null,desc+' 堵塞 '+[x,z,y,w.height(x,z)])
   max=Math.max(max,Math.abs(y-next));y=next;count++
  }
 }
 assert(max<.146,desc+' 高差 '+max)
 console.log(desc,count,Math.round(max*100)+'cm')
}
const test=(path,desc)=>{follow(path,desc);follow([...path].reverse(),desc+' 回程')}
const courtFlags=w.flags.filter(q=>Math.abs(q[0][0])<6)
assert.deepEqual(courtFlags.map(q=>q[4]),['school','national','school'])
assert.deepEqual(courtFlags.map(q=>q[5]),[true,false,false])
assert(courtFlags[1][0][1]>courtFlags[0][0][1])
assert(w.flags.some(q=>q[4]==='national'&&Math.abs(q[0][0]+147.28)<.01))
assert(w.badges.some(b=>b.p[2]<-65&&b.gilt))
assert(w.signs.some(o=>o.t==='大余县第二中学'))
for(const x of [-7.62,0,7.62])test([[x,44],[x,13],[x,0],[x,-12]],'大门 '+x)
for(const side of [-1,1]){
 const x=-53+side*12.566
 test([[-53,-137],[-53,-175.5],[x,-175.5],[x,-193.6],[-53,-193.6],[-53,-221]],'书院 '+side)
}
assert.equal(w.walk(-53,-183,BODY),false)
test(route3(w,[-53,-137],[-53,-221]),'书院自动路线')
test(route3(w,[0,45],[0,-74]),'校门到办公楼')
console.log('PASS')
`
eval(require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},platform:'node',format:'iife',write:false,bundle:true}).outputFiles[0].text)

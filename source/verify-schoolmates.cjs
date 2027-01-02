const {run}=require('./dev.cjs'),assert=require('node:assert/strict')
const code=require('esbuild').buildSync({stdin:{contents:"export {orangeDesk,skySpot,seatNear,deskRows} from './decks.js';export {shuffleLines} from './people/dialogue.js'",resolveDir:__dirname},format:'cjs',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,require)
const {orangeDesk:d,skySpot:s,seatNear,deskRows,shuffleLines}=mod.exports
const {b,r}=d,rows=deskRows(b,r)
assert.equal(r.unit,'405')
const cols=rows.columns.map(z=>r.cz+r.axis*z).sort((a,b)=>b-a)
assert.equal(cols[5],d.z)
assert.equal(r.x+r.axis*rows.first,d.x)
const seat=d.x+.365*r.axis
assert(Math.hypot(...seatNear(b,r,seat,d.z).map((v,i)=>v-[seat,d.z][i]))>.55)
const room=b.levels[3].rooms.find(a=>a.unit==='401')
assert(s.x<room.r&&s.x>room.r-.4&&s.z>b.front&&s.z<b.F)
const draw=shuffleLines(7)
const seq=Array.from({length:210},draw)
for(let i=0;i<seq.length;i+=7)assert.equal(new Set(seq.slice(i,i+7)).size,7)
assert(!seq.some((v,i)=>i>0&&v===seq[i-1]))
run(async({page,call,shot,wait})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const at=async(x,z,y,tx,tz)=>{
  await call('view',x,z,Math.atan2(x-tx,z-tz),-.4,y,43);await call('still')
 }
 const line=page.locator('#npcLine')
 await call('jump','li',4,5)
 await at(d.x+.75,d.z+1.05,d.y,d.x,d.z)
 const props=await page.evaluate(()=>{
  const {viewer,camera}=art.session()
  const root=viewer.model.getObjectByName('小橙子')
  const oranges=[1,2,3,4].map(i=>root.getObjectByName('脐橙 '+i).position)
  const gaps=[]
  for(let i=0;i<4;i++)for(let j=0;j<i;j++)gaps.push(oranges[i].distanceTo(oranges[j]))
  const line=document.getElementById('npcLine'),v=camera()
  const said=[],r=Math.random,visit=q=>viewer.neighbors.frame(q,0,true,true)
  try{
   for(let i=0;i<7;i++){
    visit({...v,level:v.level-3.78})
    if(!line.hidden)throw Error('不应隔层触发')
    Math.random=()=>(i+.1)/7;visit(v)
    said.push(line.textContent)
   }
  }finally{Math.random=r}
  return {gaps,said,z:root.getObjectByName('折好的玫瑰金圆眼镜').position.y}
 })
 assert(props.gaps.length===6&&props.gaps.every(x=>x>.086&&x<.09))
 assert(Math.abs(props.z-.792)<.004)
 assert.deepEqual(props.said,['zzz','zzZ…','zZzZ…','我不要学行政管理…','南昌大学一点都不好玩…','回到高中就好了…','嘿嘿，鸭脖好好吃…'].map(v=>'小橙子：'+v))
 await shot('siesta-check')
 await at(d.x,b.front+.45,d.y,d.x,d.z)
 assert(await line.isHidden())
 await call('jump','li',4,1)
 await at(s.x-1.65,s.z+.08,s.y,s.x,s.z)
 assert(await page.evaluate(()=>!!art.session().viewer.model.getObjectByName('芷')?.getObjectByName('画板')))
 assert.equal(await line.textContent(),'芷：要是能有个调色盘…')
 await page.waitForFunction(()=>document.querySelector('#npcLine').textContent==='芷：把天空的颜色取下来就好了…',null,{timeout:4500})
 await at(s.x-1,s.z,s.y-3.78,s.x,s.z)
 await wait(1900)
 assert(await line.isHidden())
 assert.deepEqual(errors,[])
 console.log('PASS B405 (6,1)、桌上眼镜、四枚脐橙、避让座位，走廊画板、两句连读、停留轮换和离开中断')
}).catch(e=>{console.error(e);process.exitCode=1})

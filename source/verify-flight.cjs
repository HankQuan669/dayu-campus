const assert=require('node:assert/strict')
const source=`
import {flightCode,flyBy,canFly,touchdown} from './freeFlight.js'
let n=0
const c=flightCode(()=>null,()=>n++)
const pass=(str,gap)=>{c.reset();[...str].forEach((letter,i)=>c.push('Key'+letter,i*gap))}
pass('CHINESE CANFLY',66)
pass('CHINESECANFLY',1260)
pass('CHINESEXCANFLY',66)
assert.equal(n,0)
pass('CHINESECANFLY',1250)
assert.equal(n,1)
const w={batches:{'box:cream':[[[0,2,0],[.11,4,10],null,0]],'box:wood':[[[-2,2,0],[.11,4,10],null,0]]},height:()=>0,edge:[[-8,-8],[8,-8],[8,8],[-8,8]],walk:()=>true}
const p={x:-4,z:0,y:2}
flyBy(w,p,8,0,0,1.685);assert(p.x<-.12&&p.x>-.5)
flyBy(w,p,0,4,0,1.685);flyBy(w,p,17,0,0,1.685);assert(p.x<8&&p.x>7.7)
flyBy(w,p,0,-10,0,1.685);assert(p.y>=.54)
assert.equal(touchdown(w,p,1.685).level,0)
console.log('PASS 15s, obstacles, edge and ground')
`
eval(require('esbuild').buildSync({stdin:{contents:source,resolveDir:__dirname},platform:'node',bundle:true,format:'iife',write:false}).outputFiles[0].text)
const {run}=require('./dev.cjs')
const code='chinesecanfly'
async function scenario({page,call,ready,wait,shot},touch){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const key=k=>page.keyboard.press(k)
 const pose=()=>call('pose')
 const double=async()=>{await key('Space');await key('Space')}
 const typed=async()=>{for(let l of code)await key(l)}
 await call('view',21,2,1.55,-.14,0)
 if(touch){
  await page.evaluate(()=>{let e=document.querySelector('#inputScheme');e.value='touch';e.dispatchEvent(new Event('change'))})
  await typed()
  await double();assert(!(await pose()).airborne)
  assert(!await page.getByText('本次漫游已解锁飞行',{exact:false}).count())
  console.log('PASS touch excludes cheat');return
 }
 await page.evaluate(()=>{let a=document.createElement('textarea');document.body.append(a);a.focus()})
 await typed();await page.evaluate(()=>document.querySelector('body>textarea').remove())
 await double();assert(!(await pose()).airborne)
 await wait(760)
 await typed()
 assert.equal(await page.locator('#festival').getAttribute('aria-pressed'),'false')
 assert((await page.locator('#hint').textContent()).includes('起飞'))
 await page.mouse.dblclick(514,288)
 await wait(720)
 let p=await pose()
 console.log('launch',p.x,p.y,p.z,p.airborne)
 assert(p.airborne&&p.y>3.1)
 await page.keyboard.down('Shift');await page.keyboard.down('Space');await wait(1300)
 await page.keyboard.up('Space');await page.keyboard.up('Shift')
 assert((await pose()).y>10)
 await call('look',1.2,-.64)
 await shot('fly-old')
 await page.keyboard.down('q');await wait(280);await page.keyboard.up('q')
 await double()
 assert(!(await pose()).airborne)
 await call('site','new');await ready()
 await wait(200)
 const area=await page.evaluate(()=>{
  const v=art.session().viewer
  for(let y=230;y<580;y+=13)for(let x=425;x<835;x+=13){
   if(document.elementFromPoint(x,y)?.id!=='view')continue
   let hit=v.pick(x,y)
   if(hit.pos&&art.session().w.walk(...hit.pos,.4))return [x,y]
  }
 })
 assert(area)
 await page.mouse.dblclick(...area)
 await wait(580)
 if(!(await pose()).airborne)console.log('double tap',area,await pose(),await page.locator('#toast').innerText())
 assert((await pose()).airborne)
 await page.keyboard.down('w');await wait(520);await page.keyboard.up('w')
 await shot('fly-new')
 await double()
 assert(!(await pose()).airborne)
 await page.reload();await ready()
 await call('view',14,2,.5,-.14,0)
 await double();assert(!(await pose()).airborne)
 await call('site','new');await ready()
 await call('view',45.5,-82,1,-.3,0)
 await typed()
 assert.equal((await pose()).x,45.5)
 await double();await wait(450)
 assert((await pose()).airborne)
 await page.evaluate(()=>{let e=document.querySelector('#inputScheme');e.value='touch';e.dispatchEvent(new Event('change'))})
 assert(!(await pose()).airborne)
 assert.deepEqual(errors,[])
 console.log('PASS desktop: input exclusion, unlock, switching campus, reload, take off and land')
}
;(async()=>{
 await run(q=>scenario(q,false))
 await run(q=>scenario(q,true),{width:376,height:707,settings:{hasTouch:true,isMobile:true}})
})()

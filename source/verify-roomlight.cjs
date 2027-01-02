const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,shot,ready,wait})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 async function inspect(site){
  const info=await page.evaluate(()=>{
   const {viewer,w}=art.session(),{materials,field}=viewer.context
   const rooms=field.rooms
   let boxes=0
   for(const {b} of w.decks){
    for(const l of b.levels)for(const r of l.rooms){
     const v={x:r.x,y:b.y(l.f),z:r.cz}
     if(![v.x,v.y,v.z].every(Number.isFinite))continue
     if(rooms.strength(v)<.95)throw Error([b.id,l.f,r.unit,v.x,v.y,v.z].join(' '))
     boxes++
    }
   }
   const keys=['blade','books'].map(k=>materials[k].customProgramCacheKey())
   const floors=w.decks.reduce((n,{b})=>n+b.n+(b.roundOffice?1:0),w.data.id==='old'?1:0)
   return {boxes,keys,floors,slots:rooms.texture.image.height/128*4}
  })
  assert(info.boxes>=10)
  assert(info.slots>=info.floors)
  for(const key of info.keys)assert(key.includes('_field_'+site+'_'))
  console.log(site,info.boxes,'间室内，光照格',info.floors,'/',info.slots)
 }
 await inspect('old')
 await page.keyboard.press('h')
 await call('view',-89.17,-18.415,Math.PI/2-.12,-.212,4.073,67)
 await call('time',2)
 await wait(230)
 await shot('room-light-205')
 const factor=async()=>page.evaluate(()=>{
  const {viewer}=art.session()
  viewer.frame(art.session().camera(),performance.now()/1000,true)
  const person=viewer.scene.getObjectByName('小珊瑚')
  const m=person?.getObjectByProperty('isMesh',true)?.material
  let shader={fragmentShader:'#include <opaque_fragment>',uniforms:{}}
  m.onBeforeCompile(shader,viewer.r)
  const {field}=viewer.context
  return [shader.uniforms.roomLamp?.value,field.rooms.strength({x:35,y:.17,z:0})]
 })
 const [inside,outside]=await factor()
 assert(inside>.75&&inside<=1)
 assert.equal(outside,0)
 // 自动天气下白天遇雨也会开一部分灯，分别核对晴天与雨天。
 await page.evaluate(()=>document.querySelector('[data-weather=sunny]').click())
 await call('time',0)
 await wait(260)
 await call('still')
 assert.deepEqual(await factor(),[0,0])
 await page.evaluate(()=>document.querySelector('[data-weather=rain]').click())
 await call('still')
 const [rainy,dryOutside]=await factor()
 assert(rainy>0&&rainy<inside)
 assert.equal(dryOutside,0)
 await page.evaluate(()=>document.querySelector('[data-weather=sunny]').click())
 await call('time',2)
 await call('view',-16.41,-14.945,Math.PI/2+.07,-.212,11.033,67)
 await shot('room-light-405')
 await call('site','new');await ready()
 await inspect('new')
 await call('time',2);await call('jump','westclass',3,2)
 await shot('room-light-modern')
 assert.deepEqual(errors,[])
 console.log('PASS 教室、扇叶、课本、人物昼夜切换，校外不补光')
},{width:1230,height:650}).catch(e=>{console.error(e);process.exitCode=1})

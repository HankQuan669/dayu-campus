'use strict'
// 两个浏览器上下文互换局域网配对卡，直接核对渲染场景中同学的位置和身体正面。
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
require('../dev.cjs').write('quick')
const dev=fs.readFileSync('captures/dev-quick.html','utf8')
const campus=dev.slice(dev.indexOf('<script id="dayu-campus">'),dev.lastIndexOf('</script>')+9)
const pages=fs.readFileSync('../outputs/大余中学·双校区漫游3.0.html','utf8')
fs.writeFileSync('captures/meet-seats.html',pages.replace(/<script id="dayu-campus">[\s\S]*?<\/script>/,()=>campus))
const file=pathToFileURL(path.resolve('captures/meet-seats.html')).href
const errors=[]
async function open(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:430,height:790}:{width:1280,height:770},hasTouch:mobile,isMobile:mobile})
 await require('../people/fixture.cjs')(p.context(),{classic:false})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.route(/^https?:/,r=>r.abort())
 await p.goto(file+'?walk=1#old/east',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.art&&document.querySelector('#loading').hidden&&!document.querySelector('#friendsBtn').hidden,null,{timeout:65000})
 await p.evaluate(()=>{art.jump('east');art.time(0)})
 p.setDefaultTimeout(20000)
 return p
}
async function pair(a,b){
 for(const p of [a,b]){
  await p.keyboard.press('u')
  await p.fill('#meetName',p===a?'小松':'青竹')
 }
 const transfer=async(from,to)=>{
  await from.waitForSelector('#meetCode:visible')
  await to.fill('#meetPaste',await from.inputValue('#meetCode'))
  await to.click('#meetGo')
 }
 await a.click('#meetLocal')
 await b.click('#meetScan')
 await transfer(a,b)
 await b.click('#meetAccept')
 await transfer(b,a)
 await a.waitForFunction(()=>document.querySelectorAll('#meetRoster strong').length===2)
 await a.click('#meetWalk')
 await b.waitForSelector('#meetRoom',{state:'hidden'})
 console.log('局域网配对完成')
}
async function arrive(p,id,side){
 await p.evaluate(({id,side})=>{
  const {w}=art.session()
  if(id==='bench'){
   const b=w.benches.find(q=>Math.cos(q.angle)<-.99)||w.benches[0]
   art.view(b.x+side*.56*b.c+.94*b.s,b.z-side*.56*b.s+.94*b.c,b.angle,0,b.base)
  }else{
   const [building,unit]=id.split('/')
   const b=w.buildings.find(q=>q.id===building),r=b.levels[1].rooms.find(q=>q.unit===unit)
   art.view(r.x,r.cz+side*.22,0,0,b.y(1))
  }
  art.session().syncLevel()
 },{id,side})
 await p.waitForSelector('#sit:visible')
}
async function take(p){
 await p.click('#sit')
 await p.waitForFunction(()=>art.session().foot.seat)
 return p.evaluate(()=>{
  const {viewer,foot}=art.session()
  art.still()
  const a=viewer.avatar.root
  return {x:a.position.x,y:a.position.y,z:a.position.z,dir:a.rotation.y,seat:foot.seat}
 })
}
async function sample(p){
 return p.evaluate(()=>{
  const {viewer,camera}=art.session()
  const v=camera()
  const actors=viewer.scene.children.filter(q=>q.name==='同游角色'&&q.visible)
  return {x:v.x,y:v.y,z:v.z,yaw:v.yaw,people:actors.map(q=>({x:q.position.x,y:q.position.y,z:q.position.z,dir:q.rotation.y}))}
 })
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
function verifyLocal({seat,x,y,z,dir}){
 const offset=seat.bench?.082:.063
 assert(angle(dir,seat.direction)<1e-5)
 assert(Math.abs(y-seat.floor)<1e-5)
 assert(Math.hypot(x-seat.x+offset*Math.sin(dir),z-seat.z+offset*Math.cos(dir))<1e-5)
}
async function expectSeats(page,expected){
 let sampleView,errors
 const end=Date.now()+9500
 do{
  sampleView=await sample(page)
  const actual=sampleView.people
  if(actual.length===expected.length){
   errors=expected.map(e=>{
    const a=actual.slice().sort((u,v)=>distance(u,e)-distance(v,e))[0]
    return {mm:distance(e,a)*1000,turn:angle(e.dir,a.dir)}
   })
   if(errors.every(d=>d.mm<2&&d.turn<.002))return errors
  }
  await wait(90)
 }while(Date.now()<end)
 assert.fail(JSON.stringify({expected,sampleView,errors}))
}
async function shot(p,name){
 fs.mkdirSync('test-images',{recursive:true})
 await p.screenshot({path:'test-images/meet-seat-'+name+'.jpg',quality:91})
}
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  const a=await open(browser,false),b=await open(browser,true)
  await pair(a,b)
  for(const id of ['li/202','bench','guang/202']){
   const tag=id.split('/')[0]
   await arrive(a,id,-1);await arrive(b,id,1)
   const me=await take(a),peer=await take(b)
   verifyLocal(me);verifyLocal(peer)
   assert(distance(me,peer)>.5)
   const seen=await Promise.all([expectSeats(a,[peer]),expectSeats(b,[me])])
   await a.click('#pkDock [data-run=shot]')
   await a.waitForSelector('#mlFlip:visible')
   assert.equal(await a.inputValue('#mlMode'),'walk')
   await a.click('#mlFlip')
   const group=await expectSeats(a,[me,peer])
   const errors=seen.flat().concat(group)
   console.log('PASS',id,'双向入座与合影，位置误差',Math.max(...errors.map(e=>e.mm)).toFixed(3),'mm，朝向误差',
    (Math.max(...errors.map(e=>e.turn))*180/Math.PI).toFixed(3),'°')
   await shot(a,tag)
   await a.click('#mlExit')
   for(const p of [a,b]){
    await p.click('#sit')
    await p.waitForFunction(()=>!art.session().foot.seat)
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

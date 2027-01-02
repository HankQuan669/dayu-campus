'use strict'
const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
const mod={exports:{}}
const code=require('esbuild').buildSync({stdin:{contents:"export * from './afterClass/patrol.js';export {invitation} from './afterClass/story.js';export {words} from './afterClass/letter.js';export {binWorld,binYaw} from './binPlan.js'",resolveDir:__dirname},bundle:true,platform:'node',write:false,format:'cjs'}).outputFiles[0].text
new Function('module','require',code)(mod,require)
const {advance,arrow,patrolAt,open,roundTrip,start,vision,touched,stopAt,invitation,words,binWorld,binYaw}=mod.exports
assert.equal(invitation({style:0},.499),'去不去打篮球？')
assert.equal(invitation({style:1},0),'去不去打羽毛球？')
assert.equal(invitation({style:0},.5),'去不去小卖部？')
assert.equal(words.length,100)
assert(words.every(w=>/^[\u4e00-\u9fff][，。]?$/.test(w)))
const front=vision({x:1,y:8,angle:0})
assert.equal(stopAt(1,8,1,0),1.9)
assert.equal(stopAt(1,18,1,0),25)
assert(touched(arrow({x:2,y:8,angle:0}),front))
assert(!touched(arrow({x:12,y:8,angle:0}),front))
const circle=vision({x:12,y:18,angle:0})
for(const [x,y] of [[15,18],[13.2,19.7],[25,19]])assert(touched(arrow({x,y,angle:0}),circle))
for(const [x,y] of [[9,18],[12,15.6],[12,21.2]])assert(!touched(arrow({x,y,angle:0}),circle))
for(let i=0;i<roundTrip*75;i++){
 const {x,y}=patrolAt(i/75)
 assert(open(x,y))
}
function play(path,fast=true){
 let s=start(),steps=0
 for(let [x,y,turbo=fast]of path){
  if(y===null)for(let j=0;j<75*x&&!s.result;j++)advance(s,1/75,0,0)
  else while(!s.result&&++steps<2610&&Math.hypot(x-s.x,y-s.y)>.14)advance(s,1/75,x-s.x,y-s.y,turbo)
  if(s.result)break
 }
 return s
}

const win=play([[5.3,35],[5.3,19.3],[10.1,null],[8.2,17.7],[8.3,11.3],[9.64,10.2],[9.64,5],[13,3],[15.45,5.1],[15.47,9.93],[17.6,11.14],[17.9,18.7],[23.64,19.75],[23.62,26.4],[18.5,26.43],[18.5,35.8],[13,37]])
assert.equal(win.result,'home')
assert(win.back&&win.time<27)
const lost=start()
for(let i=0;i<200;i++)advance(lost,1/75,1,-1,true)
assert.equal(lost.result,'caught')
const still=start()
advance(still,1/30,0,0)
assert(!still.started)
console.log('PASS 两种邀请与三种选择、120° 视野、墙后遮挡、折返巡逻、去球场再回来、被发现、正文 100 字')
async function check({page,call,wait}){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,80))})
 const snap=()=>page.evaluate(()=>{
  const {viewer,foot}=art.session()
  return [foot.x,foot.z,foot.yaw,viewer.illumination.minute,viewer.inStory===true,...viewer.paper.lids.map(a=>a.raised)]
 })
 const checkHands=async()=>{
  const {arms,clearance,framed}=await page.evaluate(()=>{
   const {viewer:v}=art.session(),cam=v.cam
   const bucket=v.scene.getObjectByName('班级垃圾桶 · 大号'),root=bucket.parent.parent
   const point=o=>o.getWorldPosition(cam.position.clone())
   const tilt=o=>-cam.up.clone().applyQuaternion(o.getWorldQuaternion(cam.quaternion.clone())).y
   const arms=[]
   root.traverse(o=>{
    if(o.name!=='提桶手腕')return
    const upper=o.parent.getObjectByName('提桶上臂'),fore=o.parent.getObjectByName('提桶小臂')
    const d=point(o).sub(point(upper))
    arms.push([Math.hypot(d.x,d.z),tilt(upper),tilt(fore)])
   })
   const bottom=document.querySelector('.acCaption').getBoundingClientRect().top
   const framed=['右手提桶','左手提桶'].every(name=>{
    const p=point(root.getObjectByName(name)).project(cam)
    return Math.abs(p.x)<.94&&p.y<.94&&(1-p.y)*innerHeight*.5<bottom
   })
   return {arms,clearance:root.worldToLocal(point(bucket)).y,framed}
  })
  assert.equal(arms.length,2)
  for(const [dx,upper,fore] of arms)assert(dx<.04&&upper>.97&&fore>.97,'提桶时手腕应落在肩下，两段手臂自然下垂')
  assert(clearance>.03,'桶底需要离地')
  assert(framed,'双手应在画面内且高于字幕')
 }
 const scene=name=>page.waitForSelector('#afterClass[data-scene="'+name+'"]',{timeout:18000})
 const shot=name=>page.screenshot({path:'captures/after-class-'+name+'.jpg',quality:90})
 for(let [i,choice] of ['room','shop','play'].entries()){
  const p=binWorld(i===1?-1.46:-3.65,2.62)
  await call('view',p.x,p.z,binYaw,-.325,0,65)
  await call('still');await wait(200)
  const before=await snap()
  await page.keyboard.press('e')
  await scene('ask')
  assert.equal(await page.locator('.acChoices button:visible').count(),3)
  await require('./verify-labels.cjs').checkPanel(page,'.acChoices')
  if(!i){
   await wait(870);await checkHands();await shot('ask')
   await page.setViewportSize({width:390,height:810})
   await wait(710);await checkHands();await shot('phone')
   await page.setViewportSize({width:844,height:390})
   await wait(440);await checkHands();await shot('short')
   await page.setViewportSize({width:960,height:600})
  }
  await page.click('[data-to="'+choice+'"]')
  await scene(choice)
  if(!i){await wait(710);await checkHands();await shot('walking')}
  if(choice==='play'){
   await scene('map');await shot('map')
   await page.setViewportSize({width:390,height:810})
   await wait(270)
   await page.keyboard.down('Shift');await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowRight')
   await page.waitForSelector('.routeHint.shout',{timeout:14000})
   for(const k of ['Shift','ArrowRight','ArrowUp'])await page.keyboard.up(k)
   await scene('letter')
   const edge=page.locator('.writeEdge button')
   await edge.tap()
   assert.equal(await page.locator('.inked').count(),1)
   await page.evaluate(()=>{for(let j=0;j<98;j++)document.querySelector('.writeEdge button').click()})
   await wait(260)
   assert.equal(await page.locator('.inked').count(),99)
   await shot('letter')
   await edge.tap()
   assert.equal(await page.locator('.inked').count(),100)
  }else{
   const expected=choice==='room'?'带我一个':'算了回去吧'
   await page.waitForFunction(text=>document.querySelector('.acCaption span')?.textContent.includes(text),expected,{timeout:50000})
   if(choice==='room')await page.waitForFunction(()=>document.querySelector('.acCaption')?.hidden)
   await wait(860);await shot(choice)
  }
  await page.waitForSelector('#afterClass',{state:'detached',timeout:24000})
  assert.deepEqual(await snap(),before)
 }
 assert.deepEqual(errors,[])
 console.log('PASS 两个大箱、回教室与院门、转屏操控、检讨 100 次、恢复原时间与位置')
}
if(!process.argv.includes('--sim'))run(check,{width:960,height:600,settings:{hasTouch:true}}).catch(e=>{console.error(e);process.exitCode=1})

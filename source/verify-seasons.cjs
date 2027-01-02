'use strict'
const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
const lib={}
const {outputFiles}=require('esbuild').buildSync({stdin:{contents:"export * from './atmosphere.js';export * from './leafSound.js';export * from './leafLitter.js'",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false})
new Function('module',outputFiles[0].text)(lib)
const {weatherAt,dryStep,leafField}=lib.exports

let snow=0,winter=0
for(let d=Date.UTC(2000,0,1)/86400000;d<Date.UTC(2100,0,1)/86400000;d++){
 const m=new Date(d*86400000).getUTCMonth()
 for(let slot=0;slot<6;slot++){
  const {weather}=weatherAt(d,slot*240+120)
  if(m===11||m<2){winter++;snow+=+(weather==='snow')}
  else assert.notEqual(weather,'snow')
 }
}
console.log('冬季自动降雪时段',snow,'/',winter,(100*snow/winter).toFixed(3)+'%')
assert(snow/winter>.003&&snow/winter<.007)
for(const rate of [22050,44100,48000]){
 const a=dryStep(rate,1),b=dryStep(rate,2)
 assert.equal(a.length,Math.floor(rate*.21))
 assert(a.every(Number.isFinite)&&Math.max(...a)>.12&&Math.max(...a)<2)
 assert.notDeepEqual(a,b)
}
const test=trees=>leafField({data:{bounds:[-30,-30,30,30],id:'old'},trees})
const single=test([[0,0,4]]),row=test([[-4,0,4],[4,0,4],[0,6,4]])
assert(single.sample(.3,0,0)>single.sample(4,0,0)*2)
assert(row.sample(0,0,0)>single.sample(4,0,0)*2)
assert.equal(row.sample(0,0,4),0)
assert.equal(row.sample(22,2,0),0)
console.log('PASS 单树、密林、开阔地、楼上和三种音频采样率')

run(async({page,call,wait,ready})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 // 只统计真实的碎叶短音，猫叫和其他振荡器不计。测试过程中不向扬声器输出声音。
 await page.evaluate(()=>{
  window.footfalls=0
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(Math.abs(this.buffer?.duration-.21)<.001){window.footfalls++;this.disconnect()}
   return start.apply(this,args)
  }
 })
 const season=async s=>{
  await page.evaluate(s=>{
   document.querySelector('#seasons button:nth-child('+s+')').click()
   document.querySelector('[data-weather=sunny]').click()
  },s)
  await wait(600)
 }
 await call('view',67.55,5.58,Math.PI/2,-.25)
 await season(3)
 const check=()=>page.evaluate(()=>{
  const {viewer:v,foot,camera}=art.session()
  v.frame(camera(),1,true)
  const {weather}=v.context
  const banks=v.model.getObjectByName('树脚的落叶')
  return [v.illumination.season,v.illumination.snow,weather.litter.sample(foot.x,foot.z,foot.level),banks.visible,banks.count,v.r.getContext().getError()]
 })
 const first=await check()
 assert(first[0]===2&&!first[1]&&first[2]>.105&&first[3]&&first[4]&&first[5]===0)
 const count=()=>page.evaluate(()=>window.footfalls)
 const travel=async()=>{
  const p=await call('pose')
  await page.focus('#view')
  await page.keyboard.down('w')
  try{await page.waitForFunction(x=>art.session().foot.x<x-1.25,p.x,{timeout:16000})}
  catch(e){console.log('位置',await page.evaluate(()=>{
   const {foot,w}=art.session()
   return [foot.x,foot.z,foot.yaw,document.activeElement.id,document.querySelector('dialog[open]')?.id,w.walk(foot.x-.16,foot.z,.33),window.footfalls]
  }));throw e}
  finally{await page.keyboard.up('w')}
  await wait(290)
 }
 await travel()
 const at=await count()
 assert(at>0,'树下行走没有发出声音')
 await wait(610)
 assert.equal(await count(),at)
 const ambient=async checked=>page.evaluate(checked=>{
  const field=document.querySelector('#natureSound')
  field.checked=checked;field.dispatchEvent(new Event('change'))
 },checked)
 await ambient(false)
 await call('view',67.55,5.58,Math.PI/2,-.25);await travel()
 assert.equal(await count(),at)
 await ambient(true)
 await call('view',67.55,5.58,Math.PI/2,-.25)
 await page.keyboard.press('Space')
 await wait(530)
 assert.equal(await count(),at)
 await call('view',66.6,-1.72,Math.PI/2,-.25)
 await travel()
 assert.equal(await count(),at)
 await season(4)
 assert.deepEqual((await check()).slice(0,2),[3,false])
 await season(2)
 await call('view',67.55,5.58,Math.PI/2,-.25);await travel()
 assert.equal(await count(),at)
 assert(!(await check())[3])
 await season(3)
 await call('site','new');await ready()
 await call('view',-177.7,-165.5,0,-.2)
 const other=await check()
 assert(other[0]===2&&!other[1]&&other[2]>.1&&other[3]&&other[4]>0&&other[5]===0)
 assert.deepEqual(errors,[])
 console.log('PASS 行道树、两校落叶、原地停步、起跳、空路、夏天、环境音效、切换校区',at,other)
},{width:835,height:521,liveClock:true,clock:new Date('2026-10-15T05:30:00Z'),settings:{timezoneId:'Asia/Shanghai'}}).catch(e=>{console.error(e);process.exitCode=1})

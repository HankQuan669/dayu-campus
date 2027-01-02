'use strict'
const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
const {buildSync}=require('esbuild')
const {outputFiles}=buildSync({stdin:{resolveDir:__dirname,contents:`
 import {campuses} from './data.js'
 import {use} from './world.js'
 import {groundBase} from './landscape.js'
 import {oldSite} from './old.js'
 import {newSite} from './new.js'
 import {shoeFloor} from './people/footing.js'
 import {patrol,residents,routes,gateCats,dryCorners} from './people/catPaths.js'
 import {refuge} from './people/catShelter.js'
 import {coats} from './art/catCoat.js'
 import {feline} from './art/feline.js'
 import * as T from 'three'
 export {patrol,residents,routes,gateCats,shoeFloor,coats,feline,T,refuge,dryCorners}
 export function build(k){
  const c=campuses[k],w=use(c)
  groundBase(c);(k==='new'?newSite:oldSite)()
  return w
 }`},write:false,bundle:true,format:'cjs',platform:'node'})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {build,patrol,residents,routes,gateCats,shoeFloor,coats,feline,T}=mod.exports
let seed=94
const rng=()=>((seed=seed*16807%2147483647)-1)/2147483646
const oldNames=['花花','小梨花','白手套','黑猫警长','小三花','咪咪','小白','胖菊']
const shelters={}
for(const k of ['old','new']){
 const w=build(k),floor=shoeFloor(w)
 for(let n=0;n<128;n++){
  const animals=residents(w,rng)
  assert.equal(animals.length,12)
  assert.equal(new Set(animals.map(a=>a.id)).size,animals.length)
  if(k==='old'){
   assert.deepEqual(animals.map(a=>a.name).filter(Boolean).sort(),oldNames.slice().sort())
   assert(animals.find(a=>a.id==='tabby').roads)
   assert.deepEqual(animals.filter(a=>a.pair).map(a=>a.name),['小白','胖菊'])
  }else{
   assert(animals.every(a=>!a.name))
   assert.equal(animals.filter(a=>a.roads).length,4)
   assert.deepEqual(animals.filter(a=>a.pair).map(a=>a.pose),['crouch','arch'])
   for(const {spot:p} of animals.filter(a=>a.pair)){
    assert(!w.walk(p.x,p.z,.25))
    assert(Math.abs(floor(p.x,p.z,0)-p.y)<.002)
   }
  }
  const sleepers=animals.filter(a=>a.spot&&!a.pair)
  assert.equal(sleepers.length,6)
  assert.equal(sleepers.filter(a=>a.spot.roof).length,3)
  assert.equal(new Set(sleepers.map(a=>a.pose)).size,4)
  for(const {spot:p} of sleepers)assert(w.walk(p.x,p.z,.25)&&Math.abs(floor(p.x,p.z,0)-p.y)<.22)
 }
 shelters[k]=mod.exports.dryCorners(w)
 const {pack,frame}=mod.exports.refuge(w,rng)
 for(const climate of [{},{rain:.5},{snow:true},{}]){
  const wet=!!(climate.rain||climate.snow)
  frame({ground:false},climate,0,true,true)
  assert.equal(new Set(pack.map(a=>a.p)).size,pack.length)
  for(const a of pack){
   if(wet){
    const p=a.p,b=w.buildings.find(b=>b.id===p.roof)
    assert(b&&Math.abs(b.y(0)-p.y)<.01&&p.z>=b.front&&p.z<b.F)
    if(!a.home.roof)assert.equal(a.state,'sit')
   }else assert.equal(a.p,a.home)
  }
  if(k==='new')assert.equal(w.walk(0,gateCats[0][1],.25),wet)
 }
 const pair=pack.find(a=>a.pair),near={...pair.p,level:0,ground:true}
 frame(near,{rain:.64},.05,false,true)
 assert(pair.path&&pair.state==='walk')
 for(let i=0;i<720;i++){
  const {x,z}=pair.p
  frame(near,{snow:true},.1,false,true)
  assert(Math.hypot(pair.p.x-x,pair.p.z-z)<.34)
 }
 assert(pair.state==='sit'&&pair.p.roof)
 frame(near,{},.12,true,true)
 if(k==='new'){
  assert(!w.walk(0,gateCats[0][1],.25))
  for(const x of [-1,1.65])for(let z=-13;z>=-20;z-=.05)assert(w.walk(x,z,.25))
 }
 let places=0
 for(const list of routes(k)){
  const walker=patrol(list,rng)
  for(let i=0;i<1500;i++){
   const {x,z}=walker.p
   walker.advance(.15)
   assert(Math.hypot(x-walker.p.x,z-walker.p.z)<.16)
  }
  for(const path of list)for(let j=1;j<path.length;j++){
   const [u,v]=path[j-1],dx=path[j][0]-u,dz=path[j][1]-v,steps=Math.ceil(10*Math.hypot(dx,dz))
   for(let i=0;i<=steps;i++){
    const x=u+dx*i/steps,z=v+dz*i/steps,y=w.height(x,z)
    assert(!w.solid(x,z,.4,y+.125),k+' '+x+','+z)
    assert(Math.abs(floor(x,z,y)-y)<.22)
    places++
   }
  }
 }
 console.log('PASS',k,places,'positions, 128 visits')
}
for(const id of Object.keys(coats))for(const posture of ['walk','curl','loaf','arch','crouch','stretch','side','sit']){
 const q=feline(id,posture)
 for(let i=0;i<6;i++){
  const show=['arch','crouch'].includes(posture)
  q.frame(i*.201,i*1.12,posture==='walk'?1:0,show?.74:0,show?i/5:0,show?1-i/5:0,show?i/5:0)
  const box=new T.Box3().setFromObject(q.root,true)
  assert(Number.isFinite(box.max.y)&&box.max.y<.65&&box.min.y>-.035&&box.min.y<.025,id+' '+posture+' '+box.min.y)
 }
}
async function test({page,call,shot,wait,ready}){
 let errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,220))})
 // 旁路测量实际输出，不替换振荡器、扬声器或系统音量设置。
 await page.evaluate(()=>{
  const state=window.catSound={calls:0,peaks:[],ends:0}
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(...args){
   const result=connect.apply(this,args)
   if(this instanceof GainNode&&args[0]===this.context.destination){
    const ctx=this.context,sampler=ctx.createAnalyser(),buffer=new Float32Array(1024)
    connect.call(this,sampler)
    const end=()=>{
     if(ctx.state==='closed'){state.ends++;return}
     sampler.getFloatTimeDomainData(buffer)
     if(Math.max(...buffer)>.00005)state.peaks.push(performance.now())
     setTimeout(end,34)
    }
    end()
   }
   return result
  }
  const start=OscillatorNode.prototype.start
  OscillatorNode.prototype.start=function(...args){
   if(this.type==='triangle')state.calls++
   return start.apply(this,args)
  }
 })
 const listen=async wanted=>{
  await page.waitForFunction(n=>window.catSound.calls>=n&&window.catSound.peaks.length>0,wanted,{timeout:4000})
  assert.equal(await page.evaluate(()=>window.catSound.calls),wanted)
 }
 const cover=async site=>{
  const {sits,open,exposed}=await page.evaluate(corners=>{
   const {viewer:v,camera,w}=art.session(),a=v.illumination
   v.setTime({...a,rain:.7,snow:false})
   v.cats.frame(camera(),performance.now()/1000,true,true,v.illumination)
   const u=v.context.weather.uniforms,t=u.snowMask.value.renderTarget,e=u.extent.value
   const px=new Uint8Array(4),exposed=[]
   for(const p of corners)for(const dx of [-.25,0,.25])for(const dz of [-.25,0,.25]){
    const x=Math.floor((.5+(p.x+dx-e.x)/e.z)*t.width)
    const y=Math.floor((.5-(p.z+dz-e.y)/e.z)*t.height)
    v.r.readRenderTargetPixels(t,x,y,1,1,px)
    if(128-(px[1]*256+px[2])*154/65535<p.y+2.35)exposed.push([p.x,p.z])
   }
   const sits=v.cats.pack.filter(a=>a.state==='sit').length,open=w.walk(0,-16.36,.25)
   v.setTime(a)
   v.cats.frame(camera(),performance.now()/1000,true,true,a)
   return {sits,open,exposed}
  },shelters[site])
  assert.deepEqual(exposed,[])
  assert.equal(sits,9)
  if(site==='new')assert(open)
  console.log('PASS',site,'雨雪遮挡',shelters[site].length,'处')
 }
 const reset=()=>page.evaluate(()=>{window.catSound.peaks.length=0})
 const mute=on=>page.evaluate(on=>{
  const pick=document.querySelector('#natureSound')
  pick.checked=!on;pick.dispatchEvent(new Event('change'))
 },on)
 const aim=async(x,z,tx,tz,y,fov=46,level=0)=>{
  await call('view',x,z,Math.atan2(x-tx,z-tz),Math.atan2(y-level-1.685,Math.hypot(x-tx,z-tz)),level,fov)
  await call('still');await wait(200)
 }
 const state=()=>page.evaluate(()=>{
  const {viewer}=art.session()
  return {line:document.querySelector('#npcLine').textContent,vis:viewer.model.children.filter(o=>o.isGroup&&o.visible).map(o=>[o.name,o.children.some(q=>q.isSprite&&q.visible)])}
 })
 const clear=()=>page.evaluate(()=>{
  document.querySelector('[data-weather=sunny]').click()
  const {viewer:v,camera}=art.session()
  v.cats.frame(camera(),performance.now()/1000,true,true,{})
 })
 await clear()
 await aim(92.1,.5,92,6.74,.32)
 await page.keyboard.press('x')
 await aim(92.1,4.28,92,6.74,.33)
 let result=await state()
 assert.match(result.line,/老吴老吴老吴/)
 await listen(3)
 assert.equal(result.vis.filter(a=>['小白','胖菊'].includes(a[0])&&a[1]).length,2)
 await shot('pair400',35)
 await page.keyboard.press('h');await wait(2650)
 await shot('pair400-clean',80)
 assert(!(await state()).vis.some(a=>['小白','胖菊'].includes(a[0])&&a[1]))
 await aim(92.1,4.28,92,6.74,.33,45,3.8)
 assert(!(await state()).line)
 await page.keyboard.press('h')
 await call('jump','ying',1)
 await aim(13.4,-10.28,13.75,-11.63,.31,35,.173)
 assert((await state()).vis.some(([n,on])=>oldNames.includes(n)&&on))
 await shot('curl400')
 await aim(13.4,-10.28,13.75,-11.63,4.36,35,4.253)
 assert(!(await state()).vis.some(([n,on])=>oldNames.includes(n)&&on))
 await cover('old')
 await call('site','new');await ready();await clear()
 await aim(.26,-9.8,.32,-16.36,.32)
 await reset()
 await aim(.26,-13.85,.32,-16.36,.32)
 const quarrel=await state()
 assert.equal(quarrel.line,'两只猫：老吴老吴老吴')
 await listen(6)
 assert.equal(quarrel.vis.filter(([n,on])=>n==='猫'&&!on).length,2)
 await shot('gatecats401')
 await aim(0,0,0,-10,.52)
 await page.waitForFunction(()=>window.catSound.ends>=2)
 await mute(true);await reset()
 await aim(.26,-13.85,.32,-16.36,.32)
 assert.equal((await state()).line,quarrel.line)
 assert.deepEqual(await page.evaluate(()=>[window.catSound.calls,window.catSound.peaks.length]),[6,0])
 await aim(0,0,0,-10,.52)
 await mute(false);await aim(.26,-13.85,.32,-16.36,.32)
 await listen(9)
 assert.equal((await state()).line,quarrel.line)
 await mute(true)
 await page.waitForFunction(()=>window.catSound.ends>=3)
 await mute(false)
 console.log('PASS 两校区老吴三连实际音频、静音、离开、重遇')
 await aim(0,0,0,-10,.52)
 await aim(.26,-13.85,.32,-16.36,.32)
 await listen(12)
 const ends=await page.evaluate(()=>window.catSound.ends)
 await page.keyboard.press('Shift+n')
 await page.waitForFunction(n=>window.catSound.ends>n,ends)
 const hidden=await state()
 assert(!hidden.line&&!hidden.vis.some(([name])=>name==='猫'))
 await page.keyboard.press('Shift+n')
 await listen(15)
 assert.equal((await state()).line,quarrel.line)
 for(const start of [-.24,0,.26,.32,.88])for(const dest of [-1.1,1.74]){
  await call('view',start,-13.85,0,-.4)
  const [stop,end]=await page.evaluate(dest=>{
   const {foot,moveBy}=art.session()
   moveBy(0,-4);const stop=foot.z
   moveBy(dest-foot.x,0);moveBy(0,-4)
   return [stop,foot.z]
  },dest)
  assert(stop>-16.36&&stop<-15.5&&end<-18,[start,dest,stop,end].join())
 }
 await aim(0,0,0,-10,.52)
 assert(!(await state()).line)
 await aim(-68.5,-71.94,-68.68,-73.385,.30,35,.173)
 assert(await page.evaluate(()=>art.session().viewer.cats.pack.some(a=>a.cat?.root.visible&&a.p.x===-68.68&&!a.tag)))
 await shot('anon400')
 await cover('new')
 assert.deepEqual(errors,[])
 console.log('PASS 相遇、字幕、隔层、无界面、新校区不显示名字')
}
if(!process.argv.includes('--sim'))run(test,{width:1024,height:640}).catch(e=>{console.error(e);process.exitCode=1})

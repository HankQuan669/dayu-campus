'use strict'
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{run}=require('./dev.cjs')
const lib={}
const part=esbuild.buildSync({stdin:{contents:"export * from './atmosphere.js';export * from './nightZones.js'",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false})
new Function('module',part.outputFiles[0].text)(lib)
const {atmosphere,weatherAt,skies,lightZones,skyGlow,civilDay}=lib.exports
const serial=civilDay(new Date(2026,0,1)),seen=new Set()
for(let d=0;d<366;d++){
 let old=weatherAt(serial+d-1,1439)
 for(let i=0;i<1440;i++){
  const a=weatherAt(serial+d,i)
  seen.add(a.weather)
  for(const k of ['overcast','rain','snowDepth']){
   assert(a[k]>=0&&a[k]<=1)
   assert(Math.abs(a[k]-old[k])<.041)
  }
  old=a
 }
 for(const minute of [0,322,710,1058,1439]){
  const sample=atmosphere(minute,d+1,0,serial+d)
  for(const n of [sample.sky,sample.amb,sample.key,sample.glow,sample.far,...sample.leafTint])assert(Number.isFinite(n))
  const other=atmosphere(minute,d+1,.5,serial+d)
  assert.equal(sample.weather,other.weather)
  assert.equal(sample.palette,other.palette)
 }
}
assert.equal(seen.size,4)
assert.equal(skies.length,8)
assert.equal(new Set(skies.map(s=>s.id)).size,8)
for(const school of ['old','new']){
 for(const [area,x,z,,,v] of lightZones[school]){
  const glow=skyGlow(school,x,z)
  assert(glow>=0&&glow<=1)
  if(v<.1)assert(glow<.12,area)
  if(v>.84)assert(glow>.81,area)
 }
}
console.log('PASS 366 天逐分钟天气连续、双校区的天空与 23 处预设灯光')
async function desktop(){
 await run(async({call,click,page,wait,shot})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const sample=()=>page.evaluate(()=>{
   const v=art.session().viewer,a=v.illumination
   return {minute:a.minute,weather:a.weather,palette:a.palette,stars:v.night.points.visible,
    chart:v.night.chart.visible,glow:v.localLight,rain:v.winter.rain?.visible||false,
    loaded:!!v.winter.flakes,tween:!!v.lightTransition,gl:v.r.getContext().getError()}
  })
  await call('position','eveningyard')
  await click('time')
  await page.click('[aria-controls=weatherPage]')
  const tick=(await sample()).minute
  for(const name of ['rain','overcast','sunny']){
   await page.click('#weatherChoices [data-weather='+name+']')
   await wait(590);await call('still')
   const data=await sample()
   assert.equal(data.minute,tick)
   assert.equal(data.weather,name)
   assert(!data.tween&&data.gl===0)
   assert.equal(data.rain,name==='rain')
  }
  assert(!(await sample()).loaded)
  for(const {id} of skies){
   await page.click('[data-sky='+id+']')
   assert.equal((await sample()).palette,id)
  }
  await click('skyNext')
  assert.notEqual((await sample()).palette,skies.at(-1).id)
  await click('clockClose')
  await call('view',182,-9,-.7,.68,null,75)
  await call('time',2)
  await click('time')
  await page.click('[aria-controls=starPage]')
  await wait(650);await call('still')
  assert((await sample()).glow>.91)
  await click('starGuide')
  assert((await sample()).stars&&(await sample()).chart)
  await click('showStars')
  assert(!(await sample()).stars&&!(await sample()).chart)
  await click('watchSky')
  await wait(750);await call('still')
  assert((await sample()).stars&&!(await sample()).chart)
  assert((await sample()).glow<.08)
  assert.match(await page.innerText('#hint'),/H 隐藏界面/)
  await page.keyboard.press('h')
  assert(await page.isVisible('#overlayHelp'))
  await page.waitForSelector('#overlayHelp',{state:'hidden'})
  assert(!await page.isVisible('#ui'))
  await page.keyboard.press('h')
  assert(await page.isVisible('#ui'))
  await click('help')
  await click('hideView')
  assert(!await page.isVisible('#ui'))
  await page.keyboard.press('Escape')
  assert(await page.isVisible('#ui'))
  assert.deepEqual(errors,[])
  console.log('PASS 临时取景改天气、雨停、八种霞光、星图开关、明暗区和 H 提示')
 },{width:1080,height:680,clock:new Date('2026-07-15T04:00:00Z'),settings:{timezoneId:'Asia/Shanghai'}})
}
async function mobile(){
 await run(async({call,page,click,wait,shot})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await call('jump','east')
  await click('time')
  for(const [width,height] of [[320,516],[390,682],[760,325],[844,368]]){
   await page.setViewportSize({width,height})
   for(const tab of ['timePage','weatherPage','starPage']){
    await page.locator('[aria-controls='+tab+']').tap()
    await wait(260)
    const dims=await page.locator('#clockPanel').evaluate(p=>{
     const r=p.getBoundingClientRect()
     return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom,p.clientWidth-p.scrollWidth]
    })
    assert(dims.every(n=>n>=-1),[width,height,tab,...dims].join(' '))
    if(tab==='weatherPage'&&width>height)assert(await page.locator('#skyPalette').evaluate(el=>
     el.getBoundingClientRect().bottom<=document.getElementById('clockPanel').getBoundingClientRect().bottom
    ),'横屏预览要能看全两排霞光')
    if(width===390||width===760)await shot('climate-'+width+'-'+tab)
   }
   assert(!(await page.isVisible('#dock')))
   await page.locator('[aria-controls=weatherPage]').tap()
   await page.locator('[data-sky=rose]').tap()
   assert(await page.evaluate(()=>art.session().viewer.illumination.palette==='rose'&&!art.session().viewer.lightTransition))
   await page.locator('[aria-controls=starPage]').tap()
  }
  await click('clockClose')
  await page.setViewportSize({width:390,height:682})
  await page.tap('#help');await page.tap('#hideView')
  assert(await page.isVisible('#showui'))
  await page.tap('#showui')
  assert(await page.isVisible('#ui'))
  assert.deepEqual(errors,[])
  console.log('PASS 手机非全屏、横竖屏、减弱动态和恢复界面')
 },{width:390,height:682,clock:new Date('2026-07-15T04:00:00Z'),settings:{timezoneId:'Asia/Shanghai',hasTouch:true,isMobile:true,reducedMotion:'reduce'}})
}
desktop().then(mobile).catch(error=>{console.error(error);process.exitCode=1})

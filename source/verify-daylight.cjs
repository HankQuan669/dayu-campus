const {run}=require('./dev.cjs')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const code=buildSync({entryPoints:['sunlight.js'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text
const out={}
new Function('module',code)(out)
const {timeText,presetMinute,campusLight,sunlightHours}=out.exports
assert(sunlightHours(172).rise<sunlightHours(355).rise)
assert(sunlightHours(172).set>sunlightHours(355).set)
for(const day of [1,80,172,266,355,366])for(const angle of [16.69,31].map(d=>d*Math.PI/180)){
 for(let i=0;i<3;i++)assert.equal(campusLight(presetMinute(i,day),day,angle).phase,i)
 let prev=campusLight(-1,day,angle)
 for(let i=0;i<1440;i++){
  const light=campusLight(i,day,angle)
  for(const v of [...light.sun,...light.direction,light.amb,light.key,light.sky,light.cloud,light.stars,light.day])assert(Number.isFinite(v))
  assert(Math.abs(Math.hypot(...light.sun)-1)<1e-6)
  assert(Math.abs(light.sun[1]-prev.sun[1])<.005&&Math.abs(light.day-prev.day)<.025)
  if(i===0)assert(light.stars>.9&&light.sun[1]<0&&light.day===0)
  if(i===744)assert(light.sun[1]>.6&&light.stars===0&&light.day===1)
  if(i===light.rise||i===light.set){
   assert(Math.abs(light.sun[1])<.003)
   assert.equal(Math.sign(light.sun[0]*Math.cos(angle)+light.sun[2]*Math.sin(angle)),i===light.rise?1:-1)
  }
  prev=light
 }
}
assert.equal(campusLight(1440,1).minute,0)
console.log('PASS 逐分钟检查两校太阳方向、亮度、跨日和四季长短')
async function test(width,height,timezoneId,liveHour,mobile){
 await run(async({page,call,ready,click,shot})=>{
  const minute=()=>page.evaluate(()=>art.session().viewer.illumination.minute)
  const set=m=>page.clock.setFixedTime(new Date('2026-12-29T10:'+String(m).padStart(2,'0')+':12Z'))
  const waitFor=m=>page.waitForFunction(m=>art.session().viewer.illumination.minute===m,m,{timeout:6000})
  assert.equal(await minute(),liveHour*60+3)
  await click('time')
  const open=page.locator('#clockPanel')
  assert(await open.isVisible())
  assert.equal(await page.inputValue('#clockValue'),timeText(liveHour*60+3))
  assert.equal(await page.getAttribute('#clockLive','aria-checked'),'true')
  await set(4);await waitFor(liveHour*60+4)
  const fits=()=>open.evaluate(o=>{
   const r=o.getBoundingClientRect()
   return r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5&&o.scrollWidth<=o.clientWidth+1
  })
  assert(await fits())
  await shot('clock-'+width,180)
  await page.locator('#clockValue').fill('07:23')
  assert.equal(await minute(),443)
  assert.equal(await page.getAttribute('#clockLive','aria-checked'),'false')
  await set(8)
  await page.locator('#clockRange').press('ArrowRight')
  assert.equal(await minute(),444)
  await page.locator('#clockRange').press('End')
  assert.equal(await minute(),1439)
  await page.locator('#clockRange').press('Home')
  assert.equal(await minute(),0)
  await page.locator('#clockValue').fill('13:47')
  await page.keyboard.press('Escape')
  assert(!await open.isVisible())
  await click('festival')
  assert.equal(await minute(),1260)
  await click('festival')
  assert.equal(await minute(),827)
  await call('site','new');await ready()
  assert.equal(await minute(),827)
  await click('time')
  await click('clockLive')
  assert.equal(await minute(),liveHour*60+8)
  assert.equal(await page.getAttribute('#clockLive','aria-checked'),'true')
  await page.locator('[data-phase="1"]').click()
  assert.equal(await page.evaluate(()=>art.session().viewer.illumination.name),'黄昏')
  if(mobile){
   await page.setViewportSize({width:height,height:width})
   assert(await fits())
  }
  await click('clockClose')
  console.log('PASS',width,timezoneId,'同步、手动、跨日端点、临时夜景和切校区')
 },{width,height,liveClock:true,clock:new Date('2026-12-29T10:03:12Z'),settings:{timezoneId,isMobile:mobile,hasTouch:mobile}})
}
;(async()=>{
 await test(1250,754,'Asia/Shanghai',18,false)
 await test(360,648,'America/Los_Angeles',2,true)
})().catch(e=>{console.error(e);process.exitCode=1})

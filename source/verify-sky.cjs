const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {run}=require('./dev.cjs')
const {unzlibSync}=require('fflate')
const bundle=buildSync({stdin:{contents:`
 export {direction,localSky} from './nightSky.js'
 export {catalog} from './skyCatalog.js'
 export {band} from './galacticBand.js'`,resolveDir:__dirname},bundle:true,write:false,format:'cjs',platform:'node'})
const output={}
new Function('module',bundle.outputFiles[0].text)(output)
const {direction,localSky,catalog,band}=output.exports
const rad=Math.PI/180
assert.equal(catalog.length,5044)
assert(catalog.every(row=>row.every(Number.isFinite)))
const stars=new Map(catalog.map(([id,ra,dec])=>[id,direction(ra,dec)]))
const mw=unzlibSync(Buffer.from(band,'base64'))
assert.equal(mw.length,1024*512)
function intensity(ra,dec){
 return mw[Math.floor((.5-dec/180)*512)*1024+Math.floor(((ra/360+1.5)%1)*1024)]
}
assert(intensity(266.4,-29)>intensity(192.86,27.13))
for(const angle of [16.69*rad,31*rad]){
 const sky=(day,minute)=>localSky(2026,day,minute,angle)
 const altitude=(id,day)=>stars.get(id).clone().applyMatrix3(sky(day,22*60).matrix).y
 assert(altitude(32349,15)>.5&&altitude(32349,196)<0)
 assert(altitude(91262,196)>.8&&altitude(91262,15)<0)
 for(const day of [1,91,182,273,365])for(const m of [0,360,720,1080]){
  const {matrix,moon,sun,lit}=sky(day,m)
  const pole=stars.get(11767).clone().applyMatrix3(matrix)
  assert(Math.abs(Math.asin(pole.y)/rad-25.39)<1)
  assert(Math.abs(Math.atan2(pole.x,-pole.z)-angle)<1.2*rad)
  assert(Math.abs(matrix.determinant()-1)<1e-7)
  assert(Math.abs(moon.length()-1)<1e-8&&Math.abs(sun.length()-1)<1e-8&&lit>=0&&lit<=1)
 }
 assert.equal(sky(1,0).date.toISOString(),'2025-12-31T16:00:00.000Z')
 assert(sky(3,1200).lit>.97&&sky(19,1200).lit<.03)
}
console.log('PASS 两校区北极星方向、高度、冬夏亮星、月相、跨年和银河轮廓')
run(async({page,call,click,ready})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 const state=()=>page.evaluate(()=>{
  const {viewer:v,camera}=art.session(),a=v.illumination
  v.frame(camera(),3,true)
  return [a.season,a.snow,v.night.points.visible,v.night.chart.visible,v.r.getContext().getError()]
 })
 await click('time')
 for(const i of [0,1,2,3]){
  await page.locator('#seasons button').nth(i).click()
  assert.deepEqual(await state(),[i,false,false,false,0])
 }
 await page.click('[aria-controls=weatherPage]')
 await click('snowfall')
 assert.deepEqual(await state(),[3,true,false,false,0])
 await click('clockClose')
 const inspect=()=>page.evaluate(()=>{
  const v=art.session().viewer,group=v.context.weather.relief.group
  const caps=group.getObjectByName('车顶与前后盖积雪')
  caps.geometry.computeBoundingBox()
  return {
   visible:group.visible,flakes:v.winter.flakes.geometry.attributes.flake.count,
   trees:group.children.filter(m=>m.name==='枝梢积雪').reduce((n,m)=>n+m.count,0),
   cars:caps.count,thickness:caps.geometry.boundingBox.max.y-caps.geometry.boundingBox.min.y,
   ground:group.getObjectByName('露天起伏雪面').geometry.index.count
  }
 })
 const relief=await inspect()
 assert(relief.visible&&relief.flakes>=2000&&relief.flakes<=4400&&relief.trees>0&&relief.ground>6000)
 assert(relief.cars>0&&relief.cars%3===0&&relief.thickness>1)
 // 相机垂直向下，比较同一材质在开启与关闭积雪时的亮度，排除天空、光照和雪花干扰。
 const changes=await page.evaluate(()=>{
  const {viewer:v}=art.session(),u=v.context.weather.uniforms,gl=v.r.getContext()
  const sample=(x,z,y,snow)=>{
   u.snow.value=snow
   v.frame({x,y,z,pitch:-Math.PI/2,yaw:0,ground:true,fov:43},3,true)
   const buf=new Uint8Array(16*16*4)
   gl.readPixels(gl.drawingBufferWidth/2-8,gl.drawingBufferHeight/2-8,16,16,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   return buf.reduce((s,c)=>s+c,0)/buf.length
  }
  const diff=(x,z,y)=>sample(x,z,y,1)-sample(x,z,y,0)
  const result={open:diff(31.4,57.8,2.25),sheltered:diff(186.7,35.9,2.25),field:diff(-77.9,-216.7,1),hall:diff(-36.52,-11.39,5.25)}
  u.snow.value=1
  return result
 })
 console.log('积雪亮度差',changes)
 assert(changes.open>45&&changes.field>15)
 assert(Math.abs(changes.sheltered)<3&&Math.abs(changes.hall)<3)
 await click('time')
 await page.click('[aria-controls=weatherPage]')
 await click('snowfall')
 assert.deepEqual(await state(),[3,false,false,false,0])
 assert.equal((await inspect()).visible,false)
 await page.click('[aria-controls=starPage]')
 await click('starGuide')
 await click('watchSky')
 assert.deepEqual(await state(),[3,false,true,true,0])
 const position=await call('pose')
 assert(Math.hypot(position.x+77.9,position.z+216.7)<.1&&position.pitch>.4)
 await click('time')
 await page.click('[aria-controls=weatherPage]')
 await click('snowfall')
 await click('clockClose')
 assert.deepEqual(await inspect(),relief)
 await call('site','new');await ready()
 assert.deepEqual(await state(),[3,true,true,true,0])
 const modern=await inspect()
 assert(modern.visible&&modern.trees>0&&modern.cars>0)
 await click('time')
 await page.click('[aria-controls=starPage]')
 await click('watchSky')
 const next=await call('pose')
 assert(Math.hypot(next.x+191.2,next.z+62)<.1&&next.pitch>.4)
 await click('time')
 await click('seasonAuto')
 assert.deepEqual(await state(),[1,false,true,true,0])
 assert.equal((await inspect()).visible,false)
 await click('clockLive')
 assert.deepEqual(await state(),[1,false,false,false,0])
 assert.deepEqual(errors,[])
 console.log('PASS 四季、露天与棚下车顶、走廊、操场、跨校区观星、恢复今天和跟随设备时间')
},{width:1060,height:738,clock:new Date('2026-07-15T04:00:00Z'),settings:{timezoneId:'Asia/Shanghai'}}).catch(e=>{console.error(e);process.exitCode=1})

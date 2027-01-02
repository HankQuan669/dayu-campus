'use strict'
// 真实浏览器和 WebGL，网络隔离。测试图片只保存在 test-images。
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict'),{unzipSync}=require('fflate'),{pathToFileURL}=require('node:url')
const {decode,encode,neutral,pack,unpack}=require('./negative.cjs')
const a=pack('new',{x:9.22,y:3.61,z:1.27,pitch:-.28,yaw:Math.PI*2+.6,fov:66.3},1.52,
 {date:'2004-02-29',minute:720,weather:'snow',palette:'blue',stars:true},'slr',neutral())
assert.deepEqual(decode(encode(a)),unpack(a))
assert.equal(decode(encode(a)+'.2'),null)
for(const item of ['file:///x','https://127.0.0.1','data:image/png','c1.'+'a.'.repeat(100),null,{}])assert.equal(decode(item),null)
for(const [i,bad] of [[0,5],[1,150001],[2,-5000],[7,0],[8,20230229],[9,1440],[10,6],[11,-1],[12,null],[13,3],[14,99],[15,{}],[16,1.2],[17,NaN],[18,8],[19,'4']]){
 const b=[...a];b[i]=bad
 assert.equal(encode(b),'')
}
process.chdir(path.resolve(__dirname,'..'))
const out='test-images/cam-'
fs.mkdirSync('test-images',{recursive:true})
const small=process.argv.includes('--phone')
const url=pathToFileURL(path.resolve('../outputs/大余中学·双校区漫游3.0.html')).href+'?walk=1&t=cam#'+(small?'new/main':'old/east')
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 try{
  const ctx=await browser.newContext({viewport:small?{width:390,height:844}:{width:1230,height:760},acceptDownloads:true,hasTouch:small})
  await require('./test-pose.cjs').observe(ctx)
  await require('../people/fixture.cjs')(ctx)
  const p=await ctx.newPage()
  const wait=t=>p.waitForTimeout(t),click=id=>p.click('#'+id),pick=(id,k)=>p.selectOption('#'+id,k)
  p.setDefaultTimeout(50000)
  p.on('pageerror',e=>{console.error(e.stack?.slice(0,332));errors.push(e.message)})
  p.on('console',m=>{if(/(error|warning)/.test(m.type())&&!/ERR_FAILED|SwiftShader|GPU stall|automatic fallback|autofocus|was preloaded/i.test(m.text())){
   if(m.type()==='error')errors.push(m.text().slice(0,150))
   console.warn(m.text().slice(0,500))
  }})
  await p.route('https://**',r=>r.abort())
  const shot=async k=>{
   await wait(460)
   await p.screenshot({path:out+(small?'mobile-':'')+k+'.jpg',quality:94})
   console.log('画面',k,(await p.textContent('#mlHint')).slice(0,48))
  }
  const readTime=()=>p.getAttribute('#time','data-clock')
  const ready=()=>p.locator('#shot').waitFor({state:'visible',timeout:90000})
  await p.goto(url,{waitUntil:'domcontentloaded'});await ready();await wait(650)
  await click('time')
  await p.locator('#clockPresets [data-phase="0"]').click()
  await click('clockClose')
  const scene=await readTime()
  assert.ok(scene.includes('12:24'))
  await click('shot')
  const photos=[]
  const download=async(id,name)=>{
   if(name==='motion'){
    await p.waitForFunction(()=>!document.getElementById('mlSaved').hidden&&
     document.getElementById('mlSavedText').textContent.includes('录像'),null,{timeout:22000}).catch(async e=>{
     console.log('录像状态',await p.locator('#mlHint,#mlStatus,#mlSavedText').allTextContents());throw e
    })
   }
   const [dl]=await Promise.all([p.waitForEvent('download'),(async()=>{
    await click(id)
    if(small&&name!=='album')await require('../check-media.cjs')(p,name==='motion')
   })()])
   const ext=path.extname(dl.suggestedFilename())
   const file=out+(small?'mobile-':'')+name+ext
   await dl.saveAs(file)
   return fs.readFileSync(file)
  }
  const snap=async type=>{
   await click('mlSnap')
   const img=await download('mlDownload',type)
   assert.equal(img[1],80)
   assert.ok(img.length>50000)
   console.log(type,img.readUInt32BE(16),img.readUInt32BE(20),img.length)
   photos.push(img)
  }
  await shot('open')
  await snap('phone')
  await p.click('[data-camera=ccd]')
  await shot('ccd')
  await snap('film')
  await p.click('[data-camera=slr]')
  assert(!await p.isVisible('#mlFlip'))
  await click('mlTripod')
  await p.waitForSelector('#mlMap:visible')
  await p.keyboard.down('w');await wait(920);await p.keyboard.up('w')
  await require('./test-pose.cjs').solo(p,small)
  await click('mlPro')
  await p.locator('#mlStop').evaluate(el=>{el.value=7;el.dispatchEvent(new Event('input'))})
  await shot('pro')
  await p.locator('#mlTune .fcClose').click()
  const point=await p.evaluate(()=>[innerWidth*.5,innerHeight*.45])
  await p.mouse.click(...point)
  await shot('focus')
  console.log('对焦',await p.textContent('#mlDistance'))
  assert.doesNotMatch(await p.textContent('#mlDistance'),/6\.00 m/)
  await snap('dof')
  await click('mlWeather')
  await p.click('[data-season="12-22"]');await p.click('[data-hour="1320"]')
  await p.click('#mlClimate [data-climate=snow]')
  assert.equal(await p.locator('#mlClimate [aria-pressed=true]').innerText(),'下雪')
  await shot('snow')
  await p.click('#mlPalette [data-palette=rose]')
  assert.equal(await p.locator('#mlPalette [aria-pressed=true]').innerText(),'蔷薇红')
  assert.match(await p.locator('#mlLight').textContent(),/晴天.*日落前12 分钟/)
  assert.equal(await p.locator('#mlHours small').count(),5)
  await shot('rose')
  await p.locator('#mlSky .fcClose').click()
  await click('mlOptions');await pick('mlRatio','1.5')
  await click('mlThirds');await shot('ratio')
  await p.locator('#mlSetup .fcClose').click()
  await shot('fixed')
  await snap('roseprint')
  await click('mlMovie')
  await p.waitForSelector('#mlMovie[aria-pressed=true]')
  await p.keyboard.down('d');await wait(780);await p.keyboard.up('d')
  await shot('recording');await wait(900)
  await click('mlMovie')
  const film=await download('mlDownload','motion')
  assert.ok(film.length>3000)
  await click('mlShelf');await p.waitForSelector('#paList button')
  await shot('library')
  assert.equal(await p.locator('#paList button').count(),5)
  await p.locator('#paList button').first().click()
  await p.waitForFunction(()=>document.querySelector('#paMedia video')?.videoWidth>0)
  await shot('playback')
  await click('paBack')
  await click('paMulti');await click('paAll')
  const files=unzipSync(await download('paTake','album'))
  assert.equal(Object.keys(files).length,5)
  for(const b of [...photos,film])assert.ok(Object.values(files).some(f=>b.equals(f)))
  console.log('ZIP 内容逐一相同',Object.keys(files).length)
  await click('paExit');await click('mlExit');await wait(410)
  assert.equal(await readTime(),scene)
  await p.reload({waitUntil:'domcontentloaded'});await ready();await click('shot');await click('mlShelf')
  await p.waitForSelector('#paList button')
  assert.equal(await p.locator('#paList button').count(),5)
  await p.locator('#paList button').last().click();await shot('read')
  await click('paDelete');await click('paKeep');await click('paDelete');await click('paDrop')
  await p.waitForFunction(()=>document.querySelectorAll('#paList button').length===4)
  await click('paExit')
  if(small)for(const [width,height] of [[320,568],[844,390],[582,336],[768,1024]]){
   await p.setViewportSize({width,height});await shot('screen-'+width)
  }
  assert.deepEqual(errors,[])
  console.log('通过　三种成像、景深、气候、录像、打包、本机重开与删除')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

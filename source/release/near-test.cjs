// 使用待发布文件与独立浏览器配置。不访问正式站，不发送校牌或信件。
'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib')
const {chromium}=require('playwright-core')
const folder=path.resolve(__dirname,process.env.DAYU_TEST_DOCS||'../../docs'),site='https://dayucampus.github.io/dayu-campus/'
const file=name=>fs.readFileSync(path.join(folder,name))
const pageName='dayu-campus.html',portable=file(pageName)
const scene=file('scene.html')
const from=portable.indexOf('"scene":"'+scene.subarray(0,21).toString('base64'))+9
const to=from+4*Math.ceil(scene.indexOf('<script type="application/json" id="campus-pictures">')/3)
const tail=from+4*Math.ceil(scene.length/3)
const parts=fs.readdirSync(path.join(folder,'mobile')).filter(f=>/^standard-\d+\.bin$/.test(f)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
const later=new Set()
let offset=0,core=0,total=0
for(const part of parts){
 const b=file('mobile/'+part)
 if(offset>=to&&offset<tail)later.add(part)
 else core+=b.length
 const plain=zlib.gunzipSync(b)
 const data=offset>=from&&offset<tail?Buffer.from(plain.toString('base64')):plain
 assert(data.equals(portable.subarray(offset,offset+data.length)),part+' 与签名文件不一致')
 offset+=data.length;total+=b.length
}
assert.equal(offset,portable.length)
assert(core>0&&core<total*.6)
console.log('初始分段',core,'总字节',total,'按需段',later.size)
async function run(b,width,height,touch){
 const context=await b.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'})
 const p=await context.newPage(),requests=new Map(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(65000)
 const shot=name=>p.screenshot({path:path.join(__dirname,'../test-images','near-'+name+'.jpg'),quality:93})
 const count=()=>[...later].reduce((n,name)=>n+(requests.get('mobile/'+name)||0),0)
 const photos=()=>[...requests.keys()].filter(k=>k.startsWith('mobile/views/')).length
 let failing=false
 await context.route(/^https?:/,async r=>{
  const url=r.request().url(),uri=new URL(url),name=uri.pathname.split('/dayu-campus/').pop().replace(/^main\/docs\//,'')||'index.html'
  if(!url.startsWith(site)&&!url.startsWith('https://raw.githubusercontent.com/DayuCampus/dayu-campus/main/docs/'))return r.abort()
  if(!/^(?:(?:index|guide|scene|role|atlas)\.html|channel\.json|mobile\/(?:[\w.-]+|(?:views|album)\/[\w.-]+))$/.test(name))return r.abort()
  requests.set(name,(requests.get(name)||0)+1)
  if(failing&&name==='mobile/'+[...later][7])return r.fulfill({status:404})
  if(later.has(path.basename(name)))await new Promise(done=>setTimeout(done,70))
  return r.fulfill({path:path.join(folder,name),headers:{'Access-Control-Allow-Origin':'*'}}).catch(()=>{})
 })
 await p.addInitScript(()=>{
  if(top!==window)return
  localStorage.setItem('dayu.materials.v1','near')
  localStorage.setItem('dayu.letter.draft.keep','暂存的文字')
 })
 await p.goto(site,{waitUntil:'domcontentloaded'})
 const frame=p.frameLocator('#frame-scene'),q=s=>frame.locator(s)
 await q('#issue[open]').waitFor()
 assert.equal(await q('html[data-near-campus]').count(),1)
 assert.equal(count(),0)
 await require('../people/sign.cjs')(frame,'山茶',2019,touch)
 for(const action of ['#idNext','[name=nickname]','[name=entry]','[name=group]','#idNext','#idNext','#putAway']){
  const input=/^\[name=(.+)\]$/.exec(action)
  if(input)await q(action).fill({nickname:'山茶',entry:'2019',group:'2'}[input[1]])
  else if(touch)await q(action).tap()
  else await q(action).click()
 }
 await q('#loading').waitFor({state:'hidden'})
 await p.waitForTimeout(1500)
 assert.equal(count(),0)
 assert.equal(photos(),0)
 assert(!requests.has('guide.html'))
 if(touch)assert(await q('#stick').isVisible()&&!(await q('#hint').innerText()).includes('WASD'))
 const phone=await q('#pkPhone').isVisible()
 const press=selector=>q(selector)[touch?'tap':'click']()
 async function views(){
  if(!phone)return press('#openViews')
  await press('#pkPhone');await press('#pkApps [data-run=openViews]')
 }
 async function versions(){
  if(!phone)return p.click('#versions')
  await q('#pkScreen[open] #pkApps').waitFor()
  await press('#pkApps [data-run=help]');await press('#pkScreen .pxPersonal [data-run=page-version]')
  await p.locator('#settings[open]').waitFor()
 }
 await shot('campus-'+width)
 if(!touch){
  await p.keyboard.press('h')
  await p.locator('body.hudHidden').waitFor()
  await q('#overlayHelp').waitFor({state:'hidden'})
  assert(!await p.locator('#bar').isVisible())
  assert(!await q('#ui').isVisible())
  await p.keyboard.press('Escape')
  if(phone)await q('#pkPhone').waitFor()
  else await p.locator('#bar').waitFor()
  assert(await q('#ui').isVisible())
 }
 await views()
 await q('#thumbnails img').first().evaluate(img=>img.decode())
 const visible=photos()
 assert(visible>0&&visible<await q('#thumbnails button').count())
 await q('#closeHelp')[touch?'tap':'click']()
 await versions()
 await p.waitForTimeout(280)
 await shot('settings-'+width)
 assert(await p.locator('#settings').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 assert.equal(await p.getAttribute('#assetNear','aria-pressed'),'true')
 if(!touch){
  await p.click('#assetAuto')
  await p.waitForRequest(r=>r.url().includes('/'+[...later][1]))
  await p.click('#assetNear')
  await p.waitForTimeout(1200)
  const stopped=count()
  assert(stopped>0&&stopped<later.size)
  await p.waitForTimeout(600)
  assert.equal(count(),stopped)
  assert(!requests.has('guide.html'))
  failing=true
  await p.click('#assetAuto')
  await p.click('#assetAll')
  await p.locator('#assetRetry').waitFor({timeout:22000})
  assert.equal(requests.get('mobile/'+[...later][0]),1)
  failing=false;await p.click('#assetRetry')
 }else await p.click('#assetAll')
 await p.locator('#clearGuide').waitFor()
 await p.waitForTimeout(350)
 await shot('ready-'+width)
 assert.equal(await p.locator('#assetAll').textContent(),'已备齐')
 assert.equal(requests.get('guide.html'),1)
 for(const f of parts)if(!later.has(f))assert.equal(requests.get('mobile/'+f),1,f)
 const copy=p.waitForEvent('download')
 await p.click('#save')
 const data=fs.readFileSync(await (await copy).path())
 assert(!data.includes('山茶'))
 assert(data.equals(portable),'导出应与当版空白单文件逐字节一致')
 await p.click('#back')
 if(phone)await press('#pkScreen[data-app=help] .pxClose:visible')
 await views()
 await q('#thumbnails img').first().waitFor()
 await q('#thumbnails img').first().evaluate(img=>img.decode())
 assert.match(await q('#thumbnails img').first().getAttribute('src'),/^data:image\/webp;/)
 assert.equal(photos(),visible)
 await q('#closeHelp')[touch?'tap':'click']()
 await versions();await p.click('#clearGuide')
 await p.locator('#clearGuide').waitFor({state:'hidden'})
 assert.equal(await p.evaluate(()=>localStorage.getItem('dayu.letter.draft.keep')),'暂存的文字')
 assert.equal(await q('#issue').isHidden(),true)
 assert.deepEqual(errors,[])
 console.log('PASS',width,'可见缩略图',visible,'张，取图、缓存、保持签收、导出和清理')
 await context.close()
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{for(const args of [[1100,730,false],[360,635,true]])await run(b,...args)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

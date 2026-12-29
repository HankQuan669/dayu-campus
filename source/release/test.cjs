'use strict'
const {chromium}=require('playwright-core')
const {createPackage,launcher,stage,outputNames}=require('./stage.cjs')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const folder=path.resolve(__dirname,'../tmp/versions')
const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
const config={owner:'TestSchool',repo:'walk-test',branch:'main',key:publicKey.export({type:'spki',format:'der'}).toString('base64')}
const page=(msg,js='')=>Buffer.from('<!doctype html><html><head><meta charset="utf-8"></head><body><p id="v">'+msg+'</p><a id="go" href="scene.html#old/east">校园</a><script>'+js+'</script></body></html>')
function testpack(n,real=false){
 const f=k=>fs.readFileSync(path.join(__dirname,'../../outputs',outputNames[k]))
 let files={scene:real?f('scene'):page('scene'+n),atlas:page('atlas'+n),role:real?f('role'):page('role'+n),guide:page('guide'+n)}
 return createPackage({config,privateKey,version:'3.0.'+n,revision:n,notes:'更新 '+n,files})
}
const site='https://testschool.github.io/walk-test/'
const v1=testpack(1),v2=testpack(2),v3=testpack(3),v4=testpack(4)
async function fake(c,online){
 let outside=[],hits=[]
 await c.route('https://**/*',async r=>{
  const u=new URL(r.request().url()),s=online()
  if(!['testschool.github.io','raw.githubusercontent.com'].includes(u.host)){outside.push(u.host);return r.abort()}
  if(s.offline)return r.abort()
  if(s.failRaw&&u.host==='raw.githubusercontent.com')return r.abort()
  const k=u.pathname.split('/').pop().split('.')[0]
  const p=s.pack
  const headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}
  hits.push(k)
  if(k==='channel'){
   const t=s.tamper?{payload:p.ticket.payload,signature:v1.ticket.signature}:p.ticket
   return r.fulfill({contentType:'application/json',body:JSON.stringify(t),headers})
  }
  if(s.no===k)return r.fulfill({status:404,headers})
  if(p.files[k]){
   const data=Buffer.from(p.files[k])
   if(s.bad===k)data[16]^=1
   return r.fulfill({body:data,headers,contentType:'text/html'})
  }
  outside.push(k);return r.abort()
 })
 return {outside,hits}
}
const until=(p,s,wait)=>p.waitForFunction(([sel,re])=>new RegExp(re).test(document.querySelector(sel)?.textContent),[s,wait])
function watch(p){
 let errors=[]
 p.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)})
 p.setDefaultTimeout(33000)
 return errors
}
async function main(){
 fs.mkdirSync(folder,{recursive:true})
 const name=path.join(folder,'index.html'),uri=pathToFileURL(name).href
 stage(v1,folder)
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  let state={pack:v2,failRaw:true}
  const c=await b.newContext({viewport:{width:380,height:760}}),p=await c.newPage(),errors=watch(p)
  const {outside,hits}=await fake(c,()=>state)
  const check=async msg=>{await p.click('#check');await until(p,'#log',msg)}
  const version=async n=>{
   const item=p.frameLocator('#frame-scene').locator('#v')
   await item.waitFor();assert.equal(await item.textContent(),'scene'+n)
  }
  const reopen=async()=>{await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#frame-scene')}
  await p.goto(uri,{waitUntil:'domcontentloaded'})
  await until(p,'#log','已下载');await version(1)
  assert(!hits.includes('guide'))
  assert(await p.locator('#versions.ready').isVisible())
  await p.click('#versions')
  await p.screenshot({path:path.join(folder,'update.png')})
  await p.click('#back')
  state={offline:true}
  await reopen();await version(2)
  await until(p,'#log','暂时无法')
  await p.click('#versions')
  assert(await p.locator('#previous').isVisible())
  await p.click('#previous');await version(1)
  await reopen();await version(1)
  await p.click('#versions');await p.click('#follow');await version(2)
  console.log('OK file start, signed download, offline start, pinned rollback and resume')
  state={pack:v3,tamper:true}
  await p.click('#versions');await check('未通过核验')
  state={pack:v3,bad:'atlas'};await check('未通过核验')
  state={pack:v3,no:'role'};await check('暂时无法')
  state={pack:v1};await check('最新')
  assert(await p.locator('#switch').isHidden())
  await p.click('#back');await version(2)
  await reopen();await version(2)
  console.log('OK invalid signature, mismatched content, missing page, old manifest never applied')
  await p.click('#versions')
  state={pack:v4};await check('已下载')
  await p.click('#switch');await version(4)
  await p.click('[data-page=guide]');await p.frameLocator('#frame-guide').locator('#go').click();await version(4)
  state={offline:true};await reopen();await version(4)
  await p.click('[data-page=guide]');await p.frameLocator('#frame-guide').locator('#v').waitFor()
  await p.click('#versions')
  const dest=path.join(folder,'copy.html'),next=p.waitForEvent('download');await p.click('#save');await(await next).saveAs(dest)
  const fresh=await b.newContext({offline:true}),copy=await fresh.newPage()
  const copyErrors=watch(copy)
  await copy.goto(pathToFileURL(dest).href)
  assert.equal(await copy.frameLocator('#frame-scene').locator('#v').textContent(),'scene4')
  await fresh.close()
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);assert.deepEqual(copyErrors,[])
  console.log('OK version switch, on-demand archive, download new single file and re-open without network')
  await c.close()
  if(process.argv.includes('light'))return
  const real=testpack(5,true)
  fs.writeFileSync(name,launcher(real))
  const mobile=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},offline:true})
  const m=await mobile.newPage(),err=watch(m)
  await m.goto(uri+'#A303',{waitUntil:'domcontentloaded'})
  const scene=m.frameLocator('#frame-scene'),a=sel=>scene.locator(sel)
  await require('../people/sign.cjs')(scene,'小林试用',2022,true)
  await a('#idNext').tap()
  await a('[name=nickname]').fill('小林试用')
  await a('[name=entry]').fill('2022');await a('[name=group]').fill('6')
  await a('#idNext').tap();await a('#idNext').tap();await a('#putAway').tap()
  await a('#friendsBtn').tap();await a('#openRole').tap()
  await m.frameLocator('#frame-role').locator('#readBtn').waitFor()
  await m.tap('[data-page=scene]');await a('#clubClose').tap()
  await a('#help').tap();await a('#touchGuide').waitFor()
  await a('#speedMove').fill('1.7');await a('#speedLook').fill('130');await a('#closeHelp').tap()
  await m.waitForTimeout(400)
  for(const width of [390,320,721]){
   const height=width===390?844:width===320?630:385
   await m.setViewportSize({width,height});await m.waitForTimeout(300)
   assert(await m.locator('#bar').evaluate(b=>b.scrollWidth<=innerWidth+1))
   await m.screenshot({path:path.join(folder,'club-'+width+'.jpg'),quality:89})
  }
  await m.tap('#shrink');await m.tap('#expand')
  await m.tap('#versions')
  const dl=m.waitForEvent('download');await m.tap('#save');await(await dl).saveAs(dest)
  assert(!fs.readFileSync(dest,'utf8').includes('小林试用'))
  await m.reload({waitUntil:'domcontentloaded'});await a('#continueMail').tap();await a('#idBtn').waitFor()
  assert(await a('#issue').isHidden())
  await a('#help').tap();assert.equal(await a('#speedRead').textContent(),'130%');assert.equal(await a('#moveRead').textContent(),'1.7×')
  await a('#closeHelp').tap()
  assert.deepEqual(err,[])
  console.log('OK mobile WebGL, nested origin, first profile, controls, role switch, reload and private export')
  await mobile.close()
  const desk=await b.newContext({offline:true,viewport:{width:1330,height:812}})
  await require('../people/fixture.cjs')(desk)
  const d=await desk.newPage(),e=watch(d)
  await d.goto(uri+'#old/east',{waitUntil:'domcontentloaded'})
  const f=d.frameLocator('#frame-scene')
  await f.locator('#idBtn').waitFor()
  await d.waitForTimeout(550)
  await f.locator('#view').click({position:{x:500,y:400}})
  await f.locator('.mouseLocked').waitFor()
  await d.keyboard.down('w');await d.waitForTimeout(500);await d.keyboard.up('w')
  await d.keyboard.press('Escape');await f.locator('#help').click();await f.locator('#mouseGuide').waitFor()
  await f.locator('#closeHelp').click()
  await d.click('[data-page=atlas]');await d.frameLocator('#frame-atlas').locator('#go').click()
  await f.locator('#idBtn').waitFor()
  assert.deepEqual(e,[])
  console.log('OK desktop WebGL, scoped pointer lock and view link from atlas')
  await desk.close()
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
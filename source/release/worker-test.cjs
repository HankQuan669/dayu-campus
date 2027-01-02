// 在临时本机站点实际安装待发布的缓存脚本，模拟旧版仍可用、新相册尚未收齐的情况。
'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../../docs',f))
const {sha256,entryProof,createPackage}=require('./stage.cjs')
const {privateKey,publicKey}=require('node:crypto').generateKeyPairSync('ec',{namedCurve:'prime256v1'})
const initial='<!doctype html><title>New online</title>',old='<title>Previous</title>'
const config={owner:'School',repo:'test',branch:'main',key:publicKey.export({format:'der',type:'spki'}).toString('base64')}
const trust={origin:'School/test/main',key:config.key,hash:sha256(initial)}
const script=read('sw.js').toString().replace(/^const trust=.*$/m,'const trust='+JSON.stringify(trust))
const id=JSON.parse(script.match(/^const id=(.*)$/m)[1])
const parts=JSON.parse(script.match(/^const parts=(.*)$/m)[1])
const revision=JSON.parse(Buffer.from(JSON.parse(read('channel.json')).payload,'base64')).revision
const newer='<title>Signed entry</title>'
function listing(version){
 const files=Object.fromEntries(['scene','atlas','guide','role'].map(k=>[k,Buffer.from('<html>'+k+'</html>')]))
 const {ticket}=createPackage({config,privateKey,version:'9.9.9',revision:version,notes:'离线测试',files})
 return {...ticket,entry:entryProof(config,ticket,newer,privateKey)}
}
const signed=listing(revision+1)
let channel=null,current=initial
const prior=id.slice(0,-64)+sha256(old),bucket='dayu-verified-parts-v1'
const hits=[]
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0]
 hits.push(name)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':'text/html')
 if(name==='/sw.js')res.end(script)
 else if(name==='/manual-copy')res.end(read('dayu-campus.html'))
 else if(name==='/index.html')res.end(current)
  else if(name==='/channel.json')res.end(JSON.stringify(channel))
 else{res.statusCode=404;res.end()}
})
async function test(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const c=await b.newContext(),p=await c.newPage()
  const home='http://127.0.0.1:'+server.address().port+'/index.html'
  await p.goto(home)
  await p.evaluate(async({prior,parts,bucket})=>{
   await (await caches.open(prior)).put(location.href,new Response('<title>Previous</title>',{headers:{'Content-Type':'text/html'}}))
   const store=await caches.open(bucket)
   for(const [key,hash] of [parts[0],[parts[1][0],'another-build'],['campus-00.bin','light']]){
    await store.put('./mobile/'+key,new Response('part',{headers:{'X-Dayu-Hash':hash}}))
   }
   await navigator.serviceWorker.register('./sw.js')
   await navigator.serviceWorker.ready
  },{prior,parts,bucket})
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
  assert(!hits.includes('/dayu-campus.html'),'自动检查不能占用整包流量')
  await p.reload()
  assert.equal(await p.title(),'New online')
  current=newer
  for(const invalid of [null,{payload:signed.payload},{...signed,signature:''},{...signed,entry:listing(revision+2).entry},listing(revision)]){
   channel=invalid
   await p.reload()
   assert.equal(await p.title(),'Previous')
  }
  channel=signed
  current='<title>Mismatched!</title>'
  await p.reload()
  assert.equal(await p.title(),'Previous')
  current=newer
  await p.reload()
  assert.equal(await p.title(),'Signed entry')
  console.log('PASS 清单、入口、频道和版本绑定，拒绝错版与签名错配')
  channel=null
  await c.setOffline(true)
  await p.reload()
  assert.equal(await p.title(),'Previous')
  await c.setOffline(false)
  await p.evaluate(async({id,revision})=>{
   const res=await fetch('./manual-copy')
   await (await caches.open(id)).put(location.href,res)
   navigator.serviceWorker.controller.postMessage({type:'dy:offline-ready',revision})
  },{id,revision})
  const deadline=Date.now()+12000
  let state
  do{
   state=await p.evaluate(async({prior,bucket})=>({
    old:await caches.has(prior),
    kept:(await (await caches.open(bucket)).keys()).map(r=>new URL(r.url).pathname).sort()
   }),{prior,bucket})
   if(!state.old&&state.kept.length<=2)break
   await p.waitForTimeout(80)
  }while(Date.now()<deadline)
  assert.deepEqual(state,{old:false,kept:['/mobile/campus-00.bin','/mobile/'+parts[1][0]]})
  channel=signed
  await p.reload()
  assert.equal(await p.title(),'Signed entry')
  const offline=await c.newPage()
  await c.setOffline(true)
  await offline.goto(home,{waitUntil:'commit'})
  await offline.waitForSelector('#embedded, #firstDesk, #frame-scene, #bar',{state:'attached'})
  assert(!hits.includes('/dayu-campus.html'))
  console.log('PASS 自动更新保留旧离线版，完整接收后才回收本版标准分段，保留轻量与其他版本')
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

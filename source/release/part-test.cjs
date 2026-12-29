// 在浏览器隔离环境里模拟卡顿、错误副本和刷新。全部网络请求由本地拦截。
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const home='https://dayucampus.github.io/dayu-campus/',raw='https://raw.githubusercontent.com/DayuCampus/dayu-campus/main/docs/mobile/'
const data=Buffer.from('校园分段加载试验'),hash=require('node:crypto').createHash('sha256').update(data).digest('hex')
const code=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['part.js'],bundle:true,write:false,globalName:'segments'}).outputFiles[0].text
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  let scenario='slow',hits=0,mirrors=0,release
  const hold=new Promise(resolve=>release=resolve)
  await page.route('**/*',async r=>{
   const req=r.request(),url=req.url()
   if(url===home+'?private=1')return r.fulfill({contentType:'text/html',body:'<script>'+code+'</script>'})
   const mirror=url.startsWith(raw)
   assert(url.startsWith(home+'mobile/')||mirror)
   assert.equal(req.method(),'GET')
   assert(!req.headers()['referer']&&!req.headers()['cookie']&&!url.includes('private='))
   hits++
   if(mirror)mirrors++
   if(!mirror&&scenario==='slow'){await hold;return r.abort().catch(()=>{})}
   await r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:scenario==='bad'?Buffer.alloc(data.length):data})
  })
  await page.goto(home+'?private=1')
  const read=(file,attempt=0)=>page.evaluate(async({file,attempt,bytes,hash})=>{
   const bytesRead=await segments.readPart(file,bytes,hash,new AbortController(),attempt,()=>{})
   return new TextDecoder().decode(bytesRead)
  },{file,attempt,bytes:data.length,hash})
  assert.equal(await read('standard-02.bin'),data.toString())
  release()
  assert.deepEqual([hits,mirrors],[2,1])
  await page.waitForFunction(async()=>!!await caches.match('./mobile/standard-02.bin'))
  await page.reload()
  assert.equal(await read('standard-02.bin'),data.toString())
  assert.equal(hits,2)
  await page.evaluate(async hash=>{
   const cache=await caches.open('dayu-verified-parts-v1')
   await cache.put('./mobile/standard-02.bin',new Response('wrong',{headers:{'X-Dayu-Hash':hash}}))
  },hash)
  scenario='ok'
  assert.equal(await read('standard-02.bin'),data.toString())
  assert.equal(hits,3)
  scenario='bad'
  await assert.rejects(read('studio-01.bin',1),/分段版本不符/)
  assert.equal(mirrors,2)
  await assert.rejects(read('../join.html'),/清单/)
  console.log('PASS 断线备用来源、刷新复用、坏缓存重取、双来源损坏拒收、请求无私人参数')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

'use strict'
// 两个站点均由本机测试页模拟。只读正式清单，模拟迁移只使用临时签名。
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {chromium}=require('playwright-core')
const {sha256,readManifest,createPackage,stage}=require('./stage.cjs')
const {legacy,destination,withRedirect}=require('./move.cjs')
const {makeFiles,pages,checkSource,retire}=require('./legacy.cjs')
const root=path.resolve(__dirname,'../..')
const temp=fs.realpathSync(os.tmpdir())
const dir=fs.mkdtempSync(path.join(temp,'dayu-move-'))
const sha=execFileSync('git',process.argv.includes('--staged')?['write-tree']:['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const official=require('./channel.json')
const pub=path.join(root,'docs')
const read=(folder,name)=>fs.readFileSync(path.join(folder,name))
const entry=(out,mode,config,source)=>makeFiles({config,mode,out:path.join(dir,out),source,sha})

async function oldCache(browser){
  const base='/dayu-campus/'
  const initial='<p>cached site</p>'
  const before=read(__dirname,'worker.js').toString().replace('/*PARTS*/','[]').replace('/*CACHE_ID*/',JSON.stringify('dy-campus-for-test-'+sha256(initial)))
  let moved=false
  const server=http.createServer((req,res)=>{
    const script=req.url===base+'sw.js'
    res.setHeader('Content-Type',script?'application/javascript':'text/html')
    res.setHeader('Cache-Control','no-store')
    res.end(script?(moved?retire:before):(moved?'<p>new link</p>':initial))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const ctx=await browser.newContext()
  try{
    const p=await ctx.newPage()
    await p.goto('http://127.0.0.1:'+server.address().port+base)
    await p.evaluate(async()=>{
      localStorage.setItem('private','sample')
      await caches.open('unrelated-project')
      await navigator.serviceWorker.register('sw.js')
      await navigator.serviceWorker.ready
    })
    await p.reload()
    assert.equal(await p.textContent('p'),'cached site')
    assert(await p.evaluate(()=>!!navigator.serviceWorker.controller))
    moved=true
    await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()})
    await p.waitForFunction(async()=>!(await navigator.serviceWorker.getRegistration()),null,{timeout:12000})
    assert.equal(await p.textContent('p'),'cached site')
    await p.reload()
    assert.equal(await p.textContent('p'),'new link')
    assert.equal(await p.evaluate(()=>localStorage.getItem('private')),'sample')
    assert(await p.evaluate(()=>caches.has('unrelated-project')))
    console.log('OK old cache released on subsequent navigation, open page, local data and other caches preserved')
  }finally{
    await ctx.close()
    server.closeAllConnections()
    await new Promise(resolve=>server.close(resolve))
  }
}
async function run(){
  const original=readManifest(pub,official)
  assert.equal(original.origin,'JelsonWang/dayu-campus/main')
  if(!official.siteOwner){
    const backup=entry('copy','--standby',official,pub)
    assert.equal(backup.pages,10)
    for(const name of [...pages,'sw.js','channel.json','community.json','community-folded.json','community-camera.json','print/play.png','film/shots.js']){
      assert.equal(sha256(read(pub,name)),sha256(read(backup.website,name)),name)
    }
    assert.throws(()=>entry('copy','--standby',official,pub),/尚不存在/)
    assert.throws(()=>entry('bad','--redirect',official,pub),/归属/)
    assert.equal(withRedirect(official,'scene.html',Buffer.from('ok')).toString(),'ok')
    console.log('OK current signed site copied without changing files, refused overwrite and premature activation')
  }
  const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
  const config={...official,siteOwner:'Campus-Example-Test',key:publicKey.export({type:'spki',format:'der'}).toString('base64')}
  assert.throws(()=>destination({...config,siteOwner:'evil.invalid/path'}))
  assert.throws(()=>destination({...config,siteOwner:'test/example'}))
  const target=destination(config)
  const fixture=path.join(dir,'fixture')
  // 使用仓库已发布的网页做输入。所有新网页和签名只在临时目录中生成。
  fs.cpSync(pub,fixture,{recursive:true,filter:src=>!fs.lstatSync(src).isSymbolicLink()})
  const files={}
  for(const name of ['scene','atlas','role','guide']){
    const pathName=name+'.html'
    const data=read(pub,pathName)
    const clean=Buffer.from(data.toString().replace(/\n<meta name="referrer" content="no-referrer"><script data-dayu-move>[^<]*<\/script>/,'').replace(/<script data-dayu-(?:light|standard)>.*?<\/script>/,''))
    files[name]=withRedirect(config,pathName,clean)
    assert.throws(()=>withRedirect(config,pathName,files[name]),/重复/)
  }
  const pack=createPackage({config,privateKey,version:'3.1.1-test',notes:'本地验证',files,revision:original.revision+1})
  stage(pack,fixture,null,privateKey)
  const result=entry('new','--redirect',config,fixture)
  assert.equal(result.site,target)
  for(const name of ['sitemap.xml','save/index.html','save/get/index.html']){
    assert(fs.existsSync(path.join(pub,name)),name)
    assert(!fs.existsSync(path.join(result.website,name)),name)
  }
  assert.equal(sha256(read(fixture,'robots.txt')),sha256(read(result.website,'robots.txt')))
  assert(!fs.existsSync(path.join(result.website,'fonts')))
  for(const folder of ['resources','postcards','together','field','save','print/scenery.html'])assert(!fs.existsSync(path.join(result.website,folder)))
  assert(!fs.readdirSync(path.join(result.website,'print')).some(file=>file.startsWith('c1.')&&file.endsWith('.webp')))
  assert.equal(checkSource(result.website,config,'--redirect').origin,original.origin)
  for(const name of ['community.json','community-folded.json','community-camera.json','print/play.png','channel.json','scene.html','atlas.html','guide.html','role.html'])
    assert.equal(sha256(read(fixture,name)),sha256(read(result.website,name)))
  for(const rel of ['personal/README.md','organization/profile/README.md']){
    const manual=read(path.join(dir,'new'),rel).toString()
    assert(manual.includes('https://github.com/Campus-Example-Test/dayu-campus#workflow'))
    assert(manual.includes('<a name="workflow-merge"></a>'))
    assert(manual.includes('https://github.com/Campus-Example-Test/dayu-campus/blob/main/AGENTS.md'))
    assert(manual.includes('https://github.com/Campus-Example-Test/dayu-campus/tree/main/source/'))
    assert(manual.includes(target+'cooperate.html'))
    for(const folder of ['resources','postcards','together','field','save'])assert(manual.includes(target+folder+'/'))
    assert(manual.includes('JelsonWang/JelsonWang.github.io'))
    assert(!manual.includes('https://github.com/DayuCampus/dayu-campus/'))
    assert(manual.includes('1513808898'))
    assert(!/\]\((?!https?:|mailto:|#)/.test(manual))
  }
  console.log('OK both guides use the canonical project, signed bytes and attachments are unchanged')
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--no-proxy-server']})
  try{
    const ctx=await browser.newContext({serviceWorkers:'block'})
    const errors=[]
    let count=0
    await ctx.route('**/*',r=>{
      const url=new URL(r.request().url()), key=url.pathname.split('/').pop()||'index.html'
      if(url.href===legacy+'test-start')return r.fulfill({contentType:'text/html',body:'<p>previous</p>'})
      if(url.href.startsWith(legacy)&&pages.includes(key)){
        const html=read(result.website,key)
        // 取完整网页头，不运行与跳转无关的 3D 代码。
        const end=html.indexOf('</script>')+9
        assert(end>9)
        return r.fulfill({contentType:'text/html',body:html.subarray(0,end)})
      }
      if(url.href.startsWith(target)){
        count++
        return r.fulfill({contentType:'text/html',body:'<p>destination</p>'})
      }
      errors.push(url.origin)
      return r.abort()
    })
    const p=await ctx.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(7500)
    await p.goto(legacy+'test-start')
    await p.evaluate(()=>localStorage.setItem('private','personal-only'))
    const samples=['','?mail=1','scene.html?play=3','scene.html?walk=1#old/post/south','scene.html?still=1#new/view/academyflowers',
      'join.html#board','watch.html#B202','rooms.html?year=2019#B','guide.html#look','atlas.html?x=1&x=2#A',
      'index.html?return=https%3A%2F%2Fexample.invalid%2F#old/post','cooperate.html#workflow','scene.html?x=%E8%8A%B1#%E7%8F%AD',
      ...pages]
    for(const suffix of samples){
      await p.goto(legacy+suffix,{waitUntil:'commit'})
      await p.waitForURL(target+suffix,{waitUntil:'load'})
      assert.equal(p.url(),target+suffix)
      assert.equal(await p.textContent('p'),'destination')
      assert.equal(await p.evaluate(()=>localStorage.getItem('private')),null)
    }
    assert.equal(count,samples.length)
    await p.goBack({waitUntil:'load'})
    assert.equal(p.url(),target+samples.at(-2))
    assert.deepEqual(errors,[])
    await ctx.close()
    console.log('OK',samples.length,'URLs, query strings, anchors, fixed destination, back navigation and origin separation')
    await oldCache(browser)
  }finally{await browser.close()}
  fs.appendFileSync(path.join(result.website,'scene.html'),'changed')
  assert.throws(()=>checkSource(result.website,config,'--redirect'),/清单不一致/)
  console.log('OK incompatible release file rejected')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  if(path.dirname(fs.realpathSync(dir))===temp&&path.basename(dir).startsWith('dayu-move-'))
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
})

const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),{chromium}=require('playwright-core')
process.chdir(path.join(__dirname,'..'))
const html=path.resolve('../outputs/建桂街·逐栋楼与高德对照3.0.html'),file=pathToFileURL(html).href
const csv=fs.readFileSync('../outputs/建桂街·楼距表.csv','utf8')
const rows=csv.trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
assert.equal(rows.length,91)
assert.equal(new Set(rows.map(row=>[row[0],row[2]].sort().join('/'))).size,91)
const data=JSON.parse(fs.readFileSync(html,'utf8').split('<script id="atlas" type="application/json">')[1].split('</script>')[0]).data
assert.equal(data.length,14)
for(let [k,,v,,edge,centre]of rows){
 const [a,b]=[k,v].map(key=>data.find(b=>b.key===key))
 let u=Math.abs(a.x-b.x),w=Math.abs(a.z-b.z)
 assert(Math.abs(Math.hypot(u,w)-Number(centre))<.0501)
 let best=Infinity
 for(const l of [a,a.porch].filter(Boolean))for(const r of [b,b.porch].filter(Boolean)){
  const dx=Math.max(0,Math.abs(l.x-r.x)-(l.width+r.width)/2),dz=Math.max(0,Math.abs(l.z-r.z)-(l.depth+r.depth)/2)
  best=Math.min(best,Math.hypot(dx,dz))
 }
 assert(Math.abs(best-Number(edge))<.0501)
 assert(/^(\d+)\.\d$/.test(edge))
}
fs.mkdirSync('test-images',{recursive:true})
;(async()=>{
 let browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
 const errors=[],requests=[]
 for(let [width,height]of [[1366,920],[768,1024],[390,844],[375,812],[320,720]]){
  const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<770})
  p.setDefaultTimeout(5900)
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await p.goto(file)
  if(errors.length)throw Error(errors.join('\n'))
  assert.equal(await p.locator('.front').count(),2)
  const initial=rows.find(([from,,to])=>from==='B'&&to==='F')
  assert.equal(await p.locator('#origin').inputValue(),'B')
  assert.equal(await p.locator('#target').inputValue(),'F')
  assert.equal(await p.locator('#edge').textContent(),initial[4])
  assert.equal(await p.locator('#centre').textContent(),initial[5])
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
  await p.screenshot({path:'test-images/map'+width+'.jpg',quality:92})
  const spill=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  assert.equal(spill,0,'page overflow '+width)
  const b=await p.locator('#canvas').boundingBox()
  const zoom=Math.min((b.width-23)/298,(b.height-25)/176)
  const x=b.x+b.width/2+(40.09+6)*zoom,y=b.y+b.height/2+(-14.68+21)*zoom
  if(width<770)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  assert.equal(await p.locator('#origin').inputValue(),'C')
  await p.click('[data-set=CD]')
  assert.equal(await p.locator('#target').inputValue(),'D')
  for(let id of ['fit','plus','minus','whole','reset'])await p.click('#'+id)
  await p.locator('.plate').first().click()
  assert(await p.locator('dialog[open]').isVisible())
  await p.locator('dialog button').click()
  assert.equal(await p.locator('#rows tr').count(),14)
  await p.locator('[data-key="H东"]').click()
  assert.equal(await p.locator('#origin').inputValue(),'H东')
  await p.selectOption('#target','H西')
  assert.equal(await p.locator('#edge').textContent(),'0.0')
  if(width===1366){
   await p.evaluate(rows=>{
    for(let [k,,v,,edge,centre]of rows){
     for(const [id,key] of [['origin',k],['target',v]]){
      const el=document.getElementById(id)
      el.value=key;el.dispatchEvent(new Event('change'))
     }
     if(document.getElementById('edge').textContent!==edge||document.getElementById('centre').textContent!==centre)throw Error(k+'/'+v+' output')
    }
   },rows)
   for(let id of ['export','exportBlocks']){
    const [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)])
    const text=fs.readFileSync(await d.path(),'utf8')
    if(id==='export')assert.equal(text,csv)
    else assert.equal(text.trim().split(/\r?\n/).length,15)
   }
  }
  assert(!requests.length,'page requested network before opt-in')
  await p.route('https://www.amap.com/**',r=>r.fulfill({contentType:'text/html',body:'map'}))
  for(let type of ['satellite','roadmap']){
   await p.click('[data-map='+type+']')
   const url=new URL(await p.getAttribute('#mapPane iframe','src'))
   assert.equal(url.hostname,'www.amap.com')
   assert.equal(url.searchParams.get('maptype'),type)
   assert(!url.searchParams.has('key'))
  }
  await p.click('#dismiss')
  assert.equal(await p.locator('#mapPane iframe').count(),0)
  requests.length=0
  await p.close()
  console.log(width,'px: pair selection, elevation, zoom, optional map passed')
 }
 assert.deepEqual(errors,[])
 console.log('14 blocks, 91 pairs, both CSV downloads, no automatic requests')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

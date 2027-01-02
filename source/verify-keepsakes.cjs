// 本地虚拟站点，隔离真实网络。核对每张笺、入口、尺寸和页面切换。
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),{chromium}=require('playwright-core')
const edition=require('./people/keepsakes.cjs').editionForWait(),{leaves}=edition
const base=path.resolve(__dirname,'../docs'),site='https://dayucampus.github.io/dayu-campus/'
const standalone=pathToFileURL(path.resolve(__dirname,'../outputs/大余中学·双校区漫游3.0.html')).href
const groups=edition.chapters.length,aiCount=groups*2,humanCount=groups*5
assert.ok(groups>=27)
assert.equal(leaves.length,humanCount+aiCount)
assert.equal(leaves[49].key,'snow-rush')
assert.equal(leaves[48].key,'try')
assert.equal(leaves[47].key,'gpt-14')
assert.equal(new Set(edition.chapters).size,groups)
for(let i=0;i<leaves.length;i++){
 const next=Array.from({length:7},(_,j)=>leaves[(i+j)%leaves.length])
 assert.equal(next.filter(x=>x.ai).length,2)
 const leaf=leaves[i]
 if(!leaf.ai)assert.equal(leaf.body,require('./community/memoir.json').find(row=>row.key===leaf.key).body)
}
// 每次恢复都从浏览器可存的 JSON 接着抽。跨校共用文字进度，画面分别记忆。
const {turn,validDraw}=require('./people/turn.cjs')
for(const [site,pictures] of [['old',137],['new',127],['old',11],['new',9]]){
 let state={}
 const draw={site,pictures,tips:5,groups}
 assert(validDraw(draw))
 assert(!validDraw({...draw,site:'__proto__'}))
 assert(!validDraw({...draw,groups:1.2}))
 assert(!validDraw({...draw,pictures:65536}))
 const picks=Array.from({length:leaves.length*2},(_,i)=>{
  state=JSON.parse(JSON.stringify(state))
  const item=turn(state,i,draw)
  assert.equal(state.last.leaf,item.leaf)
  assert.equal(state.last.count,i+1)
  return item
 })
 for(const [key,n] of [['image',pictures],['leaf',leaves.length],['tip',draw.tips]]){
  const seq=picks.map(row=>row[key])
  for(let start=0;start<seq.length;start+=n){
   const cycle=seq.slice(start,start+n)
   assert.equal(new Set(cycle).size,cycle.length,key+' 每轮不重样')
   if(start)assert.notEqual(seq[start-1],seq[start],key+' 换轮不连抽')
  }
 }
 for(let i=0;i+7<=picks.length;i++)assert.equal(picks.slice(i,i+7).filter(row=>leaves[row.leaf].ai).length,2)
}
const widths=[[390,844],[320,568],[844,390],[640,320],[1366,768],[1280,620],[768,1024]]
fs.mkdirSync('test-images',{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 const errors=[],ctx=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block',hasTouch:true})
 let release,closing=false;const hold=new Promise(ok=>release=ok)
 try{
  await require('./people/fixture.cjs')(ctx)
  await ctx.addInitScript(()=>{
   const attach=Element.prototype.attachShadow
   Element.prototype.attachShadow=function(init){
    if(this.id==='firstDesk')return attach.call(this,{mode:'open'})
    return attach.call(this,init)
   }
  })
  await ctx.route(/^https?:/,async r=>{
   const url=r.request().url()
   if(!url.startsWith(site))return r.abort()
   const name=url.slice(site.length).split(/[?#]/)[0]||'index.html'
   if(name.startsWith('mobile/standard-')){await hold;return r.abort().catch(()=>{})}
   const f=path.join(base,name)
   if(!f.startsWith(base)||!fs.existsSync(f))return r.abort()
   await r.fulfill({path:fs.statSync(f).isDirectory()?path.join(f,'index.html'):f}).catch(()=>{})
  })
  const p=await ctx.newPage()
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>{if(!closing)errors.push(e.message)})
  const find=s=>p.locator(s),click=s=>find(s).click(),wait=ms=>p.waitForTimeout(ms)
  const shot=async name=>{await wait(120);await p.screenshot({path:'test-images/leaf-'+name+'.jpg',quality:93})}
  const size=async ([width,height])=>{await p.setViewportSize({width,height});await wait(80)}
  await size(widths[0])
  await p.goto(site,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>performance.getEntriesByName('receipt-interactive').length)
  const key=k=>p.keyboard.press(k)
  await key('Tab');await p.keyboard.type('2019');await key('Enter')
  await p.keyboard.insertText('晴岚')
  await key('Enter');await key('Tab');await key('Enter');await key('Tab');await key('Tab');await key('Enter')
  await find('#waitAlbum .snapImage img').waitFor()
  await click('#waitAlbum .snapPause')
  assert.match(await find('.snapPause').textContent(),/继续/)
  const atWait=async()=>{
   const id=await find('#waitAlbum .dayuLeaf').getAttribute('data-key')
   return leaves.find(row=>row.key===id)
  }
  const first=await atWait()
  assert(first&&!first.ai)
  assert.equal(await p.evaluate(()=>JSON.parse(document.getElementById('album-slides').textContent).reading.views.length),256)
  await shot('first')
  await click('.snapTurn')
  assert.equal(await find('.snapTurn').getAttribute('aria-pressed'),'true')
  await shot('back')
  await click('.snapFlip')
  await click('.snapNext');await click('.snapNext')
  await find('#waitAlbum .dayuLeaf.fromGPT img').evaluate(e=>e.decode())
  const third=await atWait();assert(third.ai)
  const inspect=async (place,width)=>{
   const problems=await find(place).evaluate(box=>{
    const parts=[]
    const inside=s=>box.querySelector(s),sq=s=>inside(s)?.getBoundingClientRect()
    const words=sq('.leafWords'),by=sq('.leafBy'),paper=sq('.dayuLeaf')
    if(by.bottom>words.top+.3)parts.push(['作者重叠',Math.round(by.bottom-words.top)])
    if(words.bottom>paper.bottom||words.left<paper.left||words.right>paper.right)parts.push('文字越界')
    if(box.scrollWidth>box.clientWidth+2)parts.push(['横向溢出',box.scrollWidth,box.clientWidth])
    const prompt=document.querySelector('#streamGate')?.shadowRoot?.querySelector('aside:not([hidden])')
    if(prompt&&inside('.snapButtons')){
     const room=prompt.getBoundingClientRect().top
     for(const selector of ['.snapButtons','.snapText','.snapLine','.snapNote']){
      const r=sq(selector)
      if(r.bottom>room+2)parts.push([selector,Math.round(r.bottom-room)])
     }
    }
    return parts
   })
   if(problems.length)errors.push({place,width,problems})
  }
  await shot('gpt')
  const cdp=await ctx.newCDPSession(p)
  await cdp.send('DOM.enable');await cdp.send('CSS.enable')
  const doc=await cdp.send('DOM.getDocument',{depth:-1,pierce:true})
  const texts=await cdp.send('DOM.performSearch',{query:third.body.slice(0,8),includeUserAgentShadowDOM:true})
  if(texts.resultCount){
   const [id]=(await cdp.send('DOM.getSearchResults',{searchId:texts.searchId,fromIndex:0,toIndex:1})).nodeIds
   const info=await cdp.send('DOM.describeNode',{nodeId:id})
   console.log('小笺字体',await cdp.send('CSS.getPlatformFontsForNode',{nodeId:info.node.parentId||id}).then(r=>r.fonts.map(f=>f.familyName)).catch(()=>[]))
  }
  await cdp.detach()
  await find('#streamGate #choose').waitFor()
  // 换一张校友回忆，核对署名和按钮。后面逐张检查最长的文字。
  for(let j=0;j<2;j++)await click('.snapNext')
  for(const win of widths){
   await size(win)
   await inspect('#waitAlbum',win)
   await shot('slow-'+win[0])
  }
  await size(widths[0])
  await click('#streamGate #later')
  await click('.snapNext')
  await inspect('#waitAlbum',widths[0])
  assert.equal(await p.evaluate(()=>localStorage.getItem('dayu-reading-v1')),'6')
  const sixth=await atWait()
  assert(sixth.ai&&sixth!==third)
  const sixthIndex=leaves.indexOf(sixth)
  await p.goto(site+'postcards/#read',{waitUntil:'domcontentloaded'})
  const card=find('#leafReader .dayuLeaf')
  await card.waitFor()
  assert.equal(await card.getAttribute('data-key'),sixth.key)
  await key('ArrowRight')
  assert.equal(await card.getAttribute('data-key'),leaves[(sixthIndex+1)%leaves.length].key)
  await click('.leafLast');assert.equal(await card.getAttribute('data-key'),sixth.key)
  await find('.leafMenu button').nth(2).click()
  assert.ok((await find('.leafCount').textContent()).endsWith('/ '+aiCount))
  await shot('reader')
  await find('.leafMenu button').nth(1).click()
  assert.ok((await find('.leafCount').textContent()).endsWith('/ '+humanCount))
  await find('.leafMenu button').nth(0).click()
  for(const win of widths){
   await size(win)
   await inspect('#leafReader',win)
   await shot('read-'+win[0])
  }
  await size(widths[1])
  await find('#leafReader .leafGroup').selectOption('0')
  for(const row of leaves){
   assert.equal(await card.getAttribute('data-key'),row.key)
   assert.equal(await card.locator('p').textContent(),row.body)
   if(row.ai)await card.locator('img').evaluate(el=>el.decode())
   await inspect('#leafReader',row.key);await key('ArrowRight')
  }
  const groupsBox=find('#leafReader .leafGroup')
  assert.equal(await groupsBox.locator('option').count(),groups)
  await groupsBox.selectOption('7')
  assert.equal(await card.getAttribute('data-key'),'snow-rush')
  await find('.leafMenu button').nth(2).click()
  assert.equal(await card.getAttribute('data-key'),'gpt-15')
  await groupsBox.selectOption(String(groups-1))
  await key('ArrowRight')
  assert.equal(await card.getAttribute('data-key'),'gpt-'+aiCount)
  await shot('new-note')
  await key('Escape');await find('#leafReader').waitFor({state:'hidden'})
  await p.goto(site+'postcards/#read/snow-rush',{waitUntil:'domcontentloaded'})
  await card.waitFor()
  assert.equal(await card.getAttribute('data-key'),'snow-rush')
  await click('.leafLast')
  assert.equal(await card.getAttribute('data-key'),sixth.key)
  await key('Escape');await find('#leafReader').waitFor({state:'hidden'})
  await click('#readLeaves');await card.waitFor()
  assert.equal(await p.evaluate(()=>localStorage.getItem('dayu-reading-v1')),'6')
  console.log('回忆录 '+humanCount+'，小笺 '+aiCount+'，任意连续 7 张均为 5 比 2，慢读不消耗轮次')
  await size([1100,730])
  await p.goto(standalone+'?walk=1&check=card#old/post',{waitUntil:'domcontentloaded'})
  await find('#boxTap').waitFor({timeout:45000})
  await click('#boxTap');await click('#showPostcards')
  await click('#postRead');await card.waitFor()
  await find('.leafMenu button').nth(2).click()
  await inspect('#leafReader','mail')
  await shot('mail')
  await key('Escape')
  assert(await find('#letterCards').isVisible())
  if(errors.length)console.log('异常',JSON.stringify(errors).slice(0,2000))
  assert.deepEqual(errors,[])
  console.log('PASS 真实签收慢网、翻面、手机和桌面、'+leaves.length+' 张完整性、回看及信箱现场')
 }finally{closing=true;release();await ctx.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

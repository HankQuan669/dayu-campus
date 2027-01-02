'use strict'
// 只使用虚构的本机校牌，关闭所有外部请求。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url')
const target=pathToFileURL(path.resolve(__dirname,'../../outputs/大余中学·双校区漫游3.0.html')).href
const dir=path.resolve(__dirname,'../test-images')
fs.mkdirSync(dir,{recursive:true})
async function check(browser,phone){
 const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1240,height:850},hasTouch:phone,isMobile:phone,reducedMotion:'reduce',acceptDownloads:true})
 try{
  await require('../people/fixture.cjs')(ctx)
  const p=await ctx.newPage(),errors=[],outgoing=[]
  await p.route('**/*',r=>{
   if(r.request().url().startsWith('file:'))return r.continue()
   if(r.request().method()!=='GET'||r.request().url().includes('/postcards/'))outgoing.push(r.request().url())
   return r.abort()
  })
  p.on('pageerror',e=>errors.push(e.message))
  const wait=n=>p.waitForTimeout(n),display=id=>p.locator('#'+id).waitFor(),press=id=>phone?p.tap('#'+id):p.click('#'+id)
  async function shot(name){
   await wait(335)
   await p.screenshot({path:path.join(dir,'postcard-'+Number(phone)+'-'+name+'.png')})
  }
  const title=()=>p.getAttribute('#postPage','aria-label')
  async function save(which){
   const pic=p.waitForEvent('download',{timeout:20000})
   await press('postKeep')
   if(phone)await require('../check-media.cjs')(p)
   const d=await pic
   assert(d.suggestedFilename().includes(which))
   const data=fs.readFileSync(await d.path())
   assert.equal(data.readUInt32BE(16),1400);assert.equal(data.readUInt32BE(20),960);assert(data.length>16000)
   fs.writeFileSync(path.join(dir,'postcard-'+Number(phone)+'-'+which+'.png'),data)
  }
  async function fit(){
   const clipped=await p.evaluate(()=>Array.from(document.querySelectorAll('#postOffice,.deskHead,.deskHead nav,#letterCards,#postPage,#letterCards .postIntro,#letterCards .postControl,#letterCards button:not([hidden])')).filter(el=>el.offsetWidth&&(el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().x<0)).map(el=>el.id||el.className))
   assert.deepEqual(clipped,[],JSON.stringify([p.viewportSize(),clipped]))
  }
  for(const loc of (phone?['new/post']:['old/post','old/post/south'])){
   await p.goto(target+'?walk=1&check=card#'+loc,{waitUntil:'domcontentloaded'})
   // 信箱标记会先于三维画面就绪。等候页退出后再点屏幕坐标，避免点到等候小笺。
   await p.locator('#loading').waitFor({state:'hidden',timeout:65000})
   await display('boxTap');await shot('gate'+loc.split('/').length)
   const mark=await p.locator('#boxTap').boundingBox()
   if(loc==='old/post/south'){
    // 正门下方小托架，用实际投影高度定位，避开原来的开信区域。
    const pos=await p.evaluate(()=>{const a=document.querySelector('#boxTap').getBoundingClientRect();return [a.x+a.width/2,a.bottom+17,innerHeight]})
    const y=pos[1]+pos[2]*.27
    console.log('rack',pos,y)
    await p.mouse.click(pos[0],y)
    await wait(500);await shot('picked')
    await display('letterCards')
    assert((await title()).includes('樟树'))
    await press('closeDesk');continue
   }
   assert(mark);await press('boxTap');await display('showPostcards');await press('showPostcards');await display('letterCards')
   await shot('front');await fit()
   const first=await title()
   assert(first.includes(phone?'钟楼':'红塔'))
   await save('正面')
   await press('postNext');assert.notEqual(await title(),first)
   await press('postPrev');assert.equal(await title(),first)
   await press('postPage');await display('postWords')
   const text='走慢一点，\n我还想从这里再看一次晚霞。'
   await p.fill('#postWords',text)
   await p.locator('#postWords').blur()
   await shot('back');await fit();await save('背面')
   await p.fill('#postWords','一\n二\n三\n四\n五\n六')
   assert(await p.isDisabled('#postKeep'))
   await p.fill('#postWords',text)
   await press('postTurn');await press('postTurn')
   assert.equal(await p.inputValue('#postWords'),text)
   await press(phone?'postOld':'postNew');assert.notEqual(await title(),first)
   await press('postTurn')
   assert.equal(await p.inputValue('#postWords'),'')
   for(const [w,h]of(phone?[[320,568],[375,670],[430,890],[844,390]]:[[640,640],[1024,760]])){
    await p.setViewportSize({width:w,height:h});await wait(400);await shot('back'+w);await fit()
    await p.evaluate(()=>{document.getElementById('myLetters').hidden=false})
    await fit()
   }
   await press('writeLetter');await display('noteBodyInk');assert.equal(await p.inputValue('#noteBody'),'')
   await p.fill('#noteBodyInk','写到一半的信，先看一张画。')
   await press('showPostcards');await press('writeLetter');assert.equal(await p.inputValue('#noteBody'),'写到一半的信，先看一张画。')
   await press('closeDesk');await wait(500)
   await p.setViewportSize(phone?{width:390,height:844}:{width:1240,height:850})
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outgoing,[])
  console.log('PASS',phone?'touch':'mouse','3D card, paper, local save, draft isolation, screen widths')
 }finally{await ctx.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{for(const touch of [false,true])await check(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

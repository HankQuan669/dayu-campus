// 两个公开入口分别在临时会话内验收。所有投递由本进程拦截。
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const root=path.resolve(__dirname,'..'),docs=path.resolve(root,'../docs')
const base='https://dayucampus.github.io/dayu-campus/'
const testLetter='这封长信先留在桌上。'
const sample='晚自习的灯还亮着。\n等你一起下楼。'
async function run(browser,width,height,desk=false){
 const mobile=width<500
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
 if(desk)await require('../people/fixture.cjs')(ctx)
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(9500)
 await p.route('**/*',r=>{
  const req=r.request(),u=req.url()
  if(u.startsWith('file:')||u.startsWith('data:'))return r.continue()
  if(req.method()==='GET'&&u.startsWith(base)){
   const target=path.resolve(docs,new URL(u).pathname.slice('/dayu-campus/'.length))
   if(target.startsWith(docs+path.sep)&&fs.existsSync(target))return r.fulfill({path:target,headers:{'Access-Control-Allow-Origin':'*'}})
  }
  errors.push(req.method()+' '+u.slice(0,80))
  return r.abort()
 })
 const mail=require('./test-delivery.cjs')(p);await mail.ready
 const $=s=>p.locator(s),shot=id=>p.screenshot({path:path.join(root,'test-images','slip-'+(desk?'desk-':'')+width+'-'+id+'.jpg'),quality:91})
 const pick=$('.paperChoice button').nth(1),txt=$('.slipInput'),edge=$('.slipCorner'),pad=$('form .slipPad')
 const ink=desk?'#noteBodyInk':'#bodyInk',trigger=desk?'#letterSeal':'#seal',result=desk?'#dispatchStatus':'#sendStatus'
 const open=async()=>{
  if(desk){
   await p.goto(pathToFileURL(path.join(root,'../outputs/大余中学·双校区漫游3.0.html')).href+'?walk=1&entry=east#old/post',{waitUntil:'domcontentloaded',timeout:90000})
   await $('#boxTap').click({timeout:60000})
   await $('#deskLetters .authorNote:not([hidden]),#noteBodyInk').first().waitFor()
   if(await $('#deskLetters .authorNote').isVisible())await $('#closeDesk').click()
  }else await p.goto(base+'join.html#board')
  await $(ink).waitFor()
 }
 const center=async()=>{
  await pad.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
  await p.waitForTimeout(180)
 }
 async function drag(part,mode='up'){
  await center()
  const h=(await pad.boundingBox()).height
  const rect=await edge.boundingBox(),x=rect.x+rect.width*.72,y=rect.y+rect.height*.72
  const finger=(type,yy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:['touchCancel','touchEnd'].includes(type)?[]:[{x,y:yy,id:1}]})
  if(mobile)await finger('touchStart',y)
  else{await p.mouse.move(x,y);await p.mouse.down()}
  for(let j=1;j<=9;j++){
   const yy=y-h*part*j/9
   if(mobile)await finger('touchMove',yy)
   else await p.mouse.move(x,yy)
  }
  if(mobile)await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  if(part<.8){await shot('peeling');assert.equal(await pad.getAttribute('data-peel'),'lifting')}
  else assert.equal(await pad.getAttribute('data-peel'),'free')
  assert.equal(mail.sent.length,0)
  if(mobile)await finger(mode==='up'?'touchEnd':'touchCancel')
  else{
   if(mode==='cancel')await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await p.mouse.up()
  }
  await p.waitForTimeout(450)
 }
 try{
  await open()
  // 让 Chromium 真正进入中文组词阶段，保留最后两个格子直到选字。与直接写入中文的 fill 不同。
  async function spell(text){
   await cdp.send('Input.imeSetComposition',{text,selectionStart:text.length,selectionEnd:text.length})
  }
  async function commit(text){
   await cdp.send('Input.insertText',{text})
   await p.waitForTimeout(36)
  }
  const caption=$(desk?'#noteLength':'#limit'),title=$(desk?'#noteBodyTitle':'#bodyTitle')
  const endOf=async el=>el.evaluate(n=>{
   n.focus()
   if(n.isContentEditable){const s=getSelection();s.selectAllChildren(n);s.collapseToEnd()}
   else n.setSelectionRange(n.value.length,n.value.length)
  })
  const prefix='雨'.repeat(require('./grid.cjs').noteLimit-2)
  if(!desk||mobile){
   await $(ink).fill(prefix)
   await endOf($(ink))
   const before=await caption.textContent()
   await spell('hui');await spell('huijia')
   assert.equal(await caption.textContent(),before)
   assert.equal(await $(desk?'#noteBody':'#body').inputValue(),prefix)
   await commit('回家')
   assert.equal(await $(desk?'#noteBody':'#body').inputValue(),prefix+'回家')
   assert((await caption.textContent()).includes('已满'))
   await $(ink).fill('')
   const stem='风'.repeat(31)
   await title.fill(stem);await endOf(title);await spell('zhuang')
   assert.equal(await title.inputValue(),stem+'zhuang')
   await commit('装');assert.equal(await title.inputValue(),stem+'装')
   await title.fill('')
  }
  await $(ink).fill(testLetter)
  await pick.click()
  assert(!await $(trigger).isVisible())
  assert.equal(await $('.slipTools .slipTones button').count(),7)
  for(const name of '红橙黄绿青蓝紫'){
   const b=$('.slipTools .slipTones [aria-label="'+name+'色"]')
   await b.click()
   assert.equal(await b.getAttribute('aria-pressed'),'true')
  }
  await $('.slipTools .slipTones [aria-label="青色"]').click()
  const submit=$('.slipDeliver')
  assert.equal(await submit.textContent(),'投递')
  assert(await submit.isVisible())
  await submit.click()
  assert.equal(mail.sent.length,0)
  const beginning='春'.repeat(70)
  await txt.fill(beginning);await endOf(txt)
  await spell('hui');await spell('huijia')
  assert.match(await $('.slipCount').textContent(),/^70 /)
  assert.equal(await txt.inputValue(),beginning+'huijia')
  await commit('回家')
  assert.equal(await txt.inputValue(),beginning+'回家')
  assert.match(await $('.slipCount').textContent(),/已达上限/)
  await txt.evaluate(n=>n.setSelectionRange(71,72))
  await spell('xiang');await commit('乡')
  assert.equal(await txt.inputValue(),beginning+'回乡')
  await txt.fill(beginning+'余');await endOf(txt);await spell('zhong');await spell('')
  await p.waitForTimeout(42)
  assert.equal(await txt.inputValue(),beginning+'余')
  assert.match(await $('.slipCount').textContent(),/^71 /)
  // 部分输入法只有 input.isComposing，另一些先结束组词再发最终 input。
  await txt.evaluate(n=>{
   n.value+='zhong'
   n.dispatchEvent(new InputEvent('input',{isComposing:true,data:'zhong',bubbles:true}))
  })
  assert.equal(await txt.inputValue(),beginning+'余zhong')
  assert.match(await $('.slipCount').textContent(),/^71 /)
  await txt.evaluate(n=>{
   n.dispatchEvent(new CompositionEvent('compositionend',{data:'中',bubbles:true}))
   n.value=n.value.slice(0,-5)+'中'
   n.dispatchEvent(new InputEvent('input',{inputType:'insertFromComposition',data:'中',bubbles:true}))
  })
  assert.equal(await txt.inputValue(),beginning+'余中')
  assert.match(await $('.slipCount').textContent(),/已达上限/)
  await txt.fill('春'.repeat(72))
  assert.equal((await txt.inputValue()).length,72)
  await p.keyboard.insertText('多')
  assert.equal((await txt.inputValue()).length,72)
  await txt.fill('甲\n乙\n丙\n丁\n戊\n己')
  await p.keyboard.insertText('\n庚')
  assert.equal((await txt.inputValue()).split('\n').length,6)
  await txt.fill('')
  await txt.evaluate(n=>{
   const c=new DataTransfer();c.setData('text/plain','树'.repeat(71)+'👩‍🎓余')
   n.dispatchEvent(new ClipboardEvent('paste',{clipboardData:c,bubbles:true,cancelable:true}))
  })
  assert.equal(await txt.inputValue(),'树'.repeat(71)+'👩‍🎓')
  await txt.fill(sample)
  await $('.slipAlias').fill('纸飞机')
  await $('.paperChoice button').first().click()
  assert.equal(await $(ink).textContent(),testLetter)
  await pick.click()
  if(!desk){
   await p.reload()
   await pick.click()
  }
  assert.equal(await txt.inputValue(),sample)
  assert.equal(await $('.slipTools .slipTones button[aria-pressed=true]').getAttribute('aria-label'),'青色')
  await center();await shot('flat')
  assert(await pad.evaluate(n=>n.getBoundingClientRect().right<=innerWidth+1&&n.getBoundingClientRect().left>=0))
  await txt.evaluate(n=>n.form.requestSubmit())
  await edge.click();await p.waitForTimeout(220)
  assert.equal(mail.sent.length,0)
  await drag(.42);await drag(.88,'cancel')
  assert.equal(await pad.getAttribute('data-peel'),'flat')
  assert.equal(mail.sent.length,0)
  assert.equal(await txt.inputValue(),sample)
  if(width===1000){
   await edge.focus();await p.keyboard.down('Space');await p.waitForTimeout(450);await p.keyboard.up('Space')
   await p.waitForTimeout(400);assert.equal(mail.sent.length,0)
   await p.keyboard.down('Space')
   await p.waitForFunction(()=>!!document.querySelector('[data-peel="free"]'))
   await p.keyboard.up('Space')
  }else if(width===390||width===1200){
   await p.emulateMedia({reducedMotion:'no-preference'})
   await submit.click()
   await p.waitForFunction(()=>!!document.querySelector('[data-peel="lifting"]'))
   assert.equal(mail.sent.length,0)
   assert(await submit.isDisabled())
   await p.keyboard.press('Escape')
   await p.waitForFunction(()=>!!document.querySelector('[data-peel="flat"]'))
   assert.equal(await txt.inputValue(),sample)
   assert.equal(mail.sent.length,0)
   await submit.click()
   await submit.evaluate(b=>b.click())
   await p.waitForFunction(()=>!!document.querySelector('[data-peel="lifting"]'))
   await shot('delivery')
  }else await drag(.88)
  await $(result+'[data-phase=ok]').waitFor()
  assert.equal(mail.sent.length,1)
  assert.equal(mail.relayed.length,0)
  assert.deepEqual(mail.errors,[])
  await $(desk?'#letterDispatch .sentPaper summary':'#sentPaper summary').click()
  assert.equal(await $(desk?'#dispatchBody .slipWords':'#preview .slipWords').textContent(),sample)
  if(mail.candidates.length){
   assert.equal(mail.candidates[0].title,'〔青色便签〕')
   assert.equal(mail.candidates[0].body,sample)
  }
  await $(desk?'#letterAmend':'#edit').click()
  assert.equal(await txt.inputValue(),'')
  await $('.paperChoice button').first().click()
  assert.equal(await $(ink).textContent(),testLetter)
  const tint=$('.answerTint')
  const selectSlip=()=>pick.click(),turn=()=>$('.slipTransfer').getByRole('button',{name:'转到答题卡'}).click()
  await $(ink).fill('灯'.repeat(70))
  assert(!await tint.isVisible())
  await $(ink).fill('灯'.repeat(69))
  assert(await tint.isVisible())
  await tint.locator('summary').click()
  assert.equal(await tint.locator('.slipWords').textContent(),'灯'.repeat(69))
  for(const n of ['浅黄（默认）',...'红橙黄绿青蓝紫'.split('').map(k=>k+'色')]){
   const b=tint.getByRole('button',{name:n,exact:true})
   await b.click()
   assert.equal(await b.getAttribute('aria-pressed'),'true')
   assert.equal(await tint.locator('.slipFace').evaluate(n=>getComputedStyle(n).backgroundColor),await b.evaluate(n=>getComputedStyle(n,'::before').backgroundColor))
  }
  await tint.locator('summary').click()
  await $(ink).fill(testLetter)
  await selectSlip()
  await txt.fill('春'.repeat(72))
  assert.match(await $('.slipCount').textContent(),/已达上限/)
  await turn()
  assert(await $('.slipOptions').isVisible())
  await $('.slipOptions button').last().click()
  assert.equal(await txt.inputValue(),'春'.repeat(72))
  await turn()
  await $('.slipOptions button').first().click()
  assert.equal(await $(desk?'#noteBody':'#body').inputValue(),testLetter+'\n'+'春'.repeat(72))
  assert(!await tint.isVisible())
  await $(ink).fill('')
  await selectSlip()
  await txt.fill('这句话写进长信。')
  await $('.slipTools .slipTones [aria-label="蓝色"]').click()
  await turn()
  assert.equal(await $(ink).textContent(),'这句话写进长信。')
  assert.equal(await tint.locator('button[aria-pressed=true]').getAttribute('aria-label'),'蓝色')
  if(!desk){
   await p.reload()
   await $(ink).waitFor()
   assert.equal(await $(ink).textContent(),'这句话写进长信。')
   assert.equal(await tint.locator('button[aria-pressed=true]').getAttribute('aria-label'),'蓝色')
  }
  await $(ink).fill('')
  await selectSlip()
  await $('.slipTools .slipTones [aria-label="蓝色"]').click()
  await txt.evaluate(n=>{
   const c=new DataTransfer();c.setData('text/plain','树'.repeat(78)+'回家')
   n.dispatchEvent(new ClipboardEvent('paste',{clipboardData:c,bubbles:true,cancelable:true}))
  })
  assert.equal((await txt.inputValue()).length,72)
  await $('.slipTransfer').getByRole('button',{name:'把粘贴的全文转到答题卡'}).click()
  assert.equal(await $(ink).textContent(),'树'.repeat(78)+'回家')
  await $(ink).fill('晚自习还在下雨。')
  await $(desk?'#noteBodyTitle':'#bodyTitle').fill('给同桌的信')
  await $(trigger).click()
  await $(result+'[data-phase=ok]').waitFor()
  await $(desk?'#letterDispatch .sentPaper summary':'#sentPaper summary').click()
  const view=$(desk?'#dispatchBody':'#preview')
  assert.equal(await view.locator('.slipSubject').textContent(),'给同桌的信')
  assert.equal(await view.locator('.slipWords').textContent(),'晚自习还在下雨。')
  assert.equal(await view.locator('.slipFace').evaluate(e=>e.style.getPropertyValue('--slip')),'#c3def9')
  assert.equal(mail.sent.length,2)
  await $(desk?'#letterAmend':'#edit').click()
  if(!desk){
   await $('#noteKinds [data-kind=memoir]').click()
   const count=require('./memoir.json').length
   for(let i=8;i<count;i+=8)await $('#more').click()
   assert.equal(await $('#notes .slipWords').count(),count)
   const overflow=await $('#notes .slipWords').evaluateAll(els=>els.filter(el=>{
    const r=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect()
    return r.height>b.height-10||r.top<b.top||r.bottom>b.bottom||el.scrollWidth>el.clientWidth+2
   }).map(el=>el.textContent.length))
   assert.deepEqual(overflow,[])
   await $('#notes .slipWords').first().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
   await shot('reading')
  }
  assert.deepEqual(errors,[])
  console.log(desk?'漫游':'共建簿',width,height,'排版、草稿、撕下、撤回、模拟投递均通过')
 }catch(e){
  await shot('failed')
  console.log(width,desk,errors,mail.errors,await $('.slipMessage').allTextContents())
  throw e
 }finally{await ctx.close()}
}
;(async()=>{
 fs.mkdirSync(path.join(root,'test-images'),{recursive:true})
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  if(!process.argv.includes('--desk'))for(const [w,h] of [[1200,830],[390,844],[320,568],[1000,730]])await run(browser,w,h)
  if(!process.argv.includes('--join'))for(const [w,h] of [[1366,800],[390,844]])await run(browser,w,h,true)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

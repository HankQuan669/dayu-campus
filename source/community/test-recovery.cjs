// 真页面 + 离线拦截。不得向收件站、备用表单或用户邮箱投递测试信。
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('playwright-core')
const {readFile}=require('./mail.cjs')
const base='https://dayucampus.github.io/dayu-campus/',docs=path.resolve(__dirname,'../../docs')
const url=base+'join.html?recover=1#board'
const scratch='dayu.letter.draft.v1',copies='dayu.letter.copies.v1'
const original={alias:'模拟',title:'放学以后',year:'',body:'放学以后，教室外面的梧桐树在风里摇晃。'.repeat(26),contact:'private@example.org',writtenOn:'2022-06-08',started:Date.now()}
async function test(browser){
 const page=await browser.newPage({viewport:{width:360,height:550},reducedMotion:'reduce',hasTouch:true,isMobile:true,serviceWorkers:'block'})
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{
  const url=new URL(r.request().url()),file=url.pathname.slice('/dayu-campus/'.length)
  if(url.href.startsWith(base)&&r.request().method()==='GET'&&/^(?:join\.html|community(?:-folded|-camera)?\.json|fonts\/dayu-fang-2d55eb51\.woff2|fonts\/dayu-ink-[0-9a-f]{8}\.woff2?|mobile\/(?:school\.webp|school-name\.png|favicon\.png)|film\/[a-zA-Z0-9]+\.webp)$/.test(file))return r.fulfill({path:path.join(docs,file)})
  errors.push('unexpected request '+url.origin);return r.abort()
 })
 const mail=require('./test-delivery.cjs')(page)
 await mail.ready
 const get=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const go=async()=>{
  if(page.url()===url)await page.reload()
  else await page.goto(url)
  await page.waitForSelector('.pocketPanel:not([hidden])')
 }
 const post=async phase=>{
  await page.tap('#seal')
  await page.waitForSelector('#sendStatus[data-phase="'+phase+'"]')
 }
 const picture=async name=>{
  fs.mkdirSync('test-images',{recursive:true})
  await page.screenshot({path:'test-images/mail-'+name+'.png'})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 await go()
 await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[scratch,original])
 await go()
 assert.equal(await page.inputValue('#body'),original.body)
 assert.equal(await page.locator('#allow').count(),0)
 assert.equal(await page.inputValue('#contact'),'')
 assert.equal((await get(scratch)).contact,'')
 await page.fill('#contact',original.contact)
 assert.equal((await get(scratch)).contact,'')
 mail.fail='offline'
 await post('fail')
 assert.equal(mail.sent.length,1)
 if(require('./service.json').formId)assert.deepEqual(mail.relayed,mail.sent)
 assert(!(await page.innerText('#delivery')).includes(original.contact))
 assert(!(await page.getAttribute('[data-field=quick]','href')).includes(original.contact))
 assert(!(await page.getAttribute('[data-field=quick]','href')).includes('body='))
 const token=mail.sent[0],pending=await get(copies)
 assert.equal(pending[0].state,'pending')
 assert(!JSON.stringify(pending).includes(original.contact))
 assert.equal(pending[0].packet.envelope,token)
 await page.waitForFunction(()=>document.querySelector('#sendStatus .postReply').getBoundingClientRect().top>=0)
 await picture('offline')
 const [txt]=await Promise.all([page.waitForEvent('download'),page.locator('#sendStatus .originalTools button').last().tap()])
 const value=fs.readFileSync(await txt.path(),'utf8')
 assert(value.includes(original.body)&&value.includes(original.title)&&!value.includes(original.contact))
 await go()
 assert(await page.locator('.pocketOpener').innerText().then(t=>t.includes('1 封未确认')))
 assert.equal(await page.inputValue('#body'),original.body)
 await picture('recover')
 await page.fill('#contact',original.contact)
 mail.fail='wrong'
 await post('fail')
 assert.equal(mail.sent.at(-1),token)
 assert.equal((await get(copies)).length,1)
 await page.tap('#edit')
 await page.fill('#bodyInk','另一篇文字，仍然需要保留。')
 await page.fill('#contact','')
 await go()
 await page.tap('.pocketPanel details:first-of-type summary')
 assert.equal(await page.innerText('.pocketText'),original.body)
 const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'下载密封信',exact:true}).tap()])
 assert.equal(readFile(JSON.parse(fs.readFileSync(await file.path()))),token)
 await page.getByRole('button',{name:'恢复到答题卡'}).tap()
 assert.equal(await page.inputValue('#body'),original.body)
 assert.equal(await page.locator('#allow').count(),0)
 assert((await get(copies)).some(x=>x.value.body.startsWith('另一篇文字')))
 await page.fill('#contact',original.contact)
 mail.fail=''
 const beforeOk=mail.relayed.length
 await post('ok')
 assert.equal(mail.relayed.length,beforeOk)
 assert.equal(mail.sent.at(-1),token)
 assert.equal(await get(scratch),null)
 const delivered=(await get(copies))[0]
 assert.equal(delivered.state,'received')
 assert.equal(delivered.receipt,await page.innerText('.postReceipt'))
 assert(!delivered.packet&&delivered.value.body===original.body)
 await go()
 await page.tap('.pocketPanel details:first-of-type summary')
 assert.equal(await page.innerText('.pocketText:visible'),original.body)
 assert.equal(await page.inputValue('#body'),'')
 await page.evaluate(()=>Object.defineProperty(Storage.prototype,'setItem',{value(){throw Error('full')}}))
 await page.fill('#bodyInk','本机已满的试验')
 await page.waitForSelector('.pocketNotice:not(:empty)')
 await page.fill('#bodyTitle','短笺')
 mail.fail='offline'
 await post('fail')
 assert.match(await page.innerText('[data-field=summary]'),/未能保存/)
 assert(!(await page.innerText('[data-field=summary]')).includes('原文已存'))
 assert.match(decodeURIComponent(await page.getAttribute('[data-field=quick]','href')),/~~~dayu-mail/)
 // 备用表单不应收到姓名、题目、正文、联系方式或初审字段。
 const formId=require('./service.json').formId
 if(formId){
  const sent=mail.relayed
  sent.length=0
  await go()
  await page.fill('#bodyInk',original.body)
  mail.fail='offline'
  await post('fail')
  assert.deepEqual(sent,[mail.sent.at(-1)])
  assert.match(await page.innerText('[data-field=headline]'),/两种投递/)
  await page.tap('[data-field=relay]')
  await page.waitForSelector('[data-field=relayStatus]:has-text("也没有确认")')
  assert.equal((await get(copies))[0].state,'pending')
  mail.acceptSpare=true
  await page.tap('[data-field=relay]')
  await page.waitForSelector('#sendStatus[data-phase=forwarded]')
  assert.equal((await get(copies))[0].state,'forwarded')
  assert(await page.isHidden('[data-field=receipt]'))
  assert(await page.isHidden('[data-field=retry]'))
  assert.deepEqual(sent,Array(3).fill(mail.sent.at(-1)))
  assert.equal((await get(scratch)).body,original.body)
  assert(!(await page.innerText('#delivery')).includes(original.contact))
  await go()
  const count=mail.sent.length
  await page.fill('#bodyInk','备用投递可以直接发出。')
  await page.fill('#contact',original.contact)
  await page.tap('#spare')
  await page.waitForSelector('#sendStatus[data-phase=forwarded]')
  assert.equal(mail.sent.length,count)
  assert.equal(sent.length,4)
  assert.equal(sent.at(-1),(await get(copies))[0].packet.envelope)
  assert(await page.isVisible('#edit'))
  await page.tap('#edit')
  assert.equal(await page.inputValue('#body'),'备用投递可以直接发出。')
  await page.tap('#spare')
  await page.waitForSelector('#sendStatus[data-phase=forwarded]')
  assert.equal(sent.length,4)
  assert(!(await page.innerText('#delivery')).includes(original.contact))
  await go()
  await page.fill('#bodyInk','未确认的信能从本机信夹寄出。')
  mail.acceptSpare=false
  await post('fail')
  const stored=mail.sent.at(-1)
  await go()
  await page.tap('.pocketPanel details:first-of-type summary')
  mail.acceptSpare=true
  await page.tap('.pocketPanel .pocketControls button:has-text("备用投递")')
  await page.waitForSelector('.pocketNotice:has-text("已接收")')
  assert.equal(sent.at(-1),stored)
  assert.equal(mail.sent.length,count+1)
  assert.equal((await get(copies))[0].state,'forwarded')
  const postedId=(await get(copies))[0].id
  assert((await get('dayu.letter.sent.v1')).some(pair=>pair[1]===postedId))
  console.log('PASS direct and pocket retry with same sealed file and no extra primary delivery')
  for(const fail of ['offline','blocked','wrong','busy','timeout']){
   await go()
   const initial=mail.sent.length,prior=sent.length
   await page.fill('#bodyInk','愿母校越来越好。'+'！'.repeat(initial))
   await page.fill('#contact',original.contact)
   mail.fail=fail
   if(fail==='busy'){
    await post('wait')
    assert.equal(sent.length,prior)
    assert.equal((await get(copies))[0].state,'pending')
    assert.match(await page.innerText('[data-field=summary]'),/秒后重试/)
    await page.tap('#edit')
    continue
   }
   await post('forwarded')
   assert.equal(mail.sent.length,initial+1)
   assert.deepEqual(sent.slice(prior),[mail.sent.at(-1)])
   assert.equal((await get(copies))[0].state,'forwarded')
   assert(await page.isHidden('[data-field=receipt]'))
   assert(await page.isHidden('[data-field=retry]'))
   assert(!(await page.innerText('#delivery')).includes(original.contact))
   if(fail==='offline')await picture('forwarded')
   await go()
   await page.fill('#contact',original.contact)
   await post('forwarded')
   assert.equal(mail.sent.length,initial+1)
   assert.equal(sent.length,prior+1)
  }
  console.log('PASS one tap, same sealed letter, offline, 403, wrong receipt, 429 and timeout, no repeat after reload')
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(mail.errors,[])
 console.log('PASS old draft, offline, TXT, pending copy, wrong receipt, reload, restore, idempotent retry, real receipt checks, quota warning')
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

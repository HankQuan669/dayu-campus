// 实际浏览器写信、投递预览和阅读。公开清单由进程内样例提供，不向外投稿。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const {publicEntry,readContent,parseIssue,readFile}=require('./community/mail.cjs')
const {openLetter}=require('./community/review.cjs')
const owner=process.argv.includes('--owner')
const key=owner?require('./community/key.cjs').openKey():null
const origin='https://dayucampus.github.io/dayu-campus/'
const target=process.env.CAMPUS_HTML||'../outputs/大余中学·双校区漫游3.0.html'
const file=target.startsWith('https:')?target:pathToFileURL(path.resolve(target)).href
const example={schema:'dayu.mail.1',type:'note',alias:'笔友',body:'花开的时候，记得去看玉兰。',year:'2023 级',allow:true,guess:false,evidence:''}
assert.throws(()=>readContent({...example,body:'雨'.repeat(1126)}),/答题卡/)
const fake=(n,msg={})=>publicEntry({...example,body:n+' '+example.body,...msg},n.toString(16).padStart(32,'0'),'2026-12-28')
const testSet=[fake(1,{site:'old',spot:'east',room:'',body:'东门的红柱子'}),fake(2,{site:'new',spot:'main',room:'',body:'广场的校训石'}),fake(3,{body:'<i>学海无涯</i>',writtenOn:'2022-09-01'}),...Array.from({length:12},(_,j)=>fake(j+4)),fake(23,{type:'place',site:'new',spot:'main',room:'',body:'不显示这条建模提议'})]
fs.mkdirSync('test-images',{recursive:true})
async function run(browser,mobile){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:800},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
 const errors=[],network=[],shots=[]
 try{
  if(file.startsWith('file:'))await require('./people/fixture.cjs')(context)
  const p=await context.newPage()
  function check(e){errors.push(e.message);console.log(e.message)}
  p.setDefaultTimeout(29000);p.on('pageerror',check)
  let mode='test'
  await p.route('**/*',async route=>{
   const r=route.request(),url=r.url()
   if(!url.startsWith('https:')||r.isNavigationRequest())return route.continue()
   if(r.method()==='GET'&&r.resourceType()==='font'&&url===origin+'fonts/dayu-fang-2d55eb51.woff2')return route.continue()
   network.push([r.method(),url])
   if(url!==origin+'community.json'||mode==='offline')return route.abort()
   const entries=mode==='empty'?[]:mode==='broken'?[...testSet,{...fake(99),evidence:'private'}]:testSet
   return route.fulfill({json:{schema:'dayu.board.1',entries},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  const mail=require('./community/test-delivery.cjs')(p);await mail.ready
  const get=s=>p.locator(s),tap=s=>mobile?get(s).tap():get(s).click(),show=s=>get(s).waitFor(),wait=ms=>p.waitForTimeout(ms)
  const open=async(id,route)=>{
   await p.goto(file+'?walk=1&entry='+id+'#'+route,{waitUntil:'domcontentloaded',timeout:85000})
   if(!file.startsWith('file:')){
    if(id==='east'){
     await require('./people/sign.cjs')(p,'晴晴',2022,mobile)
     await tap('#idNext');await p.fill('[name=group]','3');await tap('#idNext');await tap('#idNext');await tap('#putAway')
    }else await tap('#continueMail')
   }
   await show('#idBtn');await wait(450);await show('#boxTap')
   await shot(id)
  }
  async function fit(){
   const bad=await p.evaluate(()=>{
    const list=['#campusBoard','#switcher','#utilities','#brand','#moments button:not(#campusBoard)','#localFloor','#boxTap','#rail','#jumpBtn','#stick']
    const data=list.flatMap(key=>[...document.querySelectorAll(key)]).map(e=>[e.id,e.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
    const bad=[]
    for(const [id,r]of data){
     if(r.x<-.5||r.right>innerWidth+.5)bad.push([id,r.x,r.right,innerWidth])
     for(const [k,b] of data)if(id<k&&r.left<b.right-1&&r.right>b.left+1&&r.top<b.bottom-1&&r.bottom>b.top+1)bad.push([id,k,r.left,b.left])
    }
    const dlg=document.querySelector('#postOffice')
    if(dlg.open&&dlg.scrollWidth>dlg.clientWidth+2)bad.push(['信纸超宽',dlg.scrollWidth,dlg.clientWidth])
    return bad
   })
   if(bad.length)shots.push([p.viewportSize(),bad])
  }
  async function shot(id){
   await wait(150);await fit()
   await p.screenshot({path:'test-images/postbox-'+Number(mobile)+'-'+id+'.jpg',quality:90})
  }
  await open('east','old/post')
  if(mobile)await tap('#boxTap');else await p.keyboard.press('e')
  await show('#deskLetters .authorNote:not([hidden])')
  assert(!await get('#noteBodyInk').isVisible())
  assert(!await get('#myLetters').isVisible())
  await shot('welcome')
  await tap('#closeDesk')
  await show('#noteBodyInk')
  assert(!await get('#deskLetters').isVisible())
  assert.match(await p.innerText('#postOffice'),/jelson@qq.com/)
  assert(!/老校区|新校区|房间编号/.test(await p.innerText('#postOffice')))
  assert.equal(await p.inputValue('#noteAlias'),'')
  assert.equal(await get('#noteBody').getAttribute('maxlength'),'1125')
  await shot('paper')
  await p.fill('#noteBodyInk','梅国楼的晚自习。');await p.fill('#noteAlias','纸飞机')
  await p.fill('#noteBodyTitle','窗外')
  await p.fill('#noteBodyDate','2021-06-08')
  await p.fill('#noteContact','test@example.com')
  const issue=require('./community/special.json')
  const paper=get('#deskLetters .campusNote')
  const ps='#deskLetters .postscript'
  await tap('#allLetters');await show('#letterIndex button:first-child')
  assert.equal(await get('#letterIndex > button:first-child .letterPin').count(),1)
  assert(!await get('#deskLetters').isVisible())
  await p.fill('#findLetter',issue.chatgpt.title)
  assert.equal(await get('#letterIndex button').count(),0)
  for(const query of [issue.author.title,issue.author.name,'2019级','人家肩膀后面']){
   await p.fill('#findLetter',query)
   assert.equal(await get('#letterIndex .pinnedLetter').count(),1)
  }
  await p.fill('#findLetter','')
  await tap('#letterIndex .pinnedLetter')
  await show('#deskLetters .campusNote')
  assert.equal(await paper.locator('.specialBy b').innerText(),issue.author.name)
  assert.equal(await paper.locator('.specialBy small').innerText(),'2019级')
  assert.deepEqual(await paper.locator('p').allTextContents(),issue.author.paragraphs)
  assert.equal(await p.textContent(ps),'你好人类，点我看看呗')
  await shot('author')
  if(mobile){
   await tap('#deskLetters .columnTabs button:last-child')
   await get(ps).scrollIntoViewIfNeeded()
   await shot('last-cell')
  }
  const entryUrl=p.url()
  await tap(ps)
  assert.deepEqual(await paper.locator('p').allTextContents(),issue.chatgpt.paragraphs)
  assert.equal(await paper.locator('.chatQuestion').textContent(),'你是谁？')
  assert.match(await paper.innerText(),/这封信是我偷偷写的/)
  assert.match(await p.innerText('#deskLetters .campusNote'),/我就是那个额度用不完的 AI/)
  assert(!await get('#noteBodyInk').isVisible())
  await shot('featured')
  assert.equal(await paper.locator('.groupNumber').textContent(),'1141948197')
  await tap('#deskLetters .photoList summary')
  await show('#deskLetters .photoList[open]')
  assert.deepEqual(await paper.locator('dd').allTextContents(),issue.chatgpt.photoGuide.sections.flatMap(s=>s.shots.map(([,text])=>text)))
  await shot('directions')
  await tap('#deskLetters .photoList summary')
  await tap(ps)
  assert.deepEqual(await paper.locator('p').allTextContents(),issue.author.paragraphs)
  assert.equal(p.url(),entryUrl)
  await tap('#deskLetters .specialEnd .returnToBoard')
  await tap('#writeLetter')
  assert.equal(await p.inputValue('#noteBody'),'梅国楼的晚自习。')
  assert.equal(await p.inputValue('#noteAlias'),'纸飞机')
  await tap('#closeDesk');await wait(170)
  await tap('#new');await p.waitForFunction(()=>document.querySelector('#new').getAttribute('aria-pressed')==='true'&&document.querySelector('#loading').hidden)
  await tap('#campusBoard');await show('#noteBodyInk')
  assert.equal(await p.inputValue('#noteBody'),'梅国楼的晚自习。')
  assert.equal(await p.inputValue('#noteAlias'),'纸飞机')
  assert.equal(await p.locator('#noteAgree').count(),0);assert.match(await p.innerText('#noteTerms'),/投递即同意/)
  await p.fill('#noteBodyInk','我的电话 13900009999');await tap('#letterSeal')
  assert.match(await p.innerText('#noteError'),/联系方式/)
  const body='花开时，院子里的玉兰和桂花都很美。'.repeat(70).slice(0,1110)
  await p.fill('#noteBodyInk',body);assert.equal(await p.innerText('#noteLength'),'1110 字 · 已满')
  assert.equal(await p.locator('#noteAgree').count(),0)
  mail.fail='offline'
  await tap('#letterSeal');await show('#dispatchStatus[data-phase=fail]')
  await tap('.sentPaper summary')
  assert.equal(await p.textContent('#dispatchBody .gridText'),body)
  assert.equal(await p.textContent('#dispatchBody .gridTitle'),'窗外')
  assert.equal(await p.textContent('#dispatchBody .letterDate'),'2021年6月8日')
  assert(!(await p.innerText('#letterDispatch')).includes('test@example.com'))
  assert.equal(mail.sent.length,1)
  assert.equal(await get('#dispatchBody .extraInk').count(),110)
  const sealed=mail.sent[0]
  if(require('./community/service.json').formId)assert.deepEqual(mail.relayed,[sealed])
  assert(sealed.split('.')[3].length<=5700)
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dayu.letter.draft.v1')))
  assert.equal((await saved()).body,body)
  assert.equal((await saved()).writtenOn,'2021-06-08')
  await tap('.postBackup summary')
  const [out]=await Promise.all([p.waitForEvent('download'),tap('#saveLetter')])
  assert.equal(readFile(JSON.parse(fs.readFileSync(await out.path()))),sealed)
  if(owner){
   const {content}=await openLetter(sealed,key)
   assert.equal(content.body,body)
   assert.equal(content.title,'窗外')
   assert.equal(content.writtenOn,'2021-06-08')
   assert.equal(content.contact,'test@example.com')
   for(const k of ['site','spot','room','student','photo','look'])assert(!Object.hasOwn(content,k))
  }
  await tap('#letterAmend');assert.equal(await p.locator('#noteAgree').count(),0)
  assert.equal(await p.inputValue('#noteBody'),body)
  mail.fail='wrong'
  await tap('#letterSeal');await show('#dispatchStatus[data-phase=fail]')
  assert.equal(sealed,mail.sent.at(-1))
  mail.fail=''
  await tap('[data-field=retry]');await show('#dispatchStatus[data-phase=ok]')
  assert.equal(mail.sent.length,3)
  if(require('./community/service.json').formId)assert.deepEqual(mail.relayed,[sealed,sealed])
  assert.equal(await saved(),null)
  assert.equal(mail.sent.at(-1),sealed)
  await mail.check(sealed,get('.postReceipt'))
  await shot('receipt')
  await tap('#letterAmend');assert.equal(await p.inputValue('#noteBody'),'')
  await p.fill('#noteBodyInk',body)
  for(const item of network)assert.deepEqual(item,['GET',origin+'community.json'])
  await tap('#allLetters');await show('#letterIndex button:first-child')
  assert.equal(await get('#letterIndex button').count(),12)
  const index=await p.innerText('#letterIndex')
  assert.match(index,/红柱子/);assert.match(index,/校训石/)
  assert.doesNotMatch(index,/校区|建模提议/)
  await shot('index')
  await tap('#shelfKinds [data-kind=memoir]')
  await p.fill('#findLetter','WZP')
  assert.equal(await get('#letterIndex button').count(),1)
  await tap('#letterIndex button')
  assert.match(await p.innerText('#readerSalute'),/WZP/)
  assert.equal(await get('#approvedBody .letterDate').count(),0)
  assert.equal(await get('#approvedBody .memoirCredit a').getAttribute('href'),'https://m.q.qq.com/a/s/2a77d94ced467f824c57d8446d0adbea')
  await shot('memoir')
  await tap('#nextLetter')
  assert(!/WZP/.test(await p.innerText('#readerSalute')))
  await show('#approvedBody .memoirCredit')
  await tap('#toMailbox');await p.fill('#findLetter','')
  await tap('#shelfKinds [data-kind=letters]')
  await tap('#moreLetters');assert.equal(await get('#letterIndex button').count(),15)
  await p.fill('#findLetter','学海无涯');assert.equal(await get('#letterIndex button').count(),1)
  await tap('#letterIndex button')
  assert.equal(await p.textContent('#approvedBody .gridText'),'<i>学海无涯</i>')
  assert(!await get('#approvedBody i').count())
  assert.equal(await p.textContent('#approvedBody .letterDate'),'2022年9月1日')
  for(let i=0;i<5;i++){
   const before=await p.innerText('#approvedBody')
   await tap(i?'#nextLetter':'#drawLetter')
   assert.notEqual(await p.innerText('#approvedBody'),before)
   assert(!await get('#deskLetters').isVisible())
  }
  await shot('read')
  await tap('#allLetters');mode='broken';await tap('#freshLetters')
  await p.waitForFunction(()=>document.querySelector('#readState').textContent.includes('保留'))
  assert.equal(await get('#letterIndex button').count(),12)
  await tap('#shelfKinds [data-kind=letters]')
  mode='empty';await tap('#freshLetters');await show('#beginLetter')
  await tap('#drawLetter');await show('#beginLetter')
  assert(!await get('#letterRead').isVisible());await shot('empty')
  await tap('#beginLetter');assert.equal(await p.inputValue('#noteBody'),body)
  const clean={...example,body:'好久不见，余中！',alias:'一位校友',year:'',title:'晚霞'}
  await p.fill('#noteBodyTitle',clean.title);await p.fill('#noteBodyInk',clean.body)
  await p.fill('#noteAlias',clean.alias);await p.fill('#noteYear','');await p.fill('#noteContact','demo@example.org')
  mail.publish=true;mail.entries=[publicEntry(clean,'a'.repeat(32),'2026-12-28')]
  await tap('#letterSeal');await show('#dispatchStatus[data-phase=ok]')
  assert.match(await p.innerText('#dispatchStatus'),/已公开/)
  assert.equal(mail.candidates.at(-1).body,clean.body)
  assert(!Object.hasOwn(mail.candidates.at(-1),'contact'))
  const cloudId=require('node:crypto').createHash('sha256').update('dayu.public.1\n'+mail.sent.at(-1)).digest('hex').slice(0,32)
  mail.entries.unshift(publicEntry(clean,cloudId,'2026-12-28'))
  const refs=await p.evaluate(()=>JSON.parse(localStorage.getItem('dayu.letter.sent.v1')))
  assert(refs.some(pair=>pair.includes(cloudId)))
  assert(refs.flat().every(s=>/^[\da-f]{32}$/.test(s)))
  await tap('#myLetters');await show('#approvedBody .gridText')
  assert.equal(await p.textContent('#approvedBody .gridText'),clean.body)
  assert(!await get('#nextLetter').isVisible())
  await tap('#allLetters');await show('#letterIndex button:first-child')
  assert.match(await p.innerText('#letterIndex'),/好久不见/)
  mail.entries=[]
  await tap('#writeLetter');await tap('#letterAmend');await p.fill('#noteBodyInk',body)
  await p.keyboard.press('Escape');await wait(250)
  await open('south','old/post/south')
  const tag=await get('#boxTap').boundingBox()
  const x=tag.x+tag.width/2,y=tag.y+tag.height+16+.16*p.viewportSize().height
  if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
  await show('#noteBodyInk');await tap('#closeDesk');await wait(200)
  await open('main','new/post')
  if(mobile){
   const original=p.viewportSize()
   for(const [width,height]of [[320,568],[360,660],[390,844],[844,390]]){
    await p.setViewportSize({width,height});await wait(320);await show('#boxTap')
    await shot('gate-'+width)
   }
   await p.setViewportSize(original);await wait(320)
  }
  await tap('#boxTap');await show('#noteBodyInk')
  mode='offline';await tap('#allLetters')
  await p.waitForFunction(()=>document.querySelector('#readState').textContent.includes('联网'))
  await tap('#shelfKinds [data-kind=memoir]');await tap('#letterIndex button:first-child')
  await show('#approvedBody .memoirCredit')
  await tap('#closeDesk');await wait(250)
  await tap('#help');await tap('#postOfficeLink');await show('#noteBodyInk')
  for(const [width,height]of (mobile?[[320,568],[360,660],[375,666],[412,915],[768,1024],[844,390]]:[[1024,762],[1170,680],[1420,850]])){
   await p.setViewportSize({width,height});await wait(240);await shot(width)
  }
  for(const item of network)assert.deepEqual(item,['GET',origin+'community.json'])
  assert.deepEqual(errors,[]);assert.deepEqual(shots,[])
  console.log('PASS desk',mobile?'touch':'mouse','east + south + main, unified draft & approved list, 1110 letters, draft and overflow color, shuffle, empty, offline, owner check',owner)
 }finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{for(let mobile of [false,true])await run(browser,mobile)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

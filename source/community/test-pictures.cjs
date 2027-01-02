'use strict'
// 只读本地构建和临时样稿。对照读信的栏数、实际 PNG 尺寸和画面，避免只检查「保存」按钮。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {answerLayout,letters}=require('./grid.cjs')
const {readBoard}=require('./mail.cjs')
const docs=path.resolve(__dirname,'../../docs'),out=path.resolve(__dirname,'../test-images')
const origin='https://dayucampus.github.io/dayu-campus/'
const read=k=>readBoard(JSON.parse(fs.readFileSync(path.join(docs,'community'+k+'.json'),'utf8')))
const example=read('-camera').find(r=>r.id==='fbcda13971bb236e83a134a284cd60b1')||read('-camera')[0]
const orange=read('').find(r=>r.id==='214944c5adb3e0f978e82fd32ff69881')
const sample=n=>('风吹过窗边，书本翻了一页。那天我们走到操场，天刚放晴。').repeat(64).slice(0,n-1)+'终'
const cases=[
 [72,1,false],[73,1,false],[375,1,false],[376,2,false],[750,2,false],[751,3,false],[1125,3,false],
 [98,1,true],[397,2,true],[735,2,true],[780,3,true],[1124,3,true],
 [374,2,true,'操场'],[90,1,false,'写给夏天结束后还会回到这里的人的信'],
]
const rows=cases.map(([n,count,shot,title],i)=>{
 const row={id:(10000+i).toString(16).padStart(32,'0'),type:'note',alias:'合影'+(i+200),year:'二〇二六届',body:sample(n),guess:false,date:'2026-12-30'}
 if(title)row.title=title
 if(shot&&example)row.shot=example.shot
 assert.equal(answerLayout(row.body,title).panels,count)
 return row
})
assert.equal(answerLayout('花'.repeat(375)+'\n尾').panels,2)
assert.equal(answerLayout('风'.repeat(749)+'🌻').panels,2)
assert.equal(answerLayout('a\u0301'.repeat(751)).panels,3)
assert.throws(()=>answerLayout('花'.repeat(1126)))
assert.equal(letters('🍊🌤️').length,2)
async function test(b,mobile){
 const context=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1390,height:960},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
 const p=await context.newPage(),failures=[]
 const platform=mobile?'touch':'desktop'
 fs.mkdirSync(out,{recursive:true})
 p.on('pageerror',e=>failures.push(e.message))
 await p.route('**/*',r=>{
  const u=r.request().url()
  if(r.request().method()!=='GET')failures.push('unexpected write')
  if(/^(data|blob):/.test(u))return r.continue()
  if(!u.startsWith(origin))return r.abort()
  const key=new URL(u).pathname.slice('/dayu-campus/'.length)
  const file=path.resolve(docs,key)
  if(key==='community.json')return r.fulfill({json:{schema:'dayu.board.1',entries:[...rows,...read('')]}})
  if(file.startsWith(docs+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file})
  return r.abort()
 })
 const $=s=>p.locator(s)
 await p.goto(origin+'join.html#board')
 p.setDefaultTimeout(12000)
 const show=async row=>{
  await $('#filter').fill(row.alias)
  const article=$('#notes article').filter({hasText:row.alias}).first()
  await article.waitFor()
  if(row.shot){
   const img=article.locator('.schoolPrint')
   await img.scrollIntoViewIfNeeded()
   await article.locator('.printSlot.printed img').waitFor()
   const bounds=await img.evaluate(el=>{
    const r=el.getBoundingClientRect(),host=el.closest('article')
    const last=host.querySelector('.inkRow:last-child'),slot=el.parentElement.getBoundingClientRect()
    const ink=last?.getBoundingClientRect()
    const grid=el.closest('.onGrid')
    return {width:r.width,over:!!grid&&r.top<(ink?.bottom||0),outside:r.left<0||r.right>innerWidth,grid:!!grid,
     clipped:!!grid&&(r.top<slot.top||r.bottom>slot.bottom)}
   })
   assert(!bounds.over&&!bounds.outside&&!bounds.clipped&&bounds.width>78,JSON.stringify(bounds))
  }
  return article
 }
 const save=async (row,item,key)=>{
  const response=p.waitForEvent('download')
  await item.locator('.savePublic').click()
  if(mobile)await require('../check-media.cjs')(p)
  const download=await response
  const file=path.join(out,'kept-'+platform+'-'+key+'.png')
  await download.saveAs(file)
  const png=fs.readFileSync(file)
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  if(row.shot){
   assert(png.length>330000,'没有合成照片 '+key+' '+png.length)
   assert(Math.max(w,h)<=4096)
  }
  console.log(platform,key,w,h,png.length)
  return {w,h}
 }
 try{
  for(const row of [orange,example].filter(Boolean)){
   const item=await show(row),key=row.shot?'photo':'orange'
   if(row.shot){
    await item.locator('.schoolPrint').click()
    assert(await $('dialog.viewPrint[open] img').isVisible())
    await $('dialog.viewPrint button').click()
   }
   const dims=await save(row,item,key)
   if(key==='orange')assert(dims.h<1500&&dims.w>dims.h)
   await item.screenshot({path:path.join(out,'shown-'+platform+'-'+key+'.jpg'),quality:93})
  }
  for(const [i,row] of rows.entries()){
   const [n,count,shot,title]=cases[i]
   if(mobile&&!shot)continue
   const item=await show(row)
   const key=(title?'title-':'')+n
   if(n>72)assert.equal(await item.locator('.squarePanel').count(),count,key)
   if(row.shot){
    assert.equal(await item.locator('.onGrid').count(),[397,780,374].includes(n)?1:0,key)
    if(n===397||n===780)await item.screenshot({path:path.join(out,'shown-'+platform+'-'+key+'.jpg'),quality:94})
   }
   const d=await save(row,item,key)
   if(!shot&&!title){
    if(n===72)assert.deepEqual(d,{w:1400,h:1522})
    if(n===73)assert(d.h<1300)
    if(n>=375){
     assert(d.h>=2150)
     assert.equal(d.w,[0,1513,2299,2796][count])
    }
   }
   assert((await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)),'布局超宽 '+key)
  }
  assert.deepEqual(failures,[])
 }finally{await context.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{await test(b,false);await test(b,true)}
 finally{await b.close()}
 console.log('PASS 阅读、放大与下载，单栏收纸与多栏留白，末栏粘贴和纸下加图。')
})().catch(e=>{console.error(e);process.exitCode=1})

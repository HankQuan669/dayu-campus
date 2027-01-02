'use strict'
// 用实际构建页检查选择器、可见按钮和原生菜单。只允许读取本机资源。
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const docs=path.resolve(__dirname,'../docs'),out=path.resolve(__dirname,'../outputs'),base='https://dayucampus.github.io/dayu-campus/'
const files={
 role:'大余中学·校园角色卡.html',atlas:'建桂街·逐栋楼与高德对照3.0.html',rooms:'大余中学·房间回忆标注.html',
 newroom:'新校区·点房间填名称.html',home:'大余中学·双校区漫游3.0.html',pass:'大余中学·双校区漫游3.0.html'
}
const audit=scope=>{
 const result={checked:[],buttons:0,items:0,fails:[]}
 const visible=n=>n.checkVisibility({visibilityProperty:true,contentVisibilityAuto:true})&&!n.closest('details:not([open])')
 const rgba=c=>c.match(/[\d.]+/g)?.map(Number)||[]
 function flatten(c,below){
  const a=c[3]??1
  return c.slice(0,3).map((v,i)=>v*a+below[i]*(1-a))
 }
 function lum(c){return c.slice(0,3).map(x=>x/255).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)),.05)}
 function contrast(n,why,menu=false){
  const css=getComputedStyle(n)
  const ink=rgba(css.webkitTextFillColor||css.color)
  if(!parseFloat(css.fontSize)||css.opacity==='0'||ink[3]===0)result.fails.push(why+' 字号或文字透明')
  let bg=rgba(css.backgroundColor)
  if(menu&&bg[3]===0&&css.colorScheme==='normal')result.fails.push(why+' 系统外观未限定')
  if(bg.length<3||bg[3]===0)return
  let below=[255,255,255]
  if(bg[3]!==undefined){
   const parents=[]
   for(let p=n.parentElement;p;p=p.parentElement)parents.push(rgba(getComputedStyle(p).backgroundColor))
   for(const c of parents.reverse())if(c.length>=3)below=flatten(c,below)
  }
  bg=flatten(bg,below)
  const a=lum(bg),b=lum(flatten(ink,bg)),ratio=Math.max(a,b)/Math.min(a,b)
  if(ratio<3&&!n.disabled)result.fails.push(why+' 对比度 '+ratio.toFixed(1))
 }
 for(const n of document.querySelectorAll(scope+' select')){
  if(!visible(n))continue
  const id=n.id||n.getAttribute('aria-label')
  result.checked.push(id)
  const label=n.selectedOptions[0]?.label.trim()
  if(!label)result.fails.push(id+' 空选中项('+n.options.length+'项)')
  const w=n.getBoundingClientRect().width
  if(w<37)result.fails.push(id+' 宽度不足 '+w)
  contrast(n,id)
  const seen=new Set()
  for(const o of n.options){
   result.items++
   if(!o.label.trim())result.fails.push(id+' 有空选项')
   const k=o.disabled?'off':o.selected?'on':'normal'
   if(!seen.has(k))contrast(o,id+' '+k,true)
   seen.add(k)
  }
 }
 for(const b of document.querySelectorAll(scope+' button')){
  if(!visible(b))continue
  const id=(b.id||b.className||b.innerText||'button').slice(0,24)
  result.buttons++
  const text=b.innerText.trim()
  const attr=b.title||b.getAttribute('aria-label')
  const visual=b.querySelector('img,svg,canvas,[data-icon]')||['::before','::after'].some(k=>!['none','normal'].includes(getComputedStyle(b,k).content))
  if(!text&&!visual&&!attr)result.fails.push('空按钮 '+id)
  if(text&&!visual&&!b.children.length)contrast(b,id)
 }
 return result
}
// 读取排版后的字形区域。强制配色有时会用同色矩形盖住文字，DOM 与 computedStyle 仍都正常。
async function glyphs(p,root){
 const boxes=await p.evaluate(sel=>{
  const list=[]
  for(const n of document.querySelectorAll(sel)){
   if(!n.checkVisibility()||n.children.length||!n.innerText.trim())continue
   const range=document.createRange();range.selectNodeContents(n)
   const {x,y,width:w,height:h}=range.getBoundingClientRect()
   if(w>5&&h>6&&x>=0&&y>=0&&x+w<=innerWidth&&y+h<=innerHeight)list.push({x,y,w,h,name:n.innerText.trim()})
  }
  return list
 },root)
 assert.ok(boxes.length,'需要检查的文字没有出现在屏幕上 '+root)
 const {PNG}=require('playwright-core/lib/utilsBundle')
 const frame=PNG.sync.read(await p.screenshot({scale:'css'}))
 for(const {x,y,w,h,name} of boxes){
  let lo=255,hi=0
  for(let j=Math.ceil(y)+1;j<Math.floor(y+h)-1;j++)for(let i=Math.ceil(x)+1;i<Math.floor(x+w)-1;i++){
   const k=4*(j*frame.width+i),rgb=frame.data
   const light=rgb[k]*.21+rgb[k+1]*.72+rgb[k+2]*.07
   lo=Math.min(lo,light);hi=Math.max(hi,light)
  }
  assert.ok(hi-lo>58,'字形区域没有足够的前景色差 '+name+' '+Math.round(hi-lo))
 }
}
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 const fails=[],coverage=new Set()
 let count=0,controls=0,steps=0
 try{
  const variants=[['light',1280,800],['dark',390,844],['contrast',320,612]]
  for(const [mode,width,height] of variants){
   const cx=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,
    colorScheme:mode==='light'?'light':'dark',forcedColors:mode==='contrast'?'active':'none',reducedMotion:'reduce',serviceWorkers:'block'})
   await cx.route('**/*',r=>{
    const u=r.request().url()
    if(u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:'))return r.continue()
    if(r.request().method()==='GET'&&u.startsWith(base)){
     const file=path.resolve(docs,new URL(u).pathname.slice('/dayu-campus/'.length))
     if(file.startsWith(docs+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*'}})
    }
    return r.abort()
   })
   for(const id of ['role','atlas','rooms','newroom','postcards','transfer','join','watch','guide','cooperate','pass','home']){
    if(process.argv.includes('--no3d')&&['pass','home'].includes(id))continue
    if(id==='home')await require('./people/fixture.cjs')(cx,{classic:false})
    const p=await cx.newPage()
    p.setDefaultTimeout(11000)
    p.on('pageerror',e=>fails.push([id,mode,e.message.slice(0,100)]))
    const spot=async(name='',save=false)=>{
     const q=await p.evaluate(audit,'body')
     for(const v of q.checked)coverage.add(v)
     steps++;count+=q.items;controls+=q.buttons
     if(q.fails.length)fails.push([id+name,mode,...new Set(q.fails)])
     if(save||q.fails.length)await p.screenshot({path:'test-images/opts-'+mode+'-'+id+name+'.jpg',quality:87})
    }
    try{
     const target=files[id]?pathToFileURL(path.join(out,files[id])).href+(id==='home'?'?walk=1#old/east':''):base+(id==='transfer'?'save/index.html':id==='postcards'?'postcards/index.html':id==='join'?'join.html#add':id+'.html')
     await p.goto(target,{waitUntil:'domcontentloaded',timeout:60000})
     await p.waitForTimeout(410)
     if(id==='home'){
      await p.waitForSelector('#friendsBtn:not([hidden])',{state:'attached',timeout:60000})
      await p.click('#pkPhone');await spot('-phone',true)
      await p.click('#pkShelf');await spot('-shelf')
      const back=()=>p.click('#pkScreen .pxNav [data-run=back]')
      const app=id=>p.click('#pkApps [data-run="'+id+'"]')
      await back()
      await app('places');await spot('-places')
      await p.click('#pxFavorite');await spot('-ride',true);await back();await back()
      await app('campusBoard')
      await p.waitForSelector('#postOffice[open] .authorNote')
      await spot('-author')
      await p.click('#deskLetters .postscript');await spot('-chat')
      await p.click('#closeDesk')
      await p.waitForSelector('#pkScreen[open] [data-run=mail-read]')
      await spot('-box',true);await back()
      await app('help');await spot('-pocketSettings',true)
      await p.selectOption('#pkScreen [data-link="pocketScheme"]','classic')
      await p.click('#pkScreen .pxClose:visible')
      await p.click('#friendsBtn')
      await p.click('#self');await spot('-self')
      await p.click('#memoryTab');await spot('-memory')
      await p.click('#clubClose')
      await p.click('#help');await spot('-help',true)
      await p.keyboard.press('Escape')
      await p.keyboard.press('u');await p.waitForSelector('#meetHome:visible');await spot('-meet',true)
      await p.click('#meetClose');await p.locator('#meetRoom').waitFor({state:'hidden'})
      await p.click('#shot');await spot('-camera',true);await glyphs(p,'#mlCameras button')
      for(const item of ['Weather','Options','Pro']){
       await p.click('#ml'+item);await spot('-'+item,true)
       await p.locator('#meetLens .fcPanel:visible .fcClose').first().click()
      }
     }else{
      if(id==='watch')await p.waitForSelector('#places option',{state:'attached'})
      if(id==='pass')await p.waitForSelector('#issue[open]',{timeout:48000})
      await spot('',mode==='dark')
      const anchors={
       rooms:['B','A'],newroom:['XA'],postcards:['read'],
       watch:['B202','reunion','atgate'],join:['home','board','letter-author','letter-chatgpt','progress','add']
      }
      for(const tag of anchors[id]||[]){
       if(id==='join'&&tag==='letter-chatgpt'){
        await p.click('#boardLetters .postscript')
        await p.waitForSelector('#boardLetters .chatLetter')
       }else await p.evaluate(fragment=>{location.hash=fragment},tag)
       if(id==='join')await p.waitForFunction(h=>{
        const letter=h.startsWith('letter-')
        return document.querySelector('nav a[aria-current]')?.hash==='#'+(letter?'board':h)
         &&document.querySelector('#writing').classList.contains('letterOpen')===letter
       },tag)
       if(id==='watch')await p.waitForFunction(h=>document.querySelector('#enter').hash.endsWith(h),tag)
       if(['rooms','newroom'].includes(id))await p.waitForFunction(h=>document.querySelector('#which').value===h,tag)
       if(id==='postcards')await p.waitForSelector('#leafReader[open]')
       await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
       await spot('-'+tag)
       if(id==='join'&&tag==='board'){
        await p.locator('#noteKinds [data-kind=memoir]').click()
        await p.locator('#feed .memoirChapter').selectOption('new')
        await spot('-memoir',mode==='dark')
        await p.locator('#feed .memoirChapter').selectOption('all')
       }
      }
      if(id==='pass'){
       await require('./people/sign.cjs')(p,'小满',2020,width<500)
       await p.waitForSelector('#idHair');await spot('-id',true);await glyphs(p,'#styleSet button,#earlyPhoto button')
      }
      if(id==='role'){
       for(const i of [2,3,1]){
        await p.click('#tabs button[data-n="'+i+'"]')
        if(i===3)await p.click('#extras summary')
        await spot('-tab'+i)
       }
      }
      if(id==='watch'){
       await p.click('#next');await spot('-place',true)
      }
      if(id==='rooms'){
       await p.click('#alumni');await p.waitForSelector('#drawYear')
       await spot('-year')
      }
      if(id==='join'){
       await p.click('details.import summary')
       const rows=[{id:'C504',year:'2022',usage:'教室'},{id:'E302',usage:'实验室'}]
       await p.setInputFiles('#roomFile',{name:'rooms.json',mimeType:'application/json',
        buffer:Buffer.from(JSON.stringify({schema:'dayu.rooms.1',rows}))})
       await p.waitForSelector('#rows');await spot('-import')
      }
      if(id==='role'||id==='join'){
       for(const site of ['new','old']){
        await p.selectOption('#site',site);await spot('-'+site)
        if(id==='role'){
         const bad=await p.evaluate(()=>{
          const messages=[],wing=document.getElementById('wing')
          for(let i=0;i<wing.options.length;i++){
           wing.selectedIndex=i;wing.dispatchEvent(new Event('change'))
           for(const k of document.querySelectorAll('select'))if(k.selectedIndex<0)messages.push(wing.value+'→'+k.id)
          }
          return messages
         })
         if(bad.length)fails.push([id,mode,...bad])
        }
       }
      }
     }
    }catch(e){console.log(id,e.message.slice(0,470));fails.push([id,mode,e.message.slice(0,72)])}
    await p.close()
   }
   await cx.close()
   console.log(mode,steps,controls,count,'页面状态 / 按钮 / 选项，异常',fails.length)
  }
  console.log('选择器',Array.from(coverage).join(' '))
  if(fails.length)console.log(JSON.stringify(fails).slice(0,3600))
  assert.equal(fails.length,0)
 }finally{await browser.close()}
}
async function checkPanel(p,scope){
 const report=await p.evaluate(audit,scope)
 assert.deepEqual(report.fails,[],scope+' '+report.fails.join('、'))
}
module.exports={audit,glyphs,checkPanel}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})

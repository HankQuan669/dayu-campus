'use strict'
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const groups=require('./lines.json')
const folder=path.resolve(__dirname,'../../../outputs/洲洲')
const preview=pathToFileURL(path.join(folder,'洲洲·人物预览.html')).href

function checkAsset(){
 assert.deepEqual(groups.map(v=>v.length),[2,2,2,3,3,1,1,1])
 assert.deepEqual(groups.slice(5).flat(),['北航人能飞','余中人能飞','21世纪是计算机的世纪'])
 assert(groups.flat().every(s=>s.length<=15))
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(folder,'洲洲·台词.json'),'utf8')),groups)
 const glb=fs.readFileSync(path.join(folder,'洲洲·老款短袖.glb'))
 assert.equal(glb.toString('ascii',0,4),'glTF')
 const scene=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 assert.deepEqual(scene.animations.map(a=>a.name),['Idle','Nod','Wave','Speak','Walk'])
 const root=scene.nodes[scene.scenes[0].nodes[0]]
 assert.equal(root.name,'洲洲')
 assert.equal(root.extras.kit,1)
 assert.deepEqual(root.extras.lines,groups)
 assert(!scene.images&&!scene.textures,'模型应只含几何、材质和动画')
 console.log('PASS 洲洲、老款短袖、五个动作、八组十五句，GLB 内附台词')
}
async function checkConversation(page){
 // 单独验证校园使用的对白函数。用虚拟时间跑完整轮次，不访问正式站点。
 await page.setContent('<div id="line" hidden></div>')
 const source="import {conversation} from '../dialogue.js';import {zhouzhouNPC as npc} from './index.js';window.test={conversation,npc}"
 await page.addScriptTag({content:buildSync({stdin:{contents:source,resolveDir:__dirname},bundle:true,write:false}).outputFiles[0].text})
 const seq=await page.evaluate(()=>{
  const {conversation,npc}=window.test,line=document.getElementById('line')
  const real=[window.setTimeout,window.clearTimeout]
  let notify=null,batches=[]
  window.setTimeout=fn=>{notify=fn;return 1}
  window.clearTimeout=()=>{notify=null}
  const talk=conversation(npc.name,npc.lines,line,()=>batches.push([]))
  talk.enter()
  for(let i=0;i<7*npc.lines.flat().length*2;i++){
   if(!line.hidden)batches.at(-1).push(line.textContent)
   notify()
   if(batches.length===npc.lines.length*6+1)break
  }
  talk.leave()
  if(notify||!line.hidden||line.textContent)throw Error('离开后未清空对白')
  ;[window.setTimeout,window.clearTimeout]=real
  return batches.slice(0,npc.lines.length*6)
 })
 const expected=groups.map(group=>group.map(p=>'洲洲：'+p))
 assert.equal(seq.length,groups.length*6)
 for(let i=0;i<seq.length;i+=groups.length){
  assert.deepEqual(seq.slice(i,i+groups.length).sort(),expected.slice().sort())
  if(i)assert.notDeepEqual(seq[i-1],seq[i])
 }
 console.log('PASS 漫游原生对白六轮，每组短句连读、不串句、不连抽、离开会停')
}
async function checkUI(browser,mode){
 const mobile=mode==='touch',fallback=mode==='flat',errors=[]
 const ctx=await browser.newContext({offline:true,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',viewport:{width:mobile?390:1280,height:mobile?844:790}})
 const page=await ctx.newPage()
 page.setDefaultTimeout(10000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 if(fallback)await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(mode,...args){return mode==='webgl2'?null:get.call(this,mode,...args)}
 })
 const $=s=>page.locator(s)
 const click=s=>mobile?$(s).tap():$(s).click()
 await page.goto(preview)
 await $('#saying .read').first().waitFor()
 assert.equal(await $('h1').textContent(),'洲洲')
 assert.equal(await $('#poster').isVisible(),fallback)
 if(fallback){
  assert(await $('#poster').evaluate(o=>o.naturalHeight>400))
  assert(!(await $('#tools').isVisible()))
 }
 const sequence=[],count=groups.length
 for(let i=0;i<2*count;i++){
  sequence.push(await $('#saying span').allTextContents())
  if(fallback||i!==3)await click('#next');else await click('#turn')
 }
 assert.deepEqual(sequence.slice(0,count).sort(),groups.slice().sort())
 assert.deepEqual(sequence.slice(count).sort(),groups.slice().sort())
 assert.notDeepEqual(sequence[count-1],sequence[count])
 if(!fallback){
  for(const [width,height] of mobile?[[320,568],[390,844],[753,380],[844,390]]:[[1280,790],[900,600],[768,1024]]){
   await page.setViewportSize({width,height})
   for(let i=0;i<count;i++){
    const dims=await page.evaluate(()=>{
     const rect=s=>document.querySelector(s).getBoundingClientRect()
     return [document.documentElement.scrollWidth-innerWidth,rect('#saying span:last-child').bottom-rect('#next').top,
      rect('#next').right-rect('#play').left,rect('.portrait').right-innerWidth,rect('.actions').right-innerWidth]
    })
    assert(dims.every(n=>n<1.8),[width,height,dims].join(' '))
    await click('#next')
   }
  }
  for(const z of [1,2,0]){
   await click('[data-zoom="'+z+'"]')
   assert.equal(await $('[data-zoom="'+z+'"]').getAttribute('aria-pressed'),'true')
  }
  await click('#front')
  const p=await $('#turn').boundingBox(),x=p.x+p.width/2,y=p.y+p.height/2
  const before=await $('#saying').textContent()
  const frame=()=>$('#turn').screenshot({type:'jpeg'})
  const front=await frame()
  if(mobile){
   const cdp=await ctx.newCDPSession(page)
   const touch=(type,coords)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map((x,id)=>({x,y,id}))})
   await touch('touchStart',[x])
   await touch('touchMove',[x+80])
   await touch('touchEnd',[])
   assert.notDeepEqual(await frame(),front,'单指拖动没有转身')
   await touch('touchStart',[x-40,x+40])
   await touch('touchMove',[x-125,x+125])
   await touch('touchEnd',[])
   assert.equal(await $('[data-zoom="0"]').getAttribute('aria-pressed'),'false','双指缩放')
   await cdp.detach()
  }else{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+p.width*.31,y+20,{steps:5});await page.mouse.up()
   assert.notDeepEqual(await frame(),front,'鼠标拖动没有转身')
   await page.mouse.wheel(0,-100)
   await page.waitForSelector('[data-zoom="0"][aria-pressed="false"]')
  }
  assert.equal(await $('#saying').textContent(),before,'拖动误触切换台词')
  await click('#play')
  await page.waitForFunction(prev=>document.querySelector('#saying').textContent!==prev,before,{timeout:22000})
  for(const id of ['wave','nod','walk']){
   await click('#'+id)
   await page.waitForFunction(id=>document.getElementById(id).getAttribute('aria-pressed')==='true',id)
  }
  await click('#walk')
  await click('#play')
  assert.equal(await $('#play span').textContent(),'继续')
 }
 assert.deepEqual(errors,[])
 await ctx.close()
 console.log('PASS',mode,'预览离线，切换台词与布局正常')
}
async function test(){
 checkAsset()
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({offline:true})
  await checkConversation(page)
  await page.close()
  for(const mode of ['touch','desk','flat'])await checkUI(browser,mode)
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})

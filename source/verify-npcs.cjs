'use strict'
// 正式单文件和虚构校牌。观察提交给 Three 的场景树，避免只改了按钮或名字。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const file=pathToFileURL(path.resolve(__dirname,'../outputs/大余中学·双校区漫游3.0.html')).href
const shots=path.resolve(__dirname,'test-images')
fs.mkdirSync(shots,{recursive:true})
async function visit(browser,touch){
 const size=touch?[390,844]:[1360,800],label=touch?'touch':'mouse'
 const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},isMobile:touch,hasTouch:touch,offline:true})
 await require('./people/fixture.cjs')(ctx,{classic:false})
 await ctx.addInitScript(()=>{
  if(top!==window)return
  if(!localStorage.getItem('dayu.return.v1'))localStorage.setItem('dayu.return.v1',JSON.stringify({
   v:1,card:0,site:'old',mode:'walk',x:92.1,z:4.28,yaw:3.1,pitch:-.49,level:0,fov:52
  }))
  const hook=window.__THREE_DEVTOOLS__=new EventTarget()
  hook.addEventListener('observe',({detail:scene})=>{
   if(!scene.isScene)return
   const before=scene.onBeforeRender
   scene.onBeforeRender=function(renderer,world,cam,...args){
    if(cam.isPerspectiveCamera&&this.getObjectByName('校园同学')){
     const names=[]
     this.traverseVisible(o=>{if(o.name)names.push(o.name)})
     window.visibleCampus=names
    }
    return before.call(this,renderer,world,cam,...args)
   }
  })
 })
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(65000)
 p.on('pageerror',e=>errors.push(e.message))
 const $=q=>p.locator(q)
 const tap=q=>touch?$(q).tap():$(q).click()
 const shot=async tag=>{await p.waitForTimeout(180);await p.screenshot({path:path.join(shots,'npc-'+label+'-'+tag+'.jpg'),quality:92})}
 const check=async(show,names)=>{
  await p.waitForFunction(([show,names])=>{
   const list=window.visibleCampus
   return list&&[...names,'校园同学'].every(name=>list.includes(name)===show)
    &&document.getElementById('npcToggle').getAttribute('aria-pressed')===String(!show)
    &&document.getElementById('mlNpc').getAttribute('aria-pressed')===String(!show)
    &&(show||(!document.body.classList.contains('nearNpc')&&document.getElementById('npcLine').hidden&&document.getElementById('chat').hidden))
  },[show,names],{timeout:18000})
  assert.equal(await $('#npcToggle span').textContent(),show?'隐藏 NPC':'显示 NPC')
 }
 const layout=async()=>{
  await $('#npcToggle').waitFor()
  const overlaps=await $('#npcToggle').evaluate(b=>{
   const r=b.getBoundingClientRect(),errors=[]
   if(r.width<44||r.height<(matchMedia('(pointer: coarse)').matches?44:32)||r.top<0||r.right>innerWidth||r.bottom>innerHeight||r.left<innerWidth*.42)errors.push(['bounds',r.toJSON()])
   for(const el of document.querySelectorAll('#jumpBtn,#stick,#pkDock,#pkTools,#pkHints,#localFloor,#chat,#npcLine,#rail,#bar')){
    const s=el.getBoundingClientRect()
    if(s.width&&s.height&&s.right>r.left&&s.left<r.right&&s.bottom>r.top&&s.top<r.bottom)errors.push([el.id,r.toJSON(),s.toJSON()])
   }
   const speech=document.getElementById('npcLine').getBoundingClientRect()
   const dock=document.getElementById('pkDock').getBoundingClientRect()
   if(speech.height&&dock.width&&speech.bottom>dock.top)errors.push(['speech',speech.toJSON(),dock.toJSON()])
   if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push('obscured')
   return errors
  })
  assert.deepEqual(overlaps,[],label+JSON.stringify(p.viewportSize())+' '+JSON.stringify(overlaps))
 }
 try{
  await p.goto(file,{waitUntil:'domcontentloaded'})
  const ready=()=>$('#loading[hidden]').waitFor({state:'attached'})
  await ready()
  await $('body.walking #pkPhone').waitFor()
  // 雨雪时两只猫会去走廊。这里检查它们在门口碰面时的字幕与显隐。
  await p.evaluate(()=>document.querySelector('[data-weather=sunny]').click())
  const pair=['小白','胖菊']
  await check(true,pair)
  await $('#npcLine').waitFor()
  await layout();await shot('show')
  await tap('#npcToggle');await check(false,pair);await shot('hide')
  for(const [width,height] of touch?[[320,568],[360,740],[844,390],[695,340],[768,1024],size]:[[640,600],[875,660],[1001,740],size]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(220)
   await layout()
   if(width===844)await shot('wide')
  }
  await tap('#pkDock button:last-child')
  await $('#meetLens #mlNpc').waitFor()
  await check(false,pair);await shot('camera')
  if(touch)await tap('#mlNpc')
  else await p.keyboard.press('Shift+n')
  await check(true,pair)
  await tap('#mlExit');await $('#npcToggle').waitFor()
  if(touch)await tap('#npcToggle')
  else await p.keyboard.press('Shift+n')
  await check(false,pair)
  await p.evaluate(()=>{location.hash='new/main'})
  await p.waitForFunction(()=>document.getElementById('pkSite').textContent==='新校区')
  await ready()
  await check(false,['猫'])
  await p.evaluate(()=>{location.hash='old/guang/2/5'})
  await p.waitForFunction(()=>document.getElementById('locationText').textContent.includes('205'))
  await ready()
  await check(false,['小珊瑚','折好的黑框眼镜']);await layout();await shot('empty')
  await tap('#npcToggle');await check(true,['小珊瑚','折好的黑框眼镜']);await shot('desk')
  await tap('#npcToggle');await check(false,['小珊瑚'])
  await p.reload({waitUntil:'domcontentloaded'});await ready()
  await check(true,['小珊瑚'])
  assert.deepEqual(errors,[])
  console.log('PASS',label,'默认显示、切换、跨校区、相机同步、遮挡和重开')
 }catch(e){
  await shot('fail')
  console.error(errors,await p.evaluate(()=>[location.hash,document.body.className,document.getElementById('pkPlace')?.textContent,window.visibleCampus?.filter(m=>/猫|同学|小白|小珊瑚|胖菊|橙子/.test(m))]))
  throw e
 }finally{await ctx.close()}
}
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{for(const touch of [false,true])await visit(browser,touch)}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

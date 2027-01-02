// 禁用 WebGL 检查签收、人物、本机校牌、校园地图和信箱。禁止访问外站或投递。
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--disable-webgl']})
 try{
  for(const shell of [false,true]){
   const ctx=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block',viewport:shell?{width:390,height:844}:{width:1120,height:740},isMobile:shell,hasTouch:shell})
   const page=await ctx.newPage(),events=[]
   page.on('pageerror',e=>{events.push(e.message);console.log('error',e.message)})
   page.setDefaultTimeout(24000)
   await page.route(/^https?:/,r=>r.abort())
   await page.goto(pathToFileURL(path.resolve('../docs',shell?'dayu-campus.html':'scene.html')).href)
   const v=shell?page.frameLocator('#frame-scene'):page
   const at=s=>v.locator(s),snap=key=>page.screenshot({path:'test-images/fallback-'+Number(shell)+'-'+key+'.jpg'})
   const tap=s=>shell?at(s).tap():at(s).click()
   await require('./people/sign.cjs')(v,'云朵',2023,shell)
   assert(await at('#personView').evaluate(c=>!!c.getContext('2d')&&c.toDataURL().length>18000))
   await tap('#styleSet button:nth-child(2)');await tap('#faceClose')
   await snap('photo')
   await tap('#idNext')
   await at('[name=group]').fill('8')
   await tap('#idNext');await tap('#idNext')
   await at('body.no3d #atlas[open] #mapMail').waitFor()
   await at('#loading.ready').waitFor({state:'attached'})
   await snap('atlas')
   assert(await at('#mapMail').evaluate(el=>el.offsetWidth>=el.scrollWidth&&el.offsetWidth>60))
   assert(await at('#closeMap').evaluate(el=>el.getBoundingClientRect().right<=innerWidth))
   await tap('#mapMail')
   await at('#postOffice[open] #deskLetters .authorNote:not([hidden])').waitFor()
   await tap('#closeDesk')
   await at('#noteBodyInk').fill('只验证输入')
   assert.equal(await at('#noteBody').inputValue(),'只验证输入')
   await snap('letter')
   assert.equal(await at('#noteAlias').inputValue(),'')
   assert.deepEqual(events,[])
   console.log(shell?'phone launcher':'desktop direct','PASS no WebGL, local portrait, map, mailbox')
   await ctx.close()
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

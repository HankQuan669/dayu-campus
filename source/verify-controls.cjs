const pw=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const base=process.env.CAMPUS_START||pathToFileURL(path.resolve('../outputs/大余中学·双校区漫游3.0.html')).href
const root='test-images/control-'
fs.mkdirSync('test-images',{recursive:true})
async function check(){
 const b=await pw.chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 const issues=[]
 try{
 for(const touch of [true,false]){
  if(process.argv.includes('touch')&&!touch||process.argv.includes('desktop')&&touch)continue
  const context=await b.newContext({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1366,height:780},offline:base.startsWith('file:')})
  if(base.startsWith('file:')&&!process.argv.includes('real'))await require('./people/fixture.cjs')(context)
  let p=await context.newPage()
  p.on('pageerror',e=>{issues.push(e.stack);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error'&&!/favicon|Failed to load resource/.test(m.text()))issues.push(m.text().slice(0,170))})
  p.setDefaultTimeout(28000)
  const $=s=>p.locator(s),hit=s=>touch?$(s).tap():$(s).click()
  const pic=async n=>{await p.waitForTimeout(180);await p.screenshot({path:root+n+'.jpg',quality:89})}
  const tick=async ms=>p.waitForTimeout(ms),rot=() =>$('#needle').getAttribute('style')
  await p.goto(base+(process.argv.includes('real')?'':'#old/east'),{timeout:65000,waitUntil:'domcontentloaded'})
  if(!base.startsWith('file:')||process.argv.includes('real')){
   await $('#issue[open]').waitFor()
   await require('./people/sign.cjs')(p,'小禾',2022)
   await hit('#idNext')
   await $('[name=nickname]').fill('小禾')
   await $('[name=entry]').fill('2022');await $('[name=group]').fill('6')
   await hit('#idNext');await hit('#idNext')
   await $('#holding').waitFor();await tick(1150);await pic(touch?'gate-phone':'gate-desk')
   await hit('#putAway')
  }
  if(!base.startsWith('file:')||process.argv.includes('real')){
   await $('#idBtn:not([hidden])').waitFor({state:'attached'})
   if(await $('body[data-pk=quick]').count()){
    await hit('#pkPhone');await hit('#pkApps [data-run=help]')
    await $('#pkScreen [data-link=pocketScheme]').selectOption('classic')
    await hit('#pkScreen .pxClose:visible')
   }
  }
  await $('#idBtn').waitFor()
  await $('#loading[hidden]').waitFor({state:'attached'})
  await tick(380)
  assert(await $('body.walking').count())
  await hit('#help');assert(await $(touch?'#touchGuide':'#mouseGuide').isVisible())
  assert(await $(touch?'#mouseGuide':'#touchGuide').isHidden())
  await pic(touch?'help-touch':'help-desk')
  assert.equal(await $('#speedMove').inputValue(),'1')
  for(const n of [.5,1,1.6,2,2.5]){
   await $('#speedMove').fill(String(n))
   assert.equal(await $('#moveRead').textContent(),n.toFixed(1)+'×')
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dayu.control.v1')).moveSpeed),n)
  }
  await $('#speedLook').fill('135')
  assert.equal(await $('#speedRead').textContent(),'135%')
  await hit('#resetLook');assert.equal(await $('#speedMove').inputValue(),'1');await hit('#closeHelp')
  if(touch){
   assert(await $('#stick').isVisible())
   await pic('touch')
   let cc=await p.context().newCDPSession(p)
   const finger=(type,list=[])=>cc.send('Input.dispatchTouchEvent',{type,touchPoints:list.map(([x,y],id)=>({x,y,id:id+1,force:1}))})
   let box=await $('#stick').boundingBox()
   let x=box.x+box.width/2,y=box.y+box.height/2
   let a=await rot()
   await finger('touchStart',[[x,y]])
   await finger('touchMove',[[x,y-34]])
   await p.waitForFunction(()=>document.querySelector('#thumb').style.transform.includes('translate'))
   assert(!await $('#stick.sprinting').count())
   await finger('touchStart',[[x,y-34],[285,425]])
   for(let i=0;i<8;i++){await finger('touchMove',[[x,y-55],[284-9*i,425+i*2]]);await tick(42)}
   await tick(280)
   assert.notEqual(await rot(),a)
   assert.match(await $('#thumb').getAttribute('style'),/translate/)
   assert(await $('#stick.sprinting').isVisible())
   await pic('touch-sprint')
   await finger('touchMove',[[x,y-24],[221,439]])
   await p.waitForFunction(()=>!document.querySelector('#stick.sprinting'))
   await finger('touchEnd');await tick(230)
   assert(!(await $('#thumb').getAttribute('style')||'').includes('translate'))
   await hit('#idBtn');await hit('#holdingHelp');assert(await $('#touchGuide').isVisible());await hit('#closeHelp');await hit('#putAway')
   for(let [w,h]of [[320,620],[360,740],[390,844],[710,870],[720,800],[812,375],[568,320],[1050,720]]){
    await p.setViewportSize({width:w,height:h});await tick(250)
    const bad=await p.evaluate(()=>{
     let keys=['brand','switcher','moments','utilities','rail','dock','stick','jumpBtn','localFloor'].map(k=>document.getElementById(k)).filter(e=>e?.offsetWidth)
     let out=[]
     const mid=id=>{const r=document.getElementById(id).getBoundingClientRect();return r.y+r.height/2}
     if(Math.abs(mid('stick')-mid('jumpBtn'))>1)out.push('jump button alignment')
     for(let [i,x]of keys.entries()){
      let a=x.getBoundingClientRect()
      if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)out.push(x.id+' overflow')
      for(let y of keys.slice(0,i)){
       const b=y.getBoundingClientRect()
       if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)out.push(x.id+' vs '+y.id)
      }
     }
     return out
    })
    if(bad.length)issues.push([w,bad])
    await pic('size-'+w)
   }
   console.log('PASS simultaneous stick and swipe, touch help, camera, landscape and portrait')
  }else{
   await p.mouse.click(622,406)
   await tick(260)
   const lock=()=>p.evaluate(()=>document.pointerLockElement?.id)
   console.log('current pointer lock',await lock(),await $('#hint').textContent())
   assert.equal(await lock(),'view')
   let a=await rot()
   await p.mouse.move(722,453,{steps:6});await tick(200)
   assert.notEqual(await rot(),a)
   await p.keyboard.down('w');await tick(704);await p.keyboard.up('w')
   await p.keyboard.press('/');await $('#about').waitFor()
   assert.equal(await lock(),undefined)
   await hit('#closeHelp');await tick(415)
   await p.mouse.click(590,462);await tick(240)
   assert.equal(await lock(),'view')
   await p.keyboard.press('Escape');await tick(300)
   assert.equal(await lock(),undefined)
   assert(await $('body.walking').count())
   await hit('#help');await $('#inputScheme').selectOption('touch')
   assert(await $('#touchGuide').isVisible())
   await hit('#closeHelp');assert(await $('#stick').isVisible())
   await hit('#help');await hit('#resetLook');await hit('#closeHelp')
   await p.keyboard.press('h');assert(await $('#overlayHelp').isVisible())
   await hit('#overlayHelp');await hit('#closeHelp')
   await p.keyboard.press('h')
   console.log('PASS desktop pointer lock, movement, help, escape and touchscreen override')
  }
  await context.close()
 }
 assert.deepEqual(issues,[])
 }finally{await b.close()}
}
check().catch(e=>{console.error(e.stack);process.exitCode=1})

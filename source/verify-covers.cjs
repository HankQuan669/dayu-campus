const assert=require('node:assert/strict')
const dev=require('./dev.cjs')
async function test({page,call,ready,wait},mobile){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,100))})
 const following=()=>page.evaluate(()=>document.pointerLockElement?.id==='view')
 const waitFollow=on=>page.waitForFunction(value=>(document.pointerLockElement?.id==='view')===value,on,{timeout:4500})
 const snap=name=>page.screenshot({path:'captures/'+name+'.jpg',quality:94})
 for(let site of (mobile?['new']:['old','new'])){
  if(site==='new'){await call('site',site);await ready();await call('time',0)}
  const name='cover2-'+site+(mobile?'-mobile':'')
  const lids=await page.evaluate(()=>{let {viewer,w}=art.session();return viewer.covers.map(({x,z,index})=>({x,z,index,free:w.walk(x,z,.31)}))})
  assert.equal(lids.length,5)
  const finds=new Set()
  assert(lids.every(l=>l.free))
  for(const {x,z,index} of lids){
   await call('view',x,z+1.55,0,-.79,0)
   await page.waitForSelector('#coverAction:visible',{timeout:5000})
   await wait(170)
   if(mobile&&!index){
    const tools=await page.locator('#campusBoard').evaluate(el=>{
     const box=el.getBoundingClientRect()
     return {width:box.width,clip:el.scrollWidth>el.clientWidth+1||box.right>innerWidth,left:box.left}
    })
    assert(!tools.clip&&tools.width>=40,'寄语按钮超出手机宽度')
   }
   await snap(name+index)
   if(!mobile&&!await following()){
    await page.keyboard.press('q')
    await waitFollow(true)
   }
   if(mobile)await page.tap('#coverAction')
   else await page.keyboard.press('e')
   await wait(620)
   if(!index)await snap(name+'-lift')
   await page.waitForSelector('#coverDialog[open]',{timeout:5500})
   await waitFollow(false)
   const stage=await page.locator('#coverDialog').getAttribute('data-stage')
   const empty=stage==='empty'
   assert.equal(await page.locator('#coverSlot').isVisible(),!empty)
   if(!empty){
    if(stage==='pending')assert(await page.locator('#coverSlot').isDisabled())
    if(finds.size===0)await snap(name+'-search')
    await page.waitForSelector('#coverDialog[data-stage=found]',{timeout:6000})
    const text=await page.locator('#findName').innerText()
    assert(await page.locator('#coverSlot').isEnabled())
    assert.equal(await page.locator('#coverSlot').getAttribute('aria-label'),'拿起'+text+'，返回校园')
    assert(!finds.has(text))
    finds.add(text)
    await wait(460)
    await snap(name+'-'+text)
   }else await snap(name+'-empty')
   if(!empty&&finds.size!==2){
    // 物品本身和格子边缘都是可点击区域。
    const hit=finds.size===1?'#findIcon':'#coverSlot',opts=finds.size===1?{}:{position:{x:4,y:5}}
    if(mobile)await page.tap(hit,opts)
    else await page.click(hit,opts)
   }else await page.click('#coverClose')
   await page.waitForSelector('#coverDialog',{state:'hidden',timeout:2000})
   await waitFollow(!mobile)
   if(!mobile&&(!index||!empty&&finds.size===1)){
    const before=await call('pose')
    await page.mouse.move(490,311);await page.mouse.move(552,306,{steps:4})
    await wait(150)
    assert.notEqual((await call('pose')).yaw,before.yaw,'关闭后鼠标应直接带动视角')
   }
   assert.equal(await page.locator('#coverHeld').isVisible(),!empty)
   if(!empty){
    await call('look',0,-.05,68);await wait(380)
    await snap(name+'-hand-'+[...finds].at(-1))
    if(finds.size===2){
     const hand=page.locator('#coverHeld')
     const before=await hand.boundingBox()
     await call('look',.81,.19)
     await wait(260)
     assert.deepEqual(await hand.boundingBox(),before)
     await hand.waitFor({state:'hidden',timeout:5300})
    }
    if(finds.size===1&&!mobile){
     await page.keyboard.press('e');await page.waitForSelector('#coverDialog[data-stage=empty]',{timeout:6000})
     await page.keyboard.press('Escape')
     await waitFollow(false)
     await page.keyboard.press('e');await page.waitForSelector('#coverDialog[data-stage=empty]',{timeout:6000})
     await page.click('#coverClose');await wait(130)
     assert(!await following(),'原先自由的鼠标不应被锁定')
    }
   }
   console.log(name,index,stage,finds.size)
  }
  assert.deepEqual([...finds].sort(),['乌鱼子酱','欧洲之心','沙漠之泪'].sort())
 }
 assert.deepEqual(errors,[])
}
;(async()=>{
 await dev.run(q=>test(q,false),{width:1070,height:686})
 await dev.run(q=>test(q,true),{width:372,height:672,settings:{hasTouch:true,isMobile:true}})
 console.log('PASS cover interaction')
})()

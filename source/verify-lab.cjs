'use strict'
const assert=require('node:assert/strict')
const {run}=require('./dev.cjs')
run(async({page,call,click,shot,wait})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const loc=()=>page.locator('#locationText').textContent()
 const pose=()=>call('pose')
 const go=async(key,finish)=>{
  await page.keyboard.down(key)
  try{await page.waitForFunction(finish,null,{timeout:19000})}
  finally{await page.keyboard.up(key)}
 }
 const arrive=async()=>{
  await page.waitForSelector('#travel[hidden]',{state:'attached',timeout:70000})
  await wait(150)
 }
 const entry=await pose()
 assert(Math.abs(entry.x-82.75)<.01&&Math.abs(entry.z-28.62)<.01)
 await shot('lab-doorway')
 await call('view',83.24,27.91,0,-.04)
 await go('ArrowUp',()=>art.session().foot.z<20.4)
 assert.match(await loc(),/第一实验楼 · 一层 · 梯下穿廊/)
 assert(Math.abs((await pose()).level-.173)<.01)
 await shot('lab-passage')
 await go('w',()=>art.session().foot.z<11.5)
 await call('look',Math.PI)
 await go('w',()=>art.session().foot.z>27.5)
 console.log('PASS 南侧雨棚与北侧校道双向穿行，梯下保持一层高度')
 await call('jump','lab1')
 await page.keyboard.press('b')
 await page.locator('[data-block="lab1"]').click()
 assert.equal(await page.locator('#floorList button').count(),4)
 await page.locator('[data-level="4"]').click()
 assert.match(await page.locator('#levelNote').textContent(),/东段/)
 await click('walkNow')
 await page.waitForSelector('#travel',{state:'visible'})
 await click('speed');await click('speed')
 await page.waitForFunction(()=>document.getElementById('locationText').textContent.includes('楼梯'),null,{timeout:18000})
 await arrive()
 const top=await pose()
 assert.equal(top.loc,'第一实验楼 · 四层 · 走廊')
 assert(Math.abs(top.level-11.693)<.01)
 assert(await page.locator('#upOne').isDisabled())
 await shot('lab-top')
 await click('downOne')
 await arrive()
 assert.equal(await loc(),'第一实验楼 · 三层 · 走廊')
 await click('upOne')
 await arrive()
 assert.equal(await loc(),top.loc)
 console.log('PASS 楼下自动走完三组折返梯，四层封顶，三四层上下往返')
 const walk=async dx=>page.evaluate(dx=>{
  const {moveBy,foot,markDirty}=art.session()
  moveBy(dx,0);markDirty()
  return [foot.x,foot.level]
 },dx)
 for(const f of [2,3,4]){
  await call('jump','lab1',f)
  const [east,h]=await walk(45)
  assert(east>89.8&&east<90.5)
  const [west,end]=await walk(-45)
  assert(f===4?west>80&&west<81:west<55&&west>53)
  assert.equal(h,end)
  assert(Math.abs(h-(.173+3.84*(f-1)))<.01)
 }
 assert.deepEqual(errors,[])
 console.log('PASS 二、三层连通西段，四层只通东段，外廊端墙有效')
},{width:1024,height:670,hash:'#old/lab1/entry'}).catch(e=>{console.error(e);process.exitCode=1})

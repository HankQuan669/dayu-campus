const {run}=require('./dev.cjs')
const assert=require('node:assert/strict')
// 在打包后的离线页走一次正常领牌、直接进房和再次打开流程，不依赖调试接口。
async function realCards(browser){
 const pageURL=require('node:url').pathToFileURL(require('node:path').resolve('../outputs/大余中学·双校区漫游3.0.html')).href
 for(const [style,side] of [['男生','男厕'],['女生','女厕']]){
  const ctx=await browser.newContext({offline:true,viewport:{width:1344,height:780}})
  try{
   const p=await ctx.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(40000)
   for(const code of ['C507','C200']){
    await p.goto(pageURL+'?walk=1#old/code/'+code,{timeout:65000})
    if(code==='C507'){
     await require('./people/sign.cjs')(p,'小雨',2022)
     await p.locator('#styleSet button',{hasText:style}).click()
     await p.click('#idNext')
     await p.fill('[name=nickname]','小雨')
     await p.fill('[name=entry]','2022')
     await p.fill('[name=group]','8')
     await p.click('#idNext')
     assert((await p.innerText('#readBack')).includes(style))
     await p.click('#idNext')
     await p.click('#putAway')
    }else await p.click('#continueMail')
    await p.locator('#idBtn').waitFor()
    await p.locator('#loading[hidden]').waitFor({state:'attached'})
    await p.keyboard.down('w')
    try{await p.waitForFunction(s=>document.querySelector('#locationText').innerText.includes(s),side,{timeout:5200})}
    finally{await p.keyboard.up('w')}
    const label=await p.innerText('#locationText')
    assert(label.includes(code==='C507'?'五层':'二层')&&label.includes(side),label)
    console.log('PASS',style,code,label)
    await p.goto('about:blank')
   }
   assert.deepEqual(errors,[])
  }finally{await ctx.close()}
 }
}
run(async({page,call,shot,browser})=>{
 const out=await page.evaluate(()=>{
  const {w,route3,stepY,inspectFloor,washApproach}=art.session(),b=w.washWing
  const yes=(v,...msg)=>{if(!v)throw Error(msg.join(' '))}
  let tested=0,denied=0
  yes(w.cubicles.length===120,'stall door count',w.cubicles.length)
  for(const style of [0,1]){
   art.access(style)
   const s=style?1:-1
   for(const l of b.levels)for(const r of l.cells.filter(q=>q.kind==='W')){
    const p=washApproach(w,b,l.f,r),y=b.y(l.f),x=p.vx
    const mark=[style,l.f+1,r.x]
    const other=r.x-1.514*s
    art.view(other,p.vz,0,-.39,y)
    let c=art.session()
    c.moveBy(0,-6.87)
    yes(c.foot.z>=b.front,'entered wrong side',mark)
    const dest=[other,b.front-1.72,y]
    c.routeTo(dest)
    yes(!art.session().guide&&!route3(w,[x,b.hall,y],dest),'routed to wrong side',mark)
    for(let i=0;i<=42;i++)yes(stepY(w,other,b.front-.08-i*.195,y)===null,'walkable wrong side',mark)
    denied++
    art.view(x,p.vz,0,-.24,y)
    c=art.session()
    const walk=(u,v)=>{
     c.moveBy(u-c.foot.x,v-c.foot.z)
     yes(Math.hypot(c.foot.x-u,c.foot.z-v)<.002,'blocked',mark,[u,v],'actual',[c.foot.x,c.foot.z])
    }
    for(let i=0;i<5;i++){
     const z=b.front-3.055-(i+.5)*1.136,q=r.x+.64*s
     const path=route3(w,[x,p.vz,y],[q,z,y])
     yes(path,'missing route',mark,i,q,z)
     for(const [u,v]of path)walk(u,v)
     const a=inspectFloor(w,c.foot.x,c.foot.z,c.foot.level)
     yes(a.r.kind==='W'&&a.f===l.f,'room recognition',mark)
     c.moveBy(-s*1.8,0)
     yes((c.foot.x-r.x)*s>.298,'through divider',mark)
     walk(x,z);walk(x,p.vz)
     tested++
    }
   }
  }
  return {tested,denied}
 })
 assert.deepEqual(out,{tested:120,denied:24})
 console.log('manual and routed, entry and exit, separated by role',out)
 const start=async (style,x)=>{
  await call('access',style)
  await call('view',x,-9.7,0,-.425,15.293,79)
  await call('still')
 }
 await start(1,74.929)
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>art.session().foot.z<-11.37);await page.waitForTimeout(370)}
 finally{await page.keyboard.up('w')}
 assert((await call('pose')).z>=-11.42)
 await start(0,74.929)
 await page.keyboard.down('Alt')
 try{await page.mouse.click(540,331)}finally{await page.keyboard.up('Alt')}
 await page.waitForFunction(()=>art.session().foot.z<-12.314&&!art.session().guide,null,{timeout:12000})
 assert((await page.innerText('#locationText')).includes('男厕'))
 await shot('wash-basins')
 await call('view',74.811,-16.179,-Math.PI/2,-.958,15.293,84)
 await page.waitForTimeout(875);await shot('wash-stall')
 await start(1,77.96)
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>art.session().foot.z<-17)}
 finally{await page.keyboard.up('w')}
 assert((await page.innerText('#locationText')).includes('女厕'))
 console.log('PASS 2 sides x 2 ends x 6 floors x 5 stalls, W and Alt-click')
 await page.close()
 await realCards(browser)
},{hash:'?walk=1#old/code/C507'}).catch(e=>{console.error(e);process.exitCode=1})

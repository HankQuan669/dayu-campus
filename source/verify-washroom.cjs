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
    await p.locator('#idBtn:not([hidden])').waitFor({state:'attached'})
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
  yes(!w.washEntries,'corridor entries must be open')
  yes(w.cubicles.length===120,'stall door count',w.cubicles.length)
  yes(w.cubicles.filter(d=>d.study).length===2,'seat count')
  const signs=w.signs.filter(a=>['男厕','女厕'].includes(a.t)&&a.part?.includes('萤竹楼'))
  yes(signs.length===24,'entry signs',signs.length)
  for(const style of [0,1]){
   art.access(style)
   for(const l of b.levels)for(const r of l.cells.filter(q=>q.kind==='W')){
    const p=washApproach(w,b,l.f,r),y=b.y(l.f),outer=r.x<b.x?-1:1
    const mark=[style,l.f+1,r.x]
    yes(Math.abs(r.w-8.58)<.001,'washroom width',r.w)
    const landing=!l.f&&!style?0:style?outer:-outer
    yes(Math.abs(p.vx-r.x-landing*r.w*.289)<.001,'wrong door from floor map',mark)
    for(const s of [-1,1]){
     const x=r.x+s*r.w*.289,sex=l.f===0||s===outer?1:0
     const plaque=signs.find(a=>Math.abs(a.p[0]-x)<.01&&Math.abs(a.p[1]-y-2.849)<.01)
     yes(plaque?.t===(sex?'女厕':'男厕'),'wrong plaque',mark,s,plaque?.t)
     art.view(x,p.vz,0,-.24,y)
     const c=art.session()
     if(style!==sex){
      c.moveBy(0,-6.87)
      yes(c.foot.z>=b.front,'entered wrong side',mark)
      const dest=[x,b.front-1.72,y]
      c.routeTo(dest)
      yes(!art.session().guide&&!route3(w,[x,b.hall,y],dest),'routed to wrong side',mark)
      for(let i=0;i<=42;i++)yes(stepY(w,x,b.front-.08-i*.195,y)===null,'walkable wrong side',mark)
      denied++
      continue
     }
     const walk=(u,v)=>{
      c.moveBy(u-c.foot.x,v-c.foot.z)
      yes(Math.hypot(c.foot.x-u,c.foot.z-v)<.002,'blocked',mark,[u,v],'actual',[c.foot.x,c.foot.z])
     }
     for(let i=0;i<5;i++){
      const study=outer===1&&l.f===1&&i===4
      const z=b.front-3.055-(i+.5)*1.136,q=r.x+(study?1.58:.64)*s
      const path=route3(w,[x,p.vz,y],[q,z,y])
      yes(path,'missing route',mark,i,q,z)
      for(const [u,v]of path)walk(u,v)
      const a=inspectFloor(w,c.foot.x,c.foot.z,c.foot.level)
      yes(a.r.kind==='W'&&a.f===l.f,'room recognition',mark)
      const d=c.stallAt(w,c.foot,study)
      yes(d&&d.s===-s&&Math.abs(d.z-z-.406)<.01,'wrong stall',mark,i)
      c.viewer.context.doors(c.foot,0,true)
      yes(d.closed!==study,'wrong door state',mark,i)
      if(study){
       const v=c.stallSeat(d)
       c.viewer.context.doors({...v,seat:v},0,true)
       yes(d.closed&&Math.sign(Math.sin(v.direction))===-s,'wrong seat',mark,i)
      }
      c.moveBy(-s*1.8,0)
      yes((c.foot.x-r.x)*s>(study?.83:.298),'through divider or table',mark)
      walk(x,z);walk(x,p.vz)
      tested++
     }
    }
   }
  }
  return {tested,denied}
 })
 assert.deepEqual(out,{tested:120,denied:24})
 console.log('manual and routed, entry and exit, separated by role',out)
 await page.keyboard.press('h')
 for(const f of [2,0])for(const end of ['west','east']){
  const [x,z,y]=await page.evaluate(([f,end])=>{
   const {w}=art.session(),b=w.washWing
   const r=b.levels[f].cells.at(end==='west'?0:-1)
   return [r.x+(end==='west'?2.75:-2.75),b.F-.56,b.y(f)]
  },[f,end])
  await call('view',x,z,end==='west'?.62:-.62,-.076,y,86)
  await shot('wash-'+end+(f+1))
 }
 await page.keyboard.press('h')
 const [front,y,male,female]=await page.evaluate(()=>{
  const {w,washApproach}=art.session(),b=w.washWing,r=b.levels[4].cells.at(-1)
  art.access(0)
  const male=washApproach(w,b,4,r).vx
  return [b.front,b.y(4),male,2*r.x-male]
 })
 const start=async (style,x)=>{
  await call('access',style)
  await call('view',x,-9.7,0,-.425,y,79)
  await call('still')
 }
 await start(1,male)
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>art.session().foot.z<art.session().w.washWing.front+.05);await page.waitForTimeout(370)}
 finally{await page.keyboard.up('w')}
 assert((await call('pose')).z>=front)
 await start(0,male)
 await page.keyboard.down('Alt')
 try{await page.mouse.click(540,331)}finally{await page.keyboard.up('Alt')}
 await page.waitForFunction(()=>art.session().foot.z<art.session().w.washWing.front-.894&&!art.session().guide,null,{timeout:12000})
 assert((await page.innerText('#locationText')).includes('男厕'))
 await shot('wash-basins')
 await call('view',male,-16.179,-Math.PI/2,-.958,y,84)
 await page.waitForTimeout(875);await shot('wash-stall')
 await start(1,female)
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>art.session().foot.z<-17)}
 finally{await page.keyboard.up('w')}
 assert((await page.innerText('#locationText')).includes('女厕'))
 console.log('PASS 2 sides x 2 ends x 6 floors x 5 stalls, W and Alt-click')
 await page.close()
 await realCards(browser)
},{hash:'?walk=1#old/code/C507'}).catch(e=>{console.error(e);process.exitCode=1})

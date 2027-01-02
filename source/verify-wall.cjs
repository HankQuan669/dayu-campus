const {run}=require('./dev.cjs')
const a=require('node:assert/strict')
run(async({page:p,call,click,wait,ready})=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const show=selector=>p.waitForSelector(selector,{timeout:12000})
 const dest=id=>p.locator('[data-rampart="'+id+'"]').click()
 const press=k=>p.keyboard.press(k)
 const snap=async()=>{await wait(230);await call('still');await wait(90)}
 const near=(x,y)=>a.ok(Math.abs(x-y)<.05,x+' / '+y)
 const story=async()=>{
  await p.waitForSelector('#nightScreen.atFort',{timeout:33000})
  a.ok(await p.isHidden('#ui'));a.ok(await p.isHidden('#nightLine'))
  a.ok(await p.evaluate(()=>art.session().story?.backToGate))
 }
 const east=async()=>{
  await p.waitForSelector('#nightScreen[hidden]',{state:'attached',timeout:13000})
  await show('#ui')
  a.ok(await p.isHidden('#fortWarning'))
  const pose=await call('pose'),gate=await p.evaluate(()=>art.session().points.get('east'))
  near(pose.x,gate.vx);near(pose.z,gate.vz);a.ok(!pose.travel)
  a.ok(await p.evaluate(()=>!art.session().viewer.inStory&&!art.session().story))
 }
 const checkGate=async distance=>{
  const angles=await p.evaluate(distance=>{
   const {w,viewer,camera}=art.session()
   const {origin:[x,,z]}=w.fortGate
   viewer.context.fortDoor({...camera(),ground:true,x,z:z+distance})
   return viewer.scene.getObjectByName('水城古城墙 · 灰铁门').children.map(m=>m.rotation.y)
  },distance)
  near(angles[0],distance>4?0:-Math.PI/2)
  near(angles[1],-angles[0])
 }
 await checkGate(6);await checkGate(1.2);await checkGate(6)
 await call('position','wallview');await snap()
 a.equal(await p.locator('#wallLayer button:visible').count(),5)
 await click('wallToggle');a.ok(await p.isHidden('#wallLayer'));await press('l');await show('#wallLayer')
 await press('h');a.ok(await p.isHidden('#wallBar'));await press('h');await show('#wallBar')
 await p.locator('[data-edge=brickhouse]').click();await snap()
 a.equal((await call('pose')).shot.id,'brickhouse')
 await dest('fortstair');await show('#climb')
 await press('j');await click('findWall');await show('#wallLayer')
 for(const [width,height] of [[320,620],[360,740],[390,844],[768,1024],[820,940],[1024,768],[852,393],[1366,768]]){
  await p.setViewportSize({width,height});await wait(280)
  for(const id of ['wallview','fieldwall','fortstair']){
   await call('position',id);await snap()
   const report=await p.evaluate(()=>{
    let nodes=Array.from(document.querySelectorAll('#wallBar button,#wallLayer button,#climb')).filter(e=>e.offsetWidth)
    const rects=nodes.map(e=>e.getBoundingClientRect())
    const bad=[]
    for(let [i,r] of rects.entries()){
     let e=nodes[i]
     if(r.x<-.2||r.y<-.2||r.right>innerWidth+.2||r.bottom>innerHeight+.2||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(e.textContent)
     for(const q of rects.slice(i+1))if(q.left<r.right-.5&&q.right>r.left+.5&&q.top<r.bottom-.5&&q.bottom>r.top+.5)bad.push('overlap '+e.textContent)
    }
    return {bad,n:nodes.filter(e=>e.dataset.edge).length,climb:nodes.some(e=>e.id==='climb'),path:document.getElementById('fortStroke').getAttribute('d')}
   })
   a.deepEqual(report.bad,[],[width,height,id,report.bad].join(' '))
   if(id==='fortstair')a.ok(report.climb)
   else{a.ok(report.n>=2,[width,height,id,report.n].join(' '));a.match(report.path,/^M.*L/)}
  }
 }
 console.log('PASS wall guide and controls at eight widths')
 const trial=await p.evaluate(()=>{
  const visit=art.fortVisit(),{w}=art.session(),u=1.44,v=-.64,c=Math.cos(-.115),s=Math.sin(-.115)
  const top={x:-82.85+u*c+v*s,z:-142.55-u*s+v*c,level:7.453}
  const step={...top,level:7.2},edge={...top,level:7.451}
  let hits=0,draws=0,repeat=0
  for(let i=0;i<10000;i++){
   visit.random=()=>{draws++;return i/10000}
   visit.arrive(w,step)
   if(visit.arrive(w,top))hits++
   visit.arrive(w,edge)
   if(visit.arrive(w,top))repeat++
  }
  visit.arrive(w,step)
  window.rolls=[]
  visit.random=()=>{const x=window.rolls.length?.666599:.6666;window.rolls.push(x);return x}
  return {hits,draws,repeat}
 })
 a.deepEqual(trial,{hits:6666,draws:10000,repeat:0})
 console.log('PASS 6666/10000 thresholds, no repeats at the edge')
 await press('m');await p.fill('#query','烽火台');await p.locator('#atlas [data-key=fort]').click()
 await click('lookMap');await show('#wallLayer')
 await dest('fortstair');await show('#climb')
 await click('climb')
 await p.waitForFunction(()=>!art.session().guide&&document.querySelector('#climb').textContent==='沿阶下行',null,{timeout:35000})
 await wait(900)
 a.equal(await p.isHidden('#nightScreen'),true)
 near((await call('pose')).level,7.453)
 a.deepEqual(await p.evaluate(()=>window.rolls),[.6666])
 await press('e')
 await p.waitForFunction(()=>!art.session().guide&&art.session().foot.level<.24,null,{timeout:35000})
 await show('#climb');a.equal(await p.locator('#climb').textContent(),'沿阶上行')
 await click('climb');await story()
 await p.waitForFunction(()=>getComputedStyle(document.getElementById('nightScreen'),'::after').opacity==='1')
 await show('#fortWarning')
 a.equal(await p.locator('#fortWarning strong').textContent(),'都说了禁止攀爬就不听')
 a.equal(await p.locator('#fortWarning small').textContent(),'或许下次……可以舞死该扎长拐')
 a.deepEqual(await p.evaluate(()=>window.rolls),[.6666,.666599])
 await p.screenshot({path:'captures/fort-black.jpg',quality:94})
 await east()
 console.log('PASS climb, stay, descend, climb again, black caption, east gate')
 await p.setViewportSize({width:320,height:620})
 await call('position','fortstair');await snap()
 let levels=await p.evaluate(()=>{
   const {foot,moveBy,markDirty}=art.session(),angle=-.115,c=Math.cos(angle),s=Math.sin(angle)
   const go=(u,v)=>{moveBy(-82.85+u*c+v*s-foot.x,-142.55-u*s+v*c-foot.z);markDirty();return foot.level}
   return [go(6.4,8.4),go(6.4,4),go(6.4,-.64),go(3.1,-.64),go(1.65,-.64)]
 })
 a.ok(levels.every((h,i)=>i===0||h>levels[i-1]),JSON.stringify(levels))
 near(levels[4],7.453)
 await story();await show('#fortWarning')
 const fits=await p.evaluate(()=>{
  const [a,b]=[...document.querySelector('#fortWarning').children].map(el=>el.getBoundingClientRect())
  return [a,b].every(r=>r.left>0&&r.right<innerWidth)&&b.top>a.bottom&&b.height<a.height&&Math.abs((b.bottom+a.top)-innerHeight)<10
 })
 a.ok(fits)
 await p.screenshot({path:'captures/fort-black-phone.jpg',quality:94})
 await press('Escape');await east()
 await p.setViewportSize({width:1366,height:768})
 await call('position','fortstair');await snap();await press('e');await story();await click('nightScreen');await east()
 await press('m');await p.fill('#query','双杠');await p.locator('#atlas [data-key=exercise]').click()
 await click('gotoMap');await snap()
 const gym=await p.evaluate(()=>art.session().points.get('exercise'))
 near((await call('pose')).x,gym.vx)
 await call('site','new');await ready();await snap()
 a.ok(await p.isHidden('#climb')&&await p.isHidden('#wallLayer')&&await p.isHidden('#wallBar'))
 a.deepEqual(errors,[])
 console.log('PASS unassisted steps, skip, E and tap, exercise yard, second campus')
},{width:1366,height:768,hash:'?walk=1#old/view/wallview'}).catch(e=>{console.error(e);process.exitCode=1})

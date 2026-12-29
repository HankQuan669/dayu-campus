const {run}=require('./dev.cjs')
const assert=require('node:assert/strict')
run(async({page,call,shot})=>{
 const centre=await page.evaluate(()=>{
  const {buildings,w,route3}=art.session()
  const b=buildings.find(k=>k.id==='ying'),rooms=b.levels[0].rooms.filter(r=>r.kind==='R')
  if(rooms.length!==6)throw Error('C101 六个开间')
  const walk=path=>{
   art.view(...path[0].slice(0,2),0)
   const {moveBy,foot}=art.session()
   for(const [x,z] of path){
    moveBy(x-foot.x,z-foot.z)
    if(Math.hypot(x-foot.x,z-foot.z)>.005)throw Error('受阻 '+[x,z]+' 实到 '+[foot.x,foot.z])
   }
  }
  for(const j of [-1,1]){
   const pts=rooms.flatMap(r=>[[r.x-3.47,r.cz+j*3.86],[r.x+3.44,r.cz+j*3.86],[r.x+3.44,r.cz+j*2.99],[r.x+5.99,r.cz+j*2.99],[r.x+5.99,r.cz+j*3.86]]).slice(0,-3)
   for(const path of [pts,pts.slice().reverse()]){
    walk(path)
    const p=route3(w,[...path[0],b.y(0)],[...path.at(-1),b.y(0)])
    if(!p||p.some(q=>Math.abs(q[1]-path[0][1])>1.25))throw Error('绕出窗边过道')
    walk(p)
   }
   for(const r of rooms){
    const z=r.cz+j*3.86
    art.view(r.x,z,0)
    const {moveBy,foot}=art.session()
    moveBy(0,3*j)
    if(j*(foot.z-r.cz)>4.36)throw Error('穿外墙')
    moveBy(0,-3*j)
    if(j*(foot.z-r.cz)<3.45)throw Error('穿椅背')
    art.view(r.x+3.44,r.cz,0)
    const s=art.session()
    s.moveBy(3,0)
    if(s.foot.x>r.x+3.75)throw Error('穿书架')
   }
  }
  // 打饭区两桌之间 57 cm 的空隙和教室课桌间的三条纵向过道。
  walk([[7.56,-75],[7.56,-64]])
  const a=buildings.find(k=>k.id==='guang').levels[0].rooms[0]
  for(const offset of [-2.094,0,2.094])walk([[a.x-2.3,a.cz+offset],[a.x+2.55,a.cz+offset]])
  return [rooms[1].x-2.9,rooms[1].cz+3.86]
 })
 console.log('PASS C101 along both windows, around all shelves, obstructions, classroom, dining')
 const [x,z]=centre
 await call('view',x,z,-Math.PI/2,-.25)
 await shot('reading-clear')
 await page.keyboard.down('w')
 try{await page.waitForFunction(x=>art.session().foot.x>x+1,x,{timeout:6500})}
 finally{await page.keyboard.up('w')}
 const moved=await call('pose')
 assert(Math.abs(moved.z-z)<.03)
 await call('view',x,z,-Math.PI/2,-.39)
 await call('still')
 await page.keyboard.down('Alt')
 try{await page.mouse.click(540,331)}finally{await page.keyboard.up('Alt')}
 await page.waitForFunction(x=>art.session().foot.x>x+2.1&&!art.session().guide,x,{timeout:10000})
 const arrived=await call('pose')
 assert(Math.abs(arrived.z-z)<.14)
 assert(arrived.x<x+5)
 console.log('PASS W and Alt-click to walk the window aisle',arrived.x-x,arrived.z-z)
},{hash:'?walk=1#old/code/C101'}).catch(e=>{console.error(e);process.exitCode=1})

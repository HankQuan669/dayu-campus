'use strict'
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {run}=require('../../dev.cjs')
const groups=require('./lines.json')
const code=buildSync({entryPoints:['decks.js'],platform:'node',bundle:true,write:false,format:'cjs'}).outputFiles[0].text
const decks={exports:{}}
new Function('module','exports',code)(decks,decks.exports)
const {zhouDesk:old,zhouHall:hall,coralDesk:coral,seatNear,deskRows}=decks.exports
assert.equal(old.r.unit,'205')
assert.equal(old.r,coral.r)
const desks=deskRows(old.b,old.r)
assert.equal(old.z,coral.z)
assert.equal(desks.reserved.find(d=>d.key==='zhouzhou').row,desks.n-1)
for(const p of [old,coral]){
 const x=p.x-.365*Math.sin(p.dir)
 assert(Math.hypot(...seatNear(p.b,p.r,x,p.z).map((u,i)=>u-[x,p.z][i]))>.6)
}
assert.equal(hall.f,2)
const room=hall.b.levels[2].rooms.find(r=>r.unit==='301')
assert(hall.x>room.l&&hall.x<room.r&&hall.z>hall.b.front&&hall.z<hall.b.F)
run(async({page,call,ready})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 assert(!(await call('viewset')).some(s=>JSON.stringify(s).includes('洲洲')))
 for(const school of [old,hall]){
  const pilot=school===hall
  if(pilot){await call('site','new');await ready()}
  const result=await page.evaluate(({pilot,x,y,z,coralX,hallZ,front})=>{
   const offset=pilot?-1:1
   art.view(x+.25,z+offset,pilot?Math.PI:0,-.32,y,46)
   art.still()
   const {viewer,camera,w,stepY}=art.session(),n=viewer.neighbors
   const node=viewer.model.getObjectByName('洲洲')
   const find=name=>{const o=node.getObjectByName(name);if(!o)throw Error(name);return o}
   const local=(o,ref=node)=>ref.worldToLocal(o.getWorldPosition(o.position.clone()))
   const line=document.getElementById('npcLine')
   const here=camera()
   const probe=(t,v=here,shown=true,still=false)=>{
    n.frame(v,t,true,still,shown)
    node.updateMatrixWorld(true)
    return line.hidden?'':line.textContent
   }
   const check=(result,details)=>{if(!result)throw Error(details)}
   check(node.position.distanceTo({x,y,z})<.01,'落点')
   check(probe(.1).startsWith('洲洲：'),'近距离说话')
   const tag=find('名牌 · 洲洲')
   for(const v of [{...here,level:y+4},{...here,ground:false},{...here,z:pilot?front-.2:z-1.1}]){
    check(!probe(.2,v)&&!tag.visible,'隔层或隔墙')
   }
   probe(.24)
   check(!probe(.3,here,false)&&!tag.visible&&!node.visible,'隐藏')
   const draws=new Set()
   for(let i=0;i<8;i++){
    draws.add(probe(i+.5))
    probe(i+.55,here,false)
   }
   // 可能跨过抽签轮次的边界，连续脱离两次也不应每次都从同一句开始。
   check(draws.size>=5,'对白重复')
   check(probe(.7,here,true,true).startsWith('洲洲：'),'低动态')
   if(pilot){
    for(let i=-20;i<=20;i++)check(stepY(w,x+i*.2,hallZ,y)===y,'走廊中线被挡 '+i)
    check(stepY(w,x,z,y)===null,'手柄和同学需要实体位置')
    const device=find('大疆遥控器')
    check(find('遥控器屏幕').material.map.image.width===512,'屏幕')
    let max=0
    for(let i=0;i<=90;i++){
     probe(i/10)
     for(const [s,l,side] of [[1,'L','左'],[-1,'R','右']]){
      const grip=find(side+'手握把')
      check(local(grip).x*s>.13&&local(grip,device).x*s<-.13,'握把镜像')
      check(local(find(side+'摇杆')).x*s>0,'摇杆')
      max=Math.max(max,local(grip).distanceTo(local(find('Hand_'+l))))
     }
    }
    check(max<.001,'手柄离腕 '+max)
    return {pilot,max,draws:[...draws]}
   }
   const other={...here,x:coralX}
   check(probe(1.1,other).startsWith('小珊瑚：'),'同窗换人')
   check(probe(1.2).startsWith('洲洲：'),'回到角落')
   const tip=find('指腹'),glass=find('电子表屏幕'),hand=find('右手点按'),thumb=find('右手拇指')
   let min=Infinity,max=0,gap=0,angle=0,elbow=Infinity,close=0
   const pages=new Set()
   for(let i=0;i<=200;i++){
    probe(i/50)
    const point=local(tip,glass)
    min=Math.min(min,point.z);max=Math.max(max,point.z)
    if(point.z<.01){
     close++
     check(Math.abs(point.x)<.003&&Math.abs(point.y)<.003,'没有按中')
    }
    pages.add(glass.material.map.offset.x)
    const wrist=local(hand),fore=local(find('Forearm_R'))
    gap=Math.max(gap,wrist.distanceTo(local(find('Hand_R'))))
    const knuckle=local(find('右手中指'))
    angle=Math.max(angle,wrist.clone().sub(fore).angleTo(knuckle.clone().sub(wrist))*180/Math.PI)
    const thumbJoint=local(thumb)
    check(thumbJoint.z<knuckle.z-.012&&thumbJoint.z<wrist.z,'右手拇指应朝身体')
    check(local(find('右手小指')).z>local(find('右手食指')).z,'手背方向')
    check(wrist.x<0&&local(find('Forearm_L')).x>0&&local(find('Head')).z<0,'左腕和右手')
    elbow=Math.min(elbow,fore.y,local(find('Forearm_L')).y)
   }
   check(close>0&&min>.0089&&max>.026&&pages.size===2,'点按与抬起')
   check(gap<.001,'点表时手腕错位 '+gap)
   check(elbow>.829,'胳膊穿桌 '+elbow)
   return {pilot,min,max,gap,close,angle,elbow,draws:[...draws]}
  },{pilot,x:school.x,y:school.y,z:school.z,coralX:coral.x,hallZ:hall.b.hall,front:hall.b.front})
  for(const line of result.draws)assert(groups.some(g=>'洲洲：'+g[0]===line))
  console.log('PASS',JSON.stringify(result))
 }
 assert.deepEqual(errors,[])
},{layout:'quick'})

'use strict'
const assert=require('node:assert/strict')
const {outputFiles}=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 import {Group,Box3,Matrix4} from 'three'
 import {clocks} from './dials.js'
 import {campuses} from './data.js'
 import {scienceII} from './dimensions.js'
 import {use} from './world.js'
 import {groundBase} from './landscape.js'
 import {oldSite} from './old.js'
 import {newSite} from './new.js'
 import {shoeFloor} from './people/footing.js'
 import {stations,eastStepZ} from './stationSites.js'
 import {stationReadings,localStation} from './art/observatory.js'
 import {atmosphere} from './atmosphere.js'
 export {Group,Box3,Matrix4,clocks,scienceII,stations,eastStepZ,stationReadings,localStation,atmosphere,shoeFloor}
 export function campus(site){
  const c=campuses[site],w=use(c);groundBase(c)
  if(site==='old')oldSite();else newSite()
  return w
 }
`},platform:'node',format:'cjs',write:false,bundle:true})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {Group,Box3,Matrix4,clocks,scienceII,stations,eastStepZ,stationReadings,localStation,atmosphere,shoeFloor,campus}=mod.exports
for(const site of ['old','new']){
 const w=campus(site),scene=new Group(),monitor=localStation(scene,site)
 const {x,y,z,yaw,span}=stations[site],floor=shoeFloor(w)
 const point=(u,v)=>({x:x+Math.cos(yaw)*u+Math.sin(yaw)*v,z:z+Math.cos(yaw)*v-Math.sin(yaw)*u,y:1.68,ground:true})
 for(const u of [-span/2,span/2]){
  const p=point(u,0)
  assert(w.solid(p.x,p.z,.12))
  assert(Math.abs(floor(p.x,p.z,w.height(p.x,p.z))-y)<.01)
 }
 for(let i=-20;i<=20;i++){
  const p=point(i*.1,2.65)
  assert(w.walk(p.x,p.z,.4),'仪器前通行 '+i)
 }
 if(site==='old'){
  // 从广场看，站点应在右侧梯塔与楼东端之间，面板朝向广场。
  assert(x-span/2>scienceII.x+15&&x+span/2<scienceII.x+scienceII.width/2&&z>scienceII.z+9&&yaw===0)
  for(const [u,v] of [[-3.57,0],[2.73,0],[0,1.9]])assert(w.solid(x+u,z+v,.08),'右侧围栏')
  for(const u of [-127.62,-125.315,-122.785,-121.32])for(const v of [41.7,43.6]){
   assert(w.walk(u,v,.4),'原位置的围栏和仪器已撤除')
  }
 }else{
  for(let v of [-.51,0,.51]){
   let last=0
   for(let i=0;i<=395;i++){
    const a=139+i*.05,b=eastStepZ+v,h=w.height(a,b)
    assert(w.walk(a,b,.4),'坡道与台阶 '+[a,b])
    assert(Math.abs(last-h)<.04)
    assert(Math.abs(floor(a,b,h)-h)<.22)
    last=h
   }
   assert(Math.abs(last+2.114)<.01)
  }
 }
 const near=point(0,3),far=point(0,130)
 const a={...atmosphere(65,349,0,134,'snow'),season:3}
 assert.deepEqual(stationReadings(a).slice(0,2),['冬季   下雪','校园时间 01:05'])
 const s=stationReadings({...atmosphere(1093,173,0,245,'rain'),season:1})
 assert.deepEqual(s.slice(0,2),['夏季   雨天','校园时间 18:13'])
 assert.notDeepEqual(s.slice(2),stationReadings(a).slice(2))
 assert(!monitor.active(far)&&!monitor.active({...near,ground:false})&&monitor.active(near))
 monitor.frame(far,0,a,false)
 assert.equal(scene.children.length,0)
 monitor.frame(near,1,a,false)
 const root=scene.children[0],rotor=root.getObjectByName('风速杯'),vane=root.getObjectByName('风向标')
 assert(root.visible&&rotor&&vane&&root.position.y===y&&root.rotation.y===yaw)
 const bounds=new Box3().setFromObject(root)
 assert(bounds.min.y>=y-.04&&bounds.max.y>=y+3.54)
 monitor.frame(near,1.1,a,false)
 const before=rotor.rotation.y
 assert(before>0&&vane.rotation.y!==0)
 monitor.frame(near,1.2,a,true)
 assert.equal(before,rotor.rotation.y)
 monitor.frame(far,1.3,a,false)
 assert(!root.visible)
 monitor.frame(near,1.4,a,false)
 assert(root.visible&&scene.children.length===1)
 const labels=new Group(),setTime=clocks(w,labels),dial=labels.getObjectByName('校园时钟')
 if(site==='new'){
  // 六栋教学楼各五层。按房间查找钟面，避免两只挂在同一间也通过总数检查。
  const rooms=w.buildings.flatMap(b=>b.levels.flatMap(l=>l.rooms.filter(r=>r.open&&r.kind==='C').map(r=>({b,l,r}))))
  assert.equal(rooms.length,6*5*3)
  const faces=w.dials.filter(d=>d.r<1).flatMap(d=>{
   const group=w.repeats[d.asset]
   return group?group.copies.map(({p})=>d.p.map((v,i)=>v+p[i]-group.o[i])):[d.p]
  })
  for(const {b,l,r} of rooms){
   const clocks=faces.filter(([x,y,z])=>x>r.l&&x<r.r&&y>l.y&&y<l.y+b.H&&z>b.N&&z<b.front)
   assert.equal(clocks.length,1,b.id+' '+r.unit)
  }
  assert.equal(dial.count,2*(rooms.length+4))
 }else assert(dial.count>=188)
 assert.equal(w.dials.filter(d=>d.r>1).length,site==='new'?4:0)
 const pose=new Matrix4()
 for(const minute of [0,15,495,610,744,1065,1210,1439]){
  setTime(minute)
  const version=dial.instanceMatrix.version
  setTime(minute)
  assert.equal(dial.instanceMatrix.version,version)
  for(let j=0;j<dial.count;j++){
   dial.getMatrixAt(j,pose)
   const [u,v,w]=pose.elements.slice(4,7)
   assert(Math.abs(v/Math.hypot(u,v,w)-Math.cos(minute*Math.PI/(j%2?30:360)))<1e-5)
  }
 }
 console.log('PASS',dial.count/2,'个钟面随分钟一致更新')
 for(const [p,size] of w.flares){assert(p.every(Number.isFinite)&&size>0)}
 console.log('PASS',site,'气象站、路面、季节与钟表、远近加载、风杯、减弱动态，路灯光晕',w.flares.length)
}

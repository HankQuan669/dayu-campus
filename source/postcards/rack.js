import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import edition from './edition.json'
import mini from './miniatures.json'
import {mailboxes} from '../community/mailLocations.js'

// 纸背平行于 XY，正面朝 +Z。卡托安装在原信箱下方的支柱上，不占走路的地面。
export const printSize={width:.14,height:.096,paper:.0006,imageWidth:.13,imageHeight:.081}
export const holder={y:.432,z:.269,width:.51,height:.192,depth:.107,pitch:-.19}
const paper='#fff9e7',wood='#754732',grain='#a66a40',jade='#125b50',brass='#d1954b',edge='#eeba73'
export const selection=edition.filter(p=>p.rack)
export const bySite=site=>selection.filter(p=>p.id[0]===(site==='old'?'O':'N'))
export const stock=id=>mini[id].src

// 合并纸边、木材、金属这些不换图的零件，画心保持独立材质和编号。
function workshop(name){
 const group=new T.Group(),parts=[]
 group.name=name
 function join(g,c,xyz,rot){
  const dim=g.index?g.toNonIndexed():g
  if(g!==dim)g.dispose()
  const color=new T.Color(c),count=dim.attributes.position.count
  const colors=new Float32Array(count*3)
  for(let i=0;i<count;i++)color.toArray(colors,i*3)
  dim.setAttribute('color',new T.BufferAttribute(colors,3))
  if(rot)dim.applyQuaternion(rot)
  dim.translate(...xyz)
  parts.push(dim)
 }
 function bar(x,y,z,w,h,d,paint,rot){
  join(new T.BoxGeometry(w,h,d),paint,[x,y,z],rot)
 }
 function rod(start,end,radius,c,n=8){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),size=a.distanceTo(b)
  const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
  join(new T.CylinderGeometry(radius,radius,size,n),c,a.lerp(b,.5).toArray(),turn)
 }
 function seal(){
  const g=mergeGeometries(parts)
  for(const p of parts)p.dispose()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.76}))
  mesh.name='纸面与装帧'
  mesh.receiveShadow=true
  group.add(mesh)
  return group
 }
 return {bar,rod,seal,group}
}
const rotation=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
// 邮戳只印项目名与两处校址。换画以后，背面仍适合寄出其中任意一张。
function stationery(){
 const canvas=document.createElement('canvas')
 canvas.width=1050;canvas.height=720
 const g=canvas.getContext('2d'),red='#af4935',ink='#215548',muted='#769185'
 const line=(x,y,u,v,c=muted,width=1.35)=>{
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function inked(text,x,y,sz,c=ink,font='SimSun'){
  g.fillStyle=c;g.font='bold '+sz+'px "'+font+'","Songti SC",serif'
  g.fillText(text,x,y)
 }
 function circle(x,y,r,c,fill=false){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2)
  if(fill){g.fillStyle=c;g.fill()}
  else{g.strokeStyle=c;g.stroke()}
 }
 g.fillStyle=paper;g.fillRect(0,0,1050,720)
 line(540,68,540,652,ink,1.7)
 inked('回 家',55,101,44)
 inked('H U I J I A',211,97,20,ink,'Georgia')
 line(55,129,487,129)
 for(let i=0;i<6;i++)line(56,227+i*65,478,227+i*65,'#9ba89b',1)
 inked('建 桂 街    /    庾 岭 大 道',55,621,18)
 inked('大 余 中 学 数 字 计 划',55,662,20)
 inked('寄 给',598,310,23)
 for(let i=0;i<3;i++)line(599,370+i*70,974,370+i*70)
 inked('年          月          日',598,610,19)
 line(595,639,974,639)
 g.lineWidth=2.3;g.strokeStyle=red
 for(let i=0;i<6;i++)g.strokeRect(595+i*34,72,26,31)
 g.strokeStyle=ink;g.setLineDash([4,4]);g.strokeRect(844,50,143,167);g.setLineDash([])
 g.fillStyle='#e1e8cf';g.fillRect(851,57,129,153)
 circle(947,87,17,'#e99954',true)
 for(const [j,c] of ['#9ab9a4','#749788',ink].entries()){
  g.beginPath();g.moveTo(851,139+j*16);g.quadraticCurveTo(896,91+j*28,938,119+j*18)
  g.lineTo(980,107+j*19);g.lineTo(980,210);g.lineTo(851,210);g.closePath()
  g.fillStyle=c;g.fill()
 }
 g.fillStyle=red;g.fillRect(887,102,26,68);g.fillRect(884,81,32,18)
 circle(900,77,5,'#dba143',true)
 line(900,63,900,73,'#dba143',2.5)
 inked('大 余 中 学',863,201,16,'#fff8de')
 g.save();g.translate(787,180);g.rotate(-.32);g.globalAlpha=.78
 g.lineWidth=2.7;circle(0,0,67,ink);g.lineWidth=1.5;circle(0,0,60,ink)
 line(-72,-15,72,-15,ink);line(-72,16,72,16,ink)
 g.textAlign='center'
 inked('余 中',0,-26,18);inked('校 园 画 笺',0,8,19);inked('留 念',0,43,17)
 g.restore()
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 const m=new T.MeshBasicMaterial({map:t,toneMapped:false})
 m.name='纸背 · 余中邮戳';m.userData.free=true
 return m
}
function card(w,index,print,x,y,z,tilt=0,angle=0,small=false){
 const q=rotation(tilt,0,angle),origin=new T.Vector3(x,y,z)
 const pos=(dx,dy,dz)=>new T.Vector3(dx,dy,dz).applyQuaternion(q).add(origin)
 const {width,height,imageWidth,imageHeight,paper:depth}=printSize
 const scale=small?.77:1
 const strip=(dx,dy,dz,a,b,d,c)=>w.bar(...pos(dx*scale,dy*scale,dz).toArray(),a*scale,b*scale,d,c,q)
 strip(0,0,0,width,height,depth,paper)
 // 纸边与背面的分栏、邮编框和书写线随画心保留。
 strip(-.052,-.0418,.00035,.025,.001,.00008,jade)
 strip(.061,-.0418,.00035,.007,.003,.00008,'#b04d32')
 if(!w.back)w.back=stationery()
 const reverse=new T.Mesh(new T.PlaneGeometry(width*scale,height*scale),w.back)
 reverse.name='明信片背面 '+(index+1)
 reverse.position.copy(pos(0,0,-.00049))
 reverse.quaternion.copy(q).multiply(rotation(0,Math.PI,0))
 w.group.add(reverse)
 const material=new T.MeshBasicMaterial({map:print.map,toneMapped:false})
 material.userData={free:true}
 material.name='印画 '+(index+1)
 // glTF 以左上角为纹理原点，导出的画心须能直接使用未翻转的原图。
 const shape=new T.PlaneGeometry(imageWidth*scale,imageHeight*scale),uv=shape.attributes.uv
 for(let k=0;k<uv.count;k++)uv.setY(k,1-uv.getY(k))
 const mesh=new T.Mesh(shape,material)
 mesh.name='可替换画心 '+(index+1)
 mesh.userData={slot:index,artwork:print.id,medium:'illustration',revision:mini[print.id].revision}
 mesh.position.copy(pos(0,.003*scale,.00062));mesh.quaternion.copy(q)
 w.group.add(mesh)
}
export function single(print){
 const w=workshop('余中 · 一张明信片')
 card(w,0,print,0,0,0)
 return w.seal()
}
export function lineOfPrints(prints){
 const n=prints.length,r=.142*n/2+.02
 const w=workshop('余中 · '+(n===4?'四':'两')+'张夹在棉线上的相纸')
 const height=x=>.038+.013*n*(x/r)**2
 for(let j=0;j<32;j++){
  const x=(j-16)*r/16,next=x+r/16
  w.rod([x,height(x),0],[next,height(next),0],.00132,'#966a3b',6)
 }
 for(const end of [-r,r]){
  w.rod([end,height(end),-.008],[end,height(end),.004],.004,brass)
  w.rod([end,height(end),.004],[end,height(end),.006],.002,edge)
 }
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*.142,y=height(x)
  card(w,i,prints[i],x,y-.029,.004,0,-x*.67+(i%2?.036:-.017),true)
  for(const s of [-1,1])w.bar(x,y+.002,.0035+s*.004,.008,.029,.004,grain,rotation(s*.095,0,0))
  w.rod([x-.005,y+.002,.003],[x+.005,y+.002,.003],.0025,brass)
  w.bar(x,y+.004,.01,.008,.0015,.001,jade)
 }
 return w.seal()
}
function caption(){
 const c=document.createElement('canvas')
 c.width=512;c.height=80
 const g=c.getContext('2d')
 g.fillStyle=jade;g.fillRect(0,0,c.width,c.height)
 g.strokeStyle='#e9bd77';g.lineWidth=3;g.strokeRect(6,6,500,68)
 g.fillStyle='#fff3c8';g.textAlign='center';g.textBaseline='middle'
 g.font='bold 49px "SimSun","Songti SC",serif'
 g.fillText('·   取 一 张 明 信 片   ·',256,42,483)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}
export function rack(prints){
 const w=workshop('校友信箱 · 明信片托架')
 for(const r of [-1,1]){
  w.bar(r*.182,-.018,-.065,.026,.051,.104,jade)
  w.bar(r*.182,-.018,-.103,.054,.085,.012,brass)
  w.bar(r*.248,-.004,.011,.013,.152,.076,wood)
  w.bar(r*.248,.077,.011,.014,.008,.077,brass)
 }
 w.bar(0,0,-.026,.493,.154,.014,wood)
 w.bar(0,-.079,.007,.505,.015,.081,grain)
 w.bar(0,-.075,.05,.507,.012,.004,edge)
 w.bar(0,.075,-.025,.495,.008,.022,brass)
 for(let i=0;i<3;i++){
  const x=(i-1)*.158
  w.bar(x,.012,-.002,.141,.094,.009,'#d7c7aa',rotation(holder.pitch,0,0))
  card(w,i,prints[i],x,.009,.007,holder.pitch,(1-i)*.038)
  w.bar(x,-.044,.011,.149,.008,.053,grain)
  for(const r of [-1,1])w.rod([x+r*.061,-.048,.035],[x+r*.061,-.029,.031],.0025,brass)
  w.rod([x-.063,-.029,.031],[x+.063,-.029,.031],.0024,edge)
 }
 const mat=new T.MeshBasicMaterial({map:caption(),toneMapped:false})
 mat.userData.free=true
 const label=new T.Mesh(new T.PlaneGeometry(.255,.04),mat)
 label.name='明信片铜牌'
 label.position.set(0,-.068,.056)
 w.group.add(label)
 return w.seal()
}

export async function stockPrint(card){
 const photo=new Image()
 photo.src=stock(card.id)
 await photo.decode()
 const map=new T.Texture(photo)
 map.name=card.id
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 map.userData.mimeType='image/jpeg'
 map.anisotropy=4
 map.needsUpdate=true
 return {map,id:card.id}
}
function install(root,box,images){
 const o=rack(images)
 o.name+=' · '+box.name
 o.position.set(box.x+Math.sin(box.a)*holder.z,box.y+holder.y,box.z+Math.cos(box.a)*holder.z)
 o.rotation.y=box.a
 root.add(o)
 return o
}
export async function printCases(root,site){
 const images=await Promise.all(bySite(site).map(stockPrint))
 for(const box of mailboxes)if(box.site===site)install(root,box,images)
}
export function nearPress(root,site){
 const places=mailboxes.filter(b=>b.site===site).map(b=>({b}))
 let loading=false,images=null,failed=false
 return function frame(p,day){
  for(const loc of places){
   const {b}=loc
   const d2=(p.x-b.x)**2+(p.z-b.z)**2+(p.y-b.y)**2
   if(d2>24**2||failed){
    if(loc.o)loc.o.visible=false
    continue
   }
   if(!loading){
    loading=true
    Promise.all(bySite(site).map(stockPrint)).then(a=>{images=a}).catch(()=>{failed=true})
   }
   if(!images)continue
   const o=loc.o??(loc.o=install(root,b,images))
   o.visible=true
   if(loc.light!==day){
    for(const m of o.children)if(m.material.isMeshBasicMaterial)m.material.color.setScalar(.31+.69*day)
    loc.light=day
   }
  }
 }
}
// 点纸片直接打开对应画笺。信箱门、背板和键盘 E 保留原来的写信入口。
export function pickPrint(viewer,box,x,y){
 const ca=Math.cos(box.a),sa=Math.sin(box.a),eye=viewer.cam.position
 if((eye.x-box.x)*sa+(eye.z-box.z)*ca<.27)return
 const px=xx=>viewer.project([box.x+ca*xx+sa*(holder.z+.008),box.y+holder.y+.009,box.z-sa*xx+ca*(holder.z+.008)])
 const [a,b]=px(-.079),[c,d]=px(.079)
 const threshold=Math.max(10,Math.hypot(c-a,d-b)*.52)
 let nearest=null,dist=threshold
 for(let i=0;i<3;i++){
  const [u,v,behind]=px((i-1)*.158),r=Math.hypot(u-x,v-y)
  if(!behind&&r<dist){nearest=i;dist=r}
 }
 if(nearest!==null)return bySite(box.site)[nearest].id
}

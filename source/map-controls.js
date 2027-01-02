import {clamp} from './data.js'

// 地图的手势只改变画布视口，不修改漫游坐标。鼠标和双指缩放都固定指下的地点。
export function browseMap(source,read,select){
 const el=id=>document.getElementById(id),canvas=el('bigMap')
 const frame=()=>source()?.frames.get(canvas)
 const pointers=new Map()
 let view={},origin=null,drag=false
 function draw(){
  if(!el('atlas').open||!source())return
  const r=canvas.getBoundingClientRect(),tools=el('mapTools').getBoundingClientRect()
  const overlay={right:tools.right-r.left,bottom:tools.bottom-r.top}
  source().draw(canvas,read(),true,{...view,overlay})
  const f=frame()
  if(!f)return
  el('mapLess').disabled=f.scale<=f.fit+.0001
  el('mapMore').disabled=f.scale>=f.maximum-.001
  el('mapAll').setAttribute('aria-pressed',String(f.scale<=f.fit+.0001))
  el('mapMe').setAttribute('aria-pressed',String(view.x==null&&view.scale==null))
 }
 function home(){
  pointers.clear();origin=null;drag=false;canvas.style.cursor='';view={}
  draw()
 }
 function locate(p){
  const f=frame()
  if(!f)return
  const dx=(p.x-f.centerX)*f.scale,dz=(p.z-f.centerZ)*f.scale
  if(Math.abs(dx)<f.sw/2-50&&Math.abs(dz)<f.sh/2-33)return
  view={x:p.x,z:p.z,scale:f.scale}
 }
 function transform(f,ratio,ax=f.sw/2,ay=f.sh/2,x=ax,y=ay){
  const scale=clamp(f.scale*ratio,f.fit,f.maximum)
  view={scale,x:(ax-f.u1)/f.scale-(x-f.sw/2)/scale,z:(ay-f.v1)/f.scale-(y-f.sh/2)/scale}
  draw()
 }
 const point=e=>{
  const r=canvas.getBoundingClientRect()
  return [e.clientX-r.left,e.clientY-r.top]
 }
 function gesture(){
  const [a,b]=pointers.values()
  if(!a)return null
  if(!b)return {x:a[0],y:a[1],span:1}
  return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,span:Math.max(5,Math.hypot(a[0]-b[0],a[1]-b[1]))}
 }
 function begin(){origin={frame:frame(),at:gesture()}}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2||!frame())return
  canvas.setPointerCapture(e.pointerId)
  drag=pointers.size>0
  pointers.set(e.pointerId,point(e));begin()
 })
 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,point(e))
  const {frame:f,at}=origin,{x,y,span}=gesture()
  if(!drag&&Math.hypot(at.x-x,at.y-y)<5)return
  drag=true
  canvas.style.cursor='grabbing'
  transform(f,span/at.span,at.x,at.y,x,y)
 })
 const end=e=>{
  if(!pointers.delete(e.pointerId))return
  if(e.type!=='pointerup')drag=true
  if(pointers.size)begin()
  else{origin=null;canvas.style.cursor=''}
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end)
 canvas.addEventListener('click',e=>{if(!drag)select(e)})
 canvas.addEventListener('wheel',e=>{
  if(!frame())return
  e.preventDefault()
  const units=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1
  transform(frame(),Math.exp(clamp(-e.deltaY*units*.0027,-.55,.55)),...point(e))
 },{passive:false})
 el('mapMe').onclick=home
 el('mapAll').onclick=()=>{view={scale:0};draw()}
 el('mapMore').onclick=()=>transform(frame(),1.45)
 el('mapLess').onclick=()=>transform(frame(),1/1.45)
 el('atlas').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.matches('input,textarea,select'))return
  const action={'+':'mapMore','=':'mapMore','-':'mapLess','0':'mapMe'}[e.key]
  if(action){e.preventDefault();el(action).click()}
 })
 return {draw,home,locate}
}

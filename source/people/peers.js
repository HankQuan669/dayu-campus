import * as T from 'three'
import {stepY,floorY} from '../storey.js'
import {byCode} from '../rooms/catalog.js'
import {cellInfo,arrive} from '../rooms/doors.js'
import {figure} from './figure.js'
import {nameTag} from './nameTag.js'
import {shuffleLines} from './dialogue.js'
import {address} from '../roles/profile.js'
const TAU=Math.PI*2
const $=id=>document.getElementById(id)
const distance=(a,x,z)=>Math.hypot(a.x-x,a.z-z)
function clear(w,x,z,y,r=.25){
 const h=stepY(w,x,z,y,r)
 return h!=null&&Math.abs(h-y)<.22
}
function sees(w,x,z,y,u,v){
 const dist=Math.hypot(x-u,z-v)
 for(let i=.2;i<dist-.16;i+=.21)if(!clear(w,x+(u-x)*i/dist,z+(v-z)*i/dist,y,.063))return false
 return true
}
function around(w,x,z,y,angle,used,inside){
 for(let rad of [0,.44,.81,1.23,1.71,2.14,2.88,3.6,4.8,6.4,9])for(let i=0;i<(rad?20:1);i++){
  const a=angle+TAU*i/20,u=x+rad*Math.sin(a),v=z+rad*Math.cos(a)
  if(!inside(u,v)||used.some(o=>Math.abs(o.y-y)<2&&distance(o,u,v)<.88))continue
  const h=stepY(w,u,v,y,.325)
  if(h==null||Math.abs(h-y)>.32||stepY(w,u,v,h,.325)==null)continue
  return {x:u,z:v,y:h}
 }
}
function facing(w,pos,a,site,point){
 const {x,y,z}=pos
 for(let r of [2.71,2.27,3.22,1.85,1.51,1.27])for(let j of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8]){
  let angle=a+j*TAU/16,u=x+Math.sin(angle)*r,v=z+Math.cos(angle)*r
  const h=stepY(w,u,v,y,.255)
  if(h==null||Math.abs(y-h)>.22||!sees(w,u,v,h,x,z))continue
  return {x,z,tx:x,tz:z,vx:u,vz:v,fy:h,pitch:-Math.atan2(.59,r),id:point,rank:4}
 }
}
export function locatePeer(w,q,list=[]){
 const a=q.place,point=a.room?arrive(w,byCode(a.room)):w.data.points.find(p=>p.id===a.point)
 if(!point)return null
 let place,dir=0,where=address(a)
 const c=cellInfo(w,byCode(a.room)),angle=Math.atan2(point.vx-point.tx,point.vz-point.tz)
 if(c&&a.spot){
  let {b,f,r}=c,y=b.y(f)
  if(a.spot>=2&&r.open&&r.kind!=='P'){
   let front=a.spot===3
   dir=r.axis*(front?Math.PI/2:-Math.PI/2)
   const x=r.x+r.axis*(front?1.61-r.w/2:r.w/2-1.107)
   place=around(w,x,r.cz,y,dir,list,(u,v)=>u>r.l+.36&&u<r.r-.36&&v<b.front-.43&&v>b.N+.47)
  }
  if(!place){
   dir=r.x>b.x?-Math.PI/2:Math.PI/2
   place=around(w,r.x-1,b.hall-.12,y,dir,list,(u,v)=>u>c.l.left+.43&&u<c.l.right-.43&&v>b.front+.385&&v<b.F-.4)
   where=b.name+' '+a.room+' 门口'
  }
 }
 if(!place){
  const near=a.room&&c?w.data.points.find(p=>p.id===a.point):point
  const d=Math.hypot(near.vx-near.tx,near.vz-near.tz)||1
  let dx=(near.tx-near.vx)/d,dz=(near.tz-near.vz)/d
  let x=near.vx+dx*3.1+dz*.64,z=near.vz+dz*3.1-dx*.64
  dir=Math.atan2(-dx,-dz)
  const y=near.fy??floorY(w,near.vx,near.vz)
  place=around(w,x,z,y,dir,list,()=>true)||around(w,near.vx,near.vz,y,dir,list,()=>true)
 }
 if(!place)return null
 if(a.face)dir=[0,Math.PI,Math.PI/2,0,-Math.PI/2][a.face]
 let cam=facing(w,place,dir,w.data.id,a.point)
 if(!cam)return null
 cam.name=q.name+' · '+where
 return {...place,dir,cam,where,q}
}
export function simpleShadow(){
 const shadow=new T.Mesh(new T.CircleGeometry(.315,26),new T.MeshBasicMaterial({color:0x352c24,transparent:true,opacity:.21,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 shadow.rotation.x=-Math.PI/2;shadow.scale.y=.65
 return shadow
}
export function friends(w,scene,items,mark,light){
 let current=null,last=null,now=0,index=0,timer,draw
 const others=[],group=new T.Group();group.name='校园同学'
 scene.add(group)
 for(let q of items){
  if(q.place.site!==w.data.id)continue
  let pos=locatePeer(w,q,others)
  if(!pos)continue
  others.push(pos)
 }
 function hide(){clearTimeout(timer);current=null;$('chat').hidden=true}
 function autoTalk(){
  if(!current)return
  if(document.hidden||document.querySelector('dialog[open]')){timer=setTimeout(autoTalk,700);return}
  let next=draw()
  if(next===index)next=draw()
  index=next;current.since=performance.now()/1000
  show();mark()
 }
 hide()
 function show(){
  if(!current)return
  const {q}=current
  clearTimeout(timer)
  if(q.words.length>1)timer=setTimeout(autoTalk,Math.max(6900,q.words[index].length*290)+Math.random()*1600)
  $('chat').hidden=false;$('chatName').textContent=q.name
  $('chatWords').textContent=q.words[index]||'和你打了个招呼。'
  $('speak').textContent=q.words.length>1&&index===0?'再聊一句':'回应'
 }
 function talk(){
  if(!current)return false
  current.since=performance.now()/1000
  index=current.q.words.length?(index+1)%current.q.words.length:0
  show();mark()
  return true
 }
 function near(t,view,allow){
  if(!allow||!view.ground){if(current)hide();return}
  let best=null,min=4.22
  for(let p of others){
   let d=distance(p,view.x,view.z)
   if(d>min||d<.35||Math.abs(view.y-p.y-1.68)>1.1)continue
   const dot=((view.x-p.x)*Math.sin(view.yaw)+(view.z-p.z)*Math.cos(view.yaw))/d
   if(dot<.53||!sees(w,view.x,view.z,p.y,p.x,p.z))continue
   min=d;best=p
  }
  if(last&&(distance(last,view.x,view.z)>5.15||Math.abs(view.y-last.y-1.68)>1.1))last=null
  if(!best){if(current)hide();return}
  if(best!==current&&best!==last){
   current=best;index=0;draw=shuffleLines(best.q.words.length);current.since=t;show()
  }
 }
 function frame(view,t,allow,shown=true){
  group.visible=shown
  if(!shown){if(current)hide();last=null;return}
  now=t;near(t,view,allow)
  const visible=others.filter(p=>{
   p.d3=Math.hypot(view.x-p.x,view.y-p.y-1.25,view.z-p.z)
   if(p.model){p.model.root.visible=false;p.shadow.visible=false;p.tag.sprite.visible=false}
   return p.d3<62
  }).sort((a,b)=>a.d3-b.d3).slice(0,18)
  for(let p of visible){
   if(!p.model){
    const m=p.model=figure(p.q.look)
    m.root.position.set(p.x,p.y+.016,p.z)
    m.root.rotation.y=p.dir
    p.shadow=simpleShadow()
    p.shadow.position.set(p.x,p.y+.053,p.z)
    p.tag=nameTag(p.q.name)
    p.tag.sprite.position.set(p.x,p.y+2.048,p.z)
    group.add(m.root,p.shadow,p.tag.sprite)
   }
   const {q,model}=p
   light(model.root)
   const face=!q.place.face&&p.d3<6
   let dir=face?Math.atan2(view.x-p.x,view.z-p.z):p.dir
   const k=model.root.rotation.y
   model.root.rotation.y=face?dir:k+Math.atan2(Math.sin(dir-k),Math.cos(dir-k))*.22
   const greet=p===current&&q.greet>0&&now-(p.since||0)<3.51
   model.root.visible=p.d3>.36;p.shadow.visible=model.root.visible
   p.tag.update(view,p.d3,model.root.visible&&allow&&view.ground&&Math.abs((view.level??view.y-1.685)-p.y)<.9)
   model.pose(t,greet?q.greet-1:q.idle)
  }
  for(let p of others)if(p.model&&!visible.includes(p)&&p.d3>83)remove(p)
 }
 function remove(p){
  if(!p.model)return
  group.remove(p.model.root,p.shadow);p.model.dispose();p.shadow.geometry.dispose();p.shadow.material.dispose()
  p.tag.dispose();p.model=null;p.shadow=null;p.tag=null
 }
 function active(v){
  return v?.ground&&others.some(p=>distance(p,v.x,v.z)<16&&Math.abs(v.y-p.y)<7)
 }
 return {frame,active,talk,others,dismiss(){last=current;hide();mark()},get current(){return current},
  dispose(){hide();scene.remove(group);for(let o of others)remove(o)}}
}

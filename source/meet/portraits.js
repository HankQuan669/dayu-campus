import * as T from 'three'
import {figure} from '../people/figure.js'
import {unpack} from './wire.js'
import {simpleShadow} from '../people/peers.js'
const sitting=p=>p.mode===1||p.mode===2
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function badge(name,self){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 const font='600 40px system-ui, "Microsoft YaHei", sans-serif'
 g.font=font
 c.width=Math.max(110,Math.ceil(g.measureText(name).width)+48);c.height=72
 g.font=font
 g.fillStyle=self?'#075c4bec':'#152e2edb'
 g.beginPath();g.roundRect(1,1,c.width-2,70,35);g.fill()
 g.fillStyle='white';g.textAlign='center';g.textBaseline='middle'
 g.fillText(name,c.width/2,36)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false,fog:false}))
 sprite.userData.ratio=c.width/72
 sprite.name='同游昵称'
 return sprite
}
function clearPerson(item){
 item.figure?.root.removeFromParent();item.figure?.dispose()
 item.figure=null
 if(item.shadow){
  item.shadow.removeFromParent();item.shadow.geometry.dispose();item.shadow.material.dispose()
  item.shadow=null
 }
 if(item.label){
  item.label.removeFromParent()
  item.label.material.map.dispose();item.label.material.dispose()
  item.label=null
 }
}
// 站位连线和相机平行时两人会重叠。先试一圈机位，优先选择肩膀错开、背后有退路的一边。
function groupAngle(origin,group,center,floor,world){
 if(group.length===1)return origin
 let best=-Infinity,result=origin
 // 坐着的同学不能跟着机位转身，自动构图留在所选的正面或背面。
 const fixed=sitting(group[0])
 for(let i=fixed?-5:-12;i<=(fixed?5:11);i++){
  const angle=origin+i*Math.PI/12,sn=Math.sin(angle),cs=Math.cos(angle)
  const across=group.map(p=>(p.x-center.x)*cs-(p.z-center.z)*sn).sort((a,b)=>a-b)
  let gap=2,total=0,clear=0
  for(let j=1;j<across.length;j++){
   const d=across[j]-across[j-1]
   gap=Math.min(gap,d);total+=Math.min(.95,d)
  }
  for(let r=.6;r<5;r+=.49){
   if(world.solid(center.x+r*sn,center.z+r*cs,.12,floor+1.03))break
   clear++
  }
  const score=Math.min(gap,1.65)+total*.4+Math.min(clear,7)*.076-(clear<4?2:0)-Math.abs(i)*.017
  if(score>best){best=score;result=angle}
 }
 return result
}
export function portraits(dirty,local){
 const cache=new Map()
 let own=-1,stamp=0,activeUntil=0,photo=null,show='all'
 function clear(){
  for(const p of cache.values())clearPerson(p)
  cache.clear();stamp=activeUntil=0;own=-1;photo=null;dirty()
 }
 function update(people,id){
  if(id!==own){clear();own=id}
  let changed=false
  const now=performance.now()
  for(const [index,q] of people){
   let item=cache.get(index)
   const key=q[0]+'|'+q[1].join(','),state=q[2]?.join(',')
   if(item?.key===key&&item.state===state)continue
   const next=unpack(q)
   if(item?.key!==key){
    if(item)clearPerson(item)
    item={key,phase:0,weight:0}
    cache.set(index,item)
   }
   const last=item.to
   changed=true
   const changeSeat=last&&(sitting(last)||sitting(next))&&
    (last.mode!==next.mode||last.x!==next.x||last.z!==next.z||last.dir!==next.dir)
   const same=last&&!changeSeat&&next.site&&last.site===next.site&&distance(next,last)<3.2&&Math.abs(next.y-last.y)<1.48
   const speed=same?distance(next,last)/Math.max(.075,(now-item.time)/1000):0
   if(!same){item.cur={...next};item.weight=0}
   Object.assign(item,{to:next,state,time:now,speed})
   if(!next.site)clearPerson(item)
  }
  for(const [i,item] of cache)if(!people.has(i)){clearPerson(item);cache.delete(i);changed=true}
  if(changed){activeUntil=now+335;dirty()}
 }
 function camera(v,site,viewer){
  if(!photo||!v.ground)return v
  const self=photo.me()
  if(!self.site)return v
  const peer=cache.get(photo.peer)?.cur
  if(photo.mode==='peer'&&peer?.site===site){
   return {x:peer.x,y:peer.y+peer.h,z:peer.z,pitch:peer.pitch,yaw:peer.yaw,ground:true,
    fov:68,meetShot:true,hidePeer:photo.peer}
  }
  // 以自己和身边同学的站位取景。只移动相机，既不移动人物，也不改变同学看到的位置。
  const group=[self]
  for(const [i,{to:p}] of cache)if(i!==own&&p.site===site&&distance(self,p)<6&&Math.abs(p.y-self.y)<1.9)group.push(p)
  const center={x:0,z:0}
  for(const p of group){center.x+=p.x/group.length;center.z+=p.z/group.length}
  const facing=sitting(self)?self.dir:self.yaw+Math.PI
  const base=facing+(photo.mode==='behind'?Math.PI:0)
  if(photo.start==null||photo.size!==group.length){
   photo.start=groupAngle(base,group,center,self.y,viewer.w)
   photo.size=group.length
  }
  const direction=photo.start+photo.angle
  const sn=Math.sin(direction),cs=Math.cos(direction)
  const bound=Math.max(...group.map(p=>distance(p,center)))+.42
  const fov=52,ratio=photo.aspect||innerWidth/innerHeight
  const span=Math.max(1.54,bound*.97/ratio)
  const target=clamp((span/Math.tan(Math.PI*fov/360)+bound*.68)*photo.zoom,1.5,17)
  const y=self.y+(self.mode===1?.81:1.04)
  const height=clamp(target*.116,.28,.8)+photo.elevation
  let d=target
  for(let r=.35;r<target;r+=.19){
   // 长椅碰撞盒高一米。起点在椅面上方，沿靠背上沿检查，避开椅子后面的墙和树。
   const rayY=y+height*r/target-.12
   if(viewer.w.solid(center.x+r*sn,center.z+r*cs,.12,self.mode===2?Math.max(self.y+1.03,rayY):rayY)){
    d=Math.max(.4,r-.18);break
   }
  }
  return {x:center.x+d*sn,z:center.z+d*cs,y:y+height*d/target,pitch:-Math.atan2(height,target),
   yaw:direction,ground:true,fov,meetShot:true,faceLens:photo.mode==='front'}
 }
 function frame(viewer,v,t,steady){
  if(!cache.size)return
  const now=performance.now(),dt=clamp(t-stamp,0,.14),a=steady?1:1-Math.exp(-dt*17)
  stamp=t
  const scene=viewer.scene,site=viewer.w.data.id,pos=viewer.cam.position
  for(const [id,item] of cache){
   const self=id===own
   let target=item.to,p=item.cur
   if(self)target=p=local()
   if(item.shadow)item.shadow.visible=false
   if(v.printOnly||!target?.site||target.site!==site||viewer.inStory||viewer.pass?.visible){
    if(item.figure)item.figure.root.visible=false
    if(item.label)item.label.visible=false
    continue
   }
   if(p!==target){
    for(const k of ['x','y','z','pitch','h'])p[k]+=(target[k]-p[k])*a
    p.yaw+=delta(p.yaw,target.yaw)*a
    p.mode=target.mode;p.dir=target.dir
   }
   const dist=Math.hypot(p.x-pos.x,p.z-pos.z,p.y+p.h-pos.y)
   const visible=id!==v.hidePeer&&dist>.53&&dist<80&&(!self||v.meetShot||v.follow?.show)
   const model=visible&&(!self||v.meetShot)
   const seated=sitting(p)
   if(model&&!item.figure){
    item.figure=figure(p.look,true)
    item.figure.root.name='同游角色'
    item.shadow=simpleShadow()
    scene.add(item.figure.root,item.shadow)
   }
   if(item.figure)item.figure.root.visible=!!model
   if(model){
    const {root,sit,locomotion,head}=item.figure
    const floor=p.mode===0?viewer.shoeFloor(p.x,p.z,p.y):p.y
    if(p.mode<3){
     item.shadow.position.set(p.x,floor+.018,p.z)
     item.shadow.visible=true
    }
    if(seated){
     sit(p.x,floor,p.z,p.dir,p.mode===2,true)
     // 相机沿 -Z 看，转头只取视线相对于座位正前方的角度。
     head.rotation.set(-p.pitch*.55,clamp(delta(p.dir+Math.PI,p.yaw),-.8,.8),0)
    }else{
     // 只有手持正面合影时，站着的同学才转身面对镜头。
     const front=v.faceLens&&p.mode===0&&distance(p,photo.me())<6
     root.position.set(p.x,floor,p.z)
     root.rotation.y=front?v.yaw:p.yaw+Math.PI
     const speed=now-item.time<200?item.speed:0
     item.weight+=(clamp(speed/1.2,0,1)-item.weight)*a
     item.phase=(item.phase+dt*clamp(speed*3.66,0,14))%(Math.PI*2)
     locomotion(t,{phase:item.phase,weight:item.weight,run:clamp((speed-2.2)/2,0,1),turn:0,
      lean:0,flight:p.mode===4?.5:0,landing:0,bend:0,quiet:steady||viewer.reducedMotion})
     head.rotation.x-=front?Math.min(.15,-v.pitch*.9):p.pitch*.52
    }
    viewer.context.field.actor(root)
   }
   const names=photo?.names||show
   const named=visible&&dist<32&&(names==='all'||names===(self?'self':'others'))
   if(named&&!item.label){item.label=badge(p.name,self);scene.add(item.label)}
   if(item.label)item.label.visible=!!named
   if(named){
    const size=clamp(dist*Math.tan(v.fov*Math.PI/360)*.078,.135,.85)
    item.label.position.set(p.x,p.y+(seated?(p.mode===2?1.78:1.61):1.98)+size*.56,p.z)
    item.label.scale.set(size*item.label.userData.ratio,size,1)
   }
  }
 }
 return {clear,update,camera,frame,
  moving:now=>now<activeUntil,
  setPhoto(value){photo=value;dirty()},
  setNames(value){show=value;dirty()}}
}

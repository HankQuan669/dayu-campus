import {feline} from '../art/feline.js'
import {refuge} from './catShelter.js'
import {contact} from './sculpt.js'
import {nameTag} from './nameTag.js'
import {conversation} from './dialogue.js'

// 用连续滑动的声带频率和口腔共振模拟拉长的猫叫，不需要音频文件。
// 三声一轮，第一只试探、第二只回应、第一只再跟一声。声音和动作共用起止时间。
const replies=[0,.64,1.31]
const pulse=(age,duration)=>age>0&&age<duration?Math.sin(Math.PI*age/duration)**2:0
function calls(onReady){
 const control=document.getElementById('natureSound')
 let context=null,out=null,waiting=false
 function arm(on){
  if(waiting===on)return
  waiting=on
  for(const event of ['pointerup','keydown'])document[on?'addEventListener':'removeEventListener'](event,activate,true)
 }
 function activate(){
  if(navigator.userActivation?.hasBeenActive===false)return
  arm(false)
  if(!document.hidden&&!document.querySelector('dialog[open]'))onReady()
 }
 function stop(){
  arm(false)
  if(!context)return
  const c=context
  context=null;out=null
  c.close().catch(()=>{})
 }
 function change(){if(!control?.checked)stop()}
 function hidden(){if(document.hidden)stop()}
 control?.addEventListener('change',change)
 document.addEventListener('visibilitychange',hidden)
 return {play(distance,leader){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio||control?.checked===false||document.hidden)return
  if(navigator.userActivation?.hasBeenActive===false){arm(true);return}
  arm(false)
  try{
   if(!context){
    context=new Audio()
    out=context.createGain();out.connect(context.destination)
   }
   const ctx=context
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   out.gain.value=.048*Math.max(.16,1-distance/6)
   for(let j=0;j<3;j++){
    const t=ctx.currentTime+.022+replies[j],scale=((j%2===0)===leader?1.14:.88)*(j===2?.92:1)
    const src=ctx.createOscillator(),env=ctx.createGain()
    src.type='triangle'
    const pitch=src.frequency
    pitch.setValueAtTime(288*scale,t)
    for(const [p,d]of [[577,.085],[541,.15],[426,.234],[346,.376],[291,.478]])pitch.exponentialRampToValueAtTime(p*scale,t+d)
    for(const [i,hz]of [830,1640,2480].entries()){
     const f=ctx.createBiquadFilter(),k=ctx.createGain()
     f.type='bandpass';f.Q.value=2.25;f.frequency.setValueAtTime(hz,t)
     f.frequency.exponentialRampToValueAtTime(hz*(i===1?.64:.56),t+.356);k.gain.value=[1.37,.69,.38][i]
     src.connect(f);f.connect(k);k.connect(env)
    }
    env.gain.setValueAtTime(0,t)
    for(const [v,d]of [[1,.053],[.78,.164],[.86,.256],[.54,.377],[0,.48]])env.gain.linearRampToValueAtTime(v,t+d)
    env.connect(out);src.start(t);src.stop(t+.498);src.onended=()=>env.disconnect()
   }
  }catch{stop()}
 },stop,dispose(){
  stop();control?.removeEventListener('change',change);document.removeEventListener('visibilitychange',hidden)
 }}
}

function visible(w,cat,v){
 const p=cat.p
 if(p.r)return v.x>p.r.l&&v.x<p.r.r&&v.z>p.b.N&&v.z<p.b.front
 const dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz)
 for(let i=.23;i<d;i+=.18)if(w.solid(p.x+dx*i/d,p.z+dz*i/d,.03,p.y+.46))return false
 return true
}
export function cats(w,parent,floor){
 const old=w.data.id==='old'
 const shelter=refuge(w),{pack}=shelter
 const distance=(a,v)=>Math.abs((v.level??v.y-1.685)-(a.p.y||0))>.59?Infinity:(a.p.x-v.x)**2+(a.p.z-v.z)**2
 let since=-100,last=0,t=0,near=0,shouting=false,awake=false
 const sound=calls(()=>{
  if(!shouting||near>4.71)return
  line.leave();line.enter()
 })
 let first=false
 const line=conversation(old?'小白和胖菊':'两只猫',['老吴老吴老吴'],document.getElementById('npcLine'),()=>{
  first=!first
  since=t;sound.play(near,first)
 })
 function show(a){
  if(a.cat){
   a.tag?.dispose();a.tag=null
   a.cat.root.removeFromParent()
   const used=new Set()
   a.cat.root.traverse(o=>{
    if(o.geometry)o.geometry.dispose()
    if(o.material&&!used.has(o.material)){
     if(o.material.userData.free)o.material.map.dispose()
     o.material.dispose();used.add(o.material)
    }
   })
  }
  a.lastPose=a.state
  const cat=a.cat=feline(a.id,a.state)
  const root=cat.root
  root.scale.setScalar(a.id==='orange'?1.11:a.id==='tabby'?1.05:a.id==='grey'?.915:.98)
  root.name=a.name||'猫'
  contact(root,0,.004,0,.59,.75,.53)
  if(a.name){
   const tag=a.tag=nameTag(a.name)
   a.headroom=a.state==='curl'?.345:a.state==='loaf'?.39:.505
   root.add(tag.sprite)
  }
  parent.add(root)
 }
 function frame(v,time,allow,still,lighting){
  const dt=last?Math.max(0,time-last):0
  last=t=time
  near=Infinity;awake=false
  shelter.frame(v,lighting,dt,still,allow)
  for(const a of pack){
   const {p}=a
   if(!p.roof&&v.ground&&Math.abs(p.x-v.x)<21&&Math.abs(p.z-v.z)<21)p.y=floor(p.x,p.z,p.y)+.001
   const d=v.ground?distance(a,v):Infinity
   if(d>400||!allow){
    if(a.cat)a.cat.root.visible=false
    continue
   }
   const seen=d<26&&visible(w,a,v)
   if(d<144||a.path)awake=true
   const pair=a.pair&&shelter.paired
   if(pair&&seen)near=Math.min(near,Math.sqrt(d))
   if(a.lastPose!==a.state)show(a)
   const root=a.cat.root,phase=p.phase||0
   root.visible=true
   root.position.set(p.x,p.y,p.z)
   root.rotation.y=p.dir
   if(a.tag){
    const r=Math.sqrt(d)
    a.tag.sprite.position.y=a.headroom+Math.max(0,1.83-r)*.28
    a.tag.update(v,r,seen&&r>.34)
   }
   let gaze=0
   if(a.state==='walk'||a.state==='sit'){
    const delta=Math.atan2(v.x-p.x,v.z-p.z)-p.dir
    gaze=seen&&d<7?.58*Math.sin(delta):.46*Math.sin(t*.84+a.seed)*(1-(p.stride||0))
   }
   let hiss=0,flinch=0,reach=0
   if(pair&&!still){
    const elapsed=t-since,leads=(a.pose==='crouch')===first
    for(let i=0;i<replies.length;i++){
     const beat=elapsed-replies[i]
     if((i%2===0)===leads){
      hiss+=pulse(beat,.48)
      if(i<2)reach+=pulse(beat-.086,.46)
     }else flinch+=pulse(beat-.108,.5)
    }
    // 对望时偶尔看向旁人，抬爪时视线仍回到对方身上。
    if(seen&&d<6.25){
     const turn=Math.atan2(v.x-p.x,v.z-p.z)-p.dir
     gaze=.84*Math.sin(turn)*(pulse(elapsed-1.92,1.92)+pulse(elapsed-6.1,2.15))
    }
   }
   a.cat.frame(still?0:t+a.seed,phase,still?0:p.stride||0,still?0:gaze,hiss,flinch,reach)
  }
  if(near<(shouting?4.71:3.79)){line.enter();shouting=true}
  else if(shouting){line.leave();sound.stop();shouting=false;since=-100}
 }
 return {frame,pack,active:v=>v?.ground&&awake,dispose(){line.leave();sound.dispose()}}
}

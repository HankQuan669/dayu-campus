import {clamp,rng} from './data.js'

// 先是一声压碎的叶脉，再是鞋底碾过碎叶的细响。每一步从不同的短样本中取声。
export function dryStep(rate,seed){
 const random=rng(seed),wave=new Float32Array(Math.floor(rate*.21))
 for(let i=0;i<58;i++){
  const delay=i===0?0:random()**1.72*.154
  const start=Math.floor(rate*delay)
  const duration=rate*(i<4?.023+.026*random():.002+.009*random())
  const amplitude=(.14+.4*random())*(1-delay*4.8)
  let low=0,mid=0
  const colour=.26+.52*random()
  for(let j=0;j<duration;j++){
   mid+=colour*(2*random()-1-mid);low+=.11*(mid-low)
   wave[start+j]+=amplitude*(mid-low)*Math.min(1,j/(.0006*rate))*(1-j/duration)**2
  }
 }
 return wave
}

export function leafSteps(active){
 const control=document.getElementById('natureSound')
 let ctx,buffers,owner,stride=0,last=-1,next=0
 function stop(){
  owner=null;stride=0
  if(ctx){ctx.close().catch(()=>{});ctx=buffers=null}
 }
 function unlock(){
  if(control?.checked===false||document.hidden||!active())return
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  try{
   ctx??=new Audio()
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
  }catch{}
 }
 for(const event of ['pointerup','touchend','keydown'])document.addEventListener(event,unlock,{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 control?.addEventListener('change',()=>control.checked?unlock():stop())
 return (weather,foot,dx,dz,now)=>{
  const u=weather.uniforms
  if(!weather.litter||!u.autumn.value||foot.seat||foot.airborne||foot.jump||!control?.checked||document.hidden)return
  const d=Math.hypot(dx,dz)
  if(!d||d>1.2)return
  if(owner!==foot||now-last>420){stride=.4;owner=foot}
  last=now
  stride+=d
  if(stride<.72||now<next)return
  stride%=.72
  const density=weather.litter.sample(foot.x,foot.z,foot.level)
  if(density<.105)return
  if(!ctx&&navigator.userActivation?.hasBeenActive)unlock()
  if(ctx?.state!=='running')return
  buffers??=Array.from({length:5},(_,i)=>{
   const data=dryStep(ctx.sampleRate,3265+i),buffer=ctx.createBuffer(1,data.length,ctx.sampleRate)
   buffer.getChannelData(0).set(data)
   return buffer
  })
  const source=ctx.createBufferSource(),out=ctx.createGain()
  source.buffer=buffers[Math.floor(Math.random()*buffers.length)]
  source.playbackRate.value=.89+Math.random()*.22
  out.gain.value=(.095+.20*clamp(density*1.65,0,1))*(1-u.wet.value*.65)
  source.connect(out);out.connect(ctx.destination)
  source.start()
  next=now+145
 }
}

import {MathUtils} from 'three'
import {studio} from './studio.js'
import {shuffleLines} from '../dialogue.js'
import {zhouzhouNPC,syllables} from './index.js'

const {clamp,smoothstep,lerp}=MathUtils
const $=id=>document.getElementById(id)
const canvas=$('turn'),saying=$('saying'),{lines}=zhouzhouNPC
const draw=shuffleLines(lines.length),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const points=new Map()
let scene,zoom=0,angle=-.23,tilt=.068,needsFrame=true,goal=0,w=0,h=0,viewHeight=0
let now=0,paused=reduce,stamp,walk=false,wave=-10,nod=-10
let parts,active=0,partTime=0,wait=0
function pressed(button,on){
 if(button.getAttribute('aria-pressed')!==String(on))button.setAttribute('aria-pressed',String(on))
}
function pause(on){
 paused=on
 $('play').querySelector('span').textContent=on?'继续':'暂停'
 $('play').querySelector('path').setAttribute('d',on?'M7 5v14l11-7z':'M8 5v14m8-14v14')
 needsFrame=true
}
function begin(){
 const part=parts[active]
 part.className='read'
 partTime=0
 wait=Math.max(1.38,Array.from(part.textContent).length*.196)
 if(active===parts.length-1)wait+=2.68
}
function next(){
 const texts=lines[draw()]
 parts=texts.map(text=>{const el=document.createElement('span');el.textContent=text;return el})
 saying.replaceChildren(...parts)
 active=0
 begin()
 if(paused)parts.forEach(p=>p.className='read')
 needsFrame=true
}
function setZoom(v){
 goal=clamp(v,0,2)
 if(paused||reduce)zoom=goal
 for(const b of $('view').children)pressed(b,Math.abs(goal-Number(b.dataset.zoom))<.17)
 needsFrame=true
}
function reset(){
 angle=0;tilt=.068;needsFrame=true
}
function act(id){
 pause(false)
 wave=nod=-10
 walk=id==='walk'&&!walk
 pressed($('walk'),walk)
 if(id==='wave'){wave=now;setZoom(Math.min(goal,1))}
 if(id==='nod')nod=now
 if(walk)setZoom(0)
}
function size(){
 w=canvas.clientWidth;h=canvas.clientHeight
 viewHeight=Math.max(1,$('tools').offsetTop-canvas.offsetTop)
 if(w&&h)scene.size(w,h,Math.min(2,Math.max(1.3,devicePixelRatio),1640/Math.max(w,h)))
 needsFrame=true
}
function tick(stampNow){
 const dt=stamp?Math.min(.1,(stampNow-stamp)/1000):0
 stamp=stampNow
 if(!paused){
  now+=dt;partTime+=dt
  if(partTime>=wait){
   if(active+1<parts.length){active++;begin()}
   else next()
  }
 }
 if(scene&&(!paused||needsFrame)&&w&&h){
  needsFrame=false
  zoom=lerp(zoom,goal,1-Math.exp(-dt*11))
  if(Math.abs(zoom-goal)<.001)zoom=goal
  const t=now-wave,n=now-nod
  const greet=smoothstep(t,0,.61)*smoothstep(2.57-t,0,.66)
  const bow=smoothstep(n,0,.36)*smoothstep(1.04-n,0,.68)
  pressed($('wave'),t<2.57);pressed($('nod'),n<1.04)
  const talk=syllables(partTime,wait-(active===parts.length-1?2.9:.22))
  const accent=active===0&&partTime<.94?.28*Math.sin(partTime*Math.PI/.94)**2:0
  scene.actor.animate(now,{greet,nod:Math.max(bow,accent),step:walk,talk})
  const curve=(a,b,c)=>zoom<1?lerp(a,b,zoom):lerp(b,c,zoom-1)
  const subject=Math.max(curve(1.93,1.047,.585),curve(1.18,1.065,.46)*viewHeight/w)
  const height=subject*h/viewHeight
  const center=curve(.889,1.307,1.517)-(height-subject)/2
  scene.show(angle,height,center,tilt*curve(1,.56,.2))
 }
 requestAnimationFrame(tick)
}
function gap(){
 const [a,b]=points.values()
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
function bind(){
 let dragged=false
 const info=$('hint').querySelector('span')
 if(matchMedia('(pointer:coarse)').matches)info.textContent='拖动旋转 · 双指缩放'
 canvas.onpointerdown=e=>{
  if(e.button!==0||points.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  dragged=points.size>0
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 canvas.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  const p=points.get(e.pointerId)
  const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y
  if(!dragged&&dx*dx+dy*dy<16)return
  dragged=true
  if(points.size===2){
   const d=gap()
   points.set(e.pointerId,{x,y})
   setZoom(goal+1.6*Math.log(gap()/d))
  }else{
   angle+=dx*5.5/w
   tilt=clamp(tilt+dy/h,-.29,.33)
   points.set(e.pointerId,{x,y})
  }
  needsFrame=true
 }
 canvas.onpointerup=e=>{
  if(!points.delete(e.pointerId))return
  if(!dragged)next()
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId)
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey)return
  e.preventDefault()
  setZoom(goal-clamp(e.deltaY*(e.deltaMode?18:1)*.0026,-.34,.34))
 },{passive:false})
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')angle+=(e.key==='ArrowRight'?1:-1)*Math.PI/12
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')setZoom(Math.round(goal)+(e.key==='ArrowUp'?1:-1))
  else if(e.key==='Home')reset()
  else if(e.key==='Enter'||e.key===' ')next()
  else return
  e.preventDefault()
  needsFrame=true
 }
 for(const b of $('view').children)b.onclick=()=>setZoom(Number(b.dataset.zoom))
 $('front').onclick=reset
 for(const id of ['wave','nod','walk'])$(id).onclick=()=>act(id)
 new ResizeObserver(size).observe(canvas)
 size()
}

$('next').onclick=next
$('play').onclick=()=>pause(!paused)
document.addEventListener('visibilitychange',()=>{stamp=0})
pause(paused)
next()
if(canvas.getContext('webgl2',{antialias:true,alpha:true})){
 scene=studio(canvas)
 bind()
}else{
 canvas.hidden=$('hint').hidden=true
 document.querySelector('.viewTools').hidden=document.querySelector('.actions').hidden=true
 $('poster').src='__POSTER__'
 $('poster').hidden=false
}
requestAnimationFrame(tick)

import {clamp,mix,smooth} from './data.js'
import {bins,binLocal,binWorld,binYaw,throwDistance} from './binPlan.js'
import {powerAt,toss,advancePaper,lidBoxes,verdict,attempts} from './paperFlight.js'
import {locked,isTouch} from './controls.js'

const by=id=>document.getElementById(id)
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const spot=binWorld(0,throwDistance)
const feedback='爱护环境请勿抛物丢垃圾哟'
const arrows={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}

// 人站在桶前时按朝向选桶。直接点桶则使用点击射线，近距离切换相邻的盖板。
function nearest(foot,rayIndex=null){
 if(!foot||Math.abs(foot.level)>.08||foot.jump?.flying||foot.jump?.height>.05)return -1
 const p=binLocal(foot.x,foot.z)
 if(p.x< -6||p.x>2||p.z<.38||p.z>3.6)return -1
 let best=Infinity,index=-1
 bins.forEach((b,i)=>{
  const x=p.x-b.x,z=p.z-b.z
  if(z<b.d+.04||Math.hypot(Math.max(0,Math.abs(x)-b.w),z-b.d)>2.32)return
  if(rayIndex!==null){if(i===rayIndex)index=i;return}
  const turn=Math.abs(delta(foot.yaw-binYaw,Math.atan2(x,z-.15)))
  const cost=turn+.21*Math.abs(x)
  if(turn<1.05&&cost<best){best=cost;index=i}
 })
 return index
}
export function paperControls({scene,player,reset,dirty,toast,instant,rotate,startCarry}){
 const action=by('binAction'),hud=by('paperHUD'),hold=by('paperHold'),end=by('paperEnd')
 const tries=by('paperTries'),note=by('paperNote'),count=by('paperCount'),guide=by('paperGuide')
 const icons=Array.from({length:attempts},()=>tries.appendChild(document.createElement('i')))
 const text=(node,str)=>{if(node.textContent!==str)node.textContent=str}
 const hide=(el,v)=>{if(el.hidden!==v)el.hidden=v}
 const round=()=>scene()?.round
 let dragX=0,dragY=0
 function sync(r){
  const ready=r.phase==='ready',charging=!!r.charge,finished=r.phase==='end'
  const n=r.results.length,pct=Math.round((r.aim?.power||0)*100)
  hide(hold,!ready);hide(end,!finished)
  hide(by('paperExit'),finished)
  text(count,'投中 '+r.hits+'/'+attempts)
  icons.forEach((icon,i)=>{
   const cls=i<n?(r.results[i]?'hit':'miss'):i===n?'next':''
   if(cls!==icon.className)icon.className=cls
   text(icon,i<n?(r.results[i]?'✓':'×'):'')
  })
  if(finished){
   text(by('paperFinal'),'投中 '+r.hits+' / '+attempts)
   text(by('paperVerdict'),verdict(r.hits))
  }
  text(note,r.phase==='pause'?(r.results.at(-1)?'投中了！':'没投中'):ready&&n===0?'把手里的废纸团丢进小桶':'')
  const help=isTouch()?'滑动瞄准 · 按住蓄力，松手投出':locked()?'移动鼠标瞄准 · 长按 F 或鼠标左键，松开投出':'拖动或用方向键瞄准 · 长按 F，松开投出'
  text(guide,ready?(charging?'松手投出':help):'')
  text(hold.querySelector('strong'),charging?pct+'%':'蓄力')
  if(hold.getAttribute('aria-pressed')!==String(charging))hold.setAttribute('aria-pressed',String(charging))
  if(hold.style.getPropertyValue('--power')!==pct+'%')hold.style.setProperty('--power',pct+'%')
 }
 function exit(show=true){
  const s=scene()
  if(!s?.round)return
  s.lids.at(-1).raised=false
  s.round=null
  hud.hidden=true;document.body.classList.remove('throwing')
  reset();dirty()
  if(show)toast(feedback,3400)
 }
 function open(rayIndex=null){
  const s=scene(),f=player()
  if(!s||s.round)return false
  const i=nearest(f,rayIndex)
  if(i<0)return false
  const state=s.lids[i]
  state.raised=!state.raised
  if(!bins[i].small&&state.raised)startCarry(i)
  if(bins[i].small&&state.raised){
   reset()
   f.bob=0
   const r=s.round={phase:'open',time:0,owner:f,start:{...f},results:[],hits:0,charge:null,flight:null,aim:null}
   action.hidden=true;hud.hidden=false;document.body.classList.add('throwing')
   sync(r)
  }
  dirty()
  return true
 }
 function aim(r,now){
  const f=r.owner
  return {eye:f.y,yaw:f.yaw-binYaw,pitch:f.pitch,aspect:innerWidth/innerHeight,power:r.charge?powerAt(now-r.charge.start):0}
 }
 function press(id){
  const r=round()
  if(!r||r.phase!=='ready'||r.charge)return
  r.charge={id,start:performance.now()};dirty()
 }
 function release(id,cancel=false){
  const r=round()
  if(!r?.charge||id!==r.charge.id)return
  r.aim=aim(r,performance.now());r.charge=null
  if(!cancel){r.phase='flick';r.time=0}
  else r.aim.power=0
  sync(r);dirty()
 }
 function step(dt,now){
  const s=scene(),r=s?.round,f=player()
  if(s?.move(dt,instant()))dirty()
  if(!r){
   const i=s?nearest(f):-1
   hide(action,i<0)
   if(i>=0)text(action.querySelector('span'),(s.lids[i].raised?'合上':'打开')+(bins[i].small?'小桶':'大箱'))
   return
  }
  if(f!==r.owner){exit(false);return}
  r.time+=dt
  const phase=name=>{r.phase=name;r.time=0}
  if(r.phase==='open'){
   const start=r.start,p=binLocal(start.x,start.z)
   const face=binYaw+Math.atan2(p.x,p.z),look=-Math.atan2(start.y-.92,Math.hypot(p.x,p.z))
   const inspect=instant()?1:smooth(r.time/.35),back=instant()?+(r.time>=.76):smooth((r.time-.91)/.86)
   f.x=mix(start.x,spot.x,back);f.z=mix(start.z,spot.z,back)
   f.yaw=start.yaw+delta(start.yaw,face)*inspect+delta(face,binYaw-.078)*back
   f.pitch=mix(mix(start.pitch,look,inspect),-.107,back)
   if(back>=1)phase('ready')
  }
  if(r.phase==='ready')r.aim=aim(r,now)
  if(r.phase==='flick'&&r.time>=.105){
   r.flight=toss(r.aim)
   r.lids=lidBoxes(s.lids.map(l=>l.lid.rotation.x))
   phase('flight')
  }else if(r.phase==='flight'){
   advancePaper(r.flight,dt,s.objects,r.lids)
   if(r.flight.done){
    r.results.push(r.flight.hit)
    if(r.flight.hit)r.hits++
    phase('pause')
   }
  }else if(r.phase==='pause'&&r.time>=.83){
   r.flight=null
   r.aim=aim(r,now)
   phase(r.results.length===attempts?'end':'ready')
  }
  sync(r)
  if(r.phase!=='end'&&(r.phase!=='ready'||r.charge))dirty()
 }
 action.onclick=()=>open()
 by('paperExit').onclick=by('paperDone').onclick=()=>exit()
 hold.oncontextmenu=e=>e.preventDefault()
 hold.onpointerdown=e=>{
  if(e.button||round()?.charge)return
  e.preventDefault();hold.setPointerCapture(e.pointerId)
  dragX=e.clientX;dragY=e.clientY;press(e.pointerId)
 }
 hold.onpointermove=e=>{
  if(round()?.charge?.id!==e.pointerId)return
  rotate(e.clientX-dragX,e.clientY-dragY)
  dragX=e.clientX;dragY=e.clientY
 }
 hold.onpointerup=e=>release(e.pointerId)
 hold.onpointercancel=hold.onlostpointercapture=e=>release(e.pointerId,true)
 window.addEventListener('pointerup',e=>{if(e.button===0)release('mouse')})
 window.addEventListener('pointercancel',e=>{if(e.pointerType==='mouse')release('mouse',true)})
 return {
  step,exit,open,press,release,
  cancel(){const r=round();if(r?.charge)release(r.charge.id,true)},
  key(e){
   const r=round(),code=e.code
   if(!r)return !e.repeat&&code==='KeyE'&&open()
   if(code==='Tab'||/^F\d+$/.test(code))return false
   if(r.phase==='ready'&&Object.hasOwn(arrows,code)){
    const [dx,dy]=arrows[code]
    r.owner.yaw+=dx*.012
    r.owner.pitch=clamp(r.owner.pitch+dy*.012,-76*Math.PI/180,76*Math.PI/180)
    dirty()
   }else if(code==='Space'||code==='Enter'){
    if(e.target===hold){if(!e.repeat)press(code)}
    else if(e.target.closest?.('#paperHUD button'))return false
    else if(!e.repeat&&code==='Enter'&&r.phase==='end')exit()
   }else if(!e.repeat){
    if(code==='Escape'||code==='KeyE')exit()
    else if(code==='KeyF')press(code)
   }
   return true
  }
 }
}

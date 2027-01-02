import {distribute} from './coverSites.js'
import {displayFind,findNames} from './art/finds.js'

const el=id=>document.getElementById(id)
const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
// 各校区独立洗牌。切换校区不重抽，不保存到浏览器或学生档案。
export function coverSearch({world,player,reset,locked,capture,dirty,reduce}){
 const dialog=el('coverDialog'),slot=el('coverSlot'),lens=el('coverLens'),button=el('coverAction'),held=el('coverHeld')
 const deck={old:distribute(),new:distribute()}
 let current=null,handTimer=0
 function nearby(){
  const v=world(),p=player()
  if(!v||!p||p.jump?.flying||p.airborne)return
  return v.covers.find(l=>Math.hypot(p.x-l.x,p.z-l.z)<2.32&&Math.abs(p.level-l.y)<.5)
 }
 function clearHand(){
  clearTimeout(handTimer);held.hidden=true;document.body.classList.remove('showFind')
 }
 function putAway({show=true,resume=true}={}){
  const s=current
  if(!s)return
  current=null
  s.cover.lid.position.set(0,.012,0);s.cover.lid.rotation.set(0,0,0)
  if(dialog.open)dialog.close()
  el('scene').inert=false
  document.body.classList.remove('searching')
  if(show&&s.found){
   deck[s.site][s.cover.index]=null
   held.setAttribute('aria-label','左手拿着'+findNames[s.item])
   held.hidden=false;document.body.classList.add('showFind')
   handTimer=setTimeout(clearHand,5000)
  }
  dialog.removeAttribute('data-stage')
  reset();dirty()
  el('view').focus({preventScroll:true})
  // 必须在关闭按钮或按键事件内恢复跟随，Esc 和离开场景都保留自由鼠标。
  if(resume&&s.follow)capture()
 }
 function start(){
  const cover=nearby()
  if(!cover||current)return false
  const v=world(),p=player(),site=v.w.data.id,follow=locked()
  clearHand();reset()
  button.hidden=true
  document.body.classList.add('searching')
  el('scene').inert=true
  const d=Math.hypot(p.x-cover.x,p.z-cover.z)
  const yaw=d<.15?p.yaw:Math.atan2(p.x-cover.x,p.z-cover.z)
  current={cover,site,follow,item:deck[site][cover.index],start:performance.now(),found:false,yaw,d,
   x:p.x,z:p.z,y:p.y,oldYaw:p.yaw,pitch:p.pitch}
  return true
 }
 function examine(s,v,now){
  const {item}=s
  slot.hidden=!item;slot.disabled=true
  slot.removeAttribute('aria-label')
  el('coverTitle').textContent=item?'正在搜索物资':'空空如也'
  dialog.dataset.stage=item?'pending':'empty'
  if(item){
   lens.style.transform='translate(-50%,-50%)'
   el('findName').textContent=findNames[item]
  }
  dialog.showModal()
  if(item)displayFind(v.r,item,el('findIcon'),held)
  s.since=performance.now()
 }
 function frame(now){
  const s=current
  if(!s)return
  const v=world(),l=s.cover
  if(!dialog.open){
   const t=reduce()?1:(now-s.start)/940
   const tilt=smooth((t-.26)/.22)*(1-smooth((t-.59)/.29)),slide=smooth((t-.37)/.46)
   const ca=Math.cos(s.yaw),sa=Math.sin(s.yaw)
   l.lid.position.set((ca-.27*sa)*slide*.355,.012+.079*tilt+.028*slide,-(sa+.27*ca)*slide*.355)
   l.lid.rotation.set(-.134*tilt*ca,slide*.14,.134*tilt*sa)
   const f=smooth(t/.48),d=Math.max(1.04,Math.min(s.d,1.56))
   const turn=Math.atan2(Math.sin(s.yaw-s.oldYaw),Math.cos(s.yaw-s.oldYaw))
   v.frame({ground:true,x:s.x+(l.x+d*sa-s.x)*f,z:s.z+(l.z+d*ca-s.z)*f,y:s.y-.24*f,
    yaw:s.oldYaw+turn*f,pitch:s.pitch+(-Math.atan2(s.y-l.y-.24,d)-s.pitch)*f,fov:66-12*f},now/1000)
   if(t>=1)examine(s,v,now)
   return
  }
  if(!s.item||s.found)return
  const t=reduce()?1:(now-s.since)/2670
  if(t>=1){
   s.found=true;dialog.dataset.stage='found'
   el('coverTitle').textContent='搜索完成'
   slot.setAttribute('aria-label','拿起'+findNames[s.item]+'，返回校园')
   slot.disabled=false
   return
  }
  // 在屏幕坐标中 y 向下。只移动圆心，镜柄不跟着旋转。
  const theta=6*Math.PI*Math.max(0,t-.12)/.88,r=54*smooth(t/.12)
  lens.style.transform='translate('+(-50+r*Math.cos(theta))+'%,'+(-50-r*Math.sin(theta))+'%)'
 }
 el('coverClose').addEventListener('click',()=>putAway())
 slot.addEventListener('click',()=>{if(current?.found)putAway()})
 dialog.addEventListener('cancel',e=>{e.preventDefault();putAway({resume:false})})
 button.addEventListener('click',start)
 return {
  start,frame,active:()=>!!current,
  sync(){button.hidden=!nearby()||!!current},
  exit(){putAway({show:false,resume:false});clearHand();button.hidden=true},
  key(e){
   if(!current)return false
   if(e.code==='Tab')return true
   e.preventDefault()
   if(!e.repeat&&(e.code==='Escape'||(dialog.open&&['Enter','KeyE','Space'].includes(e.code))))putAway({resume:e.code!=='Escape'})
   return true
  }
 }
}

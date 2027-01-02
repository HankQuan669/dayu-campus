// 图片可优先交给系统长按菜单。只有系统没有接手这次长按时，才在松手后执行页面操作。
export function holdPhoto(el,action,native=false){
 let press,blockUntil=0
 const reset=()=>{
  clearTimeout(press?.timer)
  press?.tip?.remove()
  press=null
  document.removeEventListener('touchstart',extra,true)
 }
 function extra(e){if(e.touches.length!==1)reset()}
 function open(){
  if(!press)return
  const {run}=press
  reset()
  if(!el.isConnected||!el.getClientRects().length||document.hidden)return
  blockUntil=performance.now()+1100
  run()
 }
 el.addEventListener('touchstart',e=>{
  reset()
  blockUntil=0
  if(e.touches.length!==1)return
  const run=action(e.target)
  if(!run)return
  const t=e.touches[0]
  press={run,x:t.clientX,y:t.clientY,start:e.timeStamp}
  // 第二个手指可能落在列表外，不能把缩放手势当作保存。
  document.addEventListener('touchstart',extra,{capture:true,passive:true})
  // 松手后再打开，避免浏览器把本次触摸补成对上层保存窗口的一次点击。
  if(!native)press.timer=setTimeout(()=>{
   if(!press||!el.isConnected)return
   const tip=press.tip=document.createElement('span')
   tip.textContent='松手保存原图'
   tip.style.cssText='position:fixed;left:50%;top:16%;transform:translateX(-50%);padding:9px 18px;border-radius:24px;background:#092a27e8;color:white;pointer-events:none;z-index:2147483647;font:15px/1.5 system-ui,sans-serif'
   const parent=el.closest('dialog')||document.body
   parent.append(tip)
  },480)
 },{passive:true})
 el.addEventListener('touchmove',e=>{
  if(!press)return
  const t=e.touches[0]
  if(e.touches.length!==1||Math.hypot(t.clientX-press.x,t.clientY-press.y)>9)reset()
 },{passive:true})
 el.addEventListener('touchcancel',reset,{passive:true})
 el.addEventListener('touchend',e=>{
  if(press&&!e.touches.length&&e.timeStamp-press.start>=480){
   if(!native&&e.cancelable)e.preventDefault()
   open()
  }
  reset()
 },{passive:false})
 el.addEventListener('contextmenu',e=>{
  if(native){reset();return}
  if(press||performance.now()<blockUntil)e.preventDefault()
 })
 // 漫游还会把短触摸补成一次 click。长按松手后不再开图库或切换选中项。
 el.addEventListener('click',e=>{
  if(performance.now()<blockUntil||press&&e.timeStamp-press.start>=480){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 el.style.webkitTouchCallout=native?'default':'none'
}

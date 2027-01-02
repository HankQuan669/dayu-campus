// 背胶沿斜线脱开。手撕到底松开或点投递自动撕到底才会寄出。失焦、中断或手撕中途松开都会回贴。
export function peel(pad,corner,meter,{verify,send,button}){
 const front=pad.querySelector('.slipFront'),back=pad.querySelector('.slipBack'),shade=pad.querySelector('.slipShade')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let drag=null,frame=0,depth=0
 function paint(p){
  depth=Math.min(1,Math.max(0,p))
  const left=110-111*depth,right=100-111*depth,rise=Math.min(25,depth*55)
  front.style.clipPath='polygon(0 0,100% 0,100% '+right+'%,0 '+left+'%)'
  const visible=depth>0&&depth<1
  back.style.opacity=shade.style.opacity=visible?'1':'0'
  back.style.clipPath='polygon(0 '+left+'%,100% '+right+'%,100% '+(right+rise)+'%,0 '+(left+rise*.6)+'%)'
  back.style.backgroundPosition='0 '+right+'cqi'
  shade.style.transform='translateY('+right+'cqi) skewY(-5.71deg)'
  meter.style.transform='scaleX('+depth+')'
  corner.style.opacity=depth?'0':'1'
  pad.dataset.peel=depth===1?'free':depth?'lifting':'flat'
 }
 function reset(){
  cancelAnimationFrame(frame)
  const prev=drag;drag=null
  if(prev&&prev.id!=null&&corner.hasPointerCapture(prev.id))corner.releasePointerCapture(prev.id)
  if(prev)pad.classList.remove('peeling')
  if(prev?.auto){
   button.disabled=false
   button.textContent='投递'
  }
 }
 function cancel(){
  reset()
  if(!depth||reduced.matches||document.hidden){paint(0);return}
  const from=depth,at=performance.now(),duration=160+190*from
  function stick(t){
   const x=Math.min(1,Math.max(0,(t-at)/duration))
   paint(from*(1-x*x))
   if(x<1)frame=requestAnimationFrame(stick)
  }
  frame=requestAnimationFrame(stick)
 }
 function begin(data){
  if(drag||!verify())return false
  reset();paint(0)
  drag=data
  pad.classList.add('peeling')
  return true
 }
 function finish(){
  const done=depth>=1&&verify()
  if(!done){cancel();return}
  reset()
  send()
  if(depth===1)cancel()
 }
 corner.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  e.preventDefault()
  const h=pad.getBoundingClientRect().height
  if(!begin({id:e.pointerId,start:e.clientY,range:Math.max(64,Math.min(h*.82,e.clientY-12))}))return
  try{corner.setPointerCapture(e.pointerId)}catch{cancel()}
 }
 function move(e){
  if(!drag||e.pointerId!==drag.id)return
  paint((drag.start-e.clientY)/drag.range)
 }
 corner.onpointermove=move
 corner.onpointerup=e=>{if(drag&&e.pointerId===drag.id){move(e);finish()}}
 corner.onlostpointercapture=corner.onpointercancel=e=>{if(drag&&e.pointerId===drag.id)cancel()}
 corner.oncontextmenu=e=>e.preventDefault()
 corner.onkeydown=e=>{
  if(![' ','Enter'].includes(e.key))return
  e.preventDefault()
  if(e.repeat||!begin({key:e.key}))return
  const at=performance.now()
  const tick=t=>{
   if(!drag?.key)return
   paint((t-at)/1250)
   if(depth<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 corner.onkeyup=e=>{if(drag?.key===e.key){e.preventDefault();finish()}}
 corner.onblur=()=>{if(drag?.key)cancel()}
 // 保留原生键盘关闭操作。关闭窗口或切走时绝不投递。
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!drag)return
  e.preventDefault();e.stopPropagation();cancel()
 },true)
 paint(0)
 function auto(){
  if(!begin({auto:true}))return
  button.disabled=true
  button.textContent='正在撕下…'
  const rect=pad.getBoundingClientRect()
  if(rect.top<0||rect.bottom>innerHeight)pad.scrollIntoView({block:'center',behavior:'instant'})
  const at=performance.now(),duration=reduced.matches?140:760
  function tick(t){
   if(!drag?.auto)return
   if(document.hidden||!pad.isConnected||!pad.getClientRects().length){cancel();return}
   const p=Math.min(1,Math.max(0,(t-at)/duration))
   if(!reduced.matches||p===1)paint(p*p*(3-2*p))
   if(p<1)frame=requestAnimationFrame(tick)
   else finish()
  }
  frame=requestAnimationFrame(tick)
 }
 button.onclick=auto
 return {cancel}
}

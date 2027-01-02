const $=id=>document.getElementById(id)
const media=matchMedia('(pointer: coarse)')
let autoTouch=media.matches||!!(navigator.maxTouchPoints&&!matchMedia('(hover:hover) and (pointer:fine)').matches)
const defaultMoveSpeed=1
let moveSpeed=defaultMoveSpeed,scheme='auto',sensitivity=100,dragOnly=false,failed=false,unlocked=-2000
export const isTouch=()=>scheme==='touch'||(scheme==='auto'&&autoTouch)
export const locked=()=>document.pointerLockElement===$('view')
export const recentlyUnlocked=()=>performance.now()-unlocked<250
export const mouseFollows=()=>!still()&&!isTouch()&&!dragOnly&&!!$('view').requestPointerLock
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let viewMode='stable'
export const steady=()=>viewMode!=='classic'||reduce
export const still=()=>viewMode==='still'
export const manualSpeed=()=>still()?1:moveSpeed
export const speedFactor=()=>sensitivity/100*(steady()?.58:1)
export function releaseMouse(){if(locked())document.exitPointerLock?.()}
export function controls({refresh,walking,beginWalk,canLock,rotate,reset,toast,help,onMotion,bounceMap}){
 const canvas=$('view'),body=document.body
 const host=document.querySelector('meta[name="dayu-host"]')?.content==='launcher'&&parent!==window
 let override='',storedView='stable',storedDrag=false
 function clearVisit(){
  override=''
  if(host)return
  try{
   const u=new URL(location.href)
   u.searchParams.delete('still');u.searchParams.delete('walk')
   if(u.hash==='#still')u.hash=''
   history.replaceState(history.state,'',u)
  }catch{}
 }
 const save=(changeView=false)=>{
  const data={scheme,sensitivity,moveSpeed,dragOnly,viewMode}
  if(!$('natureSound').checked)data.ambient=false
  if(['classic','full'].includes($('pocketScheme').value))data.pocket=$('pocketScheme').value
  for(const key of ['graphicsQuality','sceneMotion'])if($(key).value!=='auto')data[key]=$(key).value
  data.pocketMotion=$('pocketMotion').value==='auto'?'auto':$('pocketMotion').value==='on'
  if(changeView)clearVisit()
  else if(override){
   data.viewMode=storedView
   if(override==='walk')data.dragOnly=storedDrag
  }
  if(host)parent.postMessage({type:'dy:controls',data,changeView},'*')
  else try{localStorage.setItem('dayu.control.v1',JSON.stringify(data))}catch{}
 }
 try{
  let x=JSON.parse(host?decodeURIComponent(document.querySelector('meta[name="dayu-controls"]')?.content||'null'):localStorage.getItem('dayu.control.v1'))
  if(['touch','mouse','auto'].includes(x?.scheme))scheme=x.scheme
  if(x?.sensitivity>=35&&x?.sensitivity<=180)sensitivity=Number(x.sensitivity)
  if(x?.moveSpeed>=.5&&x.moveSpeed<=2.5)moveSpeed=Math.round(x.moveSpeed*10)/10
  dragOnly=x?.dragOnly===true
  $('natureSound').checked=x?.ambient!==false
  for(const key of ['graphicsQuality','sceneMotion']){
   const control=$(key)
   control.value=Array.from(control.options).some(o=>o.value===x?.[key])?x[key]:'auto'
  }
  $('pocketScheme').value=['full','classic'].includes(x?.pocket)?x.pocket:'quick'
  $('pocketMotion').value=x?.pocketMotion===false?'off':x?.pocketMotion==='auto'?'auto':'on'
  if(['stable','classic','still'].includes(x?.viewMode))viewMode=x.viewMode
 }catch{}
 storedView=viewMode;storedDrag=dragOnly
 const query=new URLSearchParams(location.search)
 override=host?document.querySelector('meta[name="dayu-visit"]')?.content:
  query.get('walk')==='1'?'walk':query.get('still')==='1'||location.hash==='#still'?'still':''
 if(override==='still')viewMode='still'
 if(override==='walk'){viewMode='stable';dragOnly=false;scheme='auto'}
 function update(change=false){
  let touch=isTouch()
  body.classList.toggle('onTouch',touch)
  body.classList.toggle('mouseLocked',locked())
  $('aim').hidden=!locked()
  $('motion').value=viewMode
  body.classList.toggle('steady',steady())
  body.classList.toggle('still',still())
  $('motionNote').textContent=still()?'点地点直接到达。按方向键、WASD 或推一次摇杆走一步。拖动松手换方向，按 Z 或 X 转 30°。':steady()?'镜头不随脚步起伏。步速和转向可分开调节。':'保留脚步起伏。步速和转向可分开调节。'
  $('stick').setAttribute('aria-label',still()?'推一次摇杆走一步':'摇杆圈内步行，圈外疾跑，松手停止')
  $('stickGuide').textContent=still()?'往想去的方向推一次走一步，松手再推可继续。':'圈内轻推慢走，推出白圈疾跑，收回圈内恢复步行。松手停下。'
  $('inputName').textContent=(scheme==='auto'?'自动识别 · ':'当前 · ')+(touch?'触屏':'键盘和鼠标')
  $('inputScheme').value=scheme;$('speedLook').value=sensitivity
  $('speedMove').value=moveSpeed
  $('moveRead').textContent=moveSpeed.toFixed(1)+'×'
  $('speedMove').setAttribute('aria-valuetext',moveSpeed.toFixed(1)+' 倍')
  $('speedRead').textContent=sensitivity+'%'
  $('turnStyle').value=dragOnly?'drag':'free'
  $('mouseSettings').hidden=touch
  $('turnStyle').closest('label').hidden=still()
  $('speedWrap').hidden=still()
  $('touchGuide').hidden=!touch;$('mouseGuide').hidden=touch
  $('startMouse').hidden=touch||!canvas.requestPointerLock
  $('startMouse').textContent=failed?'重试鼠标跟随':still()||dragOnly||!walking()?'自由步行，跟随鼠标':'开始鼠标跟随'
  $('keyGrid').hidden=touch;walkButton()
  if(change)refresh()
 }
 function failedLock(){
  failed=true;update(true)
  toast('浏览器未启用鼠标跟随，暂用按住拖动。按 Q 可重试。',4400)
 }
 function capture(){
  if(!canLock()||locked()||!mouseFollows())return false
  failed=false
  try{
   canvas.focus({preventScroll:true})
   const q=canvas.requestPointerLock()
   q?.catch?.(()=>{if(!failed&&!locked())failedLock()})
   return true
  }catch{failedLock();return true}
 }
 function mode(value){
  if(autoTouch===value||scheme!=='auto')return
  autoTouch=value
  if(value)releaseMouse()
  update(true)
 }
 media.addEventListener?.('change',e=>mode(e.matches))
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen')mode(true)
  else if(e.pointerType==='mouse'&&!e.sourceCapabilities?.firesTouchEvents)mode(false)
 },true)
 window.addEventListener('keydown',e=>{
  if(/^(Key[AWDSZX]|Arrow)/.test(e.code)&&!e.isComposing&&!e.target.isContentEditable&&!e.target.matches('input,textarea,select'))mode(false)
 },true)
 document.addEventListener('pointerlockchange',()=>{
  if(locked())failed=false
  if(locked()&&!canLock()){releaseMouse();return}
  if(!locked()){unlocked=performance.now();reset()}
  update(true)
 })
 document.addEventListener('pointerlockerror',()=>{if(!failed&&!locked())failedLock()})
 document.addEventListener('mousemove',e=>{
  if(!locked()||!canLock())return
  const x=e.movementX||0,y=e.movementY||0
  if(Math.abs(x)>innerWidth*.82||Math.abs(y)>innerHeight*.9)return
  if(x||y)rotate(x,y)
 })
 window.addEventListener('blur',releaseMouse)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseMouse()})
 function freeWalk(){
  if(locked())return
  if($('about').open)$('about').close()
  if(!beginWalk())return
  if(still())viewMode='stable'
  dragOnly=false;failed=false
  reset();onMotion();save(true);update(true)
  if(!isTouch()){
   if(!capture())toast('此窗口不支持鼠标锁定。可按住画面转向，或在独立浏览器窗口打开。',4200)
  }
 }
 function walkButton(){
  const touch=isTouch(),el=$('freeWalk')
  el.hidden=locked()||!(still()||(!touch&&(dragOnly||failed)&&canvas.requestPointerLock))
  el.textContent=(still()?'定点看景　·　':'')+(touch?'切换到自由步行':failed?'重试鼠标跟随　Q':canvas.requestPointerLock?'自由步行，跟随鼠标　Q':'切换到自由步行　Q')
  $('takeOver').title=touch?'从这里自由走':'从这里自由走，跟随鼠标  Q'
 }
 $('motion').onchange=e=>{
  viewMode=e.target.value
  reset();releaseMouse();onMotion();save(true);update(true)
 }
 $('restMap').onclick=()=>{ $('about').close();requestAnimationFrame(()=>bounceMap()) }
 $('inputScheme').onchange=e=>{scheme=e.target.value;reset();releaseMouse();failed=false;save();update(true)}
 $('turnStyle').onchange=e=>{dragOnly=e.target.value==='drag';failed=false;save(true);update(true)}
 $('natureSound').onchange=()=>save()
 $('graphicsQuality').onchange=$('sceneMotion').onchange=$('pocketScheme').onchange=$('pocketMotion').onchange=()=>save()
 $('speedMove').oninput=e=>{moveSpeed=e.target.valueAsNumber;save();update()}
 $('speedLook').oninput=e=>{sensitivity=Number(e.target.value);save();update()}
 $('resetLook').onclick=()=>{moveSpeed=defaultMoveSpeed;sensitivity=100;failed=false;dragOnly=false;scheme='auto';save();update(true)}
 $('startMouse').onclick=$('freeWalk').onclick=$('takeOver').onclick=freeWalk
 $('holdingHelp').onclick=help;$('overlayHelp').onclick=help
 update()
 return {capture,update,freeWalk,walkButton}
}

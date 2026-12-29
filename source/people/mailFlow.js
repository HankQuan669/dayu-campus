const NS='http://www.w3.org/2000/svg'
const num='零一二三四五六七八九'
export const yearOf=v=>v.normalize('NFKC').replace(/\s+/g,'').replace(/[级年]$/,'')
export const allowedYear=v=>/^\d{4}$/.test(v)&&+v>=1923&&+v<=new Date().getFullYear()+2
function cn(n){
 if(n<10)return num[n]
 if(n<100)return (n<20?'':num[Math.floor(n/10)])+'十'+(n%10?num[n%10]:'')
 return num[Math.floor(n/100)]+'百'+(n%100===0?'':n%100<10?'零'+num[n%10]:n%100<20?'一'+cn(n%100):cn(n%100))
}
const ordinal=n=>n+([11,12,13].includes(n%100)?'TH':({1:'ST',2:'ND',3:'RD'}[n%10]||'TH'))
export function noticeCopy(year,name){
 const age=Number(year)-1923,grade=Array.from(year,d=>num[d]).join('')
 const ageText=age?'建校'+age+'周年':'建校元年'
 const english=age===100?'CENTENARY OF THE FOUNDING OF DYHS':age?'THE '+ordinal(age)+' ANNIVERSARY OF DYHS':'FOUNDED IN 1923'
 const anniversary=age===100?'百年':age?cn(age)+'载':'初创'
 const lines=[
  name+'同学','美好如斯，﹁余﹂你相遇','祝贺你·成为余中'+grade+'级新生',
  '樟雅书香蕴初心·'+anniversary+'芳华砺征程','愿你惜时如金·格物求真',
  '怀诚朴之志·守知行正道','盛如苔花·凝青春之蕊·绽放异彩·兴耀南赣',
  '耀作魁星·燃创新之光·照亮未来·温暖家国',grade+'年八月'
 ]
 return {ageText,english,lines}
}
function printNotice($,year,name){
 const {ageText,english,lines}=noticeCopy(year,name)
 $('coverYear').textContent=year
 $('coverAge').textContent=ageText
 $('coverEnglish').textContent=english
 const root=$('mailLines')
 root.replaceChildren()
 const make=(tag,attrs)=>{
  const node=document.createElementNS(NS,tag)
  for(const k in attrs)node.setAttribute(k,attrs[k])
  root.append(node);return node
 }
 // 按竖排顺序逐字定位，标点与花钿单独排，窄屏和不支持竖排字体的浏览器也读同一版。
 lines.forEach((words,i)=>{
  const x=[396,360,324,255,219,183,147,111,79][i],row=Array.from(words),date=i===8
  const advance=date?17.6:Math.min(24.2,480/row.length)
  row.forEach((s,j)=>{
   const y=(date?650:139)+j*advance
   if(s==='·'){make('use',{href:'#mailLotus',transform:'translate('+x+' '+(y-1)+') scale(.78)',opacity:'.74'});return}
   const node=make('text',{x:s==='，'?x+7:x,y:s==='，'?y-8:y})
   if(!i&&j<row.length-2){node.setAttribute('font-weight','800');node.setAttribute('fill','#125a63')}
   if(date){node.setAttribute('font-size','16');node.setAttribute('fill','#4dacae')}
   node.textContent=s
  })
 })
 $('noticeText').textContent='江西省大余中学，'+year+' 年录取通知书。'+ageText+'。'+lines.join('。').replaceAll('·','，')
}

// 鼠标、手指和笔使用同一套局部坐标。纸面中心固定，只有朝向和反光随拖动变化。
function tiltPaper($,paper){
 const frame=$('paperTilt'),rest=$('letterRest')
 let grip,task=0
 paper.onpointerdown=e=>{
  if(grip||!e.isPrimary||e.button!==0)return
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,w:rest.clientWidth,h:rest.clientHeight}
  paper.setPointerCapture(e.pointerId)
 }
 paper.onpointermove=e=>{
  const v=grip
  if(!v||e.pointerId!==v.id)return
  const dx=e.clientX-v.x,dy=e.clientY-v.y
  if(!v.moved&&Math.hypot(dx,dy)<2)return
  v.moved=true
  v.dx=dx;v.dy=dy
  if(!task)task=requestAnimationFrame(paint)
 }
 function paint(){
  task=0
  const v=grip
  if(!v)return
  const {dx,dy}=v
  const x=25*Math.tanh(dx*3.15/v.w),y=-19*Math.tanh(dy*4.5/v.h)
  frame.classList.add('tilting')
  frame.style.transform='rotateX('+y+'deg) rotateY('+x+'deg)'
  frame.style.setProperty('--glint',(-28+x)+'%')
  frame.style.setProperty('--sheen',Math.min(.135,Math.hypot(x,y)*.006).toFixed(3))
 }
 function settle(e){
  if(e&&grip?.id!==e.pointerId)return
  cancelAnimationFrame(task);task=0;grip=null
  frame.classList.remove('tilting')
  frame.style.removeProperty('transform')
  frame.style.removeProperty('--sheen')
 }
 paper.onpointerup=paper.onlostpointercapture=paper.onpointercancel=settle
 paper.ondragstart=e=>e.preventDefault()
 return {settle}
}
export function mailFlow({dlg,field,clean,editing,startStudio,proceed,cancel,mode}){
 const root=dlg.getRootNode(),$=id=>root.getElementById(id)
 let opening=false,turned=false,timer,settled
 const landing=$('postLanding'),notice=$('noticeBox'),paper=$('noticePaper'),year=$('mailYearInput'),name=$('mailName')
 const desk=$('arrival'),move=$('packet').querySelector('.packetMove'),tilt=tiltPaper($,paper),turn=$('turnMail')
 $('closeMail').hidden=!editing
 $('closeMail').onclick=cancel
 if(mode==='memory')$('registerMail').querySelector('.mailPrivate').textContent='浏览器未允许存档，信息仅本次有效'
 function address(){
  const y=yearOf(year.value)
  $('mailFaceYear').textContent=(allowedYear(y)?y+'年':'')+'新生录取通知书'
  $('postError').textContent=''
  year.removeAttribute('aria-invalid');name.removeAttribute('aria-invalid')
 }
 year.oninput=name.oninput=address
 year.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();name.focus()}
 }
 function openPage(reading){
  dlg.classList.add('mailOpen')
  dlg.dataset.page=reading?'notice':'mail'
  dlg.setAttribute('aria-labelledby',reading?'noticeText':'postHeading')
  $('idDesk').hidden=true;desk.hidden=false
  notice.hidden=!reading;landing.hidden=reading
  if(!dlg.open)dlg.showModal?.()
  dlg.scrollTop=0;desk.scrollTop=0
  dlg.focus({preventScroll:true})
 }
 function present(){
  opening=false
  $('signMail').disabled=name.readOnly=year.readOnly=false
  year.value=field.entry.value;name.value=field.nickname.value
  address();openPage(false)
 }
 function flip(back){
  tilt.settle();turned=back;paper.classList.toggle('turned',back)
  $('makePortrait').hidden=!back;$('noticeHint').hidden=back
  const label=back?'翻回录取通知书封面':'翻到录取通知书背面'
  turn.setAttribute('aria-label',label)
  turn.setAttribute('aria-pressed',String(back))
  paper.setAttribute('aria-label',back?'录取通知书内页':'录取通知书封面')
  turn.title=label
  paper.setAttribute('aria-describedby',back?'noticeText':'noticeHint')
 }
 function align(){
  const packet=$('packet'),sheet=$('letterRest')
  const box=packet.getBoundingClientRect(),target=sheet.getBoundingClientRect()
  const center=(a,k,dim)=>a[k]+a[dim]*.5
  const cx=center(target,'x','width'),cy=center(target,'y','height')
  const put=(key,val)=>move.style.setProperty(key,val.toFixed(3)+'px')
  put('--mx',cx-center(box,'x','width'));put('--my',cy-center(box,'y','height'))
  put('--out',desk.clientHeight-cy+target.height*.62+60)
  move.style.setProperty('--fit',String(target.height*1.114/box.width))
 }
 function stop(){
  opening=false;clearTimeout(timer);move.onanimationend=null
  settled?.();settled=null
  window.removeEventListener('resize',align)
  desk.classList.remove('opening')
  for(const section of [notice,landing])section.removeAttribute('inert')
 }
 function arrived(){
  if(!opening)return
  stop();openPage(true)
 }
 function read(back=false,restoring=false){
  const y=yearOf(field.entry.value),n=clean(field.nickname.value,8)
  if(!allowedYear(y)||!n){present();return}
  printNotice($,y,n);flip(back)
  if(restoring||back||matchMedia('(prefers-reduced-motion: reduce)').matches){
   stop();openPage(true);return
  }
  // 先排版通知书，再把外袋的末帧对到纸面。
  notice.hidden=false;desk.scrollTop=0;dlg.scrollTop=0
  for(const section of [notice,landing])section.setAttribute('inert','')
  desk.classList.add('opening')
  align()
  window.addEventListener('resize',align)
  move.onanimationend=e=>{if(e.animationName==='movePocket')arrived()}
  timer=setTimeout(arrived,5100)
 }
 $('receipt').onsubmit=e=>{
  e.preventDefault()
  if(opening)return
  const y=yearOf(year.value),n=clean(name.value,8)
  function warn(input,message){
   $('postError').textContent=message;input.setAttribute('aria-invalid','true');input.focus()
  }
  if(!allowedYear(y))return warn(year,'请填写 1923 至 '+(new Date().getFullYear()+2)+' 年之间的入学年份')
  if(!n)return warn(name,'请填写签收人的姓名')
  opening=true
  year.value=field.entry.value=y;name.value=field.nickname.value=n
  $('signMail').disabled=name.readOnly=year.readOnly=true
  dlg.focus({preventScroll:true})
  read()
 }
 turn.onclick=()=>{if(!opening)flip(!turned)}
 // 纸张只响应倾斜。松手时浏览器产生的合成点击也不会改变正反面。
 $('resign').onclick=present
 const next=$('makePortrait'),again=$('resign')
 next.onclick=async()=>{
  if(opening||!turned||next.disabled)return
  const original=Array.from(next.childNodes)
  next.disabled=again.disabled=turn.disabled=true
  const timer=setTimeout(()=>{next.textContent='正在准备人物…'},140)
  try{
   if(!await startStudio())return
   desk.hidden=true;$('idDesk').hidden=false
   dlg.classList.remove('mailOpen')
   dlg.setAttribute('aria-labelledby','idTitle')
   proceed()
  }finally{
   clearTimeout(timer);next.replaceChildren(...original)
   next.disabled=again.disabled=turn.disabled=false
  }
 }
 return {present,read,settle:()=>opening?new Promise(done=>{settled=done}):Promise.resolve(),close(){
  stop()
  dlg.classList.remove('mailOpen')
  dlg.setAttribute('aria-labelledby','idTitle')
 }}
}

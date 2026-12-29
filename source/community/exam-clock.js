// 计时只作提示。记下首次落笔的时间，后台挂起或重新开页也按实际经过的时间计算。
const duration=50*60*1000
const reminderAt=15*60,reminderSeconds=5
const pad=n=>String(n).padStart(2,'0')
export function examClock(header,wrapper){
 const clock=document.createElement('span')
 const label=document.createElement('span'),digits=document.createElement('span')
 clock.className='examClock'
 clock.title='从第一次写题目或正文开始计时。时间到了也能继续写。'
 label.textContent='作文参考用时'
 digits.setAttribute('role','timer')
 digits.className='clockDigits'
 clock.append(label,digits)
 header.prepend(clock)
 const reminder=document.createElement('span')
 reminder.className='clockReminder'
 reminder.setAttribute('role','status')
 const phrases=['距离考试结束还有十五分钟，','请考生注意掌握时间'].map(text=>{
  const phrase=document.createElement('span')
  phrase.textContent=text
  return phrase
 })
 wrapper.append(reminder)
 let started=0,timer
 function finish(){
  clock.dataset.phase='finished'
  digits.textContent='考试结束，考生请停止作答'
 }
 function paint(){
  clearTimeout(timer)
  const left=started?Math.min(duration,duration+started-Date.now()):duration
  // 提示属于同一个倒计时区间，切回页面或恢复草稿不会重新计满五秒。
  const seconds=Math.ceil(left/1000)
  const show=seconds<=reminderAt&&seconds>reminderAt-reminderSeconds
  if(show!==reminder.hasChildNodes())reminder.replaceChildren(...(show?phrases:[]))
  if(left<=0){
   if(clock.dataset.phase==='running'&&left>-3000&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    digits.textContent='00:00'
    clock.dataset.phase='flash'
    timer=setTimeout(finish,2400)
   }else finish()
   return
  }
  clock.dataset.phase=started?'running':'ready'
  digits.textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60)
  if(started)timer=setTimeout(paint,(left-1)%1000+1)
 }
 function set(value){
  if(started===value)return
  started=value
  paint()
 }
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&started&&clock.dataset.phase==='running')paint()
 })
 paint()
 return {set,get started(){return started}}
}

import {icon} from './icons.js'
import {paintVista} from './vista.js'
import {atmosphere,skies,weathers,civilDay,cssColor} from './atmosphere.js'
import {observingLevel} from './nightZones.js'
import {dayIndex,localMinute,presetMinute,timeText} from './sunlight.js'

function zoneLabel(date){
 const minutes=-date.getTimezoneOffset(),abs=Math.abs(minutes)
 const offset='UTC'+(minutes<0?'−':'+')+Math.floor(abs/60)+(abs%60?':'+String(abs%60).padStart(2,'0'):'')
 try{
  const name=new Intl.DateTimeFormat('zh-CN',{timeZoneName:'long'}).formatToParts(date).find(p=>p.type==='timeZoneName')?.value
  return name?name+' · '+offset:offset
 }catch{return offset}
}
// 现实、手动停留、临时取景三种状态只保留在本次页面内。取景结束后还原原来的时间来源。
export function campusClock(change,release,watch){
 const el=id=>document.getElementById(id),button=el('time'),panel=el('clockPanel')
 const entry=el('clockValue'),range=el('clockRange'),live=el('clockLive'),vista=el('clockVista')
 const presets=[...el('clockPresets').querySelectorAll('button')]
 const weatherChoices=[...el('weatherChoices').querySelectorAll('button')]
 const hourFor=b=>b.dataset.solar?current[b.dataset.solar]:presetMinute(Number(b.dataset.phase),current.dayOfYear)
 let weather='auto',palette='auto',stars=true
 const swatches=skies.map(sky=>{
  const b=document.createElement('button')
  b.dataset.sky=sky.id
  b.setAttribute('aria-label',sky.name)
  for(const k of ['top','lit','rim'])b.style.setProperty('--'+k,cssColor(sky[k]))
  b.innerHTML='<span aria-hidden="true"></span>'+sky.name
  b.addEventListener('click',()=>previewSky(sky))
  el('skyPalette').append(b)
  return b
 })
 function keepMinute(){
  if(override!==null){manual=current.minute;override=null}
 }
 function previewSky(sky){
  keepMinute()
  palette=sky.id
  if(current.overcast>.01||current.offset>58||current.offset< -32)weather='sunny'
  // 正在看日出、日落时保留原来的时刻，方便从同一个机位比较颜色。
  if(current.offset>58||current.offset< -32)select(current.set-8)
  else update(true)
 }
 el('skyNext').addEventListener('click',()=>{
  const next=skies.filter(s=>s.id!==current.palette)
  previewSky(next[Math.floor(Math.random()*next.length)])
 })
 el('skyAuto').addEventListener('click',()=>{keepMinute();palette='auto';update(true)})
 el('skyReset').addEventListener('click',()=>{
  calendar=null;weather='auto';palette='auto';stars=true;chart=false
  select(null)
 })
 const dateField=el('campusDate'),choices=[...el('seasons').querySelectorAll('button')]
 const pad=n=>String(n).padStart(2,'0')
 let calendar=null,chart=false,localGlow=0
 const dayOf=now=>calendar?new Date(calendar+'T12:00:00'):now
 let manual=null,override=null,current=null,angle=0,lastTick=-Infinity,zoneKey='',dragging=false
 // 仅在同一窗口更新交接时使用，不改变下一次返校的同步规则。
 const prior=document.querySelector('meta[name="dayu-clock"]')?.content
 if(prior)try{
  const x=JSON.parse(decodeURIComponent(prior))
  if(Number.isFinite(x.manual)&&x.manual>=0&&x.manual<1440)manual=x.manual
  if(/^\d{4}-\d{2}-\d{2}$/.test(x.calendar)&&Number.isFinite(Date.parse(x.calendar)))calendar=x.calendar
  if(weatherChoices.some(b=>b.dataset.weather===x.weather))weather=x.weather
  if(skies.some(s=>s.id===x.palette))palette=x.palette
  stars=x.stars!==false;chart=x.chart===true
 }catch{}
 function draw(now){
  const {minute,name,phase,dayOfYear:day}=current
  const text=timeText(minute),automatic=manual===null&&override===null
  const label=name
  const title=label+' '+text+(label==='晴日'&&current.weather==='sunny'?'':' '+weathers[current.weather])
  const liveTime=String(automatic&&!calendar)
  if(button.dataset.live!==liveTime)button.dataset.live=liveTime
  if(button.dataset.clock!==title){
   const glyph=current.weather==='sunny'?['sun','sunset','moon'][phase]:current.weather
   button.innerHTML=icon(glyph)+'<span>'+label+'<small>'+text+'</small></span><b class="clockShort">时间</b>'
   button.dataset.glyph=glyph
   button.dataset.clock=title
   button.setAttribute('aria-label','校园时间 '+title+'，点击调整')
  }
  if(panel.hidden)return
  if(entry.value!==text)entry.value=text
  const date=dayOf(now)
  const stamp=date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())
  if(dateField.value!==stamp)dateField.value=stamp
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===current.season)))
  for(const b of weatherChoices){
   b.setAttribute('aria-pressed',String(b.dataset.weather===weather))
   b.setAttribute('aria-label',weathers[b.dataset.weather]+(b.dataset.weather==='snow'?' · 切到冬季，再点关雪':''))
  }
  el('forecastNote').textContent=weather==='auto'?'自动 · '+weathers[current.weather]+' · 随时间变化':weather==='snow'?'冬季 · 再点关雪':'手动 · '+weathers[weather]
  el('starGuide').setAttribute('aria-pressed',String(chart))
  el('showStars').setAttribute('aria-pressed',String(stars))
  el('skyAuto').setAttribute('aria-pressed',String(palette==='auto'))
  swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sky===current.palette)))
  el('paletteNote').textContent=current.glow>.16&&current.overcast<.2?(current.morning?'朝霞':'晚霞')+' · '+current.paletteName+'　选色可直接比较':'点选颜色预览晴天日落，日出时也能换色。'
  el('starPlace').textContent=observingLevel(localGlow)
  el('seasonAuto').setAttribute('aria-pressed',String(calendar===null))
  el('clockOrb').setAttribute('opacity',1-current.overcast*.88)
  vista.dataset.weather=current.weather
  range.value=String(minute)
  range.setAttribute('aria-valuetext',title)
  live.setAttribute('aria-checked',liveTime)
  const key=now.getTimezoneOffset()+'_'+day
  if(zoneKey!==key){el('clockZone').textContent=zoneLabel(now);zoneKey=key}
  el('clockCaption').textContent=name+' · '+weathers[current.weather]+' · '+(automatic&&!calendar?'同步中':override!==null?'取景':'手动')
  el('starNote').textContent=!stars?'已关闭星空。开启后，入夜就能看见星星。':current.overcast>.55?'云层遮住了星空。去操场观星会切到晴夜。':current.stars<.2?'天还亮着。去操场观星会切到晴夜。':'朝天空抬头看，灯光越少的地方越容易看见银河。'
  presets.forEach(b=>{
   const m=hourFor(b)
   b.setAttribute('aria-pressed',String(!automatic&&minute===m))
   b.title=b.firstChild.textContent+' '+timeText(m)
   if(!b.lastElementChild)b.append(document.createElement('small'))
   b.lastElementChild.textContent=timeText(m)
  })
  paintVista(vista,current,stars,localGlow)
 }
 function update(force=false,preview=false,notify=true){
  const date=new Date(),chosen=dayOf(date),day=dayIndex(chosen),year=chosen.getFullYear()
  const minute=override===null?(manual??localMinute(date)):presetMinute(override,day)
  if(!force&&current?.minute===minute&&current?.dayOfYear===day&&current?.year===year)return current
  const season=Math.floor(((chosen.getMonth()+10)%12)/3)
  const rule=override===null?weather:'sunny'
  current={...atmosphere(minute,day,angle,civilDay(chosen),rule,palette),year,season,chart,showStars:stars}
  draw(date)
  if(notify)change(current,preview)
  return current
 }
 function select(minute,preview=false){
  override=null;manual=minute
  dragging=preview
  update(true,preview)
 }
 function setPreset(i){select(presetMinute(i,dayIndex(dayOf(new Date()))))}
 function finish(){if(dragging)select(manual)}
 function close(){
  if(panel.hidden)return
  finish()
  document.body.classList.remove('skyOpen')
  panel.hidden=true;button.setAttribute('aria-expanded','false')
 }
 const tabs=[...el('clockTitle').children]
 function showPage(id){
  for(const tab of tabs){
   const page=el(tab.getAttribute('aria-controls'))
   page.hidden=page.id!==id
   tab.setAttribute('aria-pressed',String(!page.hidden))
  }
  panel.scrollTop=0
 }
 tabs.forEach(b=>b.addEventListener('click',()=>showPage(b.getAttribute('aria-controls'))))
 function open(id='timePage'){
  release()
  document.body.classList.add('skyOpen')
  panel.hidden=false;button.setAttribute('aria-expanded','true')
  zoneKey='';showPage(id);update();draw(new Date())
 }
 button.addEventListener('click',()=>panel.hidden?open():close())
 range.addEventListener('input',()=>select(Number(range.value),true))
 range.addEventListener('change',finish)
 range.addEventListener('pointercancel',finish)
 const enter=()=>{
  if(!entry.value)return
  const [hour,min]=entry.value.split(':').map(Number)
  select(hour*60+min)
 }
 entry.addEventListener('input',enter)
 entry.addEventListener('change',()=>{if(!entry.value)entry.value=timeText(current.minute)})
 entry.addEventListener('blur',()=>{if(!entry.value)entry.value=timeText(current.minute)})
 live.addEventListener('click',()=>{
  if(manual===null&&override===null&&!calendar)return select(current.minute)
  calendar=null
  if(weather==='snow'&&![11,0,1].includes(new Date().getMonth()))weather='auto'
  select(null)
 })
 presets.forEach(b=>b.addEventListener('click',()=>select(hourFor(b))))
 function chooseDate(value){
  keepMinute()
  calendar=value
  if(weather==='snow'&&(!value||!['12','01','02'].includes(value.slice(5,7))))weather='auto'
  update(true)
 }
 dateField.addEventListener('change',()=>{
  if(dateField.value&&dateField.validity.valid)chooseDate(dateField.value)
  else draw(new Date())
 })
 choices.forEach((b,i)=>b.addEventListener('click',()=>{
  chooseDate(current.year+'-'+['04','07','10','12'][i]+'-15')
 }))
 el('seasonAuto').addEventListener('click',()=>chooseDate(null))
 weatherChoices.forEach(b=>b.addEventListener('click',()=>{
  keepMinute()
  weather=b.dataset.weather
  if(weather==='snow'){
   if(current.snow)weather='sunny'
   else if(current.season!==3)calendar=current.year+'-12-15'
  }
  update(true)
 }))
 function clearNight(){
  stars=true
  keepMinute()
  weather='sunny'
  if(current.stars<.5)setPreset(2)
  else update(true)
 }
 el('showStars').addEventListener('click',()=>{
  stars=!stars
  if(!stars)chart=false
  update(true)
 })
 el('starGuide').addEventListener('click',()=>{
  chart=!chart
  if(chart)clearNight()
  else update(true)
 })
 el('watchSky').addEventListener('click',()=>{
  clearNight()
  close();watch()
 })
 el('clockClose').addEventListener('click',close)
 const outside=e=>{if(!panel.hidden&&!panel.contains(e.target)&&!button.contains(e.target)&&!e.target.closest?.('#pkTime'))close()}
 document.addEventListener('pointerdown',outside,true)
 document.addEventListener('focusin',outside,true)
 return {
  read(bearing){angle=bearing;return update(true,false,false)},
  tick(now,level=0){
   if(now-lastTick>=1000){lastTick=now;update()}
   if(Math.abs(level-localGlow)>.01){
    localGlow=level
    if(!panel.hidden)el('starPlace').textContent=observingLevel(level)
   }
  },
  snapshot(){
   const date=dayOf(new Date())
   return {date:date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()),minute:current.minute,
    weather:override===null?weather:'sunny',palette,stars,chart}
  },
  handoff:()=>({manual,calendar,weather,palette,stars,chart}),
  sceneTime:()=>override,
  special(setting){
   if(override===setting)return
   override=setting;update(true)
  },
  setPreset,open,close,
  shortcut(e){
   if(panel.hidden)return false
   if(e.code==='Escape'||(e.code==='KeyT'&&!e.shiftKey&&!e.target.matches?.('input,textarea,select'))){
    e.preventDefault();close()
    const quick=el('pkTime')
    ;(quick?.offsetWidth?quick:button).focus({preventScroll:true})
    return true
   }
   if(panel.contains(e.target)&&(e.target.matches?.('input,textarea,select')||e.code!=='KeyT'&&e.code!=='KeyH'))return true
   if(e.code!=='Tab')close()
   return false
  }
 }
}

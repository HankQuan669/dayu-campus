import {paintVista} from '../vista.js'
import {skies,weathers,cssColor} from '../atmosphere.js'
import {timeText,presetMinute} from '../sunlight.js'
import {fStops,neutral} from './negative.cjs'

const $=key=>document.getElementById('ml'+key)
const dials=['Exposure','Warmth','Contrast','Color','Stop']
const modes={Pro:'Tune',Weather:'Sky',Options:'Setup',Invite:'Group'}
export function drawer(show){
 const toggle=show&&!$(modes[show]).hidden?null:show
 for(const [id,panel] of Object.entries(modes)){
  $(panel).hidden=id!==toggle
  $(id).setAttribute('aria-expanded',String(id===toggle))
 }
 if(toggle)$(modes[toggle]).scrollTop=0
 return toggle
}
export function controls(app,current){
 for(const node of document.querySelectorAll('#meetLens .fcClose'))node.onclick=()=>drawer()
 $('Options').onclick=()=>drawer('Options')
 $('Weather').onclick=()=>drawer('Weather')
 const panorama=document.querySelector('#clockVista svg').cloneNode(true)
 panorama.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
 $('Vista').prepend(panorama)
 const press=(el,on)=>el.setAttribute('aria-pressed',String(on))
 for(const [id,label] of Object.entries(weathers)){
  const b=document.createElement('button')
  b.textContent=label;b.dataset.climate=id
  b.onclick=()=>shifted({weather:id})
  $('Climate').append(b)
 }
 for(const item of skies){
  const b=document.createElement('button')
  b.dataset.palette=item.id;b.textContent=item.name
  for(const k of ['top','lit','rim'])b.style.setProperty('--'+k,cssColor(item[k]))
  b.onclick=()=>shifted({palette:item.id,weather:'sunny',minute:light.set-12})
  $('Palette').append(b)
 }
 $('SkyAuto').onclick=()=>shifted({palette:'auto'})
 let light
 const hours=()=>({rise:light.rise,noon:presetMinute(0,light.dayOfYear),dusk:presetMinute(1,light.dayOfYear),set:light.set})
 for(const b of $('Hours').children)b.append(document.createElement('small'))
 function reference(d){
  const {rise,set,minute,weather,season,name}=light
  paintVista($('Vista'),light,d.stars)
  const delta=Math.abs(minute-set)<=90?minute-set:Math.abs(minute-rise)<=90?minute-rise:null
  const when=minute<720?'日出':'日落'
  const label=delta===null?name:delta===0?when:when+(delta>0?'后':'前')+Math.abs(delta)+' 分钟'
  $('Light').textContent=weathers[weather]+' · '+label
  $('Minute').setAttribute('aria-valuetext',timeText(minute))
  const m=hours()
  for(const b of $('Hours').children){
   const h=b.dataset.hour,t=m[h]??+h
   b.lastElementChild.textContent=timeText(t)
   press(b,t===minute)
  }
  ;[...$('Seasons').children].forEach((b,i)=>press(b,i===season))
  for(const b of $('Climate').children)press(b,b.dataset.climate===d.weather)
  for(const b of $('Palette').children)press(b,b.dataset.palette===d.palette)
  press($('SkyAuto'),d.palette==='auto')
  $('Sunset').textContent='点色样看 '+timeText(set-12)+' 晴空'
  const pct=t=>(t/14.39).toFixed(2)+'%'
  $('Minute').style.setProperty('--band','linear-gradient(to right,#253761,#7e80ad '+pct(rise-60)+',#ffb28b '+pct(rise)+',#aed7eb '+pct(rise+134)+',#6da7d3 53%,#b1d4e5 '+pct(set-114)+',#ffc183 '+pct(set-12)+',#d9979c '+pct(set+15)+',#636b9f '+pct(set+65)+',#263350)')
 }
 function sky(preview=false){
  const s=current(),d=s.sky
  $('Date').value=d.date
  $('Time').value=$('ValMinute').textContent=timeText(d.minute)
  $('Minute').value=d.minute
  $('Stars').checked=d.stars
  light=app.light(d,preview)
  if(light)reference(d)
  s.dirty()
 }
 function shifted(patch,preview=false){
  Object.assign(current().sky,patch)
  sky(preview)
 }
 $('Original').onclick=()=>{current().sky={...current().origin};sky()}
 $('Date').onchange=e=>{
  const x=e.target.value
  if(x&&e.target.validity.valid)shifted({date:x})
  else sky()
 }
 $('Time').onchange=e=>{
  const [h,m]=e.target.value.split(':').map(Number)
  if(h>=0&&h<24&&m>=0&&m<60)shifted({minute:60*h+m});else sky()
 }
 $('Minute').oninput=e=>shifted({minute:+e.target.value},true)
 $('Minute').onchange=()=>sky()
 $('Stars').onchange=e=>shifted({stars:e.target.checked})
 for(const b of $('Hours').children)b.onclick=()=>{
  const h=b.dataset.hour
  shifted({minute:Math.round(hours()[h]??+h)})
 }
 for(const b of $('Seasons').children)b.onclick=()=>shifted({date:current().sky.date.slice(0,5)+b.dataset.season})
 // 示例是现有五个参数的组合，公开相片按原有底片格式重放。
 const recipes={
  scene:[{stop:0,exposure:0,warmth:0,contrast:9,color:8},'远山和近处的屋檐一起留清楚，颜色稍鲜亮。'],
  portrait:[{stop:5,exposure:3,warmth:7,contrast:-6,color:0},'点脸部对焦，用 f/2.8 柔化人物身后的景物。'],
  group:[{stop:0,exposure:3,warmth:2,contrast:-3,color:4},'全景清晰，前后排都可入镜，阴影稍微提亮。'],
  dusk:[{stop:2,exposure:-4,warmth:12,contrast:6,color:10},'点远景对焦，压低曝光留住云边的亮色。']
 }
 for(const b of $('Recipes').children)b.onclick=()=>{
  const s=current()
  Object.assign(s.edit,recipes[b.dataset.shot][0])
  tune();s.dirty()
  if(s.edit.stop&&!s.locked)focus(.5,.5)
 }
 function tune(){
  const s=current()
  let advice='选一组参数试拍，也可以直接拖动滑杆。'
  for(const b of $('Recipes').children){
   const [values,text]=recipes[b.dataset.shot]
   const active=Object.keys(values).every(k=>s.edit[k]===values[k])
   press(b,active)
   if(active)advice=text
  }
  $('Advice').textContent=advice
  $('Pro').classList.toggle('fcActive',s.pro)
  $('Pro').querySelector('span').textContent=s.pro?'专业中':'专业'
  $('Lock').setAttribute('aria-pressed',String(s.locked))
  $('Lock').textContent=s.locked?'解除锁定':'锁定焦点'
  $('Distance').textContent=(s.locked?'已锁定　':'焦平面　')+(s.edit.focus>160?'远景':s.edit.focus.toFixed(2)+' m')
  for(const key of dials){
   const v=s.edit[key.toLowerCase()]
   $(key).value=v
   $('Val'+key).textContent=key==='Stop'?(v?'f / '+fStops[v]:'全景清晰'):key==='Exposure'?(v>0?'+':'')+(v/10).toFixed(1)+' EV':(v>0?'+':'')+v
   $(key).setAttribute('aria-valuetext',$('Val'+key).textContent)
  }
 }
 function focus(x,y){
  const s=current()
  if(!s||s.locked||!s.pro||s.glass.broken)return
  const ring=$('Focus')
  ring.style.left=x*100+'%';ring.style.top=y*100+'%'
  ring.hidden=false
  s.ring=performance.now()+1450
  s.glass.focus(x,y,z=>{if(current()===s){s.edit.focus=z;tune()}})
  s.dirty()
 }
 $('Pro').onclick=()=>{
  const s=current()
  if(!s.pro){s.pro=true;tune();s.dirty();focus(.5,.5)}
  drawer('Pro')
 }
 $('Simple').onclick=()=>{
  const s=current()
  s.pro=false;s.dirty();tune();drawer()
 }
 $('Lock').onclick=()=>{const s=current();s.locked=!s.locked;tune()}
 $('Defaults').onclick=()=>{
  const s=current()
  s.edit=neutral();s.locked=false;tune();s.dirty()
 }
 $('AutoFocus').onclick=()=>{current().locked=false;tune();focus(.5,.5)}
 for(const k of dials)$(k).oninput=e=>{
  const s=current()
  s.edit[k.toLowerCase()]=+e.target.value
  tune();s.dirty()
 }
 return {focus,tune,sky}
}

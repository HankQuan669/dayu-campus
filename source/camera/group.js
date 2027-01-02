import {randomKey} from '../meet/wire.js'
import {decode} from './negative.cjs'
import {drawer} from './adjust.js'
const $=key=>document.getElementById('ml'+key)

// 房间只转发机位参数。每位同学在自己的设备上成像和保存。
export function groups(app,room,list,current,lock,adopt,inform,sync){
 const request=$('Request'),home=request.parentNode
 let ask=null,timeout,last=null
 const audience=new Map()
 const nearby=()=>list().filter(p=>p.site===app.site()&&room.supports(p.id))
 function reject(silent=false){
  if(!ask)return
  if(!silent)room.send(ask.from,'no',ask.token)
  ask=null;clearTimeout(timeout);request.hidden=true;home.append(request)
 }
 function clear(s){
  if(s?.guest){
   room.send(s.guest.from,'left',s.guest.token)
   s.guest=null
  }
  if(s?.token)for(const id of audience.keys())room.send(id,'end',s.token)
  if(s)s.token=''
  last=null;audience.clear()
 }
 function free(s){
  s.guest=null
  inform('合影已结束，你可以继续在这个机位拍摄。')
  sync()
 }
 $('Break').onclick=()=>{
  const s=current()
  if(!s?.guest)return
  clear(s);lock(false);inform('已离开合影。')
 }
 $('Decline').onclick=()=>reject()
 $('Join').onclick=()=>{
  if(!ask)return
  const {from,code,token}=ask,q=decode(code)
  reject(true)
  if(!room.active()||!nearby().some(p=>p.id===from)||!app.canPose()||!app.allowed()||q?.site!==app.site()||current()?.motion||current()?.film.busy||current()?.printOnly){
   room.send(from,'no',token)
   inform('请先结束拍摄，和同学到同一个校区再试。');return
  }
  room.close()
  clear(current())
  const s=adopt(q,{from,token})
  if(!s||!room.send(from,'yes',token)){
   if(s)free(s)
   inform('没能接入共享机位，请同学再邀一次。')
  }else inform('已加入合影。自己走位，随时按快门。')
 }
 function receive(from,cmd,token,code){
  const s=current()
  if(cmd==='invite'){
   const peer=nearby().find(p=>p.id===from)
   const modal=document.querySelector('dialog[open]:not(#meetRoom)')
   if(!peer||!app.canPose()||!app.allowed()||s?.motion||s?.film.busy||s?.printOnly||s?.guest||ask||modal||s?.token){
    room.send(from,'no',token);return
   }
   ask={from,token,code}
   request.querySelector('span').textContent=peer.name+' 邀你一起拍照。共用机位，照片各自保存。'
   const dialog=document.querySelector('#meetRoom[open]')
   ;(dialog||home).append(request)
   request.hidden=false
   timeout=setTimeout(()=>reject(),45000)
   return
  }
  if(cmd==='end'&&ask?.from===from&&ask.token===token)reject(true)
  if(!s)return
  if(s.guest?.from===from&&s.guest.token===token){
   if(cmd==='end')free(s)
   if(cmd==='view'){
    const q=decode(code)
    if(!q||q.site!==app.site())return
    s.fixed=q.view;s.tripod={...q.view};s.zoom=1
    if(!s.motion)s.ratio=q.aspect
    sync();s.dirty()
   }
  }
  if(s.token===token&&audience.has(from)){
   const name=list().find(p=>p.id===from)?.name||'同学'
   if(cmd==='yes'){
    audience.set(from,true)
    room.send(from,'view',token,s.code())
    inform(name+' 加入了合影')
   }else if(cmd==='left'||cmd==='no'){
    audience.delete(from);inform(name+(cmd==='no'?' 这次没有加入':' 已离开机位'))
   }
   if(!$('Group').hidden)friends()
  }
 }
 function friends(){
  const box=$('Friends'),rows=nearby()
  const selected=new Set(Array.from(box.querySelectorAll('input:checked'),b=>+b.value))
  box.replaceChildren()
  for(const person of rows){
   const label=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox';input.value=person.id
   input.disabled=audience.has(person.id)
   input.checked=audience.get(person.id)===true||!input.disabled&&selected.has(person.id)
   label.append(input,document.createTextNode(person.name+(input.disabled?(input.checked?' · 已入镜':' · 邀请中'):'')))
   box.append(label)
  }
  if(!rows.length)box.textContent='请让同学也打开新版漫游，落地到这个校区。'
  $('Send').disabled=!rows.some(r=>!audience.has(r.id))
 }
 $('Invite').onclick=()=>{
  if(!current().fixed)lock(true)
  if(!current().fixed)return
  friends();drawer('Invite')
 }
 $('Send').onclick=()=>{
  const s=current()
  if(!s?.fixed||s.guest)return
  const code=s.code(),ids=Array.from($('Friends').querySelectorAll('input:checked:not(:disabled)'),b=>+b.value)
  if(!ids.length){inform('先勾选要邀请的同学。');return}
  if(!code){inform('这个机位暂时无法共享，请换个角度。');return}
  s.token||=randomKey(8)
  let n=0
  for(const id of ids)if(room.send(id,'invite',s.token,code)){
   n++;audience.set(id,Date.now())
  }
  drawer();inform(n?'已邀请 '+n+' 位同学':'对方暂时不在这个校区。')
 }
 function tick(s,now){
  if(!s.guest&&!s.token||now-s.sent<180)return
  s.sent=now
  const players=nearby()
  if(s.guest&&!players.some(p=>s.guest.from===p.id))free(s)
  if(!s.token)return
  const code=s.code()
  for(const [id,accepted] of audience){
   if(!players.some(p=>p.id===id)||accepted!==true&&Date.now()-accepted>49000)audience.delete(id)
   else if(accepted===true&&code&&last!==code)room.send(id,'view',s.token,code)
  }
  if(!audience.size)s.token=''
  last=code
 }
 return {clear,tick,receive,cancel:()=>reject(true),get count(){return Array.from(audience.values()).filter(v=>v===true).length}}
}

// 人物、房间板书和经同意的纸条分开处理。协议没有私人照片、班级或校牌字段。
import {decode as cameraView} from '../camera/negative.cjs'
import {checkIn} from './check-in.js'
import {relay} from './relay.js'
import {inkChannel} from './inkChannel.js'
import {roomBook} from '../pen/roomBook.js'
import {appearance,lookKeys} from '../people/profile.js'

export const LIMIT=6
import {randomKey} from '../nonce.js'
export {randomKey}
export const inviteRoute=/^(old|new)\/meet\/([0-9a-f]{48})$/
export const inviteURL=(site,key)=>'https://dayucampus.github.io/dayu-campus/#'+site+'/meet/'+key
export function nickname(s){
 return Array.from(String(s||'').normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g,'').replace(/房\s*主/g,'').trim()).slice(0,10).join('').trim()
}
const round=n=>Math.round(n*1000)/1000
export function pack(name,look,foot,site,eye,air){
 const q=appearance(look||{}),style=lookKeys.map(k=>q[k])
 let pose=null
 if(foot){
  const {seat,yaw,pitch,jump}=foot
  // foot 保留起身时的落脚点。同学和合影需要的是当前座位的中心。
  const {x,z}=seat||foot
  const base=seat?seat.floor:air?foot.y-eye:foot.level+(jump?.height||0)-(jump?.bend||0)-(foot.crouch||0)
  const mode=seat?(seat.bench?2:1):air?3:jump?.flying?4:0
  const h=seat?seat.y-seat.floor:eye
  pose=[site,...[x,base,z,Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch,mode,h,seat?.direction||0].map(round)]
 }
 return [nickname(name)||'同学',style,pose]
}
const num=(v,b)=>Number.isFinite(v)&&Math.abs(v)<=b
export function valid(q){
 if(!Array.isArray(q)||q.length!==3)return false
 const [name,style,p]=q
 if(!name||typeof name!=='string'||name!==nickname(name)||!Array.isArray(style)||style.length!==lookKeys.length||!style.every(Number.isInteger))return false
 const a=appearance(Object.fromEntries(lookKeys.map((k,i)=>[k,style[i]])))
 if(style.some((x,i)=>a[lookKeys[i]]!==x))return false
 if(p===null)return true
 if(!Array.isArray(p)||p.length!==9)return false
 const [site,x,y,z,yaw,pitch,mode,h,dir]=p
 return (site==='old'||site==='new')&&num(x,5000)&&num(z,5000)&&num(y,2000)&&num(yaw,3.143)&&num(pitch,1.58)&&[0,1,2,3,4].includes(mode)&&num(h,2.1)&&h>.4&&num(dir,20)
}
export function unpack([name,style,p]){
 const look=Object.fromEntries(lookKeys.map((k,i)=>[k,style[i]]))
 if(!p)return {name,look}
 const [site,x,y,z,yaw,pitch,mode,h,dir]=p
 return {name,look,site,x,y,z,yaw,pitch,mode,h,dir}
}
export function roster(rows,myId){
 if(!Array.isArray(rows)||rows.length<1||rows.length>LIMIT)return null
 const map=new Map()
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==2)return null
  const [id,q]=row
  if(!Number.isInteger(id)||id<0||id>1000000||map.has(id)||!valid(q))return null
  map.set(id,q)
 }
 return map.has(0)&&map.has(myId)?map:null
}

// 统一接收原生 RTC 和 PeerJS 的字符串通道。延迟高时跳过过时帧，保持本地渲染独立。
export function table(host,sample,events){
 const links=new Set(),people=new Map()
 let myId=host?0:-1,nextId=1,stopped=false,dirty=true,lastSent='',sentAt=0
 // 旧房间仍能同游。只有在握手中声明过相机支持的成员才会收到邀请。
 const lenses=new Set(host?[0]:[]),invited=new Map()
 const cameraMember=id=>people.has(id)&&lenses.has(id)
 function photo(from,to,cmd,id,code=''){
  if(!cameraMember(from)||!cameraMember(to)||from===to)return false
  if(typeof id!=='string'||!/^[0-9a-f]{16}$/.test(id))return false
  if(cmd==='invite'||cmd==='view'){
   if(host&&cmd==='invite'){
    const target=from+':'+to,now=Date.now()
    if(now-(invited.get(target)||0)<3000){
     photo(to,from,'no',id)
     return false
    }
    invited.set(target,now)
   }
   const p=cameraView(code)
   if(!p||p.site!==people.get(from)?.[2]?.[0]||p.site!==people.get(to)?.[2]?.[0])return false
  }else if(!['yes','no','end','left'].includes(cmd)||code!=='')return false
  if(to===myId){events.photo?.(from,cmd,id,code);return true}
  const next=host?to:0
  for(const link of links)if(link.id===next&&!link.done&&link.ready)
   return send(link,JSON.stringify(['frame',host?from:to,cmd,id,code]))
  return false
 }
 const slips=relay(host,people,()=>myId,events.letter,(id,cmd)=>{
  for(const link of links)if(link.id===id&&!link.done){
   try{return link.ink.push(cmd)}catch{return false}
  }
  return false
 })
 const book=roomBook({host,self:()=>myId,
  label:id=>people.get(id)?.[0]||'同学',
  activity:events.activity,
  send(command,to){
   for(const link of links)if(link.id>=0&&(to==null||link.id===to)){
    try{if(!link.ink.push(command))drop(link,'lost')}catch{drop(link,'invalid')}
   }
  }
 })
 function change(){
  dirty=true
  events.change(people,myId)
 }
 function send(link,text){
  if(link.done||!link.ready||link.socket.buffered()>32768)return false
  try{link.socket.send(text);return true}catch{drop(link);return false}
 }
 function drop(link,reason='lost'){
  if(link.done)return
  link.done=true;links.delete(link)
  try{link.socket.close()}catch{}
  if(host){
   if(link.id>0&&people.delete(link.id)){lenses.delete(link.id);book.away(link.id);change()}
  }else if(link.id===0){
   myId=-1;people.clear();change();book.clear()
  }
  if(!stopped)link.onEnd(reason,link.id>=0)
 }
 function refuse(link,code){
  send(link,JSON.stringify(['bye',code]))
  drop(link,code)
 }
 function tick(){
  if(stopped)return
  const now=Date.now()
  for(const link of links){
   if(link.id<0?now-link.started>(link.proof?10000:18000):now-link.last>90000)drop(link,'timeout')
  }
  book.tick(now);slips.sweep(now)
  if(!host&&(myId<0||!people.has(0)))return
  const q=sample()
  if(!valid(q))return
  people.set(myId,q)
  if(!links.size)return
  const text=JSON.stringify(host?['room',Array.from(people),Array.from(lenses)]:['me',q])
  if(dirty||text!==lastSent||now-sentAt>=3000){
   dirty=false
   for(const link of links)if(link.id>=0&&!send(link,text))dirty=true
   lastSent=text;sentAt=now
  }
  for(const link of links)if(link.id>=0&&link.ready&&!link.done){
   link.ink.pump(packet=>send(link,packet),now)
  }
 }
 function receive(link,text){
  if(link.done)return
  const now=Date.now()
  if(now-link.since>1000){link.since=now;link.count=0}
  if(++link.count>40||typeof text!=='string'||text.length>4096)return drop(link,'invalid')
  let data
  try{data=JSON.parse(text)}catch{return drop(link,'invalid')}
  if(!Array.isArray(data))return drop(link,'invalid')
  const [kind,arg,extra]=data
  link.last=now
  if(link.proof){
   if(kind==='bye')return drop(link,'invalid')
   link.proof.step(data).then(({answer,ready})=>{
    if(link.done)return
    if(ready)link.proof=null
    if(answer&&!send(link,JSON.stringify(answer)))return drop(link)
    if(ready&&host&&!send(link,'["ok5"]'))drop(link)
   }).catch(()=>{if(!link.done)refuse(link,'invalid')})
   return
  }
  if(!host&&link.awaitingOK){
   if(kind!=='ok5')return drop(link,'invalid')
   link.awaitingOK=false
   if(!send(link,JSON.stringify(['hi4','checked',sample(),'lens1'])))drop(link)
   return
  }
  if(kind==='frame'&&link.id>=0){
   if(data.length===5&&Number.isInteger(arg))
    photo(host?link.id:arg,host?arg:myId,extra,data[3],data[4])
   return
  }
  if(kind==='ink'&&link.id>=0){
   try{if(!link.ink.receive(extra,arg,(cmd,time)=>cmd[0]==='pass'?slips.receive(link.id,cmd):book.receive(link.id,cmd,time)))drop(link,'invalid')}
   catch{drop(link,'invalid')}
   return
  }
  if(host){
   if(link.id<0){
    if(kind!=='hi4'||arg!==link.token||!valid(extra))return refuse(link,'invalid')
    if(people.size>=LIMIT)return refuse(link,'full')
    link.id=nextId++;people.set(link.id,extra)
    if(data[3]==='lens1')lenses.add(link.id)
    if(!send(link,JSON.stringify(['in4',link.id])))return drop(link)
    book.snapshot(link.id);link.onReady();change()
   }else if(kind==='me'&&valid(arg)){people.set(link.id,arg);change()}
   else drop(link,'invalid')
  }else{
   if(kind==='bye'&&['closed','removed','invalid','full'].includes(arg))return drop(link,arg)
   if(kind==='in4'&&link.id===-1&&Number.isInteger(arg)&&arg>0&&arg<=1000000){
    link.id=0;myId=arg
   }else if(kind==='room'&&link.id===0){
    const next=roster(arg,myId)
    if(!next)return drop(link,'invalid')
    lenses.clear()
    if(Array.isArray(extra)&&extra.length<=LIMIT)for(const i of extra)if(next.has(i))lenses.add(i)
    const first=!people.size
    people.clear();for(const [id,q] of next)people.set(id,q)
    if(first)link.onReady()
    events.change(people,myId)
   }else drop(link,'invalid')
  }
 }
 function add(socket,token,onReady,onEnd,quick=false){
  // 待确认连接独立计数，不占六个席位。
  if(stopped||(host?[...links].filter(l=>l.id<0).length>=LIMIT:links.size>=1)){socket.close();return}
  const now=Date.now()
  const link={id:-1,ink:inkChannel(),token:quick?'checked':token,proof:quick?checkIn(host,token):null,awaitingOK:quick&&!host,quick,started:now,socket,last:now,count:0,since:now,done:false,ready:false,onReady,onEnd}
  links.add(link)
  socket.listen(()=>{
   if(link.ready||link.done)return
   link.ready=true
   if(!host)send(link,JSON.stringify(link.proof?.first||['hi4',token,sample(),'lens1']))
  },text=>receive(link,text),()=>drop(link))
  return ()=>drop(link,'cancel')
 }
 tick()
 const timer=setInterval(tick,90)
 return {people,book,add,post:slips.post,cameraMember,photo:(...args)=>photo(myId,...args),
  refreshLook(){
   if(stopped||myId<0)return
   const q=sample()
   if(!valid(q))return
   people.set(myId,q);change();tick()
  },
  renew(){if(host)for(const link of links)if(link.quick&&link.id<0)refuse(link,'invalid')},
  kick(id){for(const link of links)if(link.id===id&&id>0)refuse(link,'removed')},
  close(){
   stopped=true;clearInterval(timer);book.stop();slips.reset()
   for(const link of links)host&&link.id>0?refuse(link,'closed'):drop(link,'cancel')
   people.clear()
  }
 }
}

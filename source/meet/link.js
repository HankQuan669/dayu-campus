import {cardDescription} from './card-sdp.js'
import {randomKey} from './wire.js'
const config=online=>({iceServers:online?[{urls:'stun:stun.cloudflare.com:3478'}]:[]})

function adapt(channel,peer){
 return {
  send:text=>channel.send(text),
  buffered:()=>peer?(channel.dataChannel?.bufferedAmount||0):channel.bufferedAmount,
  close:()=>channel.close(),
  listen(open,message,end){
   if(peer){
    channel.on('open',open);channel.on('data',message)
    channel.on('error',end);channel.on('close',end)
    if(channel.open)open()
   }else{
    channel.onopen=open;channel.onmessage=e=>message(e.data)
    channel.onclose=channel.onerror=end
    if(channel.readyState==='open')open()
   }
  }
 }
}

// 只有选择快捷邀请才启用公共信令。邀请码后半段只在同学间的数据通道里核对。
export function quick(host,token,table,events){
 let peer,stopped=false,connected=false,tries=0,delay,timeout,cancel,Peer
 const room='dyu5'+token.slice(0,24)
 let pass=token.slice(24),expires,until=0
 function rotate(){
  if(stopped||!host)return
  clearTimeout(expires)
  table.renew()
  pass=randomKey()
  until=Date.now()+15*60000
  expires=setTimeout(rotate,15*60000)
  events.rotate(token.slice(0,24)+pass)
 }
 if(host){until=Date.now()+15*60000;expires=setTimeout(rotate,15*60000)}
 function stop(){
  stopped=true;clearTimeout(expires);clearTimeout(delay);clearTimeout(timeout)
  cancel?.();peer?.destroy()
 }
 function done(msg){
  stop();events.end(msg)
 }
 function online(){
  if(stopped)return
  clearTimeout(timeout)
  if(host){tries=0;events.ready();return}
  const channel=peer.connect(room,{label:'dyu4',serialization:'raw',reliable:true})
  if(!channel)return retry()
  cancel=table.add(adapt(channel,true),pass,()=>{
   connected=true;tries=0;events.ready()
  },reason=>{
   cancel=null;connected=false
   if(stopped||reason==='cancel')return
   if(['removed','closed','full','invalid'].includes(reason))return done(reason)
   retry()
  },true)
 }
 function retry(){
  clearTimeout(timeout)
  if(stopped||delay||(!host&&connected))return
  if(++tries>2){
   if(!host)return done('blocked')
   events.end('paused')
   return
  }
  events.wait(tries)
  delay=setTimeout(()=>{
   delay=null
   if(stopped)return
   if(peer?.open)online()
   else if(peer?.disconnected&&!peer.destroyed){
    timeout=setTimeout(retry,9500)
    try{peer.reconnect()}catch{retry()}
   }else try{start()}catch{done('unavailable')}
  },tries*850)
 }
 function start(){
  if(stopped)return
  const previous=peer;peer=null
  previous?.destroy()
  const p=peer=new Peer(host?room:'dyg4'+randomKey(),{secure:true,debug:0,config:config(true)})
  timeout=setTimeout(()=>{if(peer===p&&!p.open){p.disconnect();retry()}},9500)
  p.on('open',()=>{if(peer===p&&!stopped){clearTimeout(delay);delay=null;online()}})
  p.on('disconnected',()=>{if(peer===p&&!stopped)retry()})
  p.on('error',e=>{
   if(stopped||peer!==p||(!host&&connected))return
   if(e.type==='browser-incompatible')return done('unavailable')
   if(host&&p.open)return
   if(e.type==='peer-unavailable'&&cancel){const close=cancel;cancel=null;close()}
   if(!cancel)retry()
  })
  p.on('call',call=>call.close())
  p.on('connection',channel=>{
   if(!host||stopped||peer!==p||channel.label!=='dyu4'||channel.serialization!=='raw'){channel.close();return}
   if(Date.now()>=until)rotate()
   table.add(adapt(channel,true),pass,()=>{},()=>{},true)
  })
 }
 Promise.resolve().then(()=>require('peerjs')).then(m=>{
  if(stopped)return
  Peer=m.Peer
  try{start()}catch{done('blocked')}
 }).catch(()=>done('blocked'))
 return {stop,rotate,refresh(){if(host&&Date.now()>=until)rotate()},resume(){if(!stopped){tries=0;retry()}}}
}

// 卡片只含浏览器为本次配对产生的一个数据通道描述。限制解压长度，不接受音视频。
export async function decode(text){
 const m=/^DZ4([AB])([01])([a-f0-9]{24})\.([A-Za-z0-9_-]{60,4000})$/.exec(text.trim())
 if(!m)throw Error('需要完整的配对码，以 DZ4A 或 DZ4B 开头。')
 const [,kind,stun,id,encoded]=m
 let sdp
 try{
  const {inflateSync,strFromU8}=require('fflate')
  const bytes=Uint8Array.from(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')),v=>v.charCodeAt(0))
  sdp=strFromU8(inflateSync(bytes,{out:new Uint8Array(10000)}))
 }catch{}
 const online=stun==='1',type=kind==='A'?'offer':'answer'
 return {id,online,type,sdp:cardDescription(sdp,online,type)}
}
async function encode(desc,id,online){
 const {deflateSync,strToU8}=require('fflate')
 if(!/^a=candidate:/m.test(desc.sdp))throw Error('没有可用的直连地址。请检查浏览器是否允许 WebRTC，并确认网络已连接。')
 const data=deflateSync(strToU8(cardDescription(desc.sdp,online,desc.type,true)))
 const text='DZ4'+(desc.type==='offer'?'A':'B')+(online?'1':'0')+id+'.'+btoa(String.fromCharCode(...data)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 if(text.length>4029)throw Error('网络接口过多，试试仅保留一个网络连接。')
 return text
}
async function local(pc,online){
 await pc.setLocalDescription(await (pc.remoteDescription?pc.createAnswer():pc.createOffer()))
 if(pc.iceGatheringState!=='complete'){
  await new Promise(resolve=>{
   function done(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}
   const check=()=>{if(pc.iceGatheringState==='complete'||pc.signalingState==='closed')done()}
   const timer=setTimeout(done,online?4500:2300)
   pc.addEventListener('icegatheringstatechange',check);check()
  })
 }
 return pc.localDescription
}

// 一次配一位。配对成功后由 table 持有通道，下一位使用新的 ICE 和凭据。
export function direct(table,online,events,invitation=null){
 const id=invitation?.id||randomKey(),pc=new RTCPeerConnection(config(online))
 let stopped=false,joined=false,accepting=false,channel,cancel,timer
 function stop(){
  if(stopped)return
  stopped=true;clearTimeout(timer);cancel?.();pc.close()
 }
 function ended(reason){
  if(stopped)return
  stop();events.end(reason,joined)
 }
 function attach(dc){
  if(stopped||cancel||dc.label!=='dyu4'){dc.close();return}
  const socket=adapt(dc,false)
  socket.close=()=>{dc.close();pc.close()}
  cancel=table.add(socket,id,()=>{
   if(stopped)return
   joined=true;clearTimeout(timer);events.ready()
  },reason=>{cancel=null;ended(reason)})
 }
 pc.onconnectionstatechange=()=>{
  if(pc.connectionState==='failed')ended('lost')
 }
 pc.oniceconnectionstatechange=()=>{
  if(pc.iceConnectionState==='failed')ended('lost')
 }
 if(invitation)pc.ondatachannel=e=>attach(e.channel)
 else channel=pc.createDataChannel('dyu4')
 timer=setTimeout(()=>ended('expired'),300000)
 return {
  stop,
  async card(){
   if(invitation){
    if(invitation.online!==online||invitation.type!=='offer')throw Error('请使用房主刚生成的邀请卡。')
    await pc.setRemoteDescription({type:'offer',sdp:invitation.sdp})
   }
   return encode(await local(pc,online),id,online)
  },
  async answer(data){
   if(stopped||data.type!=='answer'||data.online!==online||data.id!==id)throw Error('回卡和这次邀请没有对上，请让同学重新接收当前邀请。')
   if(cancel||accepting||pc.remoteDescription)throw Error('这次邀请已经接收了回卡。请新建邀请再配下一位。')
   accepting=true
   try{await pc.setRemoteDescription({type:'answer',sdp:data.sdp})}finally{accepting=false}
   attach(channel)
   clearTimeout(timer);timer=setTimeout(()=>ended('timeout'),20000)
  }
 }
}

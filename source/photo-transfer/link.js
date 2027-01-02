// 一条链接只对应一张照片。信令仅用随机房间号，口令只在直连通道中核对，图片密钥留在两个窗口内。
import {randomKey} from '../nonce.js'
import {maxBytes} from './packet.js'

const lifetime=180000,label='dayu-photo-1',chunk=16384
export const available=()=>!!globalThis.isSecureContext&&!!globalThis.crypto?.subtle&&typeof RTCPeerConnection==='function'&&navigator.onLine!==false
export function invitation(){
 return {room:randomKey(),pass:randomKey(16),key:randomKey(16),end:Date.now()+lifetime}
}
export function fragment({room,pass,key,end}){
 return '#p1.'+end.toString(36)+'.'+room+'.'+pass+'.'+key
}
export function parseLink(hash){
 const m=/^#p1\.([0-9a-z]{8,10})\.([0-9a-f]{24})\.([0-9a-f]{32})\.([0-9a-f]{32})$/.exec(hash)
 if(!m)return
 const end=parseInt(m[1],36)
 if(end>Date.now()+lifetime+10000)return
 return {room:m[2],pass:m[3],key:m[4],end}
}
function photoKey(ticket,usage){
 const key=Uint8Array.from(ticket.key.match(/../g),x=>parseInt(x,16))
 return crypto.subtle.importKey('raw',key,'AES-GCM',false,[usage])
}
async function seal(ticket,photo){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await photoKey(ticket,'encrypt')
 const data=await new Blob([new Uint8Array([photo.type==='image/jpeg'?1:0]),photo]).arrayBuffer()
 return new Blob([iv,await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data)]).arrayBuffer()
}
async function restore(ticket,data){
 const key=await photoKey(ticket,'decrypt')
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12)},key,data.subarray(12))
 const tag=new Uint8Array(raw,0,1)[0]
 if(tag>1)throw Error()
 return new Blob([new Uint8Array(raw,1)],{type:tag?'image/jpeg':'image/png'})
}

// 沿用漫游的 PeerJS。仅给同一部手机换浏览器用，不设文件服务器、TURN 中继或额外的 STUN 服务器。
function openPeer(id){
 const {Peer}=require('peerjs')
 const peer=new Peer(id,{secure:true,debug:0,config:{iceServers:[]}})
 peer.on('call',call=>call.close())
 return peer
}
export function sendPhoto(ticket,photo,notify){
 let peer,channel,closed=false,claimed=false,sent=false,deadline,wait,buffer
 function stop(reason){
  if(closed)return
  closed=true
  clearTimeout(deadline);clearTimeout(wait)
  document.removeEventListener('visibilitychange',check)
  window.removeEventListener('pagehide',cancel)
  if(channel?.dataChannel)channel.dataChannel.onbufferedamountlow=null
  peer?.destroy()
  buffer=null
  if(reason)notify(reason)
 }
 const cancel=event=>stop(event?.type==='pagehide'?'expired':undefined)
 const check=()=>{if(Date.now()>=ticket.end)stop('expired');return !closed}
 const lost=()=>stop('lost')
 if(!check())return cancel
 deadline=setTimeout(()=>stop('expired'),ticket.end-Date.now())
 wait=setTimeout(lost,12000)
 window.addEventListener('pagehide',cancel)
 document.addEventListener('visibilitychange',check)
 try{
  peer=openPeer('dyp1'+ticket.room)
  peer.on('open',()=>{clearTimeout(wait);if(check())notify('ready')})
  peer.on('error',()=>{if(!claimed)lost()})
  peer.on('disconnected',()=>{if(!claimed)lost()})
  peer.on('connection',c=>{
   if(!check()||channel||c.label!==label||c.serialization!=='raw'){c.close();return}
   channel=c
   wait=setTimeout(()=>{if(!claimed&&channel===c){channel=null;c.close()}},9000)
   const disconnect=()=>{
    if(channel!==c||closed)return
    clearTimeout(wait)
    if(claimed)lost()
    else channel=null
   }
   c.on('close',disconnect);c.on('error',disconnect)
   c.on('data',async data=>{
    if(!check()||c!==channel)return
    if(sent&&data==='received'){stop('received');return}
    if(claimed||data!==ticket.pass){disconnect();c.close();return}
    clearTimeout(wait)
    claimed=true
    notify('sending')
    try{
     const bytes=await seal(ticket,photo)
     if(!check())return
     buffer=bytes
     let offset=0
     const dc=c.dataChannel
     dc.send('photo:'+buffer.byteLength)
     dc.bufferedAmountLowThreshold=65536
     const pump=()=>{
      if(!check()||sent)return
      try{
       while(dc.bufferedAmount<262144&&offset<buffer.byteLength){
        dc.send(buffer.slice(offset,offset+chunk))
        offset+=chunk
       }
       if(offset>=buffer.byteLength){sent=true;buffer=null;dc.onbufferedamountlow=null}
      }catch{lost()}
     }
     dc.onbufferedamountlow=pump
     pump()
    }catch{lost()}
   })
  })
 }catch{lost()}
 return cancel
}

export function getPhoto(ticket,receive,notify){
 let peer,closed=false,complete=false,buffer,offset=0,timer
 const stop=reason=>{
  if(closed)return
  closed=true
  clearTimeout(timer)
  window.removeEventListener('pagehide',cancel)
  peer?.destroy()
  buffer=null
  if(reason)notify(reason)
 }
 const cancel=()=>stop()
 const fail=()=>{if(!complete)stop('lost')}
 const watch=()=>{
  clearTimeout(timer)
  timer=setTimeout(fail,16000)
 }
 window.addEventListener('pagehide',cancel)
 watch()
 try{
  peer=openPeer('dyt1'+randomKey())
  peer.on('connection',c=>c.close())
  peer.on('error',fail)
  peer.on('open',()=>{
   if(closed)return
   const c=peer.connect('dyp1'+ticket.room,{label,serialization:'raw',reliable:true})
   if(!c){fail();return}
   c.on('error',fail)
   c.on('close',fail)
   c.on('open',()=>{if(!closed)c.send(ticket.pass)})
   c.on('data',async data=>{
    if(closed||complete)return
    watch()
    if(!buffer){
     if(typeof data!=='string'||!/^photo:\d{2,8}$/.test(data))return fail()
     const size=Number(data.slice(6))
     if(size<=29||size>maxBytes+29)return fail()
     buffer=new Uint8Array(size)
     notify('receiving',0)
     return
    }
    if(!(data instanceof ArrayBuffer)||data.byteLength!==Math.min(chunk,buffer.length-offset))return fail()
    buffer.set(new Uint8Array(data),offset)
    offset+=data.byteLength
    if(offset!==buffer.length){
     if(offset%(8*chunk)===0)notify('receiving',Math.floor(offset/buffer.length*100))
     return
    }
    complete=true
    clearTimeout(timer)
    try{
     const photo=await restore(ticket,buffer)
     if(closed)return
     if(!await receive(photo,true))return stop('invalid')
     if(closed)return
     notify('done')
     // 确认收齐与解码，不把系统下载当作已经完成。
     if(c.open)c.send('received')
     timer=setTimeout(cancel,900)
    }catch{stop('invalid')}
   })
  })
 }catch{fail()}
 return cancel
}

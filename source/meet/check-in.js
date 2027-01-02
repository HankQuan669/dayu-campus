// 快捷邀请在交换人物资料前双向确认当前邀请码。信令房号和渠道都不传入邀请码后半段。
import {randomKey} from '../nonce.js'
const text=new TextEncoder()
const nonce=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s)
const proof=s=>typeof s==='string'&&/^[A-Za-z0-9+/]{43}=$/.test(s)
export function checkIn(host,token){
 const mine=randomKey()
 let remote='',finished=false,busy=false
 const bytes=(who,a,b)=>text.encode(['dayu.meet.5',who,a,b].join('\n'))
 return {
  first:host?null:['hello5',mine],
  async step(packet){
   if(busy||finished)throw Error()
   busy=true
   const key=await crypto.subtle.importKey('raw',text.encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
   const sign=async data=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,data))))
   const verify=(value,data)=>proof(value)&&crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(value),c=>c.charCodeAt(0)),data)
   const [kind,value,mac]=packet
   if(host&&!remote&&kind==='hello5'&&nonce(value)&&packet.length===2){
    remote=value
    const answer=['room5',mine,await sign(bytes('room',remote,mine))]
    busy=false
    return {answer}
   }
   if(!host&&kind==='room5'&&nonce(value)&&packet.length===3&&await verify(mac,bytes('room',mine,value))){
    finished=true
    return {answer:['enter5',await sign(bytes('guest',mine,value))],ready:true}
   }
   if(host&&remote&&kind==='enter5'&&packet.length===2&&await verify(value,bytes('guest',remote,mine))){
    finished=true
    return {ready:true}
   }
   throw Error()
  }
 }
}

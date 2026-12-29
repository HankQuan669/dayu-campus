// 自动转寄和手动备用投递只发送同一个密封件。本机信夹与投信页共用进行中的请求。
import service from './service.json'
import {checkSeal} from './mail.cjs'
export const canForward=/^[a-z0-9]{8,16}$/.test(service.formId||'')
const pending=new Map()
export function forwardSeal(envelope){
 if(!canForward)return Promise.resolve(false)
 if(!pending.has(envelope)){
  pending.set(envelope,post(envelope).finally(()=>pending.delete(envelope)))
 }
 return pending.get(envelope)
}
async function post(envelope){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000)
 try{
  const body=new URLSearchParams({message:checkSeal(envelope)})
  const res=await fetch('https://formspree.io/f/'+service.formId,{
   method:'POST',body,headers:{Accept:'application/json'},
   mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctrl.signal
  })
  return res.ok&&(await res.json())?.ok===true
 }catch{return false}
 finally{clearTimeout(timer)}
}

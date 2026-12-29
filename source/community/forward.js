// 备用表单仅接收由写信人主动转交的同一个密封件。无链接跳转、明文或表单署名。
import service from './service.json'
import {checkSeal} from './mail.cjs'
export const canForward=/^[a-z0-9]{8,16}$/.test(service.formId||'')
export async function forwardSeal(envelope){
 if(!canForward)return false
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

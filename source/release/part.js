// 只存本项目的静态校园分段。缓存、主站和同一仓库的备用副本都按本页清单校验。
import {roomFor} from '../storage.js'
const raw='https://raw.githubusercontent.com/DayuCampus/dayu-campus/main/docs/mobile/'
const home='https://dayucampus.github.io/dayu-campus/'
let store
async function verified(data,bytes,hash){
 if(data.byteLength!==bytes)throw Error('分段长度不符')
 const digest=await crypto.subtle.digest('SHA-256',data)
 if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('分段版本不符')
 return data
}
async function lookup(key,bytes,hash){
 try{
  store??=caches.open('dayu-verified-parts-v1')
  const data=await (await store).match(key)
  if(data&&data.headers.get('X-Dayu-Hash')===hash)return await verified(new Uint8Array(await data.arrayBuffer()),bytes,hash)
 }catch{} // 禁用站点存储、空间不足或上次下载损坏时，照常在线加载。
}
export async function readPart(file,bytes,hash,control,attempt,report,priority='auto'){
 if(!/^(?:standard|studio|campus)-\d+\.bin$/.test(file))throw Error('文件不在清单中')
 const key=new URL('./mobile/'+file,location.href).href,suffix='?v='+hash.slice(0,16)
 const signal=control.signal
 if(!attempt&&'caches' in window){
  const cached=await Promise.race([lookup(key,bytes,hash),new Promise(resolve=>setTimeout(resolve,140))])
  if(cached&&!signal.aborted)return cached
 }
 if(signal.aborted)throw Error('已暂停')
 let timeout,delayed,mirror,largest=0
 const local=new AbortController(),alternate=new AbortController()
 const cancel=()=>{local.abort();alternate.abort()}
 signal.addEventListener('abort',cancel,{once:true})
 const arm=()=>{
  clearTimeout(timeout)
  timeout=setTimeout(()=>control.abort(),24000+attempt*10000)
 }
 const source=async (url,controller)=>{
  const reply=await fetch(url+suffix,{signal:controller.signal,credentials:'omit',redirect:'error',
   referrerPolicy:'no-referrer',cache:attempt?'reload':'default',priority})
  if(!reply.ok)throw Error('下载未完成 '+reply.status)
  if(!reply.body?.getReader)return verified(new Uint8Array(await reply.arrayBuffer()),bytes,hash)
  const reader=reply.body.getReader(),data=new Uint8Array(bytes)
  let used=0
  for(;;){
   const {value,done}=await reader.read()
   if(done)break
   if(!value.length)continue
   if(used+value.length>bytes){controller.abort();throw Error('分段过大')}
   data.set(value,used);used+=value.length
   if(used>largest){largest=used;arm();report(Math.min(bytes-1,used))}
  }
  return verified(data,bytes,hash)
 }
 try{
  arm()
  // 只在正式站连接停滞或重试时访问同仓库的公开文件，不将当前网页的参数传给备用地址。
  const primary=source(key,local)
  let result
  if(!key.startsWith(home)||navigator.onLine===false)result=await primary
  else{
   result=await new Promise((resolve,reject)=>{
    let failed=0
    const miss=e=>{if(++failed===2||signal.aborted)reject(e)}
    function start(){
     if(mirror||signal.aborted)return
     mirror=source(raw+file,alternate)
     mirror.then(resolve,miss)
    }
    function check(){
     const at=largest
     if(!at||attempt){start();return}
     delayed=setTimeout(()=>{
      if(largest===at)start()
      else check()
     },3900)
    }
    delayed=setTimeout(check,attempt?650:3500)
    primary.then(resolve,error=>{
     if(signal.aborted||!attempt&&!mirror){reject(error);return}
     if(!mirror)start()
     miss(error)
    })
   })
  }
  // 每个文件名只保存最近校验成功的一个版本，不累积历史版本。
  if(store&&!signal.aborted)store.then(async cache=>await roomFor(bytes)&&cache.put(key,new Response(result,{headers:{'X-Dayu-Hash':hash}}))).catch(()=>{})
  return result
 }finally{
  clearTimeout(timeout);clearTimeout(delayed)
  signal.removeEventListener('abort',cancel);cancel()
 }
}

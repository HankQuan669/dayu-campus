import {readPart} from './part.js'
import {gunzipSync} from 'fflate'

// 在线签收单与大文件使用不同请求。所有分段都属于一个固定版本，内容还原后再交给原有的签名核验流程。
const {parts,id,size}=__STANDARD__
const gate=window.dayuLoading
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const checked=new Set(),waiting=new Set()
let paper=new Uint8Array(size),received=0
const total=parts.reduce((sum,item)=>sum+item.bytes,0)
function report(){
 if(!gate?.chosen)window.campusAlbum?.progress({label:'标准版',loaded:received,total})
}
const digest=id.slice(-64)
const checksum=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
let busy=false,done=false,lightAt=0
function preferLight(){
 lightAt=performance.now()
 // 让出仍在等首字节的连接，已经收到数据的分段继续下载。
 for(const ctl of waiting)ctl.abort()
}
async function piece(part){
 let last
 for(let count=0;count<3;count++){
  const controller=new AbortController()
  waiting.add(controller)
  try{
   const data=await readPart(part.name,part.bytes,part.hash,controller,count,()=>waiting.delete(controller),gate?.chosen?'low':'auto')
   const raw=gunzipSync(data,{out:paper.subarray(part.at,part.at+part.length)})
   if(raw.length!==part.length)throw Error('分段不能还原')
   checked.add(part);received+=part.bytes;report()
   return
  }catch(error){
   if(controller.signal.aborted&&waiting.has(controller)&&lightAt&&performance.now()-lightAt<1500)return false
   last=error
  }finally{waiting.delete(controller)}
  if(!navigator.onLine)break
  if(count<2)await sleep(600*(count+1))
 }
 throw last
}
async function download(){
 const queue=parts.filter(p=>!checked.has(p))
 // 始终优先发送轻量版首屏，之后保留一条低优先级的标准版连接。人物和场景就绪再恢复并行。
 let error
 async function worker(index){
  while(queue.length&&!error){
   if(gate?.chosen&&!gate.playing){
    const elapsed=performance.now()-lightAt
    if(elapsed<2200||index>0&&elapsed<65000){await sleep(250);continue}
   }
   const item=queue.shift()
   try{if(await piece(item)===false)queue.unshift(item)}catch(e){error=e}
  }
 }
 await Promise.all([0,1,2,3].map(worker))
 if(error)throw error
 if(checked.size!==parts.length||await checksum(paper)!==digest)throw Error('标准版校验未通过')
}
async function remember(bytes){
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!('caches' in window))return
 try{
  const store=await caches.open(id)
  await store.put(new URL('./index.html',location.href),new Response(bytes,{
   headers:{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'}
  }))
 }catch{} // 无痕模式或空间不足时不阻塞本次访问。
}
export function start(launch){
 function manual(){
  if(gate)return gate.retry(load)
  document.getElementById('message').textContent='下载中断，已收到的部分会保留。'
  const retry=document.getElementById('retry')
  retry.hidden=false
  retry.onclick=()=>{retry.hidden=true;load()}
 }
 function portable(){
  const url=new URL('./dayu-campus.html',location.href)
  url.search=location.search;url.hash=location.hash
  location.replace(url.href)
 }
 async function load(){
  if(busy||done)return
  busy=true
  let template
  try{
   report();await download()
   const html=new TextDecoder('utf-8',{fatal:true}).decode(paper)
   const marker='<script id="embedded" type="application/json">'
   const at=html.indexOf(marker),from=at+marker.length,to=html.indexOf('</script>',from)
   if(at<0||to<0)throw Error('没有找到发行内容')
   const tag=document.getElementById('embedded')
   tag.textContent=html.slice(from,to)
   template=html.slice(0,from)+'<!--SIGNED_CONTENT-->'+html.slice(to)
  }catch{
   busy=false;manual();return
  }
  done=true
  window.removeEventListener('online',load)
  window.removeEventListener('dy:light',preferLight)
  performance.mark('standard-downloaded')
  // 先存一份与正式下载逐字节一致的单文件，避免离线缓存重复占用网络。
  await Promise.race([remember(paper),sleep(700)])
  paper=null
  launch(template)
 }
 if(location.protocol==='file:'||!window.crypto?.subtle||!window.fetch)return portable()
 if(gate?.chosen)preferLight()
 window.addEventListener('dy:light',preferLight)
 window.addEventListener('online',load)
 load()
}

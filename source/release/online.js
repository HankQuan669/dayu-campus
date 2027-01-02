import {roomFor} from '../storage.js'
import {readPart} from './part.js'
import {gunzipSync} from 'fflate'

// 在线签收单与大文件使用不同请求。所有分段都属于一个固定版本，内容还原后再交给原有的签名核验流程。
const {parts,id,size,preview}=__STANDARD__
const gate=window.dayuLoading
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const checked=new Set(),waiting=new Set()
const pending=new Map()
const bytesOf=group=>group.reduce((sum,item)=>sum+item.bytes,0)
const priority=preview&&!gate?.chosen&&new URLSearchParams(location.search).get('full')!=='1'&&!/^#(guide|atlas|role)$/.test(location.hash)
const core=priority?parts.filter(p=>p.at<preview.end||p.at>=preview.tail):parts
const upfront=bytesOf(core),total=bytesOf(parts)
// 附近优先只分配进校需要的两段。开始补相册时才合并成可逐字节校验的完整文件。
let paper=new Uint8Array(priority?preview.end:size),tail=priority?new Uint8Array(size-preview.tail):null
let received=0,notify,frame
function completePaper(){
 if(!tail)return
 const full=new Uint8Array(size)
 full.set(paper);full.set(tail,preview.tail)
 paper=full;tail=null
}
function transferred(){
 let sum=received
 for(const n of pending.values())sum+=n
 return sum
}
function report(){
 if(frame){cancelAnimationFrame(frame);frame=null}
 const n=transferred()
 if(notify)notify(n-upfront,total-upfront)
 else if(!done&&!gate?.chosen){
  const label=priority?'校园场景':'标准版'
  gate?.progress?.(label,n,upfront)
  window.campusAlbum?.progress({label,loaded:n,total:upfront})
 }
}
function partial(part,controller,n){
 waiting.delete(controller)
 pending.set(part,n)
 if(!frame)frame=requestAnimationFrame(report)
}
const digest=id.slice(-64)
const checksum=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
let busy=false,done=false,lightAt=0
function preferLight(){
 lightAt=performance.now()
 // 让出仍在等首字节的连接，已经收到数据的分段继续下载。
 for(const ctl of waiting)ctl.abort()
}
const encoder=new TextEncoder()
function writeScene(raw,out){
 if(typeof raw.toBase64==='function'){
  const text=raw.toBase64()
  out.set(encoder.encode(text))
  return text.length
 }
 // 分块大小必须为三的倍数，块内就不会产生多余的末尾填充。
 let used=0
 for(let i=0;i<raw.length;i+=24576){
  const block=encoder.encode(btoa(String.fromCharCode(...raw.subarray(i,i+24576))))
  out.set(block,used)
  used+=block.length
 }
 return used
}
async function piece(part,background){
 let last
 for(let count=0;count<3;count++){
  const controller=new AbortController()
  waiting.add(controller)
  try{
   const data=await readPart(part.name,part.bytes,part.hash,controller,count,n=>partial(part,controller,n),gate?.chosen||background?'low':'auto')
   const out=tail&&part.at>=preview.tail?tail.subarray(part.at-preview.tail,part.at-preview.tail+part.length):paper.subarray(part.at,part.at+part.length)
   const scene=preview&&part.at>=preview.from&&part.at<preview.tail
   const length=scene?writeScene(gunzipSync(data),out):gunzipSync(data,{out}).length
   if(length!==part.length)throw Error('分段不能还原')
   pending.delete(part);checked.add(part);received+=part.bytes;report()
   return
  }catch(error){
   if(controller.signal.aborted&&waiting.has(controller)&&lightAt&&performance.now()-lightAt<1500)return false
   last=error
  }finally{waiting.delete(controller);pending.delete(part)}
  if(!navigator.onLine)break
  if(count<2)await sleep(600*(count+1))
 }
 throw last
}
async function download(group,mode){
 if(group===parts)completePaper()
 const queue=group.filter(p=>!checked.has(p))
 // 始终优先发送轻量版首屏，之后保留一条低优先级的标准版连接。人物和场景就绪再恢复并行。
 let error
 async function worker(index){
  while(queue.length&&!error){
   if(mode&&(mode()==='near'||index>0&&mode()==='auto'))return
   if(gate?.chosen&&!gate.playing){
    const elapsed=performance.now()-lightAt
    if(elapsed<2200||index>0&&elapsed<65000){await sleep(250);continue}
   }
   const item=queue.shift()
   try{
    if(await piece(item,mode?.()==='auto')===false)queue.unshift(item)
    if(mode?.()==='auto')await sleep(140)
   }catch(e){error=e}
  }
 }
 await Promise.all([0,1,2,3].map(worker))
 if(error)throw error
 if(group===parts&&checked.size===parts.length&&await checksum(paper)!==digest)throw Error('标准版校验未通过')
}
async function remember(bytes){
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!('caches' in window))return
 try{
  if(await checksum(bytes)!==digest||!await roomFor(bytes.byteLength))return
  const store=await caches.open(id)
  await store.put(new URL('./index.html',location.href),new Response(bytes,{
   headers:{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'}
  }))
 }catch{} // 无痕模式或空间不足时不阻塞本次访问。
}
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes)
const marker='<script id="embedded" type="application/json">'
function content(early){
 const head=decode(early?paper.subarray(0,preview.from):paper)
 const suffix=early?decode(tail):head
 const at=head.indexOf(marker),from=at+marker.length,to=suffix.indexOf('</script>',early?0:from)
 if(at<0||to<0)throw Error('没有找到发行内容')
 let data
 if(early){
  const start=atob(decode(paper.subarray(preview.from,preview.end))).slice(0,preview.prefix)
  data=head.slice(from)+btoa(start+preview.closing)+suffix.slice(0,to)
 }else data=head.slice(from,to)
 document.getElementById('embedded').textContent=data
 return head.slice(0,from)+'<!--SIGNED_CONTENT-->'+suffix.slice(to)
}
// 更新时优先借用上版已核验的视点相册。仅在整份文件与新版完全一致时计入进度。
// 头部已经包含跨越 Base64 边界的 0–2 个相册字节，余下按 3 的倍数分批处理。
async function reuseAlbum(previous,mode){
 if(!previous||received!==upfront||previous.byteLength<preview.albumLength||mode()==='near')return false
 const album=previous.subarray(previous.length-preview.albumLength)
 if(await checksum(album)!==preview.albumHash)return false
 const block=24576
 let offset=preview.end
 for(let i=(3-preview.prefix%3)%3,n=0;i<album.length;i+=block,n++){
  if(n%10===0){
   if(n>0&&mode()==='auto')await sleep(0)
   if(mode()==='near')return false
  }
  const bytes=encoder.encode(btoa(String.fromCharCode(...album.subarray(i,i+block))))
  if(offset+bytes.length>preview.tail)return false
  paper.set(bytes,offset);offset+=bytes.length
 }
 return offset===preview.tail&&await checksum(paper)===digest
}
// 恢复原版只填空缺位置。已经运行的场景始终保留，不会重新签收或丢掉当前视角。
const delivery={
 get loaded(){return transferred()-upfront},total:total-upfront,
 async finish(mode,progress,previous){
  if(mode()==='near')return null
  completePaper()
  notify=progress
  try{
   if(await reuseAlbum(previous,mode).catch(()=>false)){
    for(const p of parts)checked.add(p)
    received=total;report()
    performance.mark('campus-album-reused')
   }else await download(parts,mode)
   if(checked.size!==parts.length)return null
   const scene=decode(paper.subarray(preview.from,preview.tail))
   await remember(paper)
   paper=null
   return scene
  }finally{notify=null}
 },
 async restore(assemble){
  paper=tail=null
  // 完整版已在 IndexedDB 中，离线入口被浏览器单独回收时从已核验的本机版本重建。
  try{
   if(!window.isSecureContext||!navigator.serviceWorker||!window.caches)return
   if(await caches.match(new URL('./index.html',location.href),{cacheName:id}))return
   const data=new TextEncoder().encode(assemble())
   if(await checksum(data)===digest)await remember(data)
  }catch{}
 }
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
  let template,early
  try{
   report();await download(core)
   if(core!==parts&&gate?.chosen)await download(parts)
   early=checked.size!==parts.length
   template=content(early)
  }catch{
   busy=false;manual();return
  }
  done=true
  window.removeEventListener('online',load)
  window.removeEventListener('dy:light',preferLight)
  if(early){
   performance.mark('campus-core-downloaded')
   gate?.desk?.()
   launch(template,delivery)
   return
  }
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

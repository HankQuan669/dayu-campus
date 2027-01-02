// On Pages, only cache this project's own standalone shell. Never cache third-party tiles or personal files.
const id=/*CACHE_ID*/
const revision=Number('/*REVISION*/')
const prefix=id.slice(0,id.lastIndexOf('-')+1)
const index=new URL('index.html',self.registration.scope).href
const parts=/*PARTS*/
const trust=/*TRUST*/null
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
let publicKey
async function verifiedNext(ticket){
 const {payload,signature,entry}=ticket
 if(!trust||typeof payload!=='string'||payload.length>16000||typeof signature!=='string'||signature.length>256||
    !Number.isSafeInteger(entry?.bytes)||entry.bytes<1||entry.bytes>48*1024*1024||!/^[a-f0-9]{64}$/.test(entry.sha256)||
    typeof entry.signature!=='string'||entry.signature.length>256)return
 if(!publicKey)publicKey=await crypto.subtle.importKey('spki',raw(trust.key),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 const valid=(signature,data)=>crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,raw(signature),data)
 const data=raw(payload)
 if(!await valid(signature,data))return
 const m=JSON.parse(new TextDecoder().decode(data))
 if(m.schema!=='dycampus.1'||m.origin!==trust.origin||!Number.isSafeInteger(m.revision)||m.revision<=revision)return
 const proof=new TextEncoder().encode(['dycampus.entry.1',payload,entry.bytes,entry.sha256].join('\n'))
 if(await valid(entry.signature,proof))return {...entry,revision:m.revision}
}
const isCampus=k=>k.startsWith(prefix)&&k!==id&&/^[a-f0-9]{64}$/.test(k.slice(prefix.length))
async function previous(){
 for(const key of (await caches.keys()).reverse().filter(isCampus)){
  const res=await caches.match(index,{cacheName:key})
  if(res&&await matches(res,key.slice(-64)))return res
 }
}
async function matches(res,hash,size){
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return false
 const bytes=await res.clone().arrayBuffer()
 return (!size||bytes.byteLength===size)&&await digest(bytes)===hash
}
async function verify(res){
 if(!await matches(res,id.slice(-64)))throw Error('页面和缓存脚本版本不同')
}
let checked=false
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(id),saved=await cache.match(index)
 if(saved){
  await verify(saved)
  checked=true
 }else if(!await previous()){
  // 直接访问单文件时没有分段预存。已有旧版时等用户自行补齐，避免浏览器更新脚本就下载整包。
  const portable=new URL('dayu-campus.html',self.registration.scope)
  portable.searchParams.set('v',id.slice(-16))
  const res=await fetch(portable,{cache:'reload',credentials:'omit'})
  await verify(res)
  await cache.put(index,res)
  checked=true
 }
 await self.skipWaiting()
})()))
async function compact(){
 const saved=await caches.match(index,{cacheName:id})
 if(!saved)return
 if(!checked)await verify(saved)
 checked=true
 const keys=await caches.keys()
 await Promise.all(keys.filter(isCampus).map(k=>caches.delete(k)))
 const bucket='dayu-verified-parts-v1'
 if(!keys.includes(bucket))return
 // 只释放已经由完整离线页取代的同一版标准分段。保留轻量版、未完成的新版与其他站点的缓存。
 const cache=await caches.open(bucket)
 await Promise.all(parts.map(async ([file,hash])=>{
  const key=new URL('mobile/'+file,index).href
  const res=await cache.match(key)
  if(res?.headers.get('X-Dayu-Hash')===hash)await cache.delete(key)
 }))
}
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await compact().catch(()=>{})
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data?.type==='dy:offline-ready'&&e.data.revision===revision)e.waitUntil(compact().catch(()=>{}))
})
// 只在重新进入时查版本。慢网、离线和发布不同步时仍可打开已核验的校园。
// 校验清单、所属频道和与清单绑定的网页签名。CDN 尚未同步时继续用本地校园。
async function enter(request,saved){
 if(!revision||!trust)return saved||fetch(request)
 if(!self.navigator.onLine)return saved
 const controller=new AbortController()
 let timer=setTimeout(()=>controller.abort(),1400)
 const get=url=>fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'})
 try{
  const channel=new URL('channel.json',index)
  channel.searchParams.set('t',Math.floor(Date.now()/30000))
  const res=await get(channel)
  if(!res.ok)return saved
  const text=await res.text()
  if(text.length>20000)return saved
  const next=await verifiedNext(JSON.parse(text))
  if(!next)return saved
  clearTimeout(timer)
  timer=setTimeout(()=>controller.abort(),4500)
  const fresh=new URL(index)
  fresh.searchParams.set('rev',next.revision)
  const page=await get(fresh)
  return await matches(page,next.sha256,next.bytes)?page:saved
 }catch{return saved}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const r=e.request,url=new URL(r.url)
 url.search='';url.hash=''
 if(r.mode!=='navigate'||r.method!=='GET'||![self.registration.scope,index].includes(url.href))return
 e.respondWith((async()=>{
  const saved=await caches.match(index,{cacheName:id})
  if(saved&&await matches(saved,id.slice(-64)))return enter(r,saved)
  const last=await previous()
  if(last&&!self.navigator.onLine)return last
  try{
   const res=await fetch(r)
   if(!trust||await matches(res,trust.hash))return res
  }catch(error){if(last)return last;throw error}
  // 首次分段尚未存完，或浏览器刚好在换版。只接收与脚本同版或已签名的新入口。
  return await enter(r,last)||new Response('校园正在更新，请稍后重试。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})
 })())
})

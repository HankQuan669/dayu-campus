// On Pages, only cache this project's own standalone shell. Never cache third-party tiles or personal files.
const id="dy-campus-4245a719ecab64483627e45c-bb4d734c203f63f5114718164bc429f6a996cb3619105d8ca8084fc074119a83"
const revision=Number('1798539981052')
const prefix=id.slice(0,id.lastIndexOf('-')+1)
const index=new URL('index.html',self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(id)
 // 网络入口已把拼好的单文件放在这里，重开时可直接使用。首次安装也能独立取回备份。
 const portable=new URL('dayu-campus.html',self.registration.scope)
 portable.searchParams.set('v',id.slice(-16))
 const res=await cache.match(index)||await fetch(portable,{cache:'reload',credentials:'omit'})
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))throw Error('找不到漫游网页')
 const check=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
 if(check!==id.slice(-64))throw Error('页面和缓存脚本版本不同')
 await cache.put(index,res)
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const ids=await caches.keys()
 await Promise.all(ids.filter(k=>k.startsWith(prefix)&&k!==id).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
// 只在重新进入时查版本。慢网、离线和发布不同步时仍可打开已核验的校园。
// 只用修订号判断是否需要重新取入口，场景仍由启动页按公钥核验。
async function enter(request,saved){
 if(!saved||!revision)return saved||fetch(request)
 if(!self.navigator.onLine)return saved
 const controller=new AbortController()
 let timer=setTimeout(()=>controller.abort(),1400)
 const get=url=>fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'})
 try{
  const channel=new URL('channel.json',index)
  channel.searchParams.set('t',Math.floor(Date.now()/30000))
  const res=await get(channel)
  if(!res.ok)return saved
  const {payload}=await res.json()
  const next=JSON.parse(atob(payload)).revision
  if(!Number.isSafeInteger(next)||next<=revision)return saved
  clearTimeout(timer)
  timer=setTimeout(()=>controller.abort(),4500)
  const fresh=new URL(index)
  fresh.searchParams.set('rev',next)
  const page=await get(fresh)
  if(!page.ok||!page.headers.get('content-type')?.includes('text/html'))return saved
  // CDN 先更新清单时，不要让一次旧响应覆盖已下载的版本。
  return (await page.clone().text()).includes(payload)?page:saved
 }catch{return saved}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const r=e.request,url=new URL(r.url)
 url.search='';url.hash=''
 if(r.mode!=='navigate'||r.method!=='GET'||![self.registration.scope,index].includes(url.href))return
 e.respondWith((async()=>{
  const saved=await (await caches.open(id)).match(index)
  return enter(r,saved)
 })())
})

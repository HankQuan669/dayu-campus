// 仅下载本项目发布目录中列出的网页。场景、楼距图和角色卡作为同一版写入，影像按需保存。
import {roomFor} from '../storage.js'
const core=['scene','atlas','role']
const caps={scene:16000000,atlas:7500000,role:7000000,guide:55000000}
const decode=new TextDecoder()
function bytes(b64){
 const raw=atob(b64),u=new Uint8Array(raw.length)
 for(let i=0;i<u.length;i++)u[i]=raw.charCodeAt(i)
 return u
}
function b64(u8){
 let s=''
 for(let i=0;i<u8.length;i+=24576)s+=btoa(String.fromCharCode(...u8.subarray(i,i+24576)))
 return s
}
const invalid=()=>Error('未通过版本核验')
const check=t=>{if(!t)throw invalid()}
const match=(bytes,tag)=>bytes.length===tag.bytes
async function hashOk(data,tag){
 check(match(data,tag))
 const out=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
 check(Array.from(out,b=>b.toString(16).padStart(2,'0')).join('')===tag.sha256)
}
async function getBytes(url,max,timeout,progress,signal,allowStreaming=false){
 const ctl=new AbortController(),abort=()=>ctl.abort()
 if(signal?.aborted)abort()
 signal?.addEventListener('abort',abort,{once:true})
 let alarm
 const arm=()=>{clearTimeout(alarm);alarm=setTimeout(abort,timeout)}
 arm()
 try{
  let r=await fetch(url,{signal:ctl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'})
  if(!r.ok)throw Error('站点暂不可用')
  if(!r.body?.getReader){
   let u=new Uint8Array(await r.arrayBuffer());check(u.length<=max);return u
  }
  const reader=r.body.getReader(),buf=new Uint8Array(max)
  let n=0
  while(true){
   let {done,value}=await reader.read()
   if(done)break
   n+=value.length
   if(n>max){ctl.abort();throw invalid()}
   buf.set(value,n-value.length)
   if(allowStreaming)arm()
   progress?.(n,max)
  }
  return n===max?buf:buf.slice(0,n)
 }finally{clearTimeout(alarm);signal?.removeEventListener('abort',abort)}
}
function openStorage(name){
 let promise
 function db(){
  if(!promise)promise=new Promise((ok,fail)=>{
   const req=indexedDB.open(name,1)
   const timer=setTimeout(()=>fail(Error('存储忙')),3800)
   req.onupgradeneeded=()=>{
    for(let store of ['builds','images','choices'])if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store)
   }
   req.onsuccess=()=>{clearTimeout(timer);const d=req.result;d.onversionchange=()=>{d.close();promise=null};ok(d)}
   req.onerror=req.onblocked=()=>{clearTimeout(timer);fail(Error('当前浏览器未允许设备存储'))}
  })
  return promise
 }
 return async function run(store,cmd,...args){
  let conn=await db()
  return new Promise((ok,fail)=>{
   let tx=conn.transaction(store,['get','getAllKeys'].includes(cmd)?'readonly':'readwrite')
   let req=tx.objectStore(store)[cmd](...args)
   tx.oncomplete=()=>ok(req.result)
   tx.onabort=()=>fail(tx.error||Error('浏览器空间不足'))
  })
 }
}
export function client(embedded,preview=false){
 const {config:c}=embedded,origin=[c.owner,c.repo,c.branch].join('/')
 const siteOwner=c.siteOwner||c.owner
 const site='https://'+siteOwner.toLowerCase()+'.github.io/'+c.repo+'/'
 const raw='https://raw.githubusercontent.com/'+[siteOwner,c.repo,c.branch].join('/')+'/docs/'
 const sources=[site,raw]
 const repo='https://github.com/'+siteOwner+'/'+c.repo
 const run=openStorage('dycampus-updates.'+c.owner+'.'+c.repo+'.'+c.key.slice(-29))
 let key,started=false,writable=true
 const supported=!!globalThis.crypto?.subtle
 const all=new Map()
 let current,latest,baked,pin
 const imageCache=new Map()
 const savedImages=new Set()
 const changedGuide=new Set()
 async function keep(build){
  const size=core.reduce((n,k)=>n+build.files[k].byteLength,0)
  if(!await roomFor(size))throw Error('本机空间有限，新版仅本次可用')
  await run('builds','put',{ticket:build.ticket,files:build.files},build.m.revision)
 }
 const guideProgress=new Map()
 async function read(ticket,isEmbedded=false){
  check(ticket&&typeof ticket.payload==='string'&&ticket.payload.length<16000&&typeof ticket.signature==='string'&&ticket.signature.length<256)
  let data=bytes(ticket.payload)
  if(supported){
   key??=await crypto.subtle.importKey('spki',bytes(c.key),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
   check(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes(ticket.signature),data))
  }else check(isEmbedded&&location.protocol==='file:')
  let m=JSON.parse(decode.decode(data))
  check(m.schema==='dycampus.1'&&m.origin===origin&&Number.isSafeInteger(m.revision)&&m.revision>0)
  check(/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(m.version)&&m.version.length<=56&&typeof m.notes==='string'&&m.notes.length<=240&&Number.isFinite(Date.parse(m.date)))
  for(let k in caps){
   const t=m.files?.[k]
   check(t&&/^[a-f0-9]{64}$/.test(t.sha256)&&Number.isSafeInteger(t.bytes)&&t.bytes>0&&t.bytes<=caps[k])
  }
  return m
 }
 async function validate(record,isEmbedded=false){
  const {ticket,files}=record,m=await read(ticket,isEmbedded)
  const near=preview&&isEmbedded
  if(near)check(supported&&m.preview?.bytes>0&&m.preview.bytes<m.files.scene.bytes)
  for(const name of core){
   const tag=near&&name==='scene'?m.preview:m.files[name]
   const d=files?.[name];check(d instanceof Uint8Array&&match(d,tag))
   if(supported)await hashOk(d,tag)
  }
  return {ticket,files,m,near}
 }
 async function trim(){
  const keep=new Set([latest.m.revision,current.m.revision,pin,previous()?.m.revision].filter(Boolean))
  const hash=current.m.files.guide.sha256
  for(let n of await run('builds','getAllKeys'))if(n<latest.m.revision&&!keep.has(n))await run('builds','delete',n)
  for(let h of await run('images','getAllKeys'))if(h!==hash){await run('images','delete',h);savedImages.delete(h)}
  for(let n of all.keys())if(!keep.has(n)&&n!==baked.m.revision)all.delete(n)
 }
 function previous(){
  return [...all.values()].filter(x=>!x.near&&x.m.revision<current.m.revision).sort((a,b)=>b.m.revision-a.m.revision)[0]
 }
 async function init(){
  const files={}
  for(let name of core)files[name]=bytes(embedded[name])
  baked=latest=await validate({ticket:embedded.ticket,files},true)
  embedded=null
  all.set(baked.m.revision,baked)
  if(supported)try{
   const [keys,images]=await Promise.all([run('builds','getAllKeys'),run('images','getAllKeys')])
   for(const hash of images)savedImages.add(hash)
   pin=await run('choices','get','pin')
   for(const n of keys.sort((a,b)=>b-a)){
    if(n===baked.m.revision&&!baked.near||!Number.isSafeInteger(n)||all.size>=4&&n!==pin&&n!==baked.m.revision)continue
    try{
     const a=await validate(await run('builds','get',n))
     check(a.m.revision===n)
     if(n===baked.m.revision)baked=a
     all.set(n,a);if(n>=latest.m.revision)latest=a
    }catch{}
   }
   current=all.get(pin)||latest
   if(!baked.near&&!keys.includes(baked.m.revision))await keep(baked)
   if(!all.has(pin))pin=null
  }catch{writable=false}
  else writable=false
  current??=latest
  started=true
  if(writable)trim().catch(()=>{})
 }
 async function complete(scene){
  if(!baked.near)return
  const full=bytes(scene)
  await hashOk(full,baked.m.files.scene)
  baked.files.scene=full
  baked.near=false
  try{
   await keep(baked)
   writable=true
  }catch{writable=false}
 }
 async function download(name,m,first,progress,signal){
  const tag=m.files[name]
  for(const r of all.values())if(!(r.near&&name==='scene')&&r.m.files[name].sha256===tag.sha256&&r.files[name])return r.files[name]
  const order=[first,...sources.filter(s=>s!==first)]
  let reason
  for(const s of order){
   try{
    if(signal?.aborted)break
    let data=await getBytes(s+name+'.html?rev='+m.revision,tag.bytes,32000,progress,signal,true)
    await hashOk(data,tag)
    return data
   }catch(e){reason=e}
  }
  throw reason||Error('已暂停')
 }
 async function find(progress){
  if(!started||!supported)return 'unsupported'
  // 两个官方静态入口可能短时间处在不同的缓存版本。
  const tick=Math.floor(Date.now()/30000)
  const results=await Promise.allSettled(sources.map(async s=>{
   const ticket=JSON.parse(decode.decode(await getBytes(s+'channel.json?t='+tick,20000,10500)))
   return {m:await read(ticket),ticket,s}
  }))
  const list=results.filter(v=>v.status==='fulfilled').map(v=>v.value).sort((a,b)=>b.m.revision-a.m.revision)
  if(!list.length)throw results.find(v=>v.reason?.message==='未通过版本核验')?.reason||Error('暂时连不上更新站点')
  const {m,ticket,s}=list[0]
  if(m.revision<=latest.m.revision)return 'current'
  progress(m)
  const files={}
  await Promise.all(core.map(async k=>files[k]=await download(k,m,s)))
  const pack=await validate({ticket,files})
  try{await keep(pack);writable=true}
  catch{writable=false}
  all.set(m.revision,pack);latest=pack
  if(writable)await trim().catch(()=>{})
  return writable?'saved':'temporary'
 }
 // 自动更新不改动用户明确选择的回退版本。
 function activate(){
  if(pin||latest.m.revision<=current.m.revision)return false
  current=latest
  return true
 }
 async function select(goBack){
  let target=goBack?previous():latest
  if(!target)return
  const nextPin=goBack?target.m.revision:null
  try{await run('choices','put',nextPin,'pin');writable=true}catch{writable=false}
  pin=nextPin;current=target
 }
 async function guide(pack=current,signal){
  if(!supported)throw Error('请使用浏览器安全环境下载影像')
  const tag=pack.m.files.guide,h=tag.sha256
  if(!imageCache.has(h))imageCache.set(h,(async()=>{
   try{
    const data=await run('images','get',h)
    if(data){await hashOk(data,tag);savedImages.add(h);return data}
   }catch{}
   savedImages.delete(h)
   const progress=n=>{
    guideProgress.set(h,n)
    for(const fn of changedGuide)fn(n,tag.bytes,h)
   }
   progress(0)
   const data=await download('guide',pack.m,site,progress,signal)
   if(pack===current&&await roomFor(data.byteLength))try{
    await run('images','put',data,h);savedImages.add(h)
    await trim()
   }catch{}
   return data
  })().finally(()=>{
   guideProgress.delete(h);imageCache.delete(h)
   for(const fn of changedGuide)fn(null,tag.bytes,h)
  }))
  return imageCache.get(h)
 }
 async function clearGuide(){
  const h=current.m.files.guide.sha256
  if(imageCache.has(h))throw Error('正在下载')
  await run('images','delete',h)
  savedImages.delete(h)
 }
 function exportData(pack=current){
  check(!pack.near)
  const data={config:c,ticket:pack.ticket}
  for(const k of core)data[k]=b64(pack.files[k])
  return JSON.stringify(data).replace(/</g,'\\u003c')
 }
 return {init,find,activate,select,guide,complete,clearGuide,exportData,previous,site,repo,supported,
  onGuide(fn){changedGuide.add(fn)},
  get received(){return guideProgress.get(current.m.files.guide.sha256)},
  get archived(){return savedImages.has(current.m.files.guide.sha256)},
  get current(){return current},get latest(){return latest},get baked(){return baked},get pin(){return pin},get writable(){return writable}}
}

import {origin} from './service.json'
import {readBoard,boardAccept} from './mail.cjs'

async function get(url,signal,accept='application/json'){
 const r=await fetch(url,{signal,headers:{Accept:accept},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'})
 if(!r.ok)throw Error('读信失败')
 return r.json()
}
async function liveBoard(signal){
 const entries=[]
 for(let offset=0;offset<5000;offset+=100){
  const data=await get(origin+'/api/board'+(offset?'?offset='+offset:''),signal,boardAccept)
  const {more,...page}=data
  const rows=readBoard(page)
  if(rows.some(r=>r.type!=='note'||r.site!==undefined)||rows.length>100||typeof more!=='boolean'||more&&rows.length!==100)throw Error('公开寄语格式异常')
  entries.push(...rows)
  if(!more)return entries
 }
 throw Error('公开寄语数量异常')
}
// 来信按来源独立校验。只在本次打开期间保留上次成功的结果，刷新一个来源不会抹掉另一个。
export function letterFeed(archive,onUpdate,validate=()=>{}){
 let parts=[null,null,null,null],active,stamp=0
 const data={entries:[],pending:false,partial:false,failed:false,time:0}
 function cancel(){
  active?.abort()
  active=null
  data.pending=false
  stamp=0
 }
 function load(force=false){
  if(active||!force&&Date.now()-stamp<60000)return
  const ac=active=new AbortController()
  const stop=setTimeout(()=>ac.abort(),5500)
  data.pending=true
  data.failed=data.partial=false
  let left=parts.length,miss=0
  async function take(index,source){
   let changed=false
   try{
    const entries=await source
    if(ac!==active)return
    for(const r of entries)validate(r)
    parts[index]=entries
    const seen=new Set()
    data.entries=parts.flatMap(list=>list||[]).filter(r=>{
     if(seen.has(r.id))return false
     seen.add(r.id)
     return true
    })
    data.time=Date.now()
    changed=true
   }catch{miss++}
   if(ac!==active)return
   if(!--left){
    clearTimeout(stop)
    active=null
    data.pending=false
    data.failed=miss===parts.length||miss>0&&!parts[2]&&!data.entries.length
    data.partial=!!miss&&!data.failed
    stamp=Date.now()-(miss?48000:0)
   }
   if(changed||!left)onUpdate(data,changed)
  }
  ac.signal.addEventListener('abort',()=>clearTimeout(stop),{once:true})
  // 中转缓存可能在几分钟内一直返回旧留言册。新开信箱按分钟读，手动刷新立即取新。
  const revision=force?Date.now():Math.floor(Date.now()/60000)
  const fetchList=url=>get(url+'?v='+revision,ac.signal)
  const supplement=archive.replace(/community\.json$/,'community-folded.json')
  take(2,fetchList(archive).then(readBoard))
  take(3,fetchList(archive.replace(/community\.json$/,'community-camera.json')).then(value=>{
   const rows=readBoard(value)
   if(rows.some(r=>!r.shot))throw Error('随信机位缺失')
   return rows
  }))
  take(1,fetchList(supplement).then(value=>{
   const rows=readBoard(value)
   if(rows.some(r=>!r.folds))throw Error('缺少选段标记')
   return rows
  }))
  take(0,liveBoard(ac.signal))
 }
 return {load,cancel,data}
}
export function unfold(node){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  node.animate?.([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:185,easing:'ease-out'})
}

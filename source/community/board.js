import {origin} from './service.json'
import {readBoard} from './mail.cjs'

async function get(url,signal){
 const r=await fetch(url,{signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'})
 if(!r.ok)throw Error('读信失败')
 return r.json()
}
async function liveBoard(signal){
 const entries=[]
 for(let offset=0;offset<5000;offset+=100){
  const data=await get(origin+'/api/board'+(offset?'?offset='+offset:''),signal)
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
 let parts=[null,null],active,stamp=0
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
  let left=2,miss=0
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
    data.failed=miss===2||miss===1&&!parts[1]&&!data.entries.length
    data.partial=!!miss&&!data.failed
    stamp=Date.now()-(miss?48000:0)
   }
   if(changed||!left)onUpdate(data,changed)
  }
  ac.signal.addEventListener('abort',()=>clearTimeout(stop),{once:true})
  take(1,get(archive,ac.signal).then(readBoard))
  take(0,liveBoard(ac.signal))
 }
 return {load,cancel,data}
}
export function unfold(node){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  node.animate?.([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:185,easing:'ease-out'})
}

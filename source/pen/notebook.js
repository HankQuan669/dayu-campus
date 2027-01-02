import {deviceRequest} from '../community/draft.js'
import {waterKey,validPage} from './store.js'
import {fresh} from './paint.js'
const schema='dayu.blackboards.1'
// 只读写独立的笔迹库。即使离线存储被禁用，也留一份会话副本，方便带走。
export function notebook(){
 const pages=new Map(),backlog=new Map()
 let revision=0,loading,canSave=true
 function refresh(){
  if(loading)return loading
  const start=revision
  return loading=deviceRequest('inkRead').then(r=>{
   if(!(canSave=r.ok&&Array.isArray(r.values))||revision!==start||backlog.size)return
   const data=new Map(r.values.map(v=>[v.key,v]))
   for(const [key,page]of pages)if(page.unsaved)data.set(key,page)
   pages.clear();for(const [key,page]of data)pages.set(key,page)
   revision++
  }).finally(()=>{loading=null})
 }
 function set(key,items){
  const ops=waterKey(key)?fresh(items):items
  const page=pages.get(key)||{key,stamp:''}
  if(!validPage({key,ops}))return Promise.resolve({ok:false,excess:true})
  revision++
  page.ops=ops;page.unsaved=true
  pages.set(key,page)
  const write=async()=>{
   if(page.ops!==ops)return {}
   const result=await deviceRequest('inkWrite',{key,ops,stamp:page.stamp})
   if(result.ok){
    page.stamp=result.stamp
    if(page.ops===ops){
     page.unsaved=false
     if(!ops.length)pages.delete(key)
    }
   }
   return result
  }
  const task=(backlog.get(key)||Promise.resolve()).then(write)
  backlog.set(key,task)
  task.finally(()=>{if(backlog.get(key)===task)backlog.delete(key)})
  return task
 }
 function read(key){return fresh(pages.get(key)?.ops||[])}
 function backup(){
  const boards=[]
  for(const [key,p]of pages)if(!waterKey(key)&&p.ops.length)boards.push({key,ops:p.ops})
  return {schema,boards}
 }
 async function merge(file){
  if(!file||file.size>64*1024*1024)throw Error()
  const data=JSON.parse(await file.text())
  if(data?.schema!==schema||!Array.isArray(data.boards)||data.boards.length>500||
   data.boards.some(p=>!validPage(p)||waterKey(p.key))||
   new Set(data.boards.map(p=>p.key)).size!==data.boards.length)throw Error()
  const counts={added:0,untouched:0,failed:0}
  await refresh()
  for(const {key,ops}of data.boards){
   if(pages.has(key)||!ops.length){counts.untouched++;continue}
   const res=await set(key,ops)
   if(res.conflict){pages.delete(key);counts.untouched++}
   else if(res.ok)counts.added++
   else counts.failed++
  }
  return counts
 }
 // 合并时先比对本机读到的版本，持久化成功后再换内存里的板书。
 async function adopt(key,expected,ops){
  if(waterKey(key)||!validPage({key,ops})||backlog.has(key))return false
  const prior=pages.get(key)
  if(prior?.unsaved||(prior?.stamp||'')!==expected)return false
  const result=await deviceRequest('inkWrite',{key,ops,stamp:expected})
  if(!result.ok){await refresh();return false}
  pages.set(key,{key,ops,stamp:result.stamp})
  revision++
  return true
 }
 return {pages,set,read,refresh,backup,merge,adopt,get revision(){return revision},get loading(){return loading},get canSave(){return canSave}}
}

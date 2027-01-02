import {roomFor} from '../storage.js'
import {validPage,waterKey} from './store.js'
// 只保存同游中真正改过的黑板，独立于个人笔迹。相册没有水迹、昵称、房间口令或纸条字段。
const prefix='dayu.classwork/',table='notebooks',dbName='dayu-collective-chalk'
let current
function connect(){
 if(!current)current=new Promise((resolve,reject)=>{
  const req=indexedDB.open(dbName,1)
  req.onupgradeneeded=()=>req.result.createObjectStore(table,{keyPath:'id'})
  req.onerror=req.onblocked=()=>reject(Error())
  req.onsuccess=()=>{
   req.result.onversionchange=()=>{req.result.close();current=null}
   resolve(req.result)
  }
 })
 return current
}
const exact=id=>typeof id==='string'&&/^[0-9a-f]{24}$/.test(id)
function check(row){
 const boards=row?.boards
 return exact(row?.id)&&Number.isSafeInteger(row.time)&&row.time>0&&
  Array.isArray(boards)&&boards.length>0&&boards.length<=450&&
  boards.every(p=>p&&validPage(p)&&!waterKey(p.key)&&p.ops.length)&&
  new Set(boards.map(p=>p.key)).size===boards.length&&JSON.stringify(boards).length<1550000
}
function fallback(item,remove,id){
 const s=window.localStorage
 if(remove)s.removeItem(prefix+id)
 else if(item){
  const prior=JSON.parse(s.getItem(prefix+id))
  if(prior?.kept&&!item.kept)return {ok:false}
  s.setItem(prefix+id,JSON.stringify(item))
 }else{
  const values=[]
  for(let i=0;i<s.length;i++){
   const key=s.key(i)
   if(key?.startsWith(prefix))try{values.push(JSON.parse(s.getItem(key)))}catch{}
  }
  return {ok:true,values:values.filter(check)}
 }
 return {ok:true}
}
export async function collection(action,value){
 try{
  const remove=action==='classDrop',save=action==='classSave'
  if(!remove&&!save&&action!=='classList')return {ok:false}
  if((save||remove)&&!exact(value?.id))return {ok:false}
  if(save&&!check(value))return {ok:false}
  const item=save?{id:value.id,time:value.time,kept:value.kept===true,boards:value.boards.map(p=>({key:p.key,ops:p.ops}))}:null
  if(item&&!await roomFor(JSON.stringify(item).length*2,true))return {ok:false,full:true}
  const db=await connect().catch(()=>null)
  if(!db)return fallback(item,remove,value?.id)
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(table,item||remove?'readwrite':'readonly'),s=tx.objectStore(table)
   let result={ok:true}
   tx.oncomplete=()=>resolve(result)
   tx.onerror=tx.onabort=()=>reject(Error())
   if(remove){s.delete(value.id);return}
   if(item){
    const q=s.get(item.id)
    q.onsuccess=()=>{
     if(!q.result?.kept||item.kept)s.put(item)
     else result={ok:false}
    }
   }else{
    const q=s.getAll()
    q.onsuccess=()=>{result.values=q.result.filter(check)}
   }
  })
 }catch{return {ok:false}}
}

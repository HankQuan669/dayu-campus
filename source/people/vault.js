// 首次办卡用 add 防止两个欢迎页互相覆盖。主动修改只更新同一个 student 键。
const dbName='dayu-personal',table='saved',prefix='dayu.local.v1.'
let dbReady,mode,bucket=new Map()
const issue='student'
// 旧版自动更新文件的外壳不会随场景一起替换。它只允许初次写入校牌，
// 另有本机的两组数组可更新。用一条有独立类型的本机记录保存后续修改，
// 读取时拆开，绝不传入门牌、角色包或对外的标注数据。
const legacyType='dayu.local.student-edit.1'
function splitLocal(input){
 const {student,rooms=[]}=input
 const saved=rooms.find(q=>q?.schema===legacyType)?.card
 if(!saved)return input
 const match=student&&saved.schema==='dayu.student.1'&&saved.created===student.created&&saved.updated>(student.updated||0)
 return {...input,student:match?saved:student,rooms:rooms.filter(q=>q?.schema!==legacyType)}
}
function database(){
 return dbReady??=new Promise((ok,fail)=>{
  let q=indexedDB.open(dbName,1)
  q.onupgradeneeded=()=>q.result.createObjectStore(table)
  q.onerror=()=>fail(q.error)
  q.onblocked=()=>fail(Error('数据库忙'))
  q.onsuccess=()=>{const db=q.result;db.onversionchange=()=>{db.close();dbReady=null};ok(db)}
 })
}
function makeTx(db,type,fn){
 return new Promise((ok,fail)=>{
  const tx=db.transaction(table,type)
  let req=fn(tx.objectStore(table))
  tx.oncomplete=()=>ok(req?.result)
  tx.onabort=()=>fail(tx.error||Error('操作未能保存'))
 })
}
async function select(){
 if(!mode){
  try{
   await database()
   mode='db'
  }catch{
   try{localStorage.getItem(prefix+issue);mode='local'}
   catch{mode='memory'}
  }
 }
 return mode
}
function sizeOf(v){return JSON.stringify(v).length}
export async function access(cmd,value){
 const isProfile=cmd==='seal'||cmd==='revise'
 const write=isProfile||cmd==='peers'||cmd==='rooms'
 if(!write&&cmd!=='read')throw Error('不支持的操作')
 const key=isProfile?issue:cmd
 if(write&&(!value||typeof value!=='object'||sizeOf(value)>3000000||!isProfile&&!Array.isArray(value)))throw Error('数据格式或大小不符合要求')
 let route=await select()
 async function get(k){
  if(route==='db')return makeTx(await database(),'readonly',s=>s.get(k))
  if(route==='memory')return bucket.get(k)
  return JSON.parse(localStorage.getItem(prefix+k)||'null')
 }
 async function set(){
  if(route==='db'){
   const db=await database()
   if(cmd==='seal'){
    try{await makeTx(db,'readwrite',s=>s.add(value,key))}
    catch(e){if(e.name!=='ConstraintError')throw e}
   }else await makeTx(db,'readwrite',s=>s.put(value,key))
   return
  }
  if(cmd==='seal'&&await get(key))return
  if(route==='memory')bucket.set(key,value)
  else localStorage.setItem(prefix+key,JSON.stringify(value))
 }
 if(write){
  if(route==='local'&&navigator.locks)await navigator.locks.request(prefix+key,set)
  else await set()
  return {mode:route,item:await get(key)}
 }
 const [student,peers,rooms]=await Promise.all([get(issue),get('peers'),get('rooms')])
 const data=splitLocal({mode:route,student,peers:peers||[],rooms:rooms||[]})
 if(data.student!==student)await access('revise',data.student)
 return data
}
const isChild=()=>window.parent!==window&&document.querySelector('meta[name="dayu-host"]')?.content==='launcher'
export async function personal(cmd='read',value){
 if(!isChild())return access(cmd,value)
 if(document.querySelector('meta[name="dayu-can-revise"]'))return viaHost(cmd,value)
 if(cmd==='read')return splitLocal(await viaHost('read'))
 if(cmd!=='revise'&&cmd!=='rooms')return viaHost(cmd,value)
 const original=await viaHost('read')
 const data=splitLocal(original)
 const rows=cmd==='rooms'?value:data.rooms
 const card=cmd==='revise'?value:data.student
 if(card===original.student)return viaHost(cmd,value)
 const result=await viaHost('rooms',[...rows,{schema:legacyType,card}])
 const check=splitLocal({...original,rooms:result.item})
 if(cmd==='revise'&&check.student?.updated!==value.updated)throw Error('校牌没有保存')
 return {mode:result.mode,item:cmd==='rooms'?check.rooms:check.student}
}
function viaHost(cmd,value){
 return new Promise((ok,fail)=>{
  const pipe=new MessageChannel(),clear=()=>{clearTimeout(alarm);pipe.port1.close()}
  const alarm=setTimeout(()=>{clear();fail(Error('未能访问本地存档，请重新打开网页。'))},12000)
  pipe.port1.onmessage=e=>{
   clear()
   if(e.data?.ok)ok(e.data.output)
   else fail(Error('浏览器未能保存这次更改'))
  }
  parent.postMessage({type:'dy:personal',cmd,value},'*',[pipe.port2])
 })
}
export function receivePersonal(event,from,receipt){
 const p=event.ports[0]
 if(!p||!from||event.origin!=='null'||event.source!==from||event.data?.type!=='dy:personal')return
 access(event.data.cmd,event.data.value).then(async output=>{
  if(event.data.cmd==='read'&&receipt){
   const draft=await receipt()
   if(draft)output={...output,receipt:draft}
  }
  p.postMessage({ok:true,output})
 }).catch(()=>p.postMessage({ok:false})).finally(()=>p.close())
}

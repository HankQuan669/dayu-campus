// 不在键名中放版本号。目录和底片分开，打开图库时只读缩略图。
let shelf
const key='dayu.photographs',validId=x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x)
function open(){
 if(!shelf)shelf=new Promise((ok,no)=>{
  const req=indexedDB.open(key,1)
  req.onupgradeneeded=()=>{for(const name of ['cards','files'])req.result.createObjectStore(name)}
  req.onsuccess=()=>{
   const db=req.result
   db.onversionchange=()=>{db.close();shelf=null}
   ok(db)
  }
  req.onerror=req.onblocked=()=>no(req.error)
 })
 return shelf
}
const video=t=>/^video\/(webm|mp4)(;|$)/i.test(t)
function checked(data){
 const {id,meta,blob}=data,{site,model,at,w,h,type,code,thumb,seconds}=meta
 if(!validId(id)||!['phone','ccd','slr'].includes(model)||!['new','old'].includes(site)||
  !(blob instanceof Blob)||blob.size<1||blob.type!==type||
  (!video(type)&&type!=='image/png')||!(thumb instanceof Blob)||thumb.type!=='image/jpeg'||thumb.size>500000||
  typeof code!=='string'||code.length>144||![w,h,at,seconds].every(Number.isSafeInteger)||at<1||at>9e12||
  w<1||h<1||w>8192||h>8192||seconds<0)throw Error()
 return {id,site,model,at,w,h,type,code:video(type)?'':code,thumb,seconds,size:blob.size}
}
import {roomFor} from '../storage.js'
export async function localPhoto(action,data){
 try{
  const db=await open(),get=action==='photoFile',all=action==='photoList'
  if(get&&!validId(data))return {ok:false}
  const meta=action==='photoSave'?checked(data):null
  if(meta&&!await roomFor(meta.size+meta.thumb.size,true))return {ok:false,full:true}
  const tx=db.transaction(['cards','files'],get||all?'readonly':'readwrite')
  const cards=tx.objectStore('cards'),files=tx.objectStore('files')
  let q
  if(get)q=files.get(data)
  else if(all)q=cards.getAll()
  else if(action==='photoSave'){
   cards.add(meta,meta.id);files.add(data.blob,meta.id)
  }else if(action==='photoDrop'&&Array.isArray(data)&&data.length<=5000&&data.every(validId)){
   for(const id of data){cards.delete(id);files.delete(id)}
  }else return {ok:false}
  return await new Promise(resolve=>{
   tx.oncomplete=()=>resolve({ok:true,value:q?.result})
   tx.onabort=()=>resolve({ok:false,full:tx.error?.name==='QuotaExceededError'})
  })
 }catch{shelf=null;return {ok:false}}
}

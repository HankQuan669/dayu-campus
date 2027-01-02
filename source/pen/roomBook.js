import {validPage,waterKey} from './store.js'
import {fresh} from './paint.js'
// 同游有自己的纸面和时钟。房主为落笔排定顺序；每个人的撤销只改变自己的记录。
// 只收已经确认的笔画。输入框中的文字、私人的旧板书与本机存档不在这里读取。
const keyOK=key=>typeof key==='string'&&key.length<64&&validPage({key,ops:[]})
const realId=n=>Number.isInteger(n)&&n>=0&&n<=1000000
const managesBoard=a=>['clean','restore','sheet','rub'].includes(a?.[0])
const reset=a=>a[0]==='clean'||a[0]==='restore'
function allowed(key,a){
 if(!Array.isArray(a))return false
 if(reset(a))return a.length===1
 if(a[0]==='sheet')return !waterKey(key)&&a.length===2&&a[1]?.length>0&&validPage({key,ops:a[1]})
 return validPage({key,ops:[a]})
}
function lighten(op){
 if(!op||op[2].length<=100)return op
 const [tool,size,line]=op,v=[]
 for(let i=0;i<50;i++){
  const j=Math.round(i*(line.length/2-1)/49)*2
  v.push(line[j],line[j+1])
 }
 return tool==='water'?[tool,size,v,op[3]]:[tool,size,v]
}
function picture(rows){
 let ops=[]
 for(const [,op,off]of rows){
  if(off)continue
  if(reset(op))ops=op[0]==='clean'?[op]:[]
  else if(op[0]==='sheet')ops=ops.concat(op[1])
  else ops.push(op)
 }
 return ops
}
const volume=rows=>JSON.stringify(rows).length
const current=(a,t,host)=>{
 if(a?.[0]!=='water')return a
 if(!Number.isSafeInteger(a[3]))return null
 return [a[0],a[1],a[2],Date.now()-(host?0:Math.min(390001,Math.max(0,t-a[3])))]
}

export function roomBook({host,self,send,label,activity}){
 const previews=new Map()
 const pages=new Map(),pads=new Map(),desks=new Map(),draft=new Map(),waiting=new Map()
 let revision=0,listener,used=0,last=0,ready=host,done,closed=false,penTime=0
 let joining=new Promise(resolve=>{done=resolve})
 const call=(key,what,msg)=>listener?.(key,what,msg)
 const read=key=>fresh(pages.get(key)?.ops||[])
 const revisionOf=key=>pads.get(key)?.version||0
 function assign(key,rows,version){
  const weight=volume(rows)
  const total=used-(pads.get(key)?.weight||0)+weight
  if(weight>860000||total>1400000||rows.length>2048)return false
  const ops=picture(rows)
  if(!validPage({key,ops}))return false
  used=total
  pads.set(key,{rows,weight,version})
  if(ops.length)pages.set(key,{key,ops})
  else pages.delete(key)
  revision++
  call(key,'change')
  return true
 }
 function watch(key,id){
  const before=desks.get(id)
  if(before===key)return
  draft.delete(id)
  if(key)desks.set(id,key)
  else desks.delete(id)
  if(before)call(before,'focus')
  if(key)call(key,'focus')
  activity?.(id,key)
 }
 function preview(key,id,op){
  if(op)draft.set(id,{key,op,expires:Date.now()+2350})
  else draft.delete(id)
  call(key,'live')
 }
 function refuse(key,id,msg){
  if(!host)return false
  const packet=['no',key,id,msg]
  if(id===self())call(key,'error',msg)
  else send(packet,id)
  draft.delete(id)
  send(['live',key,id,null])
  return true
 }
 function modify(kind,key,id,op,version){
  const prior=pads.get(key),rows=prior?.rows||[]
  let next=rows.slice()
  if(kind==='add'){
   if(!allowed(key,op))return false
   if(host&&id!==self()){
    if(managesBoard(op))return refuse(key,id,'只有房主能擦板、还原或合并整页。')
    const mine=rows.filter(r=>r[0]===id&&!r[2])
    const weight=volume([...mine,[id,op,0]])
    let all=weight
    for(const [other,pad] of pads)if(other!==key)all+=volume(pad.rows.filter(r=>r[0]===id))
    if(mine.length>=480||weight>210000||all>360000)return refuse(key,id,'已写满个人份额。请先保存，给同学留些位置。')
   }
   if(op[0]==='sheet'&&revisionOf(key)!==version)return refuse(key,id,'板面刚刚有变化。请重新预览，再决定是否合并。')
   if(id===self())waiting.get(key)?.shift()
   draft.delete(id)
   next=next.filter(r=>r[0]!==id||!r[2])
   next.push([id,op,0])
  }else{
   const undo=kind==='undo'
   const idx=undo?rows.findLastIndex(r=>r[0]===id&&!r[2]):rows.findIndex(r=>r[0]===id&&r[2])
   if(idx<0)return host
   next[idx]=[id,rows[idx][1],undo?1:0]
  }
  const n=revisionOf(key)+1
  if(!assign(key,next,n)){
   if(host&&kind==='add'&&reset(op)&&assign(key,[[id,op,0]],n)){
    send(['init',key,0,[[id,op,0]],n]);return true
   }
   return refuse(key,id,'房间的笔迹太多，请保存图片后清理这块板。')
  }
  if(host)send([kind,key,id,op,version])
  return true
 }
 function receive(from,cmd,t=Date.now()){
  if(closed||!Array.isArray(cmd)||cmd.length>5)return false
  const [kind,key,by,payload,version]=cmd
  const id=host?from:by
  if(!realId(id)||host&&id!==by)return false
  if(!host&&kind==='ready'){
   if(ready)return false
   ready=true;done();call(null,'ready');return true
  }
  if(kind==='watch'){
   if(key!==''&&!keyOK(key))return false
   if(!host&&id===self())return true
   watch(key,id)
   if(host)send(['watch',key,id])
   return true
  }
  if(!keyOK(key))return false
  if(!host&&kind==='init'){
   if(!Number.isSafeInteger(version)||!Array.isArray(payload)||payload.length>2048)return false
   const rows=[]
   for(const row of payload){
    if(!Array.isArray(row)||row.length!==3||!realId(row[0])||![0,1].includes(row[2]))return false
    const op=current(row[1],t,false)
    if(!allowed(key,op))return false
    rows.push([row[0],op,row[2]])
   }
   return assign(key,rows,version)
  }
  if(!host&&kind==='no'&&typeof payload==='string'&&payload.length<120){
   waiting.delete(key);call(key,'error',payload);return true
  }
  if(host&&desks.get(id)!==key)return refuse(key,id,'请在打开的板面上书写。')
  if(kind==='live'){
   if(!host&&id===self())return true
   const op=payload===null?null:current(payload,t,host)
   if(payload!==null&&(!allowed(key,op)||!['water','draw','rub'].includes(op[0])||op[2].length>100))return false
   if(host){
    const now=Date.now()
    if(op&&managesBoard(op)||now-(previews.get(id)??0)<66&&op)return true
    if(!op&&!draft.has(id))return true
    previews.set(id,now)
   }
   preview(key,id,op)
   if(host)send(['live',key,id,op])
   return true
  }
  if(!['add','undo','redo'].includes(kind))return false
  return modify(kind,key,id,kind==='add'?current(payload,t,host):null,Number.isSafeInteger(version)?version:null)
 }
 function request(kind,key,op,version){
  const id=self()
  if(!ready||closed||id<0||desks.get(id)!==key)return false
  if(kind==='add'&&(!allowed(key,op)||!host&&managesBoard(op)))return false
  if(host)return modify(kind,key,id,op,version)
  if(kind==='add'){
   const prev=waiting.get(key)||[]
   if(prev.length>=80)return false
   waiting.set(key,[...prev,op])
  }
  send([kind,key,id,op,version])
  call(key,'local')
  return true
 }
 function working(key,op){
  const id=self()
  if(!ready||closed||desks.get(id)!==key||id<0)return
  const now=Date.now()
  if(op&&now-penTime<95)return
  penTime=op?now:0
  send(['live',key,id,lighten(op)])
 }
 function focus(key){
  if(closed||!ready||self()<0||key&&!keyOK(key))return
  const id=self()
  if((desks.get(id)||'')===key)return
  watch(key,id)
  send(['watch',key,id])
 }
 function snapshot(to){
  for(const [key,p]of pads)send(['init',key,0,p.rows,p.version],to)
  for(const [id,key]of desks)send(['watch',key,id],to)
  send(['ready','',0],to)
 }
 function away(id){
  previews.delete(id)
  if(!desks.has(id))return
  watch('',id)
  if(host)send(['watch','',id])
 }
 function tick(now){
  if(now-last<550)return
  last=now
  for(const [id,p]of draft)if(p.expires<now)preview(p.key,id,null)
  for(const [key,p]of pads)if(waterKey(key)){
   const rows=p.rows.filter(([,op])=>op[0]!=='water'||now-op[3]<390000)
   if(rows.length!==p.rows.length)assign(key,rows,p.version)
  }
 }
 function history(key){
  const mine=(pads.get(key)?.rows||[]).filter(r=>r[0]===self())
  return {undo:mine.some(r=>!r[2])||!!waiting.get(key)?.length,redo:mine.some(r=>r[2])}
 }
 function names(key){
  return [...desks].filter(([id,k])=>k===key&&id!==self()).map(([id])=>label(id))
 }
 function pencils(key){
  return Array.from(draft,([id,p])=>({...p,id,name:label(id)})).filter(p=>p.id!==self()&&p.key===key)
 }
 function clear(){
  done();ready=host
  if(!host&&!closed)joining=new Promise(resolve=>{done=resolve})
  used=0;previews.clear();pads.clear();pages.clear();desks.clear();draft.clear();waiting.clear()
  revision++;call(null,'reset')
 }
 return {shared:true,host,pages,read:key=>{
    const ops=waiting.get(key)
    return ops?.length?fresh(picture((pages.get(key)?.ops||[]).concat(ops).map(op=>[0,op,0]))):read(key)
   },revisionOf,request,working,focus,history,pencils,names,desks,
   snapshot,receive,tick,away,clear,
   refresh:()=>Promise.resolve(),
   pending:key=>!!waiting.get(key)?.length,
   listen:fn=>{listener=fn},
   stop(){closed=true;done();listener=null;draft.clear();waiting.clear()},
   get ready(){return ready&&!closed},
   get loading(){return ready?null:joining},
   get revision(){return revision}
 }
}

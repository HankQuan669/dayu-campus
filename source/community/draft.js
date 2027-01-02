import {decode as picture} from '../camera/negative.cjs'
import {localPhoto} from '../camera/shelf.js'
import {localInk} from '../pen/store.js'
import {collection} from '../pen/collections.js'
import {localDay,validDay} from './day.cjs'
import {checkSeal} from './mail.cjs'
import {letterPocket} from './pocket.js'
// 原草稿键保持不变，升级后仍可读回旧稿。
const key='dayu.letter.draft.v1'
const sizes={title:32,alias:16,contact:64,year:32,body:16384}
function checked(data){
 const value={}
 for(const [name,max] of Object.entries(sizes)){
  if(typeof data?.[name]!=='string'||data[name].length>max)throw Error()
  value[name]=data[name]
 }
 const started=Number.isSafeInteger(data.started)&&data.started>0&&data.started<=8640000000000000?data.started:0
 value.writtenOn=validDay(data.writtenOn)?data.writtenOn:started?localDay(started):''
 // 颜色是本机草稿的可选属性，旧版草稿和已封存的投递凭证仍按原样读取。
 if(typeof data.paperTone==='string'&&/^[红橙黄绿青蓝紫]$/.test(data.paperTone))value.paperTone=data.paperTone
 if(picture(data.shot))value.shot=data.shot
 value.started=started
 return value
}
// 两个校区及留言板共用本机阅读状态。只保存成功投递的两个可能公开编号。
const seenKey='dayu.letter.welcome.v1',sentKey='dayu.letter.sent.v1'
const validPair=pair=>Array.isArray(pair)&&pair.length===2&&pair.every(id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id))
// 与当前草稿分开保存。未收回执的信不会因后来编辑或写新信而被清掉。
// 历史正文不含联系方式。失败时保留原密封包，重试使用同一编号。
const copiesKey='dayu.letter.copies.v1'
const idPattern=/^[0-9a-f]{32}$/
const receiptPattern=/^DY-[A-F0-9]{16}$/
const copyFields=new Set(['draft','pending','received','public','forwarded'])
function copyData(input){
 const {id,state,receipt,at,packet}=input
 if(!idPattern.test(id)||!copyFields.has(state)||!Number.isSafeInteger(at))throw Error()
 const value=checked({...input.value,contact:''})
 const row={id,state,at,value}
 if(state==='received'||state==='public'){
  if(!receiptPattern.test(receipt))throw Error()
  row.receipt=receipt
 }else if(state!=='draft'){
  if(!validPair(packet?.refs)||packet.refs[1]!==id||!/^[0-9a-f]{64}$/.test(packet.digest))throw Error()
  row.packet={envelope:checkSeal(packet.envelope),refs:packet.refs,digest:packet.digest}
 }
 return row
}
function copies(store){
 const list=JSON.parse(store.getItem(copiesKey)||'[]')
 if(!Array.isArray(list))throw Error()
 return list.map(copyData)
}
function manage(store,action,input){
 let records=copies(store)
 if(action==='copies')return {ok:true,records}
 if(action==='forget'){
  if(!idPattern.test(input))throw Error()
  records=records.filter(r=>r.id!==input)
 }else{
  const next=copyData(input)
  const prior=records.find(r=>r.id===next.id)
  if(prior?.receipt&&!next.receipt)return {ok:true,records}
  if(prior?.state==='forwarded'&&next.state==='pending')return {ok:true,records}
  // 只轮替普通草稿和已收信的副本，未确认的投递由写信人自己清理。
  let n=0,d=0
  records=[next,...records.filter(r=>r.id!==next.id)].filter(r=>
   r.state==='draft'?++d<=8:r.receipt?++n<=20:true)
 }
 const text=JSON.stringify(records)
 // 已有待寄信不轮替，超预算时保留所有旧稿和重试、取回回执的能力。
 if(action!=='forget'&&(text.length>640*1024||records.filter(r=>r.packet).length>48)){
  const old=store.getItem(copiesKey)||'[]'
  if(text.length>old.length&&!records[0]?.receipt)return {ok:false,full:true}
 }
 store.setItem(copiesKey,text)
 return {ok:store.getItem(copiesKey)===text,records}
}

function archiveDraft(store,value){
 if(!value.title&&!value.body)return false
 const {title,body,alias,year,writtenOn}=value
 if(copies(store).some(({value:v})=>v.body===body&&v.title===title&&v.alias===alias&&v.year===year&&v.writtenOn===writtenOn))return false
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 if(!manage(store,'keep',{id,state:'draft',at:Date.now(),value}).ok)throw Error()
 return true
}
function library(store,action,pair){
 let first=false,refs=[]
 if(action==='openMailbox'){
  first=!store.getItem(seenKey)
  if(first)store.setItem(seenKey,'1')
 }
 try{
  const saved=JSON.parse(store.getItem(sentKey))
  if(Array.isArray(saved))refs=saved.filter(validPair)
 }catch{}
 if(action==='saveLetter'){
  if(!validPair(pair))return {ok:false}
  refs=[pair,...refs.filter(r=>r[0]!==pair[0])].slice(0,500)
  store.setItem(sentKey,JSON.stringify(refs))
 }
 return {ok:true,first,refs}
}
// 短笺与答题卡各存一份，只清除收到回执的原稿。
function slipDraft(store,action,draft){
 const key='dayu.slip.v1'
 const checked=d=>{
  if(!d||typeof d.tone!=='string'||!(/^[红橙黄绿青蓝紫]$/).test(d.tone))throw Error()
  for(const [k,n] of [['body',1024],['alias',16],['year',32]])if(typeof d[k]!=='string'||d[k].length>n)throw Error()
  return {tone:d.tone,body:d.body,alias:d.alias,year:d.year}
 }
 if(action==='slipRead'){
  const data=store.getItem(key)
  return {ok:true,value:data?checked(JSON.parse(data)):null}
 }
 const text=JSON.stringify(checked(draft))
 if(action==='slipSave')store.setItem(key,text)
 if(action==='slipSent'&&text===store.getItem(key))store.removeItem(key)
 return {ok:true}
}
import {nextLetter} from './rotation.cjs'
function access({action,draft}){
 if(action==='drawLetter')return nextLetter(draft)
 try{
  const store=window.localStorage
  if(['slipRead','slipSave','slipSent'].includes(action))return slipDraft(store,action,draft)
  if(['openMailbox','listLetters','saveLetter'].includes(action))return library(store,action,draft)
  if(['copies','keep','forget'].includes(action))return manage(store,action,draft)
  if(action==='read'){
   const text=store.getItem(key)
   if(!text)return {ok:true,value:null}
   const value=checked(JSON.parse(text))
   if(value.contact){
    value.contact=''
    if(store.getItem(key)===text)store.setItem(key,JSON.stringify(value))
   }
   return {ok:true,value}
  }
  const value=checked({...draft,contact:''}),text=JSON.stringify(value),old=store.getItem(key)
  const prior=old?checked({...JSON.parse(old),contact:''}):null
  let archived=false
  if(action==='save'||action==='discard'||action==='restore'){
   // 整段误删、覆盖旧稿或换稿前留一份。普通输入仍只写当前草稿。
   if(prior&&(action!=='save'||prior.started!==value.started&&prior.started||
      prior.body&&(!value.body||prior.body.length-value.body.length>=12||
       (prior.body.length>=12&&!prior.body.startsWith(value.body.slice(0,10))&&!value.body.includes(prior.body.slice(0,10))))))
    archived=archiveDraft(store,prior)
   if(action==='discard')store.removeItem(key)
   else store.setItem(key,text)
   if(store.getItem(key)!==(action==='discard'?null:text))throw Error()
  }else if(action==='sent'){
   // 只清除收到回执的那一稿，保留另一标签页后写的新信。
   if(prior&&JSON.stringify(prior)===text)store.removeItem(key)
  }else return {ok:false}
  return {ok:true,archived}
 }catch{return {ok:false}}
}
// 漫游运行在不允许直接访问 localStorage 的隔离页里。只为当前场景打开独立消息通道。
function fromDevice(data,done){
 if(['photoSave','photoFile','photoList','photoDrop'].includes(data.action))localPhoto(data.action,data.draft).then(done)
 else if(data.action==='inkRead'||data.action==='inkWrite')localInk(data.action,data.draft).then(done)
 else if(['classList','classSave','classDrop'].includes(data.action))collection(data.action,data.draft).then(done)
 else done(access(data))
}
export function receiveDraft(event,scene){
 const port=event.ports[0]
 if(!port||!scene||event.source!==scene||event.origin!=='null'||event.data?.type!=='dy:letter-draft')return
 port.onmessage=({data})=>{if(data)fromDevice(data,result=>port.postMessage({...result,id:data.id}))}
 port.postMessage({ok:true})
}
let bridge
export function deviceDraft(){
 if(parent===window||location.href.split('#')[0]!=='about:srcdoc'||document.querySelector('meta[name="dayu-host"]')?.content!=='launcher'){
  return (action,draft,done)=>fromDevice({action,draft},done)
 }
 if(bridge)return bridge
 const {port1,port2}=new MessageChannel()
 let serial=0
 const requests=new Map()
 port1.onmessage=({data})=>{
  const call=requests.get(data?.id)
  if(!call)return
  clearTimeout(call.timer);requests.delete(data.id)
  call.done(data)
 }
 parent.postMessage({type:'dy:letter-draft'},'*',[port2])
 bridge=(action,draft,done)=>{
  const id=++serial
  const timer=setTimeout(()=>{requests.delete(id);done({ok:false})},action.startsWith('photo')?30000:3000)
  requests.set(id,{done,timer})
  port1.postMessage({action,draft,id})
 }
 return bridge
}
export function deviceRequest(action,draft=null){
 return new Promise(resolve=>deviceDraft()(action,draft,resolve)).catch(()=>({ok:false}))
}
export function draftSession(guide,fields,clock,apply){
 const storage=deviceDraft()
 const badge=document.createElement('span'),reset=document.createElement('button')
 badge.className='draftState'
 badge.setAttribute('role','status')
 reset.className='discardDraft'
 reset.type='button'
 reset.textContent='清空草稿'
 reset.hidden=true
 guide.append(badge,reset)
 let revision=0,active=false,confirming=0
 const snapshot=()=>checked({...Object.fromEntries(Object.entries(fields).map(([name,el])=>[name,el.value])),
  started:clock.started,paperTone:fields.body.dataset.paperTone})
 const pocket=letterPocket(guide,{
  snapshot,
  load:done=>storage('copies',null,done),
  forwarded:(row,done)=>{
   storage('saveLetter',row.packet.refs,()=>{})
   storage('keep',{...row,state:'forwarded',at:Date.now()},done)
  },
  forget:(id,done)=>storage('forget',id,done),
  restore:(value,done)=>{
   if(!active)return
   const current=++revision
   const full={...value,started:value.started||Date.now()}
   const old=snapshot()
   if(value.title===old.title&&value.body===old.body&&value.alias===old.alias&&value.year===old.year)full.contact=old.contact
   storage('restore',{...full,contact:''},answer=>{
    if(current!==revision||!active)return
    if(answer.ok){
     cancelReset();clock.set(full.started);apply(full)
     reset.hidden=false;status('已恢复本机草稿');pocket.refresh()
     fields.body.dispatchEvent(new Event('input',{bubbles:true}))
    }
    done(answer.ok)
   })
  }
 })
 const empty=data=>!Object.keys(fields).some(k=>data[k])
 function status(message,failed=false){
  badge.textContent=message
  badge.classList.toggle('failed',failed)
  if(failed)pocket.warn('当前草稿未能保存。请点「复制原文」或「保存原文」，确认留存后再离开。')
 }
 function request(action,value,message){
  const current=++revision
  storage(action,value?{...value,contact:''}:null,result=>{
   if(current!==revision||!active)return
   if(!result.ok){
    status('本机存储不可用，请复制留存',true)
    return
   }
   if(action==='read'){
    if(result.value&&JSON.stringify(result.value)!==JSON.stringify({...snapshot(),contact:''})){
     clock.set(result.value.started)
     apply(result.value)
     message='已恢复本机草稿'
    }else if(!result.value&&!empty(snapshot())){
     // 另一页投递后这里可能还在阅读或修改。不要用空内容覆盖。
     message='本机草稿已在其他页面清除'
    }
    reset.hidden=empty(snapshot())
   }
   if(result.archived||action==='sent')pocket.refresh()
   if(action!=='read')pocket.clear()
   status(message)
  })
 }
 function cancelReset(){
  clearTimeout(confirming);confirming=0
  reset.textContent='清空草稿'
 }
 reset.onclick=()=>{
  if(!confirming){
   reset.textContent='确认清空？'
   confirming=setTimeout(cancelReset,4000)
   return
  }
  cancelReset()
  const last=snapshot()
  clock.set(0)
  apply(Object.fromEntries(Object.keys(fields).map(k=>[k,''])))
  reset.hidden=true
  request('sent',last,'本页草稿已清空')
 }
 return {
  open(enabled){
   active=enabled
   if(!active){revision++;return}
   this.refresh()
  },
  refresh(){
   if(!active)return
   pocket.refresh()
   request('read',null,empty(snapshot())?'草稿随输入存到本机':'草稿已存本机')
  },
  recover(){
   if(active){pocket.refresh();pocket.open(true)}
  },
  save(){
   if(!active)return
   cancelReset()
   if(!clock.started&&(fields.body.value||fields.title.value))clock.set(Date.now())
   if(clock.started){
    const first=localDay(clock.started)
    if(!fields.writtenOn.value)fields.writtenOn.value=first
    if(fields.writtenOn.value===first&&!Object.keys(sizes).some(k=>fields[k].value))fields.writtenOn.value=''
   }
   const value=snapshot()
   reset.hidden=empty(value)
   if(reset.hidden)clock.set(0)
   request(reset.hidden?'discard':'save',value,reset.hidden?'草稿随输入存到本机':'草稿已存本机，联系方式不保存')
  },
  sent(){
   request('sent',snapshot(),'已投递')
   fields.writtenOn.value=''
   clock.set(0)
  }
 }
}

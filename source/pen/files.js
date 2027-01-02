import {deviceRequest} from '../community/draft.js'
import {combine,sample} from './combine.js'
import {waterKey} from './store.js'

const shelf=`<header><h2>同游板书</h2><button data-files="back">稍后再选</button></header>
 <p data-about></p><div data-view>
 <div class="albumSelectors"><select aria-label="同游记录"></select><select aria-label="选择黑板"></select></div>
 <div class="albumPair">
  <figure><figcaption>本机</figcaption><canvas></canvas></figure>
  <figure><figcaption>同游</figcaption><canvas></canvas></figure>
 </div>
 <p data-reason></p>
 <figure class="albumNext"><figcaption>合并预览</figcaption><canvas></canvas></figure>
 <footer>
  <button data-files="merge">合并这块</button><button data-files="all">合并无冲突的板</button>
  <button data-files="keep">只留副本</button><button data-files="image">保存图片</button>
  <button data-files="json">备份整次</button><button data-files="drop">删除副本</button>
 </footer></div>
 <p role="status" aria-live="polite"></p>`
const letter={guang:'光华楼',li:'丽泽楼',ying:'萤竹楼',mei:'梅国楼',westclass:'萤竹楼',eclass:'丽泽楼',emei:'梅国楼'}
function place(key){
 const [site,b,room,side]=key.split('/')
 return (site==='old'?'老校区 · ':'新校区 · ')+letter[b.replace(/N$/,'')]+(site==='new'?b.endsWith('N')?'北楼':'南楼':'')+
  ' '+room+(side==='front'?'':side==='left'?' · 左板':' · 右板')
}
const day=time=>new Date(time).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',year:'numeric',hour12:false})
import {saveMedia as save} from '../save-media.js'
const freshId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')

export function collectionsUI(personal,find,dirty){
 const dialog=document.createElement('dialog')
 dialog.id='inkShelf';dialog.innerHTML=shelf;dialog.setAttribute('aria-label','同游板书')
 document.body.append(dialog)
 const $=s=>dialog.querySelector(s),btn=name=>$('[data-files="'+name+'"]')
 const [list,boards]=dialog.querySelectorAll('select'),[before,after,next]=dialog.querySelectorAll('canvas')
 const note=t=>$('[role=status]').textContent=t
 const failures=new Map()
 let id='',pending,queue=Promise.resolve(),timer,rows=[],room,confirm=false,version,run=0,review=new Map(),working=false
 const picked=()=>rows.find(v=>v.id===list.value)
 const current=()=>review.get(boards.value)
 function persist(entry){
  queue=queue.then(async()=>{
   const res=entry.boards.length?await deviceRequest('classSave',entry):await deviceRequest('classDrop',{id:entry.id})
   if(!res.ok&&entry.boards.length)failures.set(entry.id,entry)
   else failures.delete(entry.id)
   return res.ok
  })
  return queue
 }
 function flush(){
  clearTimeout(timer)
  if(pending){persist(pending);pending=null}
  return queue
 }
 // 分次虚拟同游各存一份。只拷贝由房主确认过的笔画，未落下的笔、操作者、个人资料均不带入。
 let latest
 function capture(book){
  if(!id||!book.ready)return
  const pages=[]
  for(const [key,page]of book.pages)if(!waterKey(key)&&page.ops.length)pages.push({key,ops:page.ops})
  latest=pending={id,time:Date.now(),kept:false,boards:pages}
  if(!timer)timer=setTimeout(()=>{timer=0;flush()},260)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){flush();timer=0}})
 window.addEventListener('pagehide',flush)
 async function read(){
  await queue
  const res=await deviceRequest('classList')
  const data=new Map((res.values||[]).map(r=>[r.id,r]))
  for(const [k,v]of failures)data.set(k,v)
  data.delete(id)
  return [...data.values()].sort((a,b)=>b.time-a.time)
 }
 function title(n){return day(n.time)+' · '+n.boards.length+' 块 · '+(failures.has(n.id)?'仅此页':n.kept?'已留存':'待决定')}
 async function badge(){
  const button=document.getElementById('meetAlbums')
  if(!button)return
  const n=(await read()).filter(r=>!r.kept).length
  button.textContent='同游板书'+(n?' · '+n+' 次待决定':'')+' →'
 }
 function close(){
  ++run
  dialog.close();room=null;review.clear();rows=[]
  for(const c of [before,after,next])c.width=1
  dirty();badge()
 }
 btn('back').onclick=close
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!working)close()})
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 function reset(){
  confirm=false;btn('drop').textContent='删除副本';note('')
 }
 function preview(){
  reset()
  const entry=current()
  if(!entry)return
  const {key,personalOps,theirs,result}=entry,board=find(key)
  sample(before,key,personalOps,board);sample(after,key,theirs,board)
  if(result.ok)sample(next,key,result.next,board)
  $('.albumNext').hidden=!result.ok
  btn('merge').disabled=!result.ok
  const total=[...review.values()].filter(item=>item.result.ok).length
  btn('all').disabled=!total
  btn('all').textContent='合并无冲突的 '+total+' 块'
  btn('all').hidden=!!room||review.size<2
  btn('keep').hidden=!!room||picked()?.kept===true&&!failures.has(list.value)
  $('[data-reason]').textContent=result.why+'。'+(!board?'切换校区后可看带原板书的预览。':'')
  if(!room&&failures.has(list.value))note('此设备未能写入这份板书，请在关页前备份。')
 }
 function choose(select=''){
  review.clear()
  const collection=room?[{key:room.board.key,ops:room.book.read(room.board.key)}]:picked()?.boards||[]
  if(room)version=room.book.revisionOf(room.board.key)
  const options=[]
  for(const {key,ops}of collection){
   const personalOps=personal.read(key)
   const result=room?combine(key,ops,personalOps):combine(key,personalOps,ops)
   review.set(key,{key,personalOps,theirs:ops,result,stamp:personal.pages.get(key)?.stamp||''})
   options.push(new Option(place(key)+' · '+(result.ok?'可合并':'分开留'),key))
  }
  boards.replaceChildren(...options)
  if(review.has(select))boards.value=select
  preview()
 }
 list.onchange=()=>choose()
 boards.onchange=preview
 async function show(selected='',bring=null,done=null){
  if(working)return
  const n=++run
  room=bring
  if(!dialog.open)dialog.showModal()
  $('h2').textContent=bring?'带进同游房间':'同游板书'
  $('[data-view]').hidden=true
  dialog.setAttribute('aria-busy','true')
  $('[data-about]').textContent='正在读本机笔迹…'
  reset()
  const [data]=await Promise.all([bring?[]:read(),personal.refresh()])
  if(run!==n)return
  dialog.removeAttribute('aria-busy')
  rows=data
  const empty=!bring&&!rows.length
  $('[data-about]').textContent=bring?'确认后，同房同学都会看到这块黑板上的本机笔迹，并能留存。其他黑板不会分享。':
   empty?'还没有同游板书。和同学写过黑板，离开房间时就能在这里选怎么留。':
   '同游黑板已在本机单独存放。只合并不重叠的笔迹，有冲突的仍分开留着。副本里没有水迹和纸条。'
  btn('back').textContent=bring?'取消':empty?'返回':'稍后再选'
  if(empty)return
  list.hidden=!!bring
  for(const name of ['drop','json','image'])btn(name).hidden=!!bring
  btn('merge').textContent=bring?'确认分享这块':'合并这块到本机'
  list.replaceChildren(...rows.map(r=>new Option(title(r),r.id)))
  list.value=selected&&rows.some(v=>v.id===selected)?selected:(rows.find(r=>!r.kept)||rows[0])?.id||''
  $('[data-view]').hidden=false
  choose()
  dialog.scrollTop=0
  if(done)note(done)
 }
 async function keep(){
  const v=picked()
  const ok=await persist({...v,kept:true})
  if(ok){v.kept=true;list.selectedOptions[0].textContent=title(v);btn('keep').hidden=true}
  return ok
 }
 async function locked(fn){
  if(working)return
  working=true;dialog.inert=true;dialog.setAttribute('aria-busy','true')
  try{await fn()}finally{working=false;dialog.inert=false;dialog.removeAttribute('aria-busy')}
 }
 btn('keep').onclick=()=>locked(async()=>{reset();note(await keep()?'已单独保留。你的本机板书没有改动。':'保存失败，请下载备份。')})
 btn('drop').onclick=async()=>{
  if(!confirm){confirm=true;btn('drop').textContent='确定删除这次？';note('删除这一次同游副本。已合并的笔迹仍保留。');return}
  const id=list.value
  await locked(async()=>{
   const ok=(await deviceRequest('classDrop',{id})).ok
   if(ok||failures.has(id))failures.delete(id)
   else note('暂时未能删除。')
  })
  if(dialog.open)show()
 }
 btn('image').onclick=()=>after.toBlob(blob=>save(blob,'同游板书 · '+place(boards.value)+'.png'))
 btn('json').onclick=()=>save(new Blob([JSON.stringify({schema:'dayu.blackboards.1',boards:picked().boards})],{type:'application/json'}),'余中同游板书-'+new Date(picked().time).toISOString().slice(0,10)+'.json')
 function merge(all){
  if(room){
   const {book}=room,entry=current()
   if(!book.ready||!entry?.result.ok)return
   if(book.pending(entry.key)||version!==book.revisionOf(entry.key)){
    choose();note('房间里刚刚添了笔迹，请再看一眼。');return
   }
   if(book.request('add',entry.key,['sheet',entry.result.delta],version))close()
   else note('这块板暂时不能合并。')
   return
  }
  locked(async()=>{
   const work=all?[...review.values()]:[current()],k=boards.value
   let added=0,changed=0
   for(const {key,result,stamp}of work)if(result.ok){
    if(await personal.adopt(key,stamp,result.next))added++
    else changed++
   }
   const saved=added?await keep():true
   choose(k);dirty()
   note('合并了 '+added+' 块。'+(changed?'有 '+changed+' 块刚刚有了变化或未能存入，已跳过。':'')+(saved?'同游副本仍在。':'请另存同游备份。'))
  })
 }
 btn('merge').onclick=()=>merge(false)
 btn('all').onclick=()=>merge(true)
 return {
  show,refresh:badge,capture,bring:(board,book)=>show('',{board,book}),
  begin(){if(dialog.open)close();id=freshId();latest=null;timer=0},
  async end(prompt){
   if(room)close()
   const last=latest
   const saved=flush();id='';latest=null;timer=0
   if(!last?.boards.length)return
   await saved
   if(prompt&&!document.hidden&&!id&&!dialog.open)show(last.id)
   else badge()
  },
  get active(){return dialog.open}
 }
}

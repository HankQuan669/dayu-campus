import {personal} from './vault.js'
import {friends} from './peers.js'
import {readRole,normalize,address,key} from '../roles/profile.js'
import {byCode} from '../rooms/catalog.js'
import {readJSON,unique,locationOf,parse} from '../rooms/replies.js'
import {homeRooms,placementNote} from '../rooms/homerooms.js'
import {recollections} from '../rooms/memories.js'
const newRows=homeRooms.map(r=>({id:r.room,usage:r.label,year:r.inferred?'班级位置推演':'校友指认'}))
import {arrive,codeOf,groupNames,hangDoorNames} from '../rooms/doors.js'
import {choices} from './figure.js'
const el=id=>document.getElementById(id)
const on=(k,fn)=>el(k).onclick=fn
const text=(k,v)=>el(k).textContent=v
const msg=s=>text('clubNote',s)
const template='<div class="windowTop"><h2>校园同学录</h2><button class="icon" id="clubClose" aria-label="关闭同学录">×</button></div>'+
 '<nav id="clubNav"><button id="peerTab">同学</button><button id="meetTab">联机</button><button id="memoryTab">回忆门牌</button></nav>'+
 '<div id="peersPage"><p>把自己或朋友做好的角色卡带进校园。走近同学，可以打个招呼。</p>'+
 '<div class="clubActions"><button class="primary" id="chooseRole">导入角色包</button><button id="self">用我的形象</button><button id="openRole">制作角色卡 ↗</button></div>'+
 '<input id="roleInput" type="file" accept=".zip,.json" multiple hidden>'+
 '<div id="selfEdit" hidden><h3>把当年的自己留在这里</h3><p id="placeHere"></p><div class="twoInputs"><label>平时<select id="myIdle"></select></label><label>遇到同学<select id="myHi"></select></label></div>'+
 '<input id="myLine" placeholder="一句想说的话，选填" maxlength="65"><input id="myLine2" placeholder="再聊一句，选填" maxlength="65">'+
 '<div class="clubActions"><button class="primary" id="selfReady">放在校园里</button><button id="noSelf">取消</button></div></div>'+
 '<div id="peerList"></div><p>只在这台设备上显示。导入 ZIP 时仅读取模型设置、位置和台词，参考图不会进入游戏。</p></div>'+
 '<div id="memoryPage" hidden><div class="clubActions"><select id="memoSource" aria-label="门牌来源"><option value="class19">2019 级 · 2022 届回忆</option><option value="mine">我的标注</option><option value="none">隐藏回忆门牌</option></select></div><p id="memoIntro"></p>'+
 '<div class="clubActions"><button class="primary" id="chooseMemo">导入标注</button><select id="memoYear" aria-label="标注年份"></select><button id="emptyMemo">清空本机门牌</button></div>'+
 '<input id="memoInput" type="file" accept=".json,.txt" multiple hidden><div id="memoList"></div>'+
 '<p>个人门牌只在本机显示。实际分间未确认的位置先到附近地标。不同年份或不同说法会各自保留。</p></div>'+
 '<p id="clubNote" role="status"></p>'
export function club({open,close,travel,person,viewHere,mark,notify}){
 let state=null,w=null,v=null,removeSigns=null,showYear='',names=new Map(),wishes=[],privateRows=[],mine=null
 const dlg=el('club')
 dlg.innerHTML=template
 const source=()=>el('memoSource').value
 const rowsForSource=()=>source()==='class19'?(w?.data.id==='new'?newRows:recollections):source()==='mine'?privateRows:[]
 function tableRows(){return rowsForSource().filter(q=>!showYear||q.year===showYear)}
 function signs(){
  if(!w||!v)return
  removeSigns?.();names=groupNames(rowsForSource(),showYear)
  v.context.namePlates(names)
  removeSigns=hangDoorNames(w,v.scene,names)
  mark()
 }
 function update(){
  if(!v||!w)return
  v.friends?.dispose()
  v.friends=friends(w,v.scene,wishes,mark,v.context.field.actor)
  mark()
 }
 function setup(state0){
  state=state0
  if(state){
   wishes=[]
   for(let q of state.peers||[]){
    if(q?.id==='mute-examples')continue // 兼容旧版同学录的显示设置
    try{wishes.push(normalize(q,true))}catch{}
   }
   privateRows=unique(state.rooms||[])
   if(privateRows.length)el('memoSource').value='mine'
  }
 }
 function world(world0,viewer){
  if(w?.data.id!==world0?.data.id)showYear=''
  w=world0;v=viewer
  el('memoSource').options[0].textContent=w?.data.id==='new'?'新校区 · 班牌推演':'2019 级 · 2022 届回忆'
  if(v){update();signs()}
 }
 async function store(type,next){
  const output=await personal(type,next)
  if(type==='rooms'){privateRows=next;signs()}
  else{wishes=next;update()}
  list()
  return output.mode==='memory'?' 当前只在本次有效。':''
 }
 const safe=fn=>async(...args)=>{try{await fn(...args)}catch(e){msg(e.message||'没能保存。请检查浏览器的本机存储。')}}
 function row(label,detail,handler,remove,action='去找'){
  const d=document.createElement('div');d.className='clubRow'
  const card=document.createElement('div'),name=document.createElement('b'),desc=document.createElement('small')
  name.textContent=label;desc.textContent=detail;card.append(name,desc)
  const go=document.createElement('button');go.textContent=action;go.onclick=handler
  d.append(card,go)
  if(remove){
   const b=document.createElement('button');b.textContent='移除';b.className='remove'
   b.onclick=()=>{if(b.textContent==='确定')return remove();b.textContent='确定';setTimeout(()=>b.textContent='移除',4000)}
   d.append(b)
  }
  return d
 }
 function list(){
  const host=el('peerList');host.replaceChildren()
  for(let q of wishes){
   host.append(row(q.name,address(q.place)+' · '+choices.action[q.idle],async()=>{
    close()
    await travel(q.place.site,()=>{
     let other=v.friends?.others.find(t=>t.q.id===q.id)
     if(!other){notify('这里找不到合适的站位');return}
     if(v.hideNPCs)notify('已隐藏 NPC，点「显示 NPC」就能见到这位同学。')
     return other.cam
    })
   },safe(async()=>{
    await store('peers',wishes.filter(p=>p.id!==q.id))
    msg('已从本机校园移除。校牌和原文件保持不变。')
   })))
  }
  text('memoIntro',source()==='class19'?w?.data.id==='new'?placementNote:'这是校友回忆。入学、分班和后来返校的记录分开看，2024 年的考场号单独保留。':'可导入房间标注页导出的 JSON 或文字。选好年份后，点门牌去看。')
  const years=Array.from(new Set(rowsForSource().map(q=>q.year).filter(Boolean)))
  if(!years.includes(showYear))showYear=''
  el('memoYear').replaceChildren(new Option('所有年份',''),...years.map(s=>new Option(s,s)))
  el('memoYear').value=showYear
  el('emptyMemo').hidden=source()!=='mine'
  el('emptyMemo').disabled=!privateRows.length
  el('emptyMemo').textContent='清空本机门牌'
  const rows=tableRows(),view=el('memoList')
  view.replaceChildren()
  el('memoYear').hidden=source()==='none'
  if(!rows.length)view.textContent=source()==='none'?'楼里只显示基础门牌。':'还没有个人门牌。可以先在标注页点楼填几间。'
  for(let r of rows){
   let a=locationOf(r.id)
   let desc=[a.building.name,r.year,r.detail,r.guess?'记不准':''].filter(Boolean).join(' · ')
   const entry=row(r.id+' '+r.usage,desc,()=>{
    close()
    travel(a.building.site,()=>arrive(w,a,true))
   },null,a.building.wing&&!a.extra?'看门牌':'去附近')
   view.append(entry)
  }
 }
 function tab(isMemory=false){
  el('peersPage').hidden=isMemory;el('memoryPage').hidden=!isMemory
  el('selfEdit').hidden=true
  for(let name of ['peerTab','memoryTab'])el(name).setAttribute('aria-pressed',String(isMemory===(name==='memoryTab')))
  msg('');list()
 }
 function show(isMemory=false){
  if(!v||!state||dlg.open)return
  open()
  tab(isMemory);dlg.showModal();dlg.scrollTop=0
 }
 function personalRole(){
  let info=viewHere()
  mine={site:w.data.id,point:info.nearest.id,room:'',spot:0,face:0}
  let a=info.level
  if(a&&!a.s&&!a.roof){
   let {b,f,r}=a
   if(!r||r.kind==='S')r=b.levels[f].cells.filter(c=>c.key==='r'&&c.kind!=='-').sort((a,b2)=>Math.abs(a.x-info.x)-Math.abs(b2.x-info.x))[0]
   if(r){
    mine.room=codeOf(b,f,r)
    mine.spot=a.r?.open&&a.r.kind!=='P'?((info.x-r.x)*r.axis<0?3:2):1
    if(mine.room)mine.point=byCode(mine.room).building.point
   }
  }
  txtPlace()
 }
 function txtPlace(){
  const me=person()
  text('placeHere',me.name+'　·　'+address(mine)+'。取当前房间或最近地标。只使用捏脸形象，不带证件照和班级。')
  el('selfEdit').hidden=false
 }
 on('clubClose',close);on('peerTab',()=>tab(false));on('memoryTab',()=>tab(true))
 on('self',personalRole);on('noSelf',()=>el('selfEdit').hidden=true)
 on('openRole',()=>{
  if(document.querySelector('meta[name="dayu-host"]'))parent.postMessage({type:'dy:open',page:'role'},'*')
  else window.open('https://dayucampus.github.io/dayu-campus/role.html','_blank','noopener,noreferrer')
 })
 for(let s of ['myIdle','myHi'])el(s).replaceChildren(...choices.action.map((l,i)=>new Option(l,i)))
 el('myHi').value='3'
 on('selfReady',safe(async()=>{
  const me=person()
  const entry=normalize({id:key(),name:me.name,look:me.look,place:mine,idle:+el('myIdle').value,greet:+el('myHi').value+1,words:[el('myLine').value,el('myLine2').value]})
  const suffix=await store('peers',[entry,...wishes])
  msg('已放好，点「去找」就能看到。'+suffix)
  el('selfEdit').hidden=true
 }))
 on('chooseRole',()=>el('roleInput').click())
 on('chooseMemo',()=>el('memoInput').click())
 for(let k of ['roleInput','memoInput'])el(k).onchange=safe(async e=>{
  const files=[...e.target.files];e.target.value=''
  if(!files.length)return
  let n=0,fail=0,add=[],prev=new Map(wishes.map(q=>[q.id,q])),missed=0
  for(let file of files)try{
   if(k==='roleInput'){
    const {profile}=await readRole(file)
    if(profile.id==='mute-examples')throw Error()
    prev.set(profile.id,profile);n++
   }else{
    if(file.size>4000000)throw Error()
    const s=(await file.text()).replace(/^\uFEFF/,'')
    if(file.name.toLowerCase().endsWith('.json'))add.push(...readJSON(s))
    else{
     const r=parse(s);missed+=r.missing.length
     add.push(...r.rows)
    }
   }
  }catch{fail++}
  let suffix=''
  if(k==='memoInput'){
   n=add.length;showYear='';if(n)el('memoSource').value='mine'
   if(n)suffix=await store('rooms',unique([...privateRows,...add]))
   msg('读到 '+n+' 条标注。'+(missed?'未识别 '+missed+' 行。':'')+(fail?'有 '+fail+' 个文件未能读取。':'')+suffix)
  }else{
   if(n)suffix=await store('peers',[...prev.values()])
   msg('已读入 '+n+' 张角色卡。同一张卡只保留新设置。'+(fail?'有 '+fail+' 个文件未能读取。':'')+suffix)
  }
 })
 el('memoSource').onchange=()=>{showYear='';signs();list()}
 el('memoYear').onchange=()=>{showYear=el('memoYear').value;signs();list()}
 on('emptyMemo',safe(async()=>{
  if(el('emptyMemo').textContent!=='再次点击清空'){text('emptyMemo','再次点击清空');return}
  showYear='';await store('rooms',[]);msg('已恢复原门牌。外部标注文件保持不变。')
 }))
 on('speak',()=>v.friends?.talk())
 on('chatEnd',()=>v.friends?.dismiss())
 return {world,setup,show,usage:code=>names.get(code)||''}
}

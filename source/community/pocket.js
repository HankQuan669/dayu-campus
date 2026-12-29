import {canForward,forwardSeal} from './forward.js'
// 在本机取回正文。副本不保存联系方式或公开同意，联系字段只留在当前草稿和原密封件中。
function element(tag,className='',text=''){
 const el=document.createElement(tag)
 if(className)el.className=className
 if(text)el.textContent=text
 return el
}
function button(text,action){
 const b=element('button','',text)
 b.type='button'
 b.onclick=action
 return b
}
function download(blob,name){
 const a=element('a')
 a.download=name
 a.href=URL.createObjectURL(blob)
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export function sealedFile(token){
 const json=JSON.stringify({schema:'dayu.sealed.1',envelope:token})
 return new File([json],'dayu-'+Date.now()+'.sealed.json',{type:'application/json'})
}
export function saveSeal(token){
 const file=sealedFile(token)
 download(file,file.name)
}
export function originalTools(snapshot){
 const box=element('div','originalTools'),result=element('span'),manual=element('textarea')
 result.setAttribute('role','status')
 manual.readOnly=true
 manual.hidden=true
 manual.rows=5
 manual.setAttribute('aria-label','可手动复制的原文')
 let timer
 function show(message){
  clearTimeout(timer);result.textContent=message
  timer=setTimeout(()=>{result.textContent=''},4400)
 }
 function original(){
  manual.hidden=true;manual.value=''
  const data=snapshot()
  if(!data?.body&&!data?.title){show('还没有正文或题目');return ''}
  const {title,body,alias,year,writtenOn}=data
  return [title,body,[alias,year].filter(Boolean).join('　'),writtenOn].filter(Boolean).join('\n\n')
 }
 const copy=button('复制原文',async()=>{
  const value=original()
  if(!value)return
  try{await navigator.clipboard.writeText(value);show('已复制原文，不含联系方式')}
  catch{
   manual.hidden=false;manual.value=value;manual.focus();manual.select();manual.setSelectionRange(0,value.length)
   show('长按全选后复制到备忘录')
  }
 })
 const save=button('保存原文',()=>{
  const value=original()
  if(!value)return
  try{
   download(new Blob(['\ufeff'+value],{type:'text/plain;charset=utf-8'}),'余中寄语-'+Date.now()+'.txt')
   show('已生成 TXT。若浏览器拦截下载，请用复制原文。')
  }catch{show('请点「复制原文」留存')}
 })
 box.append(copy,save,result,manual)
 box.reset=()=>{manual.hidden=true;manual.value='';result.textContent='';clearTimeout(timer)}
 return box
}
const statusNames={draft:'旧草稿',pending:'未收到回执',received:'已收信',public:'已公开',forwarded:'备用站已接收'}
export function letterPocket(guide,{snapshot,load,restore,forget,forwarded}){
 const box=element('section','letterPocket'),top=element('div','pocketTop')
 const heading=button('本机信夹',toggle),tools=originalTools(snapshot)
 const panel=element('div','pocketPanel'),msg=element('p','pocketNotice')
 msg.setAttribute('role','status')
 heading.className='pocketOpener'
 top.append(heading,tools)
 box.append(top,msg,panel)
 guide.closest('.writingGrid').prepend(box)
 const forwarding=new Set()
 let count=0,serial=0
 function open(yes){
  heading.setAttribute('aria-expanded',String(yes))
  panel.hidden=!yes
 }
 function toggle(){
  open(panel.hidden)
  if(!panel.hidden)refresh()
 }
 open(false)
 function warn(text=''){
  msg.textContent=text
 }
 function refresh(){
  const n=++serial
  load(({ok,records})=>{
   if(n!==serial)return
   if(!ok){warn('本机信夹不可用。请复制原文或保存到文件，关闭页面前确认已经留存。');return}
   count=records.filter(r=>r.state==='pending').length
   heading.textContent='本机信夹'+(count?' · '+count+' 封未确认':records.length?' · '+records.length:'')
   heading.classList.toggle('unconfirmed',count>0)
   panel.replaceChildren()
   panel.append(element('p','',records.length?'副本仅在当前浏览器保存，不含联系方式。换设备或清除数据前，请另存原文。':'当前草稿会随输入保存。投递过的信和被替换的草稿可在这里找回。'))
   for(const row of records){
    const {state,value,at,receipt,packet}=row
    const item=element('details'),label=element('summary'),name=element('span','',value.title||value.body.slice(0,26)||'未命名')
    const tag=element('b','',statusNames[state])
    label.append(tag,name)
    const time=element('p','pocketTime',[new Date(at).toLocaleString('zh-CN'),receipt].filter(Boolean).join(' · '))
    const paper=element('p','pocketText',value.body)
    const actions=element('div','pocketControls')
    const edit=button(state==='draft'||state==='pending'?'恢复到答题卡':'另存为草稿',()=>{
     restore(value,ok=>{
      if(!ok){warn('恢复前未能备份当前文字，请先保存原文。');return}
      open(false);tools.reset();warn('已恢复到答题卡，可继续修改。')
     })
    })
    let timer
    const remove=button('移除副本',()=>{
     if(!timer){
      remove.textContent='确认移除？'
      timer=setTimeout(()=>{timer=0;remove.textContent='移除副本'},4000)
      return
     }
     clearTimeout(timer)
     forget(row.id,({ok})=>ok?refresh():warn('移除失败，原副本仍在。'))
    })
    remove.className='pocketRemove'
    actions.append(edit)
    if(packet)actions.append(button('下载密封信',()=>saveSeal(packet.envelope)))
    actions.append(remove)
    item.append(label,time)
    if(state==='pending'&&packet&&canForward){
     const bar=element('div','pocketControls')
     const spare=button('备用投递',async()=>{
      if(forwarding.has(row.id))return
      forwarding.add(row.id)
      spare.disabled=remove.disabled=true
      spare.textContent='正在投递…'
      warn('')
      const ok=await forwardSeal(packet.envelope)
      if(!ok){
       forwarding.delete(row.id)
       spare.disabled=remove.disabled=false
       spare.textContent='重试备用投递'
       warn('备用站未确认收信。原件仍保留在本机，可重试或下载密封信。')
       return
      }
      forwarded(row,result=>{
       warn('备用站已接收密封信，等待维护者审核，无需重复投递。'+(result.ok?'':'本机状态未能更新。'))
       if(result.ok)refresh()
       else{spare.textContent='备用站已接收';remove.disabled=false}
      })
     })
     spare.disabled=forwarding.has(row.id)
     bar.append(spare,element('small','','由 Formspree 转寄原密封信，人工审核后公开。'))
     item.append(bar)
    }
    item.append(paper,originalTools(()=>value),actions)
    panel.append(item)
   }
  })
 }
 return {refresh,warn,open,clear:tools.reset}
}

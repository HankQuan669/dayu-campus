import {readPoint} from '../returnPoint.js'
import {access} from './vault.js'
import {mailFlow} from './mailFlow.js'
import {prepareAlbum} from './album.js'

// 大文件尚未到齐时，签收单已经可以填写。临时信息只存在于这次打开的封闭影子树中。
const host=document.getElementById('firstDesk')
if(host&&host.attachShadow&&!window.dayuLoading?.chosen&&!/^#(guide|atlas|role|(?:old|new)\/meet(?:\/[a-f0-9]{48})?)$/.test(location.hash)){
 const tree=host.attachShadow({mode:'closed'})
 tree.append(host.querySelector('template').content.cloneNode(true))
 const $=id=>tree.getElementById(id)
 const form=$('receipt'),year=$('mailYearInput'),name=$('mailName')
 const field={entry:{value:''},nickname:{value:''}},dlg=$('issue')
 const clean=(v,m)=>Array.from(v.trim().replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,m).join('')
 const album=prepareAlbum(/^#(new|X[A-Z]\d)/i.test(location.hash)?'new':'old',tree)
 let action='',mode='',composing=false,finishComposition,flow,release,waiting
 function wait(key){
  action=key
  window.dayuLoading?.slow()
  waiting=setTimeout(()=>album.wait(key==='studio'?'正在准备人物':'正在准备返校'),220)
  return new Promise(done=>{release=done})
 }
 const ready=access('read').then(state=>{
  const card=state.student
  field.entry.value=card?.year||'';field.nickname.value=card?.name||''
  function register(){
   mode='register';action=''
   $('returnMail').hidden=true;$('registerMail').hidden=false
   $('postHeading').textContent='新生签收单'
   flow=mailFlow({dlg,field,clean,mode:state.mode,editing:false,startStudio:()=>wait('studio')})
   flow.present()
  }
  if(card?.admission===1&&new URLSearchParams(location.search).get('mail')!=='1'){
   mode='return'
   $('returnMail').hidden=false;$('registerMail').hidden=true
   $('postHeading').textContent='欢迎返校'
   $('returnName').textContent=card.name+'同学'
   $('returnGroup').textContent=card.year+' 级　·　'+card.grade+' 班'
   $('mailFaceYear').textContent=card.year+'年新生录取通知书'
   const resume=readPoint(card,location.hash.slice(1))
   if(resume){
    album.select(resume.site)
    $('continueMail').firstChild.textContent='回到上次位置 '
   }
   $('continueMail').onclick=()=>{
    if(action)return
    $('continueMail').disabled=$('modifyMail').disabled=true
    wait('continue')
   }
   $('modifyMail').onclick=register
   form.onsubmit=e=>e.preventDefault()
  }else register()
  if(!host.isConnected||window.dayuLoading?.chosen)return
  window.dayuLoading?.desk()
  host.hidden=false;performance.mark('receipt-interactive')
 }).catch(()=>{})
 form.addEventListener('compositionstart',()=>{composing=true})
 form.addEventListener('compositionend',()=>{composing=false;finishComposition?.()})
 host.takeReceipt=async()=>{
  await ready
  if(!mode||!host.isConnected)return
  if(composing)await new Promise(done=>{finishComposition=done;setTimeout(done,3500)})
  await flow?.settle()
  const input=tree.activeElement,focus=input===year?'year':input===name?'name':''
  dlg.inert=true;year.readOnly=name.readOnly=true
  clearTimeout(waiting);release?.(false);album.close()
  delete host.takeReceipt
  return {mode,action,year:year.value,name:name.value,focus,page:dlg.dataset.page,
   back:$('turnMail').getAttribute('aria-pressed')==='true',
   head:focus?input.selectionStart:0,tail:focus?input.selectionEnd:0}
 }
}

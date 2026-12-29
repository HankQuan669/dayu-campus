import {client} from './cache.js'
import {segment} from './hydrate.cjs'
import {receivePersonal} from '../people/vault.js'
import {receiveDraft} from '../community/draft.js'
const $=id=>document.getElementById(id)
const txt=(id,v)=>$(id).textContent=v
const hidden=(id,v)=>$(id).hidden=v
const on=(id,f)=>$(id).onclick=f
const embedded=$('embedded')
const gate=window.dayuLoading
// 只导出空白的签收模板。外层控件和本机资料都不进入下载包。
const pkg=client(JSON.parse(embedded.textContent))
embedded.textContent='<!--SIGNED_CONTENT-->'
const shell=/*<web>*/portableTemplate||/*</web>*/'<!doctype html>\n'+document.documentElement.outerHTML
 .replace(gate?.frame?.outerHTML||'','')
 .replace(/<div id="firstDesk"(?: hidden(?:="")?)? /,'<div id="firstDesk" hidden ')
embedded.remove()
const uncover=()=>$('firstDesk')?.remove()
const labels={scene:'双校区漫游',atlas:'老校区楼距图',role:'校园角色卡',guide:'影像对照'}
const decoder=new TextDecoder()
const controlsKey='dayu.control.v1'
let view='scene',pageToken=0,frames={},lastCheck=0,ready=false,pending=false
function routeOf(raw){return typeof raw==='string'&&/^[\w/-]{1,98}$/.test(raw)?raw:''}
function landing(){
 const key=routeOf(location.hash.slice(1))
 return key&&at(key)?[key,'']:['scene',key]
}
function at(k){return Object.prototype.hasOwnProperty.call(labels,k)}
function dataOf(v){
 const scheme=['touch','mouse','auto'].includes(v?.scheme)?v.scheme:'auto'
 const sensitivity=+v?.sensitivity,moveSpeed=+v?.moveSpeed
 return {scheme,moveSpeed:moveSpeed>=.5&&moveSpeed<=2.5?moveSpeed:1,viewMode:['still','classic'].includes(v?.viewMode)?v.viewMode:'stable',dragOnly:v?.dragOnly===true,sensitivity:sensitivity>=35&&sensitivity<=180?sensitivity:100}
}
function attributes(r){
 let controls
 try{controls=JSON.parse(localStorage.getItem(controlsKey))}catch{}
 const q=new URLSearchParams(location.search)
 const visit=q.get('walk')==='1'?'walk':q.get('still')==='1'||location.hash==='#still'?'still':''
 return '<meta name="dayu-host" content="launcher"><meta name="dayu-can-revise" content="1"><meta name="dayu-letter" content="'+(q.get('mail')==='1'?'1':'0')+'"><meta name="dayu-visit" content="'+visit+'"><meta name="campus-route" content="'+routeOf(r)+'"><meta name="dayu-controls" content="'+encodeURIComponent(JSON.stringify(dataOf(controls)))+'">'
}
// 保持漫游页的视角。外部出处由新窗口打开，不会在校牌所在的框内导航。
function links(){
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]')
  if(!a)return
  const href=a.getAttribute('href')
  if(!href)return
  if(href.startsWith('#')){
   const el=document.getElementById(href.slice(1))
   if(el){e.preventDefault();el.scrollIntoView({block:'start',behavior:'instant'})}
   return
  }
  if(/^(?:\.\/)?(?:scene|大余中学·双校区漫游[\d.]+)\.html(?:#|$)/i.test(href)){
   e.preventDefault()
   parent.postMessage({type:'dy:open',page:'scene',route:href.split('#')[1]||''},'*')
  }else if(href==='atlas.html'){
   e.preventDefault()
   parent.postMessage({type:'dy:open',page:'atlas'},'*')
  }else if(/^https:/.test(href)){a.target='_blank';a.rel='noopener noreferrer'}
 },true)
}
function put(k,source,r){
 const f=document.createElement('iframe')
 f.title=labels[k];f.id='frame-'+k
 f.setAttribute('sandbox','allow-scripts allow-forms allow-downloads allow-pointer-lock allow-popups allow-popups-to-escape-sandbox')
 f.setAttribute('allow','fullscreen; clipboard-write'+(k==='scene'?'; focus-without-user-activation':''))
 f.setAttribute('allowfullscreen','')
 f.referrerPolicy='no-referrer'
 const meta=attributes(r)
 const bridge='<script>('+links.toString()+')()</script>'
 let html=decoder.decode(source).replace(/<head\b[^>]*>/i,h=>h+meta)
 if(k!=='scene')html=html.replace(/<\/body>/i,()=>bridge+'</body>')
 if(k==='scene')f.addEventListener('load',()=>{
  if(!$('firstDesk')?.takeReceipt)uncover()
  else setTimeout(uncover,10500)
 },{once:true})
 f.srcdoc=html
 frames[k]=f
 $('pages').appendChild(f)
 return f
}
function wait(msg,again=false){
 hidden('standby',false)
 txt('message',msg);hidden('retry',!again);hidden('return',!again)
}
let savedBar=null
function storyMode(active){
 if(active){
  if(!savedBar)savedBar=[$('bar').hidden,$('expand').hidden]
  hidden('bar',true);hidden('expand',true)
 }else if(savedBar){
  hidden('bar',savedBar[0]);hidden('expand',savedBar[1]);savedBar=null
 }
}
async function openPage(k,r=''){
 if(!ready||!at(k))return
 storyMode(false)
 if(k!=='scene')uncover()
 view=k
 const seq=++pageToken
 for(const btn of document.querySelectorAll('[data-page]'))btn.setAttribute('aria-pressed',String(btn.dataset.page===k))
 document.title='江西省大余中学 · '+labels[k]
 for(let f of Object.values(frames))f.hidden=true
 const pack=pkg.current
 let frame=frames[k]
 if(!frame){
  let data=pack.files[k]
  if(k==='guide'){
   wait('正在打开影像对照，约 '+(pack.m.files.guide.bytes/1048576).toFixed(1)+' MB')
   try{data=await pkg.guide(pack)}
   catch{
    if(seq===pageToken)wait('影像对照还没保存在本机。请联网重试，或先回校园。',true)
    return
   }
  }
  if(seq!==pageToken)return
  frame=put(k,data,r)
 }else if(k==='scene'&&r){
  frame.contentWindow.postMessage({type:'dy:visit',route:routeOf(r)},'*')
 }
 hidden('standby',true);frame.hidden=false
 if(k==='scene'&&$('firstDesk')?.hidden!==false)frame.focus({preventScroll:true})
}
function receive(e){
 const k=Object.keys(frames).find(k=>frames[k]?.contentWindow===e.source)
 if(!k)return
 if(k==='scene'&&gate?.frame===frames.scene&&e.origin===location.origin){
  if(e.data?.type==='dy:story'&&view==='scene'&&gate.enabled)storyMode(e.data.active===true)
  return
 }
 if(e.origin!=='null')return
 const data=e.data
 if(k==='scene'&&view==='scene'&&data?.type==='dy:story'){
  storyMode(data.active===true);uncover()
 }else if(k==='scene'&&view==='scene'&&data?.type==='dy:request-light'&&gate&&!gate.chosen){
  const draft=data.draft
  frames.scene.remove()
  delete frames.scene
  storyMode(false);hidden('bar',true);hidden('expand',true)
  gate.startLight(draft)
  frames.scene=gate.frame
 }else if(k==='scene'&&data?.type==='dy:letter-draft'){
  receiveDraft(e,frames.scene.contentWindow)
 }else if(k==='scene'&&data?.type==='dy:personal'){
  const scene=frames.scene
  receivePersonal(e,scene.contentWindow,async()=>{
   const receipt=await $('firstDesk')?.takeReceipt?.()
   // 在移去签收单之前把键盘交给已验证的场景，手机可继续输入。
   if(receipt?.focus&&view==='scene'&&!scene.hidden)scene.focus({preventScroll:true})
   return receipt
  })
 }else if(k==='scene'&&data?.type==='dy:controls'){
  try{localStorage.setItem(controlsKey,JSON.stringify(dataOf(data.data)))}catch{}
  if(data.changeView===true)try{
   const url=new URL(location.href)
   url.searchParams.delete('still');url.searchParams.delete('walk')
   if(url.hash==='#still')url.hash=''
   history.replaceState(history.state,'',url)
  }catch{}
 }else if(data?.type==='dy:open'&&at(data.page)){
  openPage(data.page,routeOf(data.route))
 }
}
function report(s){
 if(!ready)return
 const now=pkg.current.m,next=pkg.latest.m
 const newer=next.revision>now.revision
 const day=new Date(now.date).toLocaleDateString('zh-CN')
 txt('banner',newer?pkg.pin?'已保留旧版':pkg.writable?'新版已下载，下次打开生效':'新版已就绪':pending?'正在检查更新':pkg.pin?'已保留旧版':'')
 $('versions').classList.toggle('ready',newer)
 txt('version',newer?(pkg.pin?'版本':'新版'):'v'+now.version)
 txt('release','江西省大余中学　'+now.version)
 txt('build',day+' 发布　·　'+now.notes)
 txt('log',s+(!pkg.writable&&pkg.supported?' 此处无法长期保存更新，可另存 HTML。':''))
 hidden('changes',!newer)
 if(newer)txt('changes',next.version+'　'+next.notes+(pkg.pin?' 当前保留的是旧版。':pkg.writable?' 下次打开自动使用新版。':' 请先切换，再保存自动更新版。'))
 hidden('switch',!newer||!!pkg.pin);hidden('follow',!pkg.pin)
 hidden('previous',!pkg.previous())
 $('check').disabled=pending||!pkg.supported
 $('previous').disabled=$('switch').disabled=$('follow').disabled=pending
}
async function check(){
 if(!ready||pending)return
 lastCheck=Date.now()
 pending=true
 report('正在检查更新…')
 let status
 try{
  const state=await pkg.find(m=>report('正在下载和核验 '+m.version+'…'))
  status={saved:'新版已下载，当前漫游不会中断。',temporary:'已下载并核验新版。',current:'已是本机可用的最新版本。',unsupported:'当前浏览器未提供版本校验，已使用文件内置版。'}[state]
 }catch(e){
  status=(e.message==='未通过版本核验'?'更新内容未通过核验':'暂时无法完成更新')+'，继续使用已保存的校园。'
 }finally{pending=false;report(status)}
}
async function change(back){
 if(pending)return
 await pkg.select(back)
 for(let f of Object.values(frames))f.remove()
 frames={}
 report(back?'已切回上一版。恢复自动切换后可继续更新。':'已启用本机最新版本。')
 $('settings').close()
 await openPage(view)
}
function download(name,body){
 const url=URL.createObjectURL(new Blob([body],{type:'text/html;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),45000)
}
function hideBar(fold){hidden('bar',fold);hidden('expand',!fold);if(view==='scene')frames.scene?.focus()}
function enableStandard(){
 // 只取已校验场景里的视点数据，当前相机、操控和校牌都原地保留。
 const frame=gate.frame,doc=frame.contentDocument
 const source=decoder.decode(pkg.current.files.scene)
 const token='<script type="application/json" id="campus-pictures">'
 const start=source.indexOf(token),end=source.indexOf('</script>',start)
 if(doc&&start>=0&&end>start&&!doc.getElementById('campus-pictures')){
  const gallery=doc.createElement('script')
  gallery.type='application/json';gallery.id='campus-pictures'
  gallery.textContent=source.slice(start+token.length,end)
  doc.body.append(gallery)
 }
 frame.title=labels.scene
 hidden('bar',false)
 document.title='江西省大余中学 · '+labels.scene
 performance.mark('standard-enabled')
}
async function restoreStandard(){
 const draft=await gate.resume(gate.frame.contentWindow)
 gate.frame.remove()
 delete frames.scene
 const desk=$('firstDesk')
 if(desk)desk.takeReceipt=async()=>draft
 hidden('bar',false)
 await openPage(...landing())
}
async function boot(){
 $('annotate').href=pkg.site+'rooms.html'
 $('join').href=pkg.site+'join.html'
 $('repo').href=pkg.repo
 $('packages').href=pkg.repo+'/releases'
 $('direct').href=pkg.site+'scene.html'
 on('shrink',()=>hideBar(true));on('expand',()=>hideBar(false))
 on('versions',()=>{if(ready){txt('saved','');$('settings').showModal()}})
 on('back',()=>{$('settings').close()})
 $('settings').onclose=()=>frames[view]?.focus()
 on('check',check);on('switch',()=>change(false));on('follow',()=>change(false));on('previous',()=>change(true))
 on('return',()=>openPage('scene'));on('retry',()=>openPage(view))
 on('save',()=>{
  if(!ready)return
  const content=shell.replace('<!--SIGNED_CONTENT-->',()=>pkg.exportData())
  download('大余中学·自动更新版.html',content)
  txt('saved','已准备单文件，保存后用浏览器打开即可。')
 })
 on('images',async()=>{
  $('images').disabled=true;txt('saved','正在准备影像对照…')
  try{download('光华楼与双校区影像对照3.0.html',await pkg.guide());txt('saved','影像对照已准备好。')}
  catch{txt('saved','本机还没有影像对照，请联网后重试。')}
  finally{$('images').disabled=false}
 })
 window.addEventListener('message',receive)
 for(let btn of document.querySelectorAll('[data-page]'))btn.onclick=()=>openPage(btn.dataset.page)
 try{await pkg.init()}
 catch{
  gate?.failed()
  uncover()
  wait('此文件未能通过版本核验。请从项目主页重新下载。')
  const a=$('repo').cloneNode(true);a.removeAttribute('id');a.textContent='前往项目主页';$('standby').appendChild(a)
  return
 }
 ready=true
 gate?.complete(enableStandard,restoreStandard,i=>segment(decoder.decode(pkg.baked.files.scene),i))
 if(gate?.chosen){
  frames.scene=gate.frame
  hidden('standby',true)
 }else{
  hidden('bar',false)
  openPage(...landing())
 }
 check()
 window.addEventListener('online',check)
 window.addEventListener('hashchange',()=>openPage(...landing()))
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastCheck>900000)check()})
 setInterval(()=>{if(!document.hidden&&Date.now()-lastCheck>900000)check()},960000)
 if(location.href.startsWith(pkg.site)&&'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})
 }
}
boot()

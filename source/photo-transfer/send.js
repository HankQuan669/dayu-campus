import {available,fragment,invitation,sendPhoto} from './link.js'
import {maxBytes} from './packet.js'

export const linkMarkup='<div id="quickPhoto" hidden>'+
 '<h3 id="quickHead">正在准备原图…</h3>'+
 '<p id="quickStatus" role="status"></p>'+
 '<input type="text" readonly id="quickAddress" autocomplete="off" spellcheck="false" hidden aria-label="临时下载链接">'+
 '<button type="button" class="main" id="quickCopy">重新复制链接</button>'+
 '<p class="muted">仅限本次取图，3 分钟内有效。保留这个窗口，别把链接发给别人。两个浏览器会通过公共信令建立直连，照片不上传。</p>'+
 '<button type="button" id="quickLocal">窗口被暂停或无法直连？改用照片码</button></div>'

export async function copyValue(text,value,current=()=>true){
 // 有些内置浏览器既不完成写入也不报错。超时后保留手动复制入口。
 let timer
 try{
  const copy=navigator.clipboard.writeText(value).then(()=>true)
  if(await Promise.race([copy,new Promise(done=>{timer=setTimeout(()=>done(false),2500)})]))return true
 }catch{}finally{clearTimeout(timer)}
 if(!current()||!text.isConnected)return false
 text.hidden=false;text.value=value;text.focus();text.select()
 try{
  if(document.execCommand('copy')){text.hidden=true;text.value='';return true}
 }catch{}
 return false
}

export function linkPanel($,photo,local){
 const quick=$('quickPhoto'),title=$('quickHead'),status=$('quickStatus'),button=$('quickCopy'),address=$('quickAddress')
 let active,stop
 const loopback=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 const dest=new URL('get/',loopback?new URL('/save/',location.origin):$('savePage').href)
 function reset(){
  active?.request?.abort();active=null
  stop?.();stop=null
  address.hidden=true;address.value=''
  quick.hidden=true
 }
 function state(which){
  const item=active
  if(!item)return
  if(which==='ready'){
   item.ready=true
   if(item.copied===undefined)return
   title.textContent=item.copied?'下载链接已复制':'下载链接已就绪'
   status.textContent=(item.copied?'':'请复制下面的链接。')+'到手机自带的浏览器，在地址栏粘贴并打开。收到原图后会自动请求下载。'
   button.disabled=false
  }else if(which==='sending'){
   item.sending=true
   title.textContent='正在传送原图…'
   status.textContent='取图页已经连接，请保持两个窗口打开。'
   button.disabled=true
   address.hidden=true;address.value=''
  }else{
   reset();quick.hidden=false
   title.textContent=which==='received'?'取图页已收到原图':which==='expired'?'链接已过期':which==='unavailable'?'暂时打不开取图页':'这次没能直连'
   status.textContent=which==='received'?'链接已失效。请在另一个浏览器里查看或长按原图。':
    '可以重新生成链接，或改用下方的照片码。照片码不需要两个窗口同时在线。'
   button.textContent='生成新链接'
   button.disabled=false
  }
 }
 async function copy(item){
  button.disabled=true
  const ok=await copyValue(address,item.url,()=>active===item&&!item.sending)
  if(item!==active||item.sending)return
  item.copied=ok
  if(ok){address.hidden=true;address.value=''}
  if(item.ready)state('ready')
 }
 async function open(){
  reset()
  quick.hidden=false
  title.textContent='正在准备原图…'
  status.textContent='等链接就绪后再切换到手机浏览器。'
  button.textContent='重新复制链接'
  button.disabled=true
  const item=active={}
  try{
   // 离线文件和旧域名可能早于接收页到达。先确认入口存在，不把失效网址写进剪贴板。
   if(dest.origin!==location.origin){
    const controller=item.request=new AbortController()
    const limit=setTimeout(()=>controller.abort(),5000)
    try{
     const res=await fetch(dest,{method:'HEAD',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
     if(!res.ok)throw Error()
    }catch{if(item===active)state('unavailable');return}
    finally{clearTimeout(limit)}
    if(item!==active)return
   }
   const ticket=invitation()
   item.url=dest.href+fragment(ticket)
   // 剪贴板写入放在点击中。等待网络连通后，部分浏览器已经不再认可这次手势。
   copy(item)
   stop=sendPhoto(ticket,photo,which=>{if(active===item)state(which)})
  }catch{state('lost')}
 }
 button.onclick=()=>active?copy(active):open()
 address.onclick=()=>address.select()
 $('quickLocal').onclick=()=>{reset();local()}
 return {reset,open,enabled:available()&&photo.size<=maxBytes&&['image/png','image/jpeg'].includes(photo.type)}
}

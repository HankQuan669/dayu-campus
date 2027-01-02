import {unpackPhoto,dimensions,readAsData,instructions} from './packet.js'
import {offerFile} from './device.js'
import {offerCapture} from './capture.js'
const $=id=>document.getElementById(id)
const box=$('code'),pic=$('pic'),file=$('file'),share=$('share')
let token=0,url,endFile,endCapture
$('note').hidden=!/QQ\/|MicroMessenger|Weibo|\bwv\b/i.test(navigator.userAgent)
function say(t,ok=false){$('msg').className=ok?'ok':'';$('msg').textContent=t}
function clear(){
 token++
 endFile?.();endCapture?.();endFile=endCapture=null
 $('store').hidden=true
 if(url)URL.revokeObjectURL(url)
 url=undefined
 file.removeAttribute('href');pic.removeAttribute('src')
 share.hidden=true;share.onclick=null
 box.value='';$('ready').hidden=true;$('enter').hidden=!!$('waiting')
 $('ready').after($('msg'))
 say('')
}
$('again').onclick=()=>{clear();box.focus()}
window.addEventListener('pagehide',clear)
file.onclick=()=>say('已请求下载。'+($('store').hidden?'请在文件管理的下载目录查看，没找到可选“截屏留图”。':'没找到？点“存到文件”选择位置。'),true)
export async function receive(value,autoDownload=false){
 clear()
 const own=token
 say('正在本机还原图片…',true)
 try{
  const blob=typeof value==='string'?unpackPhoto(value):value
  const {width,height}=await dimensions(blob)
  const src=await readAsData(blob)
  if(own!==token)return
  pic.src=src
  await pic.decode()
  if(own!==token)return
  const name='大余中学_'+Date.now()+(blob.type==='image/jpeg'?'.jpg':'.png')
  file.download=name;file.href=url=URL.createObjectURL(blob)
  endFile=offerFile($('store'),blob,name,say,'可长按图片保存或截屏留图。')
  endCapture=offerCapture($('capture'),pic)
  file.textContent='下载 '+(blob.type==='image/jpeg'?'JPG':'PNG')
  $('size').textContent=width+' × '+height+' · '+Math.ceil(blob.size/1024)+' KB'
  try{
   const data={files:[new File([blob],name,{type:blob.type})]}
   if(navigator.share&&navigator.canShare?.(data)){
    share.hidden=false
    share.onclick=async()=>{
     try{await navigator.share(data);say('已交给系统，请在所选位置查看。',true)}
     catch(e){say(e.name==='AbortError'?'已取消，照片仍在这里。':'这台设备不能分享，请长按图片。')}
    }
   }
  }catch{}
  share.className=$('store').hidden?'primary':''
  file.className=$('store').hidden&&share.hidden?'primary':''
  box.blur();$('enter').hidden=true;$('ready').hidden=false
  $('tools').after($('msg'))
  say($('store').hidden?'':'点“存到文件”选择保存位置，写完会核对原件。',true)
  window.scrollTo(0,0)
  if(autoDownload){
   // 浏览器可能要求用户再点一次。即使没有下载事件，原图和手动入口也一直留在页面里。
   try{
    file.click()
    say('已收到原图并请求下载。没有弹出下载窗口？可长按原图，或选择其他保存方式。',true)
   }catch{say('已收到原图。浏览器没有启动下载，请长按上图或点保存按钮。')}
  }
  return true
 }catch(e){
  if(own===token){clear();say(e.name==='Error'?e.message:'没有读到完整图片，请重新复制照片码。')}
 }
}
if(!$('waiting'))document.addEventListener('paste',e=>{
 const data=e.clipboardData
 if(!data)return
 const blob=Array.from(data.files||[]).find(f=>['image/png','image/jpeg'].includes(f.type))
 const text=blob||data.getData('text/plain')
 if(!text)return
 e.preventDefault()
 receive(text)
})
box.oninput=()=>{if(box.value.trim())receive(box.value)}
if(navigator.clipboard?.readText){
 $('paste').hidden=false
 $('paste').onclick=async()=>{
  const own=token
  try{
   const text=await navigator.clipboard.readText()
   if(own===token)receive(text)
  }catch{if(own===token)say('请长按上面的输入框，选“粘贴”。'+instructions)}
 }
}

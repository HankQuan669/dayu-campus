import {available,getPhoto,parseLink} from './link.js'
import {receive} from './read.js'

const $=id=>document.getElementById(id)
const ticket=parseLink(location.hash)
// 不把临时口令留在地址栏、刷新记录或后续页面的链接里。
try{history.replaceState(null,'',location.pathname)}catch{}
const retry=$('retry'),progress=$('progress')
let stop,received=false
function state(which,percent){
 if(which==='done'){
  received=true
  $('waiting').hidden=true
  return
 }
 if(which==='receiving'){
  progress.textContent='正在接收原图　'+percent+'%'
  return
 }
 retry.hidden=!ticket||ticket.end<=Date.now()||which==='invalid'
 progress.textContent=which==='invalid'?'图片不完整，请回原窗口重新复制下载链接。':
  which==='expired'?'链接已过期或不完整。请回原窗口重新复制下载链接。':
  which==='offline'?'无法直连，请检查网络，或回到拍照窗口改用照片码。':
  '没有连上原窗口。请确认它还开着，链接也没有用过。聊天窗口在后台暂停时，请改用照片码。'
}
function connect(){
 stop?.()
 retry.hidden=true
 if(!ticket||ticket.end<=Date.now()){state('expired');return}
 if(!available()){state('offline');return}
 progress.textContent='正在连接原来的拍照窗口…'
 stop=getPhoto(ticket,receive,state)
}
retry.onclick=connect
$('again').onclick=()=>location.replace('../')
// 页面离开时原图会清除。返回缓存页时，给出重新取图的办法，避免停在空白页或旧的接收进度。
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return
 $('waiting').hidden=false
 if(received){
  retry.hidden=true
  progress.textContent='离开页面后已清除原图。要再次下载，请回到拍照窗口生成新链接。'
 }else state(!ticket||ticket.end<=Date.now()?'expired':'lost')
})
// 在同一个标签页粘贴下一条链接时，浏览器只改变片段。重新初始化，避免显示上一张照片。
window.addEventListener('hashchange',()=>{if(location.hash)location.reload()})
connect()

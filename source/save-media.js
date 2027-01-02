// 手机下载目录和系统相册是两个位置。先就地显示成片，再由读者长按、调用系统或取原文件。
import {compact,transferMarkup,transferPanel} from './photo-transfer/write.js'
import {readAsData} from './photo-transfer/packet.js'
import {matches,offerFile} from './photo-transfer/device.js'
import {offerCapture} from './photo-transfer/capture.js'
import {holdPhoto} from './camera/hold.js'
export function handheld(){
 return !!navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony|ArkWeb/i.test(navigator.userAgent)||
  navigator.maxTouchPoints>0&&(matchMedia('(pointer:coarse)').matches||navigator.platform==='MacIntel')
}
export const inAppBrowser=()=>/\bQQ\/|QQInAppBrowser|MicroMessenger|Weibo|\bwv\b/i.test(navigator.userAgent)
function direct(blob,name){
 const link=document.createElement('a'),url=URL.createObjectURL(blob)
 link.href=url;link.download=name
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const formats={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'}
const kind=b=>b.type.split(';')[0].toLowerCase()
const hostId='dayuSave'
const css=`
:host{all:initial;display:block;color-scheme:light;pointer-events:auto}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
[hidden],dialog:not([open]){display:none!important}
dialog{position:fixed;inset:0;margin:auto;max-width:none;max-height:var(--paper-h);width:var(--paper-w);height:fit-content;
 display:flex;flex-direction:column;gap:11px;overflow:auto;padding:14px 16px 18px;background:#fffefb;color:#163c35;border:0;border-radius:22px;
 box-shadow:0 18px 70px #001e2060;font:15px/1.5 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:0;text-align:left;overscroll-behavior:contain;
 pointer-events:auto;-webkit-text-size-adjust:100%;touch-action:auto}
dialog::backdrop{background:#0b2525c9}
header,footer,.actions,.sizes,.other{display:flex;align-items:center;justify-content:space-between;gap:8px}
h2{font:700 21px/1.3 "STZhongsong","Songti SC",serif;letter-spacing:.06em;margin:0}
button,a{display:flex;align-items:center;justify-content:center;text-decoration:none;border:1px solid #d8e2dc;min-height:44px;border-radius:24px;background:#f3f7f4;color:#104f44;line-height:1.25;font-family:inherit;font-size:15px;font-weight:600;padding:7px;cursor:pointer;touch-action:manipulation}
:is(button,a):focus-visible{outline:2px solid #147462;outline-offset:1px}
button:disabled{opacity:.6}
:is(button,a):active{transform:scale(.98)}
header button{width:44px;height:44px;font-size:24px;line-height:1;background:none;border:none}
footer>*,.actions>*,.sizes>*,.other>*{flex:1;white-space:nowrap}
#saveTools{display:grid;gap:7px}
dialog.transfer #saveTools{display:none}
#saveMeta{display:block;font:400 12px/1.6 system-ui,sans-serif;letter-spacing:.02em;color:#567069}
.other>*{font-size:14px;min-height:40px}
#saveScreen{background:none}
#saveTools.plain .other{order:-1}
#saveTools.plain footer{display:none}
#saveTools.plain .other>*{min-height:44px}
.main,.sizes [aria-pressed=true]{background:#075b4d;border-color:#075b4d;color:white}
#saveMore:not(.main){background:transparent;border-color:transparent}
.actions>*{font-size:14px;min-height:40px}
figure{display:grid;place-items:center;flex:1 1 auto;height:var(--photo-h,310px);min-height:110px;min-width:0;position:relative;margin:0;background:#ebf0ea;border-radius:12px;overflow:hidden}
::slotted(img),video{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-height:none!important;max-width:none!important;object-fit:contain;pointer-events:auto!important;touch-action:pinch-zoom!important;-webkit-user-select:auto!important;user-select:auto!important;-webkit-touch-callout:default!important}
::slotted(img){cursor:zoom-in}
p{margin:0;overflow-wrap:anywhere}
#saveHint{font-weight:600}
#saveState,.muted,#copyState{font-size:13px;color:#495e59;line-height:1.5}
#saveState{min-height:3em}#saveState.done{color:#006654;font-weight:600}
#saveTransfer{padding:2px 1px 0}
#saveTransfer p{margin:0 0 8px}
#saveTransfer h3{font-size:16px;margin:16px 0 5px}
#quickPhoto h3{margin-top:0;font-size:18px}
#quickPhoto button,#quickAddress{width:100%;margin:5px 0 10px}
#quickAddress{border:1px solid #afc6bc;border-radius:10px;color:inherit;background:white;padding:9px;font:16px system-ui;user-select:text;-webkit-user-select:text}
#quickLocal{font-size:14px}
#saveInfo{padding-top:6px}#saveCode{width:100%}#copyState{margin-top:6px!important;color:#006654;font-weight:600}
#saveText{display:block;margin:6px auto;width:100%;height:60px;font-size:16px;background:white;color:#163c35;resize:none;border:1px solid #a7beb5;word-break:break-all;-webkit-user-select:text;user-select:text}
dialog.transfer{display:block}
.transfer header{position:sticky;top:-14px;background:#fffefb;padding:2px 0 8px;z-index:1}
dialog.transfer>:not(header,section){display:none}
dialog.large{padding:0;gap:0;width:var(--screen-w);height:var(--screen-h);max-height:none;border-radius:0;background:#141e1f}
.large figure{border-radius:0;background:transparent;height:100%;min-height:0}
.large header,.large p,.large #saveTools{display:none}
.large ::slotted(img){cursor:zoom-out}
.tall.large figure{display:block;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y pinch-zoom}
.tall.large ::slotted(img){position:static!important;width:100%!important;height:auto!important;display:block;touch-action:pan-y pinch-zoom!important}
#back{display:none}
.large #back{display:block;position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));background:#fffef9e8;padding:0 17px;animation:away .25s 1.3s forwards}
@keyframes away{to{opacity:0}}
#back:focus-visible{animation:none}
dialog.compact:not(.large){padding:8px 12px 12px;gap:6px;border-radius:15px}
.compact h2{font-size:19px}.compact #saveHint{font-size:14px}
.compact #saveTools{gap:5px}
.compact :is(footer,.actions,.other){gap:5px}
.compact :is(footer,.actions,.other)>*{font-size:13px;padding:5px 3px;min-height:38px}
dialog.wide:not(.large,.transfer){display:grid;height:var(--paper-h);grid-template-columns:minmax(105px,1fr) minmax(242px,38%);grid-template-rows:auto 1fr auto auto;gap:5px 13px}
.wide figure{grid-column:1;grid-row:1/5;height:100%}.wide :is(header,p,#saveTools){grid-column:2}
.wide #saveHint{align-self:center}
@media(forced-colors:active){button,dialog,a{border:1px solid ButtonText}}
`
let current=null
function preview(blob,filename){
 const type=kind(blob),movie=type.startsWith('video/'),ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>0
 const host=document.createElement('div')
 host.id=hostId
 const root=host.attachShadow({mode:'open'})
 const embedded=inAppBrowser()
 root.innerHTML=`<style>${css}</style><dialog aria-labelledby="saveTitle" aria-describedby="saveHint">
  <header><div><h2 id="saveTitle"></h2><small id="saveMeta"></small></div><button type="button" id="saveClose" aria-label="关闭保存窗口" autofocus>×</button></header>
  <figure><slot></slot></figure><button type="button" id="back">返回</button>
  <p id="saveHint"></p>
  <div id="saveTools">
   <footer>
    <button type="button" class="main" id="saveAs" hidden>存到文件</button>
    <button type="button" id="saveShare" hidden>系统分享</button>
    <button type="button" id="saveCopy" hidden>复制图片</button>
   </footer>
   <div class="actions"><a id="saveFile">下载原件</a><a id="saveJpg" hidden>下载 JPG</a></div>
   <div class="other" hidden><button type="button" id="saveScreen" disabled>截屏留图</button><button type="button" id="saveMore">换浏览器取图 ↗</button></div>
  </div>
  <p role="status" id="saveState"></p>
  ${movie?'':transferMarkup}
 </dialog>`
 const $=id=>root.getElementById(id),dialog=root.querySelector('dialog'),figure=root.querySelector('figure')
 const title=movie?'保存录像':'保存图片'
 $('saveTitle').textContent=title
 const media=document.createElement(movie?'video':'img')
 const say=(t,ok=false)=>{$('saveState').classList.toggle('done',ok);$('saveState').textContent=t}
 const size=blob.size<1048576?Math.ceil(blob.size/1024)+' KB':(blob.size/1048576).toFixed(2)+' MB'
 const meta=type.split('/')[1].toUpperCase()+' · '+size
 $('saveMeta').textContent=meta
 const picker=$('saveAs'),more=$('saveMore')
 let endCapture,transfer,showOptions
 const alternative=movie?'可改用系统分享或下载原件。':'可截屏留图或换浏览器取图。'
 const name=filename.replace(/[\\/<>:"|?*\u0000-\u001f\u007f]/g,'_')
 const endFile=offerFile(picker,blob,name,say,alternative)
 const hint=ios?'请在“文件”里查看下载记录。':'请在“文件管理 → 下载”中查看。'
 const noAction=()=>picker.hidden?transfer?.linked?'没反应？点“复制下载链接”，在手机浏览器打开。':'没反应？可截屏或点“换浏览器取图”。':'没找到文件？点“存到文件”自己选位置。'
 const original=URL.createObjectURL(blob)
 const file=$('saveFile')
 file.href=original;file.download=name
 file.onclick=()=>say('已请求下载。'+(movie?hint:noAction()))
 const share=$('saveShare')
 let payload
 try{
  payload={files:[new File([blob],name,{type})]}
  share.hidden=!(navigator.share&&navigator.canShare?.(payload))
 }catch{}
 if(!share.hidden&&ios)share.textContent=movie?'分享或存视频':'分享或存图'
 if(picker.hidden)share.className='main'
 share.onclick=async()=>{
  share.disabled=true
  try{
   await navigator.share(payload)
   say('已交给系统处理，请在你选择的位置查看。')
  }catch(e){
   say(e.name==='AbortError'?'已取消，原件还在这里。':'当前浏览器不能分享这份文件。'+(movie?'请点“下载原件”。':'请长按图片或换浏览器取图。'))
  }finally{share.disabled=false}
 }
 $('saveHint').textContent=movie?'保存到相册的选项由手机系统提供。':'长按图片保存，轻点看大图。'
 say(!picker.hidden?'点“存到文件”选择位置，写完会核对原件。':
  ios?(share.hidden?'':'分享时选择“存储'+(movie?'视频':'图像')+'”。')+hint:
  embedded&&!movie?'聊天窗口可能拦截下载。'+alternative:hint)
 if(movie&&picker.hidden&&share.hidden)$('saveTools').className='plain'
 const back=()=>{
  if(!dialog.classList.contains('large')&&!dialog.classList.contains('transfer'))return false
  dialog.classList.remove('large','transfer')
  if(!movie){transfer.stop();$('saveTransfer').hidden=true}
  $('saveTitle').textContent=title
  $('saveMeta').hidden=false
  $('saveClose').setAttribute('aria-label','关闭保存窗口')
  $('saveClose').textContent='×'
  dialog.scrollTop=0
  return true
 }
 if(movie){
  media.controls=true;media.playsInline=true;media.preload='metadata'
  figure.append(media)
 }else{
  // 图片留在页面的普通节点上，让只检查真实 img 的内置浏览器也能识别长按。
  host.append(media)
  media.alt='可长按保存的原图'
  media.onload=()=>{
   $('saveMeta').textContent=media.naturalWidth+' × '+media.naturalHeight+' · '+meta
   $('saveScreen').disabled=false
   dialog.classList.toggle('tall',media.naturalHeight>media.naturalWidth*2)
   fit()
  }
  media.onclick=()=>{dialog.classList.toggle('large');figure.scrollTop=0}
  // 普通 img 保留原生长按。未收到菜单事件时，把放大图收回到操作区，避免空等或误触放大。
  showOptions=()=>{
   back()
   const next=!picker.hidden?'点“存到文件”选择位置。':!share.hidden?'可用系统分享。':
    !$('saveCopy').hidden?'可复制图片到聊天或备忘录。':alternative
   say('没有弹出保存菜单？'+next)
   $('saveTools').scrollIntoView({block:'nearest'})
  }
  holdPhoto(media,()=>showOptions,true)
  $('back').onclick=back
  endCapture=offerCapture($('saveScreen'),media)
  const copy=$('saveCopy')
  if(type==='image/png'&&navigator.clipboard?.write&&window.ClipboardItem){
   copy.hidden=false
   if(picker.hidden&&share.hidden)copy.className='main'
   copy.onclick=async()=>{
    try{
     await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
     say('已复制图片，可以粘贴到聊天或备忘录里。这一步不会存入相册。')
    }catch{say('浏览器没能复制图片。可长按图片保存，或换浏览器取图。')}
   }
  }
  let converted
  const smaller=()=>converted??(converted=compact(media).catch(e=>{converted=null;throw e}))
  transfer=transferPanel($,dialog,media,blob,smaller)
  if(transfer.linked){
   more.textContent='复制下载链接'
   if(embedded&&picker.hidden)say('换浏览器取图可复制临时链接。直连时两个窗口会交换网络地址。')
  }
  more.parentElement.hidden=false
  if(picker.hidden&&share.hidden&&copy.hidden){
   $('saveTools').className='plain'
   more.className='main'
  }
  more.onclick=()=>{
   dialog.classList.add('transfer')
   $('saveTransfer').hidden=false
   $('saveTitle').textContent='换浏览器取图'
   $('saveMeta').hidden=true
   $('saveClose').setAttribute('aria-label','返回原图')
   $('saveClose').textContent='←'
   dialog.scrollTop=0
   transfer.start()
  }
  // 提供真正的 JPG 数据链接，绕开某些内置浏览器接管 blob 下载后没有落盘的情况。
  const jpg=$('saveJpg')
  media.addEventListener('load',async()=>{
   if(!host.isConnected||type==='image/jpeg')return
   try{
    const small=await smaller(),src=await readAsData(small.blob)
    if(!host.isConnected)return
    jpg.href=src;jpg.download=name.replace(/\.[^.]+$/,'_轻巧版.jpg')
    jpg.textContent='下载小图 JPG'
    jpg.hidden=false
    jpg.onclick=()=>say('已请求下载压缩 JPG。'+noAction())
   }catch{}
  },{once:true})
 }
 let reader
 media.onerror=()=>{
  if(media.src!==original){media.src=original;return}
  say('当前浏览器无法预览，仍可下载原文件。')
 }
 if(!movie&&blob.size<=8*1024*1024){
  reader=new FileReader()
  reader.onload=()=>{media.src=reader.result}
  reader.onerror=()=>{media.src=original}
  reader.readAsDataURL(blob)
 }else media.src=original
 // 部分 WebKit 在切换横竖屏后，影子树的 vw 和 vh 仍按旧视口计算。
 const fit=()=>{
  const v=window.visualViewport
  const w=innerWidth,h=v?.scale===1?Math.min(v.height,innerHeight):innerHeight
  const wide=w>=h*1.2&&h<=600&&w>=410
  dialog.classList.toggle('compact',w<=350||h<=550)
  dialog.classList.toggle('wide',wide)
  dialog.style.setProperty('--screen-w',w+'px')
  dialog.style.setProperty('--screen-h',h+'px')
  const paperWidth=Math.min(w*(wide?.97:.96),wide?920:560)
  dialog.style.setProperty('--paper-w',paperWidth+'px')
  if(media.naturalWidth)dialog.style.setProperty('--photo-h',Math.min(h*.58,(paperWidth-28)*media.naturalHeight/media.naturalWidth)+'px')
  dialog.style.setProperty('--paper-h',Math.min(h*.94,880)+'px')
 }
 const close=()=>dialog.close()
 $('saveClose').onclick=()=>{if(!back())close()}
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape'&&back())e.preventDefault()
 })
 dialog.oncancel=e=>{if(back())e.preventDefault()}
 const release=()=>{
  window.removeEventListener('resize',fit)
  window.visualViewport?.removeEventListener('resize',fit)
  endFile();endCapture?.();transfer?.stop()
  if(current?.close===close)current=null
  if(reader?.readyState===1)reader.abort()
  media.onerror=null
  if(movie)media.pause()
  media.removeAttribute('src')
  setTimeout(()=>URL.revokeObjectURL(original),60000)
  host.remove()
 }
 current?.close()
 document.body.append(host)
 dialog.onclose=release
 fit()
 window.addEventListener('resize',fit)
 window.visualViewport?.addEventListener('resize',fit)
 try{
  dialog.showModal()
  current={close,async repeat(file,key){
   // 跨框架的双指触摸结束后，浏览器有时仍把长按派发给下层图库。沿用当前原图，避免重开并中断取图。
   if(!dialog.open||movie||filename!==key||file.size!==blob.size||kind(file)!==type)return false
   if(file!==blob&&!await matches(file,blob))return false
   if(dialog.open&&dialog.classList.contains('large'))showOptions()
   return true
  }}
 }
 catch{release();throw Error('暂时无法打开原图。')}
}
// 标准版场景是独立沙盒。由外层网页显示真正的图片和按钮，保留点击手势，不放宽整个场景的权限。
export function receiveMedia(e,frame){
 const port=e.ports[0]
 if(!port||!frame||frame.hidden||e.source!==frame.contentWindow||!handheld())return
 const stop=setTimeout(()=>port.close(),5000)
 port.onmessage=async({data})=>{
  clearTimeout(stop)
  const {blob,name}=data||{}
  try{
   if(e.source!==frame.contentWindow||!frame.isConnected||frame.hidden||!(blob instanceof Blob)||!blob.size||
    !Object.hasOwn(formats,kind(blob))||typeof name!=='string'||name.length>220||
    (name.toLowerCase().split('.').at(-1).replace(/^jpeg$/,'jpg')!==formats[kind(blob)]))throw Error()
   const displayed=current
   if(!displayed)preview(blob,name)
   else if(!await displayed.repeat(blob,name)&&displayed===current&&frame.isConnected&&!frame.hidden&&e.source===frame.contentWindow)preview(blob,name)
   port.postMessage('shown')
  }catch{port.postMessage('fallback')}
  finally{port.close()}
 }
 port.postMessage('ready')
}
export function saveMedia(blob,name){
 if(!blob?.size)throw Error('未能生成文件，请重试。')
 if(!handheld()||!Object.hasOwn(formats,kind(blob))){direct(blob,name);return false}
 function local(){try{preview(blob,name)}catch{direct(blob,name)}}
 // 两种入口都由外层接收。旧单文件宿主只认识早期的下载窗，改在当前场景显示新版。
 const standard=location.href.split('#')[0]==='about:srcdoc'&&
  document.querySelector('meta[name="dayu-host"]')?.content==='launcher'&&
  document.querySelector('meta[name="dayu-media"]')?.content==='3'
 const light=document.documentElement.hasAttribute('data-light-campus')&&window.frameElement?.dataset.dayuMedia==='3'
 if(parent!==window&&(standard||light)){
  const {port1,port2}=new MessageChannel()
  const finish=ok=>{clearTimeout(timer);port1.close();if(!ok)local()}
  let timer=setTimeout(()=>finish(false),1000)
  port1.onmessage=({data})=>{
   if(data==='ready'){
    clearTimeout(timer);timer=setTimeout(()=>finish(false),4000)
    port1.postMessage({blob,name})
   }else finish(data==='shown')
  }
  parent.postMessage({type:'dy:save-media'},'*',[port2])
 }else local()
 return true
}

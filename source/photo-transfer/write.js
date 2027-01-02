import {maxBytes,packPhoto,readAsData} from './packet.js'
import {copyValue,linkPanel,linkMarkup} from './send.js'
export const transferMarkup=`<section id="saveTransfer" hidden>
 ${linkMarkup}
 <div id="codePhoto" hidden>
 <p>先复制照片，再到手机自带的浏览器里粘贴。无需重拍。</p>
 <h3>1　复制照片码</h3>
 <p class="muted">照片码含整张图，请别转发。粘贴不完整时，返回这里改选「短码」。</p>
 <div class="sizes"><button id="saveLight" type="button">轻巧版</button><button id="saveFull" type="button">原图</button><button id="saveTiny" type="button">短码</button></div>
 <p class="muted" id="saveInfo"></p>
 <button id="saveCode" class="main" type="button" disabled>复制照片码</button>
 <textarea id="saveText" readonly hidden aria-label="全选后手动复制照片码" autocapitalize="off" spellcheck="false"></textarea>
 <p role="status" id="copyState"></p>
 <h3>2　打开取图页</h3>
 <p class="muted">点下方按钮，在右上角「···」选「浏览器打开」，再粘贴。途中别复制网址。</p>
 <a id="savePage" rel="noreferrer noopener" target="_blank" href="https://dayucampus.github.io/dayu-campus/save/">打开取图页 ↗</a>
 </div>
</section>`

function jpg(canvas,quality){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/jpeg',quality))
}
export async function compact(media,tiny=false){
 if(!media.naturalWidth)await media.decode()
 const w=media.naturalWidth,h=media.naturalHeight,canvas=document.createElement('canvas')
 // 先保留文字的分辨率，再视剪贴板体积降低质量。长图另留较长的边。
 // 短码把含前缀的完整文本控制在 6 万字符内，沿用原来的取图页格式。
 const limit=tiny?1024:w*2<h?6500:1920
 const budget=tiny?44000:240*1024
 let zoom=Math.min(1,limit/Math.max(w,h),Math.sqrt(3600000/(w*h)))
 try{
  for(let i=0;i<7;i++){
   canvas.width=Math.max(1,Math.round(w*zoom));canvas.height=Math.max(1,Math.round(h*zoom))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(media,0,0,canvas.width,canvas.height)
   const blob=await jpg(canvas,tiny?.74:i===0?.9:i===1?.83:.77)
   if(blob.size<=budget)return {blob,width:canvas.width,height:canvas.height}
   if(tiny||i>0)zoom*=Math.min(.88,Math.sqrt(.9*budget/blob.size))
  }
  throw Error('请改用截屏留图。')
 }finally{canvas.width=canvas.height=1}
}
export function transferPanel($,dialog,media,original,smaller){
 const text=$('saveText'),copy=$('saveCode'),state=$('copyState')
 const useOriginal=original.size<=maxBytes&&['image/png','image/jpeg'].includes(original.type)
 $('saveFull').hidden=!useOriginal
 const full=async()=>({blob:original,width:media.naturalWidth,height:media.naturalHeight})
 let pending=0,code
 async function select(mode){
  const raw=mode==='full'
  const serial=++pending
  code='';copy.disabled=true;text.value='';text.hidden=true;state.textContent=''
  for(const key of ['Full','Light','Tiny'])$('save'+key).setAttribute('aria-pressed',String(mode===key.toLowerCase()))
  $('saveInfo').textContent='正在本机准备图片…'
  try{
   const {blob,width,height}=await (raw?full():mode==='tiny'?compact(media,true):smaller())
   const data=await readAsData(blob)
   if(serial!==pending||!dialog.open)return
   code=packPhoto(data,blob.size)
   $('saveInfo').textContent=(raw?'原图':mode==='tiny'?'短码 JPG':'压缩 JPG')+' · '+width+' × '+height+' · '+Math.ceil(blob.size/1024)+' KB'+(raw&&blob.size>250000?'。复制不完整时可改用轻巧版。':'')
   copy.disabled=false
  }catch{if(serial===pending)$('saveInfo').textContent='暂时无法准备，请返回长按图片。'}
 }
 $('saveLight').onclick=()=>select('light')
 $('saveFull').onclick=()=>select('full')
 $('saveTiny').onclick=()=>select('tiny')
 copy.onclick=async()=>{
  const serial=pending
  const ok=await copyValue(text,code,()=>serial===pending&&dialog.open)
  if(serial!==pending||!dialog.open)return
  text.hidden=ok
  if(ok){text.value='';$('savePage').focus({preventScroll:true})}
  state.textContent=ok?'照片码已复制。接着打开取图页。':'请长按文本框，选“全选”再点“复制”。'
  $('savePage').scrollIntoView({block:'nearest'})
 }
 function local(){
  $('codePhoto').hidden=false
  dialog.scrollTop=0
  select(useOriginal&&original.size<=240*1024?'full':'light')
 }
 const link=linkPanel($,original,local)
 return {
  linked:link.enabled,
  start:link.enabled?link.open:local,
  stop(){
   link.reset()
   pending++;code='';text.value=''
   $('codePhoto').hidden=true
  }
 }
}

import {sheet,clean,download,linesOf,asPng} from './paper.js'
import {handheld,saveMedia} from '../save-media.js'
import {reader} from '../people/reader.js'
import {pages} from './plate.js'
import {fill} from './reprint.cjs'

const $=id=>document.getElementById(id)
const db=JSON.parse($('catalog').textContent)
const presets=db.featured.map(id=>db.art.find(p=>p.id===id))
const pictures=new Map([...db.art,...db.notes,...db.papers].map(a=>[a.id,a]))
const picture=a=>window.portable?.[a.src]||a.src
const selected=[],drafts=new Map()
const privateInk='文字只留在当前页面。保存背面或打印时会带上，模型里不含留言。'
const overflow=a=>linesOf(drafts.get(a.id)||'').length>5
const studio=$('studio'),detail=$('detail'),direct=location.protocol==='file:'
let current,flipped=false,mode='十二景',page=0,filtered=[],notice,bag=[],gen=0,viewer,prepared,load3D
const pageSize=12
const on=(id,fn)=>$(id).onclick=fn
const side=a=>a.site==='O'?'老校区':'新校区'
function say(str){
 clearTimeout(notice);$('notice').textContent=str;$('notice').hidden=false
 notice=setTimeout(()=>$('notice').hidden=true,3200)
}
function thumb(a){
 const picked=selected.includes(a)
 const note=!a.site
 return '<article class="item" data-side="'+(a.site||'notes')+'"><button type="button" class="sample" data-show="'+a.id+'">'+
 '<img loading="lazy" width="785" height="488" alt="'+clean(a.name)+'" src="'+picture(a)+'">'+
 (a.ref&&a.ref!=='漫游取景'?'<span class="flag">'+clean(a.ref)+'</span>':'')+
 '<h3>'+clean(a.title)+'</h3><span class="ref">'+(note?clean(a.place||'插页')+' · '+a.src.split('.').pop().toUpperCase():'<b>'+a.id+'</b>'+side(a)+' · '+clean(a.place))+'</span></button>'+
 (note?'':'<button type="button" class="pick" data-pick="'+a.id+'" aria-pressed="'+picked+'" aria-label="'+(picked?'移除':'选中')+clean(a.title)+'">'+(picked?'✓':'+')+'</button>')+'</article>'
}
function refresh(scroll=false){
 const start=page*pageSize,total=filtered.length,count=Math.ceil(total/pageSize)
 $('prints').innerHTML=total?filtered.slice(start,start+pageSize).map(thumb).join(''):'<p class="nohit">没有找到相符的画。试试楼名或点位编号。</p>'
 $('count').textContent=total+' 幅'
 $('paging').hidden=count<=1
 $('before').disabled=page===0;$('after').disabled=page>=count-1
 $('position').textContent=(page+1)+' / '+count
 if(scroll)$('drawings').scrollIntoView({block:'start'})
}
function find(){
 page=0
 const site=$('campus').value
 const q=$('query').value.trim().toLowerCase().replace(/^([on])(\d)$/,'$10$2')
 const exact=/^[on]\d{2,3}$/.test(q)
 const base=mode==='十二景'?presets:mode==='插页'?db.notes:mode==='封面与信笺'?db.papers:mode==='全部'?[...db.art,...db.notes,...db.papers]:db.art.filter(a=>a.section===mode)
 filtered=base.filter(a=>(!site||a.site===site)&&(!q|| (exact?a.id.toLowerCase()===q:[a.id,a.title,a.name,a.place,a.bld,a.ref,a.section,a.line,a.site&&side(a),a.road].join(' ').toLowerCase().includes(q))))
 for(const node of $('themes').children)node.setAttribute('aria-pressed',String(node.textContent===mode))
 refresh()
}
for(const which of ['十二景','全部','沿路走','进楼看','走出校门','留一页','插页','封面与信笺']){
 const b=document.createElement('button');b.textContent=which
 b.onclick=()=>{mode=which;if(which==='插页'||which==='封面与信笺')$('campus').value='';find()}
 $('themes').append(b)
}
$('campus').onchange=()=>{if((mode==='插页'||mode==='封面与信笺')&&$('campus').value)mode='全部';find()}
$('query').oninput=()=>{if($('query').value.trim())mode='全部';find()}
on('before',()=>{if(page>0){page--;refresh(true)}})
on('after',()=>{if((page+1)*pageSize<filtered.length){page++;refresh(true)}})
function sync(){
 $('basket').hidden=!selected.length
 $('rail').innerHTML=selected.map(p=>'<button data-pick="'+p.id+'" title="移除 '+p.id+'"><img src="'+picture(p)+'" alt="移除 '+p.id+'"></button>').join('')
 $('basketCount').textContent=selected.length+' / 4'
 for(const b of document.querySelectorAll('.pick')){
  const item=pictures.get(b.dataset.pick),picked=selected.includes(item)
  b.textContent=picked?'✓':'+'
  b.setAttribute('aria-pressed',String(picked))
  b.setAttribute('aria-label',(picked?'移除':'选中')+item.title)
 }
}
function toggle(a){
 if(!a.site)return
 const i=selected.indexOf(a)
 if(i>=0)selected.splice(i,1)
 else if(selected.length<4)selected.push(a)
 else{say('已选满四张。先点下方的小图取下一张。');return}
 sync()
}
function face(){
 const a=current
 const words=drafts.get(a.id)||''
 $('paper').innerHTML=a.site?sheet(a,{back:flipped,src:picture(a),blank:!words,message:words}):'<img alt="'+clean(a.title)+'" src="'+picture(a)+'">'
 $('paper').setAttribute('aria-label',a.site?(flipped?'看插画正面':'翻看明信片背面'):a.title)
 $('flip').textContent=flipped?'看画面':'看背面'
 $('writer').hidden=$('saveFace').hidden=!flipped||!a.site
 $('borrow').hidden=!a.line||!!words
 if($('words').value!==words)$('words').value=words
 const invalid=overflow(a)
 $('inkLimit').textContent=invalid?'文字写到了第六行，缩短后就能保存或打印。':privateInk
 $('words').setAttribute('aria-invalid',String(invalid))
 $('single').disabled=$('saveFace').disabled=invalid
 $('plus').disabled=(!selected.includes(a)&&selected.length===4)||invalid
 if(invalid&&!flipped)$('origin').textContent='背面写满了，请翻面删改后再排版。'
 else $('origin').textContent=a.site?'第 '+a.page+' 页 · '+a.name+' · '+a.ref:'校园采影纪念册 · '+(a.place||'插画')
}
function show(a){
 current=a;flipped=false;face()
 $('name').textContent=a.title
 $('code').textContent=a.site?a.id+'   /   '+side(a)+' · '+a.bld:(a.section||'插页')+'   /   《回家》'
 $('reason').textContent=a.site?(a.ref==='漫游取景'?'取景插画据数字校园创作。楼层、开口及周边位置仍需实地核对。':'这幅画用于认位置。室内、入口或校外布局仍待补拍，画中细节不可作实测依据。'):(a.section?'这是一幅没有标题字的原画。点「原画」可保存到本机，用来做书衣、信笺或海报。':'可以作为画册页眉、相册边饰或海报插图。')
 $('plus').textContent=selected.includes(a)?'从排版移除':'加入排版'
 $('single').hidden=$('flip').hidden=$('plus').hidden=!a.site
 if(!selected.includes(a)&&selected.length===4)$('plus').textContent='已选满四张'
 $('save').href=picture(a);$('save').download=a.id+'.'+a.src.split('.').pop()
 if(!detail.open)detail.showModal()
 detail.scrollTop=0
}
if(handheld())on('save',async e=>{
 const {href,download:name}=e.currentTarget
 // 仅拦截本站画册和内嵌画册。普通本地文件沿用浏览器的原图链接。
 if(!/^(https?:|blob:|data:image\/)/i.test(href))return
 e.preventDefault()
 try{
  const res=await fetch(href,{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error()
  const file=await res.blob()
  if(!/^image\/(png|webp|jpeg)$/i.test(file.type))throw Error()
  if(detail.open&&$('save').href===href)saveMedia(file,name)
 }catch{say('原画没能打开，请长按画面或联网后重试。')}
})
on('first',()=>show(pictures.get('O118')))
on('second',()=>show(pictures.get('N108')))
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.show)show(pictures.get(b.dataset.show))
 if(b.dataset.pick)toggle(pictures.get(b.dataset.pick))
})
on('paper',()=>{if(current.site){flipped=!flipped;face()}})
on('flip',()=>$('paper').click())
$('words').oninput=()=>{
 drafts.set(current.id,$('words').value)
 face()
}
on('borrow',()=>{
 $('words').value=current.line||''
 $('words').oninput()
 $('words').focus()
})
on('saveFace',async()=>{
 const a=current,words=drafts.get(a.id)||''
 if(!flipped||!a.site||overflow(a))return
 try{
  const png=await asPng(sheet(a,{back:true,message:words,blank:!words}))
  download(png,'余中画笺·'+a.id+'·'+a.title+'·背面.png')
 }catch{$('inkLimit').textContent='这次没有保存成功。请试用打印正反面。'}
})
on('plus',()=>{toggle(current);detail.close()})
on('single',()=>{detail.close();work([current])})
on('clear',()=>{selected.length=0;sync()})
on('toStudio',()=>{
 const full=selected.find(overflow)
 if(full){show(full);flipped=true;face();$('words').focus();return}
 work([...selected])
})
for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close()
const leafBook=reader(()=>JSON.parse($('leaves').textContent),()=>{
 if(/^#read(?:\/|$)/.test(location.hash))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
})
$('readLeaves').onclick=e=>{
 e.preventDefault()
 try{history.replaceState(null,'','#read')}catch{}
 leafBook.open()
}
function route(){
 const id=location.hash.slice(1)
 if(/^read(?:\/|$)/.test(id)){leafBook.open(id.slice(5));return}
 leafBook.close()
 const item=pictures.get(id)||pictures.get(id.toUpperCase())
 if(item)show(item)
}
detail.addEventListener('close',()=>{
 if(location.hash.toUpperCase()==='#'+current.id.toUpperCase())try{history.replaceState(null,'',location.pathname+location.search+'#drawings')}catch{}
})
window.addEventListener('hashchange',route)
function raw(b64){
 const txt=atob(b64),buf=new Uint8Array(txt.length)
 for(let k=0;k<buf.length;k++)buf[k]=txt.charCodeAt(k)
 return buf
}
import {inspectPhoto,checkPixels} from '../photo-transfer/inspect.js'
const localFiles=new Map()
const kind=n=>['','postcard','photopair','rack-old','photoline'][n]
async function bytes(path){
 if(window.portable?.[path])return raw(window.portable[path].split(',')[1])
 if(window.embedded?.[path])return raw(window.embedded[path])
 if(direct){
  if(localFiles.has(path)){
   const file=localFiles.get(path)
   if(file.size>16*1024**2)throw Error('请选择与图录配套的画稿。')
   return new Uint8Array(await file.arrayBuffer())
  }
  throw Error('需要读取本机的画稿文件夹。')
 }
 const res=await fetch(path,{credentials:'same-origin'})
 if(!res.ok)throw Error('画稿未能载入，请稍后再试。')
 return new Uint8Array(await res.arrayBuffer())
}
async function artwork(a){
 if(a.local)return a
 const data=await bytes(a.src)
 if(crypto.subtle){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('')
  if(hash!==a.revision)throw Error(a.id+' 画稿与图录不符。请刷新页面或选择配套的 art 文件夹，自己的画请用「本机换画」。')
 }else if(direct&&!window.embedded?.[a.src]&&!window.portable?.[a.src])throw Error('此浏览器不能核对本机画稿的编号。请改用「本机换画」。')
 return {...a,type:'image/jpeg',data}
}
function enableView(){
 if(window.previewCard)return Promise.resolve()
 return load3D||(load3D=new Promise((resolve,reject)=>{
  const el=document.createElement('script')
  el.src='preview.js';el.onload=resolve;el.onerror=()=>{el.remove();load3D=null;reject(Error('预览程序未能载入'))}
  document.head.append(el)
 }))
}
function free(){
 viewer?.close();viewer=null;prepared=null
 $('stage').replaceChildren()
 $('turnRow').hidden=true
 $('model').disabled=true
 $('rotate').textContent='看背面'
}
function arrange(){
 $('arrange').innerHTML=bag.map((a,i)=>'<div class="chosen"><img alt="'+clean(a.id)+'" src="'+picture(a)+'"><button data-move="'+i+'" aria-label="将第 '+(i+1)+' 张左移" '+(!i?'disabled':'')+'>←</button><button data-remove="'+i+'" aria-label="取下第 '+(i+1)+' 张" '+(bag.length<2?'disabled':'')+'>×</button></div>').join('')
}
async function work(list){
 const seq=++gen
 free();bag=list;arrange()
 const n=bag.length,custom=bag.some(a=>a.local)
 $('studioTitle').textContent=['','一张明信片','两张夹绳相纸','信箱托架','四张夹绳相纸'][n]
 $('toolHint').textContent=(n>1?'拖动看模型，← 调整顺序，× 取下。':'拖动看模型，滚轮或双指缩放。')+(bag.some(a=>drafts.get(a.id))?'背面的留言会随卡片打印。':'')
 $('resume').textContent=custom?'收起':'继续选画'
 $('customHelp').hidden=!custom
 $('folder').hidden=$('fileHelp').hidden=true
 $('waiting').hidden=false;$('waiting').textContent='正在装上画心…'
 $('studioMsg').textContent=''
 $('toPrint').disabled=custom
 $('toPrint').hidden=custom
 if(!studio.open){studio.showModal();studio.scrollTop=0}
 let model
 try{
  const [frame,items]=await Promise.all([bytes('../resources/'+kind(n)+'.glb'),Promise.all(list.map(artwork))])
  if(seq!==gen)return
  model=fill(frame,items)
  prepared=new Blob([model],{type:'model/gltf-binary'})
  $('model').disabled=false
 }catch(e){
  if(seq!==gen)return
  $('waiting').textContent=e.message
  if(direct){$('folder').hidden=$('fileHelp').hidden=false}
  else $('studioMsg').textContent='选一张画重试，或直接下载独立模型包。'
  return
 }
 try{
  await enableView()
  if(seq!==gen)return
  const result=await window.previewCard($('stage'),model,()=>seq===gen)
  if(!result)return
  if(seq!==gen){result.close();return}
  viewer=result
  $('turnRow').hidden=false;$('waiting').hidden=true
 }catch{
  if(seq===gen)$('waiting').textContent='这里无法显示三维预览，模型仍可下载。'
 }
}
$('arrange').onclick=e=>{
 const {move,remove}=e.target.dataset
 if(move===undefined&&remove===undefined)return
 const next=[...bag]
 if(move!==undefined&&+move>0)next.splice(+move-1,0,...next.splice(+move,1))
 else if(remove!==undefined&&next.length>1){const [p]=next.splice(+remove,1);if(p.local)URL.revokeObjectURL(p.src)}
 work(next)
}
on('rotate',()=>{
 viewer?.turn()
 $('rotate').textContent=$('rotate').textContent==='看背面'?'看正面':'看背面'
})
on('restore',()=>{viewer?.reset();$('rotate').textContent='看背面'})
on('resume',()=>{
 if(!bag.some(p=>p.local)){
  selected.splice(0,selected.length,...bag);sync()
  $('drawings').scrollIntoView()
 }
 studio.close()
})
on('model',()=>{if(prepared)download(prepared,'余中画笺-'+bag.map(p=>p.id).join('-')+'.glb')})
function releaseLocal(){
 for(const p of bag)if(p.local)URL.revokeObjectURL(p.src)
}
studio.addEventListener('close',()=>{
 ++gen
 free()
 releaseLocal()
 bag=[]
 $('sheets').replaceChildren()
})
$('localFolder').onchange=e=>{
 localFiles.clear()
 for(const file of e.target.files)if(/^[ON]\d{2,3}\.jpg$/.test(file.name))localFiles.set('art/'+file.name,file)
 e.target.value=''
 work(bag)
}
$('local').onchange=async e=>{
 const files=Array.from(e.target.files),v=gen
 e.target.value=''
 if(files.length===0)return
 const parts=[]
 try{
  if(files.length>4)throw Error('请一次选一到四张图。')
  for(const file of files){
   if(!['image/jpeg','image/png'].includes(file.type)||file.size>16*1024**2)throw Error('请使用 16 MB 以内的 JPG 或 PNG 图。')
   await inspectPhoto(file)
   const pic=new Image(),url=URL.createObjectURL(file)
   try{
    pic.src=url;await pic.decode()
    const {width,height}=checkPixels(pic.naturalWidth,pic.naturalHeight)
    // 预览、打印和模型只共用重绘后的画面，不打包原始照片和拍摄信息。
    const scale=Math.min(1,4096/Math.max(width,height),Math.sqrt(8000000/(width*height)))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale))
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(pic,0,0,canvas.width,canvas.height)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type,.94))
    if(!blob||blob.size>16*1024**2)throw Error('照片处理后太大，请先缩小图片。')
    const data=new Uint8Array(await blob.arrayBuffer())
    parts.push({id:'LOCAL-'+(parts.length+1),title:'本机选图',local:true,type:blob.type,
     width:canvas.width,height:canvas.height,src:URL.createObjectURL(blob),data})
    canvas.width=1
   }finally{URL.revokeObjectURL(url)}
  }
  if(v!==gen)throw Error('')
  releaseLocal()
  work(parts)
 }catch(err){
  for(const s of parts)URL.revokeObjectURL(s.src)
  if(v===gen)$('studioMsg').textContent=err.message||'请重新选择图片。'
 }
}
on('toPrint',async()=>{
 const printBag=bag.map(a=>({...a,src:picture(a),message:drafts.get(a.id)||''}))
 if(!printBag.length||printBag.some(p=>p.local))return
 const v=gen
 $('toPrint').disabled=true
 try{
  await Promise.all(printBag.map(a=>{const img=new Image();img.src=a.src;return img.decode()}))
  if(v!==gen)return
  $('sheets').innerHTML=pages(printBag)
  await document.fonts.ready
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  if(v===gen)window.print()
 }catch{$('studioMsg').textContent='请等待画稿载入后重试。'}
 finally{if(v===gen)$('toPrint').disabled=false}
})
window.addEventListener('afterprint',()=>$('sheets').replaceChildren())
find()
route()

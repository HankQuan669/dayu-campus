import {handheld,inAppBrowser} from '../save-media.js'
import {holdPhoto} from './hold.js'
import {types,decode} from './negative.cjs'
import {dateText,video,takeFiles,listPhotos,fileOf,dropFiles} from './media.js'

const markup=`<dialog id="photoAlbum" aria-label="网页图库">
 <header><div><small>江西省大余中学　 /　校园相机</small><h2>网页图库</h2></div><button id="paExit" aria-label="合上图库">×</button></header>
 <p id="paAbout"></p>
 <div id="paBar"><button data-list="all">全部</button><button data-list="picture">照片</button><button data-list="video">录像</button>
 <button id="paMulti">多选</button></div>
 <section id="paList"></section>
 <section id="paDetail" hidden><div id="paMedia"></div><p id="paLabel"></p></section>
 <p id="paMessage" role="status"></p>
 <div id="paButtons" hidden>
  <button id="paBack">回图库</button><button id="paAll">全选</button><button id="paDelete">删除</button>
  <button id="paSubmit">投稿</button><button id="paTake" class="paUse">下载</button>
 </div>
 <div id="paCheck" hidden><span></span><button id="paKeep">保留</button><button id="paDrop">确认删除</button></div>
</dialog>`
let previous
export function album(){
 if(previous)return previous
 document.body.insertAdjacentHTML('beforeend',markup)
 const $=k=>document.getElementById('pa'+k),box=document.getElementById('photoAlbum')
 const sent=new Set()
 let options,tab,picks,many,items=[],focus=null,ticket=0,current,locked=false
 const thumbs=new Map()
 const info=text=>$('Message').textContent=text
 const shown=()=>items.filter(p=>tab==='all'||video(p)===(tab==='video'))
 const batch=()=>focus?[focus]:shown().filter(p=>picks.has(p.id))
 function release(){
  ++ticket
  if(current){URL.revokeObjectURL(current);current=null}
  $('Media').replaceChildren();$('Media').removeAttribute('aria-busy')
 }
 function close(){
  if(!box.open||locked)return
  box.close();box.removeAttribute('aria-busy');release()
  for(const url of thumbs.values())URL.revokeObjectURL(url)
  thumbs.clear();$('List').replaceChildren();$('Message').textContent=''
  options?.finish?.();options=null;items=[];focus=null
 }
 const size=n=>n<1048576?Math.max(1,Math.ceil(n/1024))+'\u00a0KB':(n/1048576).toFixed(1)+'\u00a0MB'
 const title=p=>[p.site==='old'?'老校区':'新校区',types[p.model],dateText(p.at),p.w+'\u00a0×\u00a0'+p.h,size(p.size)].join('　')
 function tools(){
  const count=batch().length
  $('Buttons').hidden=(!focus&&!many)||!$('Check').hidden
  $('Back').hidden=!focus
  $('Multi').hidden=!!options.pick||!items.length
  $('Multi').textContent=many?'完成':'多选'
  $('All').hidden=!!focus
  $('All').textContent=picks.size===shown().length?'取消全选':'全选'
  $('Delete').hidden=!!options.pick
  $('Delete').disabled=!count
  $('Submit').disabled=sent.has(focus?.id)
  $('Submit').textContent=$('Submit').disabled?'已投稿':'投稿风景照'
  $('Submit').hidden=!focus||!options.post||video(focus)||!decode(focus.code)
  $('Take').textContent=options.pick?'选这张':focus?(handheld()?'保存':'下载'):('下载所选'+(count?' · '+count:''))
  $('Take').disabled=!count||!!options.pick&&!decode(focus?.code)
  for(const tile of $('List').children)if(tile.dataset.id){
   tile.setAttribute('aria-pressed',String(picks.has(tile.dataset.id)))
  }
 }
 // 多选、附图和删除确认时保留原手势，避免在操作中途弹出另一个窗口。
 function saveOnHold(p){
  if(!p||video(p)||many||locked||options?.pick||!$('Check').hidden)return
  return ()=>{
   if(!box.open||!items.includes(p)||many||locked||options.pick||!$('Check').hidden)return
   action(()=>save([p]))
  }
 }
 if(handheld())holdPhoto($('List'),target=>{
  const id=target.closest('button')?.dataset.id
  return saveOnHold(items.find(p=>p.id===id))
 })
 function cards(){
  release()
  focus=null
  $('Detail').hidden=$('Check').hidden=true
  $('Bar').hidden=$('List').hidden=false
  $('List').replaceChildren()
  const list=shown()
  for(const b of $('Bar').querySelectorAll('[data-list]')){
   b.hidden=options.pick&&b.dataset.list!=='picture'
   b.setAttribute('aria-pressed',String(b.dataset.list===tab))
  }
  if(!list.length){
   const empty=document.createElement('p')
   empty.textContent=options.pick?'还没有可附的风景照。回到漫游，拍下你想和大家分享的地方。':tab==='video'?'还没有录像。点相机里的红点开始。':'第一张照片会留在这里。'
   $('List').append(empty)
  }
  for(const p of list){
   const tile=document.createElement('button')
   const img=new Image()
   if(!thumbs.has(p.id))thumbs.set(p.id,URL.createObjectURL(p.thumb))
   img.alt='';img.src=thumbs.get(p.id);img.loading='lazy'
   const text=document.createElement('span')
   text.textContent=(video(p)?'▶ '+p.seconds+'s':types[p.model])+' · '+dateText(p.at).slice(5,16)+(p.temporary?' · 临时':'')
   tile.title=title(p);tile.dataset.id=p.id;tile.append(img,text)
   tile.onclick=()=>{
    if(locked)return
    if(many){
     if(picks.has(p.id))picks.delete(p.id);else picks.add(p.id)
     tools()
    }else detail(p)
   }
   $('List').append(tile)
  }
  tools()
 }
 async function detail(p){
  release()
  const id=ticket
  focus=p
  $('Media').setAttribute('aria-busy','true')
  $('Bar').hidden=$('List').hidden=true;$('Detail').hidden=false
  $('Label').textContent=title(p)
  info((p.temporary?'未能写入本机，请在关网页前下载。':'')+(video(p)?'':decode(p.code)?(options.pick?'选这张会附上':'投稿只寄出')+'机位和相机参数。公开画面由漫游重绘，不附人物、昵称、手写内容或原图。':'此照片只供本机保存。'))
  tools()
  try{
   const b=await fileOf(p.id)
   if(id!==ticket)return
   const media=document.createElement(video(p)?'video':'img')
   if(video(p)){media.controls=true;media.playsInline=true}
   else{
    media.alt=title(p)
    if(!options.pick&&handheld())holdPhoto(media,()=>focus===p&&saveOnHold(p),!inAppBrowser())
   }
   const complete=()=>{if(id===ticket)$('Media').removeAttribute('aria-busy')}
   media.onload=media.onloadedmetadata=complete
   media.onerror=()=>{if(id===ticket){complete();info('预览没有打开，可以保存原件后查看。')}}
   media.src=current=URL.createObjectURL(b)
   $('Media').append(media)
  }catch(e){if(id===ticket){$('Media').removeAttribute('aria-busy');info(e.message)}}
 }

 async function action(run){
  if(locked)return
  locked=true
  box.setAttribute('aria-busy','true')
  try{await run()}
  catch(e){info(e.message||'请稍后再试。')}
  finally{locked=false;box.removeAttribute('aria-busy')}
 }
 function choose(fn){
  if(!focus||!decode(focus.code)||locked||!fn)return
  const selection=focus
  close();fn(selection)
 }
 $('Bar').onclick=e=>{
  const k=e.target.dataset.list
  if(!k||locked)return
  tab=k;picks.clear();cards();info('')
 }
 $('Multi').onclick=()=>{
  if(locked)return
  many=!many;picks.clear();tools();info('')
 }
 $('All').onclick=()=>{
  if(locked)return
  const list=shown()
  picks=picks.size===list.length?new Set():new Set(list.map(p=>p.id))
  tools()
 }
 $('Submit').onclick=()=>action(async()=>{
  if(!focus||!options.post||!decode(focus.code)||sent.has(focus.id))return
  const p=focus
  info('正在寄出风景照…')
  const result=await options.post(p.code)
  sent.add(p.id);tools();info(result)
 })
 async function save(list){
  info('正在取出原件…')
  const preview=await takeFiles(list,info)
  info(preview?(list[0].temporary?'这份原件只临时保留，关闭网页前请先另存。':'原件仍在网页图库。'):list.length>1?'已打包为 ZIP，请在浏览器下载记录中查看，解压后再存入相册。':'已请求下载，请查看浏览器下载记录。')
 }
 $('Take').onclick=()=>{
  if(options.pick){choose(options.pick);return}
  action(()=>save(batch()))
 }
 $('Delete').onclick=()=>{
  if(locked)return
  $('Check').querySelector('span').textContent='删除网页图库中的 '+batch().length+' 份原件？删除后不能恢复。'
  $('Check').hidden=false;tools();$('Keep').focus()
 }
 $('Keep').onclick=()=>{$('Check').hidden=true;tools()}
 $('Drop').onclick=()=>action(async()=>{
  const ids=new Set(batch().map(p=>p.id))
  await dropFiles([...ids])
  for(const id of ids)if(thumbs.has(id)){URL.revokeObjectURL(thumbs.get(id));thumbs.delete(id)}
  items=items.filter(p=>!ids.has(p.id))
  picks.clear();many=false;cards();info('已从网页图库删除。')
  options.change?.(items[0])
 })
 $('Back').onclick=()=>{if(!locked){cards();info('')}}
 $('Exit').onclick=close
 box.oncancel=e=>{
  e.preventDefault()
  if(locked)return
  if(!$('Check').hidden)$('Keep').click()
  else if(focus)$('Back').click()
  else close()
 }
 return previous={open(opts={}){
  if(box.open)return
  options=opts;tab=opts.pick?'picture':'all';picks=new Set();many=false
  $('About').textContent=opts.pick?'选一张漫游照片附上。只寄出机位、光线和相机参数。':handheld()?'长按小图或大图保存照片，也能点开选「保存」。原片留在当前浏览器。多选会打包成 ZIP。':'原件只保存在这个浏览器。多选后可下载 ZIP。'
  $('Detail').hidden=$('Check').hidden=$('Buttons').hidden=true
  box.setAttribute('aria-busy','true')
  $('List').hidden=$('Bar').hidden=true
  info('正在翻开相册…')
  box.showModal()
  const id=++ticket
  listPhotos().then(list=>{
   if(ticket!==id)return
   box.removeAttribute('aria-busy')
   items=opts.pick?list.filter(p=>!video(p)&&decode(p.code)):list
   info('');cards()
  }).catch(()=>{if(id===ticket){box.removeAttribute('aria-busy');cards();info('暂时无法读取网页图库，关闭后可重试。')}})
 },close,get visible(){return box.open}}
}

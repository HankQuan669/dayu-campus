import {layLeaf,takeLeaf} from './leaf.js'
// 按校区轮换画笺与漫游取景。只请求翻到的画面，等候层不会阻塞校园加载。
const views={
 old:[['eastfront','城上路 · 东门'],['rosewalk','校道边的茶花'],['libraryfront','图书馆'],['magnolia','白玉兰'],['reunion','校庆之夜']],
 new:[['atgate','庾岭大道 · 校门'],['newlesson','萤竹楼 · 教室'],['comingofage','操场 · 成人礼']]
}
const tips=[
 '校园常有新变化，偶尔刷新一下，看看又多了什么。',
 '试试先不看地图，凭记忆走回自己的教室。',
 '路过长椅，坐下来看看以前每天走过的路。',
 '打开校友信箱，随机抽一封，看看别人的余中。',
 '想把眼前的风景留下来？点「拍照」，或打开手机里的相机。'
]
const lite=document.documentElement.hasAttribute('data-light-campus')
export function localSlides(){
 let tag=document.getElementById('album-slides')
 if(!tag&&lite&&window!==parent)try{tag=parent.document.getElementById('album-slides')}catch{}
 try{
  const slides=tag&&JSON.parse(tag.textContent),book=slides?.reading
  // 线上场景和签收页用同一组编号，避免切换到标准版后又从精选图里重抽。
  // 单文件和局域网只读随包画面；只有校园网页可以按需请求站内小图。
  const home='https://dayucampus.github.io/dayu-campus/'
  if(book?.gallery&&navigator.onLine&&document.baseURI.startsWith(home)){
   book.views=book.gallery
   for(const [id] of book.views)slides[id]??=home+'mobile/album/'+id+'.webp'
  }
  return slides
 }catch{return null}
}
export function prepareAlbum(site,root=document){
 const el=document.createElement('div')
 el.id='waitAlbum';el.hidden=true
 el.innerHTML='<div class="snapDesk"><div class="snapStamp"><span>江西省大余中学</span><span class="snapSite"></span></div>'+
  '<div class="snapStack"><figure><button class="snapTurn" type="button" aria-label="翻看明信片背面" aria-pressed="false">'+
  '<span class="snapImage"><img alt="" decoding="async"></span><span class="snapBack" aria-hidden="true"><b>余中画笺</b><i></i><span class="snapTip"></span></span></button>'+
  '<figcaption><b></b><i></i></figcaption></figure><article class="dayuLeaf" hidden></article></div>'+
  '<div class="snapButtons"><button type="button" class="snapFlip">翻面</button><button type="button" class="snapPause">暂停轮换</button><button type="button" class="snapNext">换一张 ›</button></div>'+
  '<div class="snapFoot"><p class="snapText" role="status"></p><div class="snapLine" role="progressbar" aria-label="进校进度"><i></i></div><small class="snapNote"></small>'+
  '<div class="snapActions" hidden><button type="button">重试</button><a href="./scene.html?full=1">完整单页版</a></div></div></div>'
 const get=s=>el.querySelector(s),figure=get('figure'),note=get('.snapNote'),line=get('.snapLine'),status=get('.snapText')
 let page=site,interval,alarm,job,issue=false,request=0,slides,order=[]
 const leaf=get('.dayuLeaf'),turn=get('.snapTurn'),pause=get('.snapPause'),reverse=get('.snapFlip')
 let paused=false,reading=false,watch
 function watchSlides(){
  if(slides||watch||document.readyState!=='loading')return
  watch=new MutationObserver(()=>{
   if(siteData()){
    watch.disconnect();watch=null
    if(!el.hidden){catalogue();picture()}
   }
  })
  watch.observe(document,{childList:true,subtree:true})
 }
 function siteData(){
  // 单文件版有内嵌画稿。轻量版优先读外层已经收到的画签。
  slides??=localSlides()
  return slides?.reading
 }
 function catalogue(){
  const art=(siteData()?.views||[]).filter(v=>v[0][0]===(page==='new'?'N':'O'))
  order=art.concat(views[page])
 }
 function time(){
  clearTimeout(interval)
  if(!el.hidden&&!paused&&!reading)interval=setTimeout(()=>{
   if(!document.hidden&&el.isConnected)advance()
   else time()
  },Math.max(6800,(leaf.querySelector('p')?.textContent.length||0)*170+1900))
 }
 function advance(){
  if(!order.some(v=>v[2])&&siteData())catalogue()
  picture()
 }
 function flip(on){
  reading=on
  turn.setAttribute('aria-pressed',String(on))
  turn.setAttribute('aria-label',on?'看看明信片正面':'翻看明信片背面')
  get('.snapBack').setAttribute('aria-hidden',String(!on))
  get('.snapImage').setAttribute('aria-hidden',String(on))
  reverse.textContent=on?'看画面':'翻面'
 }
 turn.onclick=reverse.onclick=()=>{flip(!reading);time()}
 pause.onclick=()=>{
  paused=!paused
  pause.textContent=paused?'继续轮换':'暂停轮换'
  if(reading)flip(false)
  time()
 }
 get('.snapNext').onclick=advance
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function picture(){
  const token=++request,book=siteData(),list=order
  flip(false)
  get('.snapSite').textContent=page==='old'?'建桂街 · 老校区':'庾岭大道 · 新校区'
  takeLeaf(book,(row,index,tip)=>{
   if(token!==request||el.hidden||list!==order)return
   if(row)layLeaf(leaf,row,book.mark)
   leaf.hidden=!row
   get('.snapTip').textContent=tips[tip]
   time()
   renderPhoto(list,index,token)
  },page,list.length,tips.length)
 }
 async function renderPhoto(list,index,token,fallback=false){
  const [src,title,place]=list[index]
  const url=slides?.[src]||(/^https?:$/.test(location.protocol)?'./mobile/album/'+src+'.webp':'')
  if(!url)return
  const photo=new Image()
  photo.alt=title
  photo.decoding='async';photo.fetchPriority='low'
  try{
   if(photo.decode){photo.src=url;await photo.decode()}
   else await new Promise((ok,fail)=>{photo.onload=ok;photo.onerror=fail;photo.src=url})
  }catch{
   if(!fallback&&token===request&&!el.hidden&&list===order){
    // 原图断网或尚未缓存时，保留已显示的相纸，首张改取同校区的轻量图。
    if(!get('.snapImage img')?.naturalWidth){
     const at=list.findIndex(([id])=>slides?.[id]?.startsWith('data:')||views[page].some(([name])=>name===id))
     if(at>=0&&at!==index)return renderPhoto(list,at,token,true)
    }
   }
   return
  }
  if(token!==request||el.hidden||list!==order||!photo.naturalWidth)return
  get('.snapBack i').textContent=place||title
  get('figcaption b').textContent=title
  get('figcaption i').textContent=place?'《回家》插画 · '+src:'漫游取景'
  get('.snapImage').replaceChildren(photo)
  if(!motion.matches&&!el.classList.contains('still')&&figure.animate)figure.animate([
   {opacity:.3,translate:'0 9px',rotate:'-3deg'},{opacity:1,translate:'0 0',rotate:'0deg'}
  ],{duration:420,easing:'ease-out'})
 }
 function clear(){
  watch?.disconnect();watch=null
  request++;clearTimeout(alarm);clearTimeout(interval);interval=null
 }
 function meter(ratio,text){
  const value=Math.min(100,Math.max(0,ratio*100))
  line.classList.add('counted')
  line.setAttribute('aria-valuenow',Math.floor(value))
  line.style.setProperty('--part',value.toFixed(1)+'%')
  if(note.textContent!==text)note.textContent=text
 }
 function progress(data){
  job=data
  if(el.hidden)return
  const busy=data&&!data.complete
  const blocked=busy&&data.failed
  if(busy){
   const ratio=Math.min(1,data.loaded/data.total)
   const unit=data.total>=1048576?'MB':'KB'
   const count=n=>unit==='MB'?(n/1048576).toFixed(2):Math.round(n/1024)
   const state=blocked?'加载中断，已收到的部分会保留。':(data.label+'　'+count(data.loaded)+' / '+count(data.total)+' '+unit+'　·　'+Math.floor(ratio*100)+'%')
   meter(ratio,state)
  }else{
   note.textContent=''
   line.removeAttribute('aria-valuenow')
   line.classList.remove('counted')
  }
  get('.snapActions').hidden=!blocked
 }
 function show(title,container){
  const mount=container||document.body
  if(el.parentNode!==mount)mount.append(el)
  el.classList.toggle('still',document.getElementById('loading')?.classList.contains('steady'))
  const first=el.hidden
  el.hidden=false
  if(status.textContent!==title)status.textContent=title
  if(first||issue)progress(job)
  if(!first)return
  clear();catalogue();watchSlides();picture()
  const guarded=root!==document&&window.dayuLoading
  if(guarded||lite||document.documentElement.hasAttribute('data-near-campus'))return
  const hosted=window.parent!==window&&location.protocol==='about:'&&document.querySelector('meta[name="dayu-host"]')
  if(!hosted&&!/^https?:$/.test(location.protocol))return
  alarm=setTimeout(()=>{
   if(el.hidden)return
   note.textContent='标准版还在加载，要先用轻量版吗？'
   const actions=get('.snapActions'),button=get('.snapActions button'),link=get('a')
   button.textContent='切换轻量版'
   button.onclick=()=>{
    const draft=resumeDraft()
    if(hosted){parent.postMessage({type:'dy:request-light',draft},'*');return}
    const url=new URL('./',location.href)
    url.search=location.search;url.searchParams.delete('full');url.searchParams.set('lite','1')
    url.hash=location.hash
    try{sessionStorage.setItem('dayu-transfer',JSON.stringify({draft,time:Date.now()}))}catch{}
    location.replace(url.href)
   }
   link.hidden=false;link.textContent='继续等待';link.href='#'
   link.onclick=e=>{e.preventDefault();actions.hidden=true;note.textContent=''}
   actions.hidden=false
  },8000)
 }
 function resumeDraft(){
  const year=root.getElementById('mailYearInput')?.value,name=root.getElementById('mailName')?.value
  if(issue&&name&&year&&root.getElementById('issue')?.dataset.page==='notice'){
   return {mode:'register',action:'studio',page:'notice',back:true,year,name}
  }
  return {mode:'return',action:'continue'}
 }
 function hide(){
  clear();el.hidden=true;el.remove();get('.snapImage').replaceChildren()
 }
 get('.snapActions button').onclick=()=>{
  if(job?.retry)job.retry()
  else location.reload()
 }
 if(/^https?:$/.test(location.protocol)){
  const link=new URL('./',location.href)
  link.search=location.search;link.searchParams.set('full','1');link.hash=location.hash
  link.searchParams.delete('lite');get('a').href=link.href;get('a').target='_top'
 }else get('a').hidden=true
 const album=window.campusAlbum={
  select(k){if(views[k]&&k!==page){page=k;if(!el.hidden){catalogue();picture()}}},
  step(text,step,ratio=step/5){
   if(issue)return
   show(text)
   if(step)meter(ratio,'校园准备　'+step+' / 5')
  },
  progress,
  wait(text){issue=true;show(text,root.getElementById('issue'))},
  close(){issue=false;hide()},
  finish:hide
 }
 return album
}
export async function withPhoto(ready,title){
 const album=window.campusAlbum
 let shown=false
 const timer=setTimeout(()=>{shown=true;album?.wait(title)},260)
 try{return await ready}
 finally{clearTimeout(timer);if(shown)album?.close()}
}

// 取自漫游的固定视点。加载结束即可收起，不等下一次换片。
const views={
 old:[['eastfront','城上路 · 东门'],['rosewalk','校道边的茶花'],['libraryfront','图书馆'],['magnolia','白玉兰'],['reunion','校庆之夜']],
 new:[['atgate','庾岭大道 · 校门'],['newlesson','萤竹楼 · 教室'],['comingofage','操场 · 成人礼']]
}
const lite=document.documentElement.hasAttribute('data-light-campus')
function localSlides(){
 let tag=document.getElementById('album-slides')
 if(!tag&&lite&&window!==parent)try{tag=parent.document.getElementById('album-slides')}catch{}
 try{return tag&&JSON.parse(tag.textContent)}catch{return null}
}
export function prepareAlbum(site,root=document){
 const el=document.createElement('div')
 el.id='waitAlbum';el.hidden=true
 el.innerHTML='<div class="snapDesk"><div class="snapStamp"><span>江西省大余中学</span><span class="snapSite"></span></div>'+
  '<figure><div class="snapImage"><img alt="" decoding="async"></div><figcaption><b></b><i></i></figcaption></figure>'+
  '<p class="snapText" role="status"></p><div class="snapLine"><i></i></div><small class="snapNote"></small>'+
  '<div class="snapActions" hidden><button type="button">重试</button><a href="./scene.html?full=1">完整单页版</a></div></div>'
 const get=s=>el.querySelector(s),figure=get('figure'),note=get('.snapNote'),line=get('.snapLine'),status=get('.snapText')
 let page=site,n=0,interval,alarm,job,issue=false,request=0,slides
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 async function picture(){
  const list=views[page],index=n,[src,caption]=list[index],token=++request
  slides??=localSlides()
  const url=slides?.[src]||(/^https?:$/.test(location.protocol)?'./mobile/views/'+src+'.webp':'')
  if(!url)return
  const photo=new Image()
  photo.alt=caption
  photo.decoding='async';photo.fetchPriority='low'
  // 先在屏幕外解码。图、标题和编号在同一帧替换，丢弃迟到的旧请求。
  try{
   if(photo.decode){photo.src=url;await photo.decode()}
   else await new Promise((ok,fail)=>{photo.onload=ok;photo.onerror=fail;photo.src=url})
  }catch{return}
  if(token!==request||el.hidden||list!==views[page]||!photo.naturalWidth)return
  get('.snapImage').replaceChildren(photo)
  get('.snapSite').textContent=page==='old'?'建桂街 · 老校区':'庾岭大道 · 新校区'
  get('figcaption b').textContent=caption
  get('figcaption i').textContent='0'+(index+1)+' / 0'+list.length
  if(!motion.matches&&figure.animate)figure.animate([
   {opacity:.4,transform:'translateY(9px) rotate(-5deg)'},{opacity:1,transform:'translateY(0) rotate(-2.4deg)'}
  ],{duration:450,easing:'ease-out'})
 }
 function clear(){
  request++;clearTimeout(alarm);clearInterval(interval);interval=null
 }
 function progress(data){
  job=data
  if(el.hidden)return
  const busy=data&&!data.complete
  const blocked=busy&&data.failed
  if(busy){
   const ratio=Math.min(1,data.loaded/data.total)
   line.style.setProperty('--part',(ratio*100).toFixed(1)+'%')
   note.textContent=blocked?'加载中断，已收到的部分会保留。':(Math.round(data.loaded/1024)+' / '+Math.round(data.total/1024)+' KB　·　'+Math.floor(ratio*100)+'%')
  }else note.textContent=''
  line.classList.toggle('counted',!!busy)
  get('.snapActions').hidden=!blocked
 }
 function show(title,parent){
  if(parent)parent.append(el)
  else document.body.append(el)
  const first=el.hidden
  el.hidden=false;status.textContent=title
  progress(job)
  if(!first)return
  clear();picture()
  interval=setInterval(()=>{
   if(document.hidden||!el.isConnected)return
   n=(n+1)%views[page].length;picture()
  },motion.matches?6500:4000)
  const guarded=root!==document&&window.dayuLoading
  if(guarded||lite)return
  const hosted=parent!==window&&location.protocol==='about:'&&document.querySelector('meta[name="dayu-host"]')
  if(!hosted&&!/^https?:$/.test(location.protocol))return
  alarm=setTimeout(()=>{
   if(el.hidden)return
   note.textContent='标准版还在加载，要先用轻量版吗？'
   const actions=get('.snapActions'),button=get('button'),link=get('a')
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
  clear();el.hidden=true;el.remove()
 }
 get('button').onclick=()=>{
  if(job?.retry)job.retry()
  else location.reload()
 }
 if(/^https?:$/.test(location.protocol)){
  const link=new URL('./',location.href)
  link.search=location.search;link.searchParams.set('full','1');link.hash=location.hash
  link.searchParams.delete('lite');get('a').href=link.href;get('a').target='_top'
 }else get('a').hidden=true
 const album=window.campusAlbum={
  select(k){if(views[k]&&k!==page){page=k;n=0;if(!el.hidden)picture()}},
  step(text){if(!issue)show(text)},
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

// 仅处理公开素材。校牌、照片和来信草稿由各自的存储管理。
const storageKey='dayu.materials.v1'
const $=id=>document.getElementById(id)
const mb=n=>(n/1048576).toFixed(1)+' MB'
function choice(){
 try{
  const value=localStorage.getItem(storageKey)
  if(value==='auto'||value==='near')return value
 }catch{}
 const connection=navigator.connection
 return connection?.saveData||/2g/.test(connection?.effectiveType)?'near':'auto'
}
export function materials(pkg,stream,finishCampus,readingGuide){
 let policy=choice(),entered=false,full,job,error='',timer,retryAll=false
 let state='',readyCopy=false
 const near=()=>pkg.current.near
 const mode=()=>!near()?'near':full||readyCopy?'full':policy==='auto'&&!document.hidden?'auto':'near'
 const kit=()=>(near()?stream.total-stream.loaded:0)+(pkg.archived?0:pkg.current.m.files.guide.bytes)
 const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
 const display=()=>{
  const guide=pkg.current.m.files.guide.bytes
  const left=kit(),copy=near()&&stream.loaded>0
  let line=near()?policy==='auto'?'进校后在后台补齐视点照片，可随时切回附近优先。':'按需加载眼前的视点照片，不主动下载整本相册。':'校园和视点相册已就绪。'
  const progress=$('assetProgress')
  progress.hidden=true
  const bar=(n,total)=>{progress.hidden=false;progress.max=total;progress.value=n}
  if(near()&&(job||copy)){
   bar(stream.loaded,stream.total)
   line=(job?'收取视点照片':'视点照片已暂停')+'　'+mb(stream.loaded)+' / '+mb(stream.total)
  }
  const got=pkg.received
  if(got!=null){
   bar(got,guide)
   const value=Math.floor(got/guide*100)
   line='影像对照　'+mb(got)+' / '+mb(guide)+'　'+value+'%'
   if(readingGuide()&&!$('standby').hidden)set('message','正在打开'+line)
  }
  set('assetState',error||state||line)
  set('assetInfo',left?'一次下载含影像对照，还需约 '+mb(left)+'。':'校园、视点相册和影像对照已备齐。')
  $('assetNear').setAttribute('aria-pressed',String(policy==='near'))
  $('assetAuto').setAttribute('aria-pressed',String(policy==='auto'))
  $('assetAll').disabled=!pkg.supported||!!full||!left||got!=null
  set('assetAll',full?'下载中…':left?'一次下载':'已备齐')
  $('clearGuide').hidden=!pkg.archived||got!=null||full
  set('clearGuide','清理影像 '+mb(guide))
  $('assetStop').hidden=!full
  $('assetRetry').hidden=!error
  $('assetModes').hidden=!/^https?:$/.test(location.protocol)
 }
 // 文件流可能每帧送来数十个小块。平时只跟踪字节数，不唤醒隐藏的面板。
 let redraw=false
 function schedule(){
  if(redraw||!$('settings').open&&!readingGuide())return
  redraw=true
  requestAnimationFrame(()=>{redraw=false;display()})
 }
 pkg.onGuide(schedule)
 async function fill(){
  if(!near())return true
  if(!job)job=(async()=>{
   const scene=await stream.finish(mode,schedule,pkg.previous()?.files.scene)
   if(scene===null)return false
   await pkg.complete(scene)
   performance.mark('standard-downloaded')
   finishCampus()
   return true
  })().finally(()=>{job=null;schedule()})
  return job
 }
 async function background(){
  clearTimeout(timer)
  if(!entered||!near()||job||retryAll||mode()!=='auto'||!navigator.onLine)return
  error='';state=''
  try{await fill()}
  catch{if(!full&&near()&&policy==='auto')error='视点照片下载中断，已收好的部分会保留。'}
  finally{schedule()}
 }
 async function once(){
  if(full)return
  const pack=pkg.current,run=new AbortController()
  full=run;error=state=''
  display()
  try{
   // 切换下载模式时，先让上一批已发出的请求收尾，再接着下载缺少的分段。
   while(near()&&full===run&&pkg.current===pack)await fill()
   if(full!==run||pkg.current!==pack)return
   await pkg.guide(pack,run.signal)
   if(full!==run)return
   if(!pkg.archived)error='浏览器未能保存影像，可在下方另存文件。'
   else state='素材已备齐，漫游位置保持不变。'
  }catch{
   if(full===run)error='未能完成下载，已核验的校园分段会保留。'
  }finally{
   if(full===run){full=null;retryAll=!!error;display()}
  }
 }
 function stop(){
  if(!readingGuide())full?.abort()
  full=null;retryAll=false
  state=error=''
 }
 function prefer(value){
  stop()
  policy=value
  try{localStorage.setItem(storageKey,policy)}catch{}
  display()
  if(value==='auto')background()
 }
 $('assetNear').onclick=()=>prefer('near')
 $('assetAuto').onclick=()=>prefer('auto')
 $('assetStop').onclick=()=>prefer('near')
 $('assetAll').onclick=once
 $('assetRetry').onclick=()=>{if(!retryAll&&near()&&policy==='auto')background();else once()}
 $('clearGuide').onclick=async()=>{
  try{
   await pkg.clearGuide()
   state='已清理影像对照，保留校牌、来信草稿和漫游记录。'
  }catch{state='现在无法清理影像，请稍后重试。'}
  display()
 }
 window.addEventListener('online',background)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)background()})
 display()
 return {
  enter(){if(!entered){entered=true;timer=setTimeout(background,900)}},
  changed(){stop();display();background()},
  display,
  async beforeSave(){
   if(!near())return
   readyCopy=true
   try{while(near())await fill()}
   finally{readyCopy=false;display()}
  }
 }
}

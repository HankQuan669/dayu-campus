import {deviceRequest} from '../community/draft.js'
import {randomKey} from '../nonce.js'
import {asBlob,photoPaper,miniature,readyPrint,downloadBlob} from './print.js'
import {types} from './negative.cjs'
import {Zip,ZipPassThrough} from 'fflate'

const memory=new Map()
const pad=n=>String(n).padStart(2,'0')
export const video=p=>p.type.startsWith('video/')
export const dateText=at=>{
 const d=new Date(at)
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':')
}
export const name=p=>'大余中学_'+(p.site==='old'?'老校区':'新校区')+'_'+types[p.model]+'_'+
 dateText(p.at).replaceAll(':','-').replace(' ','_')+'_'+p.id.slice(0,6)+'.'+(video(p)?p.type.startsWith('video/mp4')?'mp4':'webm':'png')
export async function listPhotos(){
 const r=await deviceRequest('photoList')
 if(!r.ok&&!memory.size)throw Error('未能读取网页图库')
 return [...(r.value||[]).filter(p=>!memory.has(p.id)),...Array.from(memory.values(),v=>v.meta)].sort((a,b)=>b.at-a.at)
}
export async function fileOf(id){
 const blob=memory.get(id)?.blob||(await deviceRequest('photoFile',id)).value
 if(!blob)throw Error('本机没有找到这份原件，请刷新图库。')
 return blob
}
export async function dropFiles(ids){
 const other=ids.filter(id=>!memory.has(id)||memory.get(id).uncertain)
 if(other.length&&!(await deviceRequest('photoDrop',other)).ok)throw Error('无法删除，请关掉其他打开的图库后再试。')
 ids.forEach(id=>memory.delete(id))
}
export async function takeFiles(picks,status){
 if(!picks.length)return
 if(picks.length===1){
  const p=picks[0];return downloadBlob(await fileOf(p.id),name(p))
 }
 const parts=[]
 let failed
 const zip=new Zip((err,chunk)=>{if(err)failed=err;else parts.push(chunk)})
 let count=0
 for(const item of picks){
  status('打包中　'+(++count)+' / '+picks.length)
  const input=await fileOf(item.id),entry=new ZipPassThrough(name(item))
  zip.add(entry)
  // 一次只读一段，避免把多段录像的解码数据同时放进内存。
  for(let i=0;i<input.size;i+=1048576){
   const end=i+1048576
   entry.push(new Uint8Array(await input.slice(i,end).arrayBuffer()),end>=input.size)
   if(failed)throw failed
  }
 }
 zip.end()
 if(failed)throw failed
 downloadBlob(new Blob(parts,{type:'application/zip'}),'余中相册_'+dateText(Date.now()).replace(/[: ]/g,'-')+'.zip')
}

async function keep(data,blob,thumb,seconds,done){
 const id=randomKey(),meta={...data,id,type:blob.type,thumb,seconds,size:blob.size}
 const item={id,meta,blob}
 const r=await deviceRequest('photoSave',item)
 if(!r.ok){
  meta.temporary=true
  item.uncertain=!r.full
  memory.set(id,item)
 }
 done(meta)
}
// 校牌合影留在网页图库，手机直接显示成片。人物不提供可投稿的机位。
export async function badgePhoto(app){
 const v=app.viewer(),holder=v?.pass
 if(!holder?.visible)return
 await readyPrint()
 if(v!==app.viewer()||v.pass!==holder||!holder.visible||v.finder||!app.allowed())return
 const r=v.r,old=r.getPixelRatio(),site=app.site(),at=Date.now()
 const limit=v.software?1664:2048
 const scale=Math.min(Math.max(old,limit/Math.max(innerWidth,innerHeight)),Math.sqrt(6200000/(innerWidth*innerHeight)))
 let paper
 try{
  if(Math.abs(scale-old)>.01)r.setPixelRatio(scale)
  app.render()
  paper=photoPaper(v.canvas.width,v.canvas.height)
  paper.paint(v.canvas)
 }finally{
  if(r.getPixelRatio()!==old)r.setPixelRatio(old)
  app.dirty()
 }
 const canvas=paper.canvas
 const [file,thumb]=await Promise.all([asBlob(canvas),miniature(canvas)])
 await keep({at,site,model:'phone',code:'',w:canvas.width,h:canvas.height},file,thumb,0,p=>{
  downloadBlob(file,'校牌合影_'+name(p))
  app.toast(p.temporary?'网页图库空间不足，请先保存合影。':'校牌合影已存入网页图库')
 })
}
// 先给浏览器一次绘制按钮状态和相纸提示的机会，再开始高分辨率读回。
// 切到后台可能暂停动画帧，不能让这一次快门一直等待。
function nextPaint(){
 return new Promise(done=>{
  if(document.hidden)return done()
  const frame=requestAnimationFrame(()=>{clearTimeout(timer);setTimeout(done,0)})
  const timer=setTimeout(()=>{cancelAnimationFrame(frame);done()},120)
 })
}
export function film(app,lens,report,done,progress){
 let busy=false,rec=null
 const available=typeof MediaRecorder!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'
 function template(canvas,state,code){
  return {at:Date.now(),w:canvas.width,h:canvas.height,site:app.site(),model:state.model,code}
 }
 async function snap(s){
  if(busy||rec)return
  busy=true
  try{
   progress('正在冲印照片')
   await Promise.all([readyPrint(),nextPaint()])
   if(s.ended)return
   let output,code
   const v=app.viewer()
   const render=(w,h)=>{
    output=photoPaper(w,h)
    app.render()
    output.paint(v.canvas,lens.screen)
    code=s.code()
   }
   if(lens.broken)render(v.canvas.width,v.canvas.height)
   else lens.still(s,render)
   const canvas=output.canvas,meta=template(canvas,s,code)
   progress('正在保存照片')
   const [file,thumb]=await Promise.all([asBlob(canvas),miniature(canvas)])
   await keep(meta,file,thumb,0,done)
  }catch(e){console.warn('校园照片',e);report('没有拍下，请切换到手机相机再试。')}
  finally{busy=false;progress('')}
 }
 function paint(){
  if(!rec||rec.ending)return
  const v=app.viewer()
  rec.paper.paint(v.canvas,lens.screen)
  rec.track.requestFrame?.()
 }
 function stop(){
  if(!rec||rec.ending)return
  const current=rec
  current.ending=true
  progress('正在保存录像')
  current.endTime=performance.now()
  // 高分辨率录像在繁忙的手机上可能等几秒才收到 start。用户已经按停时只重送最后一帧，
  // 不延长取景或计时。编码器始终不响应时也要收尾并恢复快门。
  function finish(){
   if(current.writer.state==='inactive')return
   const waiting=performance.now()-current.endTime
   if(!current.ready&&waiting<10000){
    current.track.requestFrame?.()
    current.paper.repeat()
    setTimeout(finish,waiting<1000?75:160)
    return
   }
   current.writer.stop()
  }
  finish()
 }
 async function record(s){
  if(rec){stop();return}
  if(busy||!available)return
  busy=true
  let stream,created
  try{
   progress('正在准备录像')
   await Promise.all([readyPrint(),nextPaint()])
   if(s.ended)return
   const max=({phone:1440,ccd:960,slr:1920})[s.model],a=s.aspect
   const side=x=>2*Math.round(max*Math.min(x,1)/2)
   const paper=photoPaper(side(a),side(1/a))
   const {canvas}=paper
   // 相框也占编码尺寸。固定 AVC Level 在高分辨率下可能声称支持却只产出空片段。
   const formats=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm','video/mp4']
   stream=canvas.captureStream(25)
   const track=stream.getVideoTracks()[0]
   let writer
   for(const mimeType of [...formats,'']){
    if(mimeType&&!MediaRecorder.isTypeSupported(mimeType))continue
    try{
     writer=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:max*4200})
     break
    }catch{}
   }
   if(!writer)throw Error()
   const meta=template(canvas,s,''),chunks=[]
   const t=performance.now()
   const r=created=rec={writer,track,paper,start:t,size:0,ending:false}
   writer.onstart=()=>{r.ready=true}
   writer.ondataavailable=e=>{
    if(e.data.size){chunks.push(e.data);r.size+=e.data.size}
    if(r.size>320*1024*1024&&rec===r){stop();report('这段录像较大，已自动收尾。')}
   }
   writer.onerror=()=>{if(rec===r){stop();report('录制中断，正在保存已经拍到的片段。')}}
   writer.onstop=async()=>{
    stream.getTracks().forEach(q=>q.stop())
    try{
     if(r.size<=1){report('没能录到第一帧，请等画面稳定后再试。');return}
     const duration=Math.max(1,Math.round(((r.endTime||performance.now())-t)/1000))
     const type=(writer.mimeType||chunks[0].type).split(';')[0]
     const file=new Blob(chunks,{type})
     await keep(meta,file,await miniature(canvas),duration,done)
    }catch{report('这一段没能存下，请尝试用其他浏览器录制。')}
    finally{
     if(rec===r)rec=null
     busy=false;s.motion=false;progress('')
    }
   }
   writer.start(650)
   s.motion=true
   app.render()
   paint()
  }catch{
   stream?.getTracks().forEach(q=>q.stop())
   if(created===rec)rec=null
   busy=false;s.motion=false;progress('')
   report('当前浏览器无法录制校园画面，仍可以拍照。')
  }
 }
 return {available,snap,record,paint,stop,get busy(){return busy},get recording(){return rec}}
}

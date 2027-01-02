import {decode,types} from '../camera/negative.cjs'
import {baseRows} from './grid.cjs'

// 用同一份几何排读信页和纪念图。长信末栏有完整的空行才允许贴图，保留纸边和题目的占格。
export function emptySpace(lines,aspect){
 const p=Math.ceil(lines/baseRows)-1
 const used=lines-p*baseRows
 if(!p||p>2||used>baseRows-6)return null
 const room=(baseRows-used)*56/630
 const width=Math.min(.87,(room-.13)/(1/aspect+.24))
 if(width<.51*Math.min(aspect,1)||width/aspect<.24&&aspect<=3)return null
 return {p,used,width}
}
const pad=n=>String(n).padStart(2,'0')
export function legend(q){
 const {minute}=q.sky
 return (q.site==='old'?'老校区':'新校区')+'  ·  '+pad(Math.floor(minute/60))+':'+pad(minute%60)+'  ·  '+types[q.model]
}

const root='https://dayucampus.github.io/dayu-campus/print/'
const pictures=new Map()
let queue=Promise.resolve()
// 自动收录的底片可能还没有静态文件。单独建一张画布，既不移动读者也不读图库、黑板和校牌。
function render(code){
 return new Promise((ok,fail)=>{
  const frame=document.createElement('iframe')
  frame.sandbox='allow-scripts'
  frame.hidden=true
  frame.referrerPolicy='no-referrer'
  frame.title='随信风景冲印'
  const {port1,port2}=new MessageChannel()
  const timer=setTimeout(end,35000)
  function end(b){
   clearTimeout(timer)
   frame.onload=frame.onerror=null
   port1.close()
   frame.remove()
   if(b instanceof Blob&&['image/webp','image/png'].includes(b.type)&&b.size>0&&b.size<9000000)ok(b)
   else fail(Error('暂时没能冲印随信照片，请联网后重试。'))
  }
  port1.onmessage=e=>end(e.data)
  frame.onerror=()=>end()
  frame.onload=()=>frame.contentWindow.postMessage(code,'*',[port2])
  frame.src=root+'scenery.html'
  document.body.append(frame)
 })
}
async function fetchPrint(code){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),7000)
 try{
  const r=await fetch(root+code+'.webp',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:ac.signal})
  if(r.ok){
   const data=await r.blob()
   if(data.type==='image/webp'&&data.size&&data.size<2500000){
    const test=await bitmap(data)
    const valid=Math.abs(test.width/test.height/decode(code).aspect-1)<.01
    test.close?.()
    if(valid)return data
   }
  }
 }catch{}finally{clearTimeout(timer)}
 const job=queue.then(()=>render(code))
 queue=job.catch(()=>{})
 return job
}
function publicFile(code){
 if(pictures.has(code))return pictures.get(code)
 const job=fetchPrint(code)
 pictures.set(code,job)
 job.then(()=>{if(pictures.size>12)pictures.delete(pictures.keys().next().value)},()=>pictures.delete(code))
 return job
}
function urlOf(blob){
 return new Promise((ok,fail)=>{
  const r=new FileReader()
  r.onload=()=>ok(r.result)
  r.onerror=()=>fail(Error('没有读到相纸。'))
  r.readAsDataURL(blob)
 })
}
export async function bitmap(file){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(file)}catch{}
 }
 const img=new Image()
 img.src=await urlOf(file)
 await img.decode()
 return img
}
function enlarge(source,caption){
 const viewer=document.createElement('dialog')
 viewer.className='viewPrint'
 viewer.setAttribute('aria-label','随信照片')
 const picture=new Image(),close=document.createElement('button')
 picture.src=source.src
 picture.alt=caption
 close.type='button'
 close.textContent='收起照片'
 viewer.append(picture,close)
 document.body.append(viewer)
 viewer.onclick=()=>viewer.close()
 viewer.onclose=()=>viewer.remove()
 viewer.showModal()
}
// 公开来信用审核后机位。本机投递完成页只读所选缩略图，不把未公开的机位发往网页。
export function attachPrint(host,code,local=null){
 const q=decode(code)
 if(!q)return null
 const slip=host.querySelector('.slipPage')
 const page=host.querySelector('.gridArea')
 const ink=page?.querySelector('.gridText')
 const placement=ink&&emptySpace(Number(ink.dataset.lines)+Number(page.dataset.head||0),q.aspect)
 const holder=document.createElement('div'),paper=document.createElement('button')
 const image=new Image(),caption=document.createElement('span')
 holder.className='printSlot'+(slip?' underSlip':placement?' onGrid':' afterGrid')
 paper.className='schoolPrint'
 paper.type='button'
 image.alt='随信风景 · '+legend(q)
 image.style.aspectRatio=String(q.aspect)
 paper.setAttribute('aria-label','放大'+image.alt)
 if(placement){
  holder.style.setProperty('--printPanel',placement.p)
  holder.style.setProperty('--usedRows',placement.used)
  holder.style.setProperty('--freeRows',baseRows-placement.used)
  paper.style.width=placement.width*100+'%'
  ink.before(holder)
 }else{
  if(q.aspect<1)paper.style.width=Math.min(76,Math.max(34,113*q.aspect))+'%'
  if(slip)slip.append(holder)
  else if(host.querySelector('.letterDate'))host.querySelector('.letterDate').before(holder)
  else host.append(holder)
 }
 paper.append(image,caption)
 holder.append(paper)
 caption.textContent='正在冲印随信风景…'
 let flight
 const get=()=>{
  if(flight)return flight
  holder.classList.remove('printError')
  paper.setAttribute('aria-busy','true')
  caption.textContent='正在冲印随信风景…'
  return flight=(async()=>{
   try{
    const file=local||await publicFile(code)
    image.src=await urlOf(file)
    await image.decode()
    caption.textContent=legend(q)
    holder.classList.add('printed')
    return file
   }catch(e){
    flight=null
    caption.textContent='照片未载入，轻点重试'
    holder.classList.add('printError')
    throw e
   }finally{paper.removeAttribute('aria-busy')}
  })()
 }
 paper.onclick=async()=>{
  try{await get();if(paper.isConnected)enlarge(image,image.alt)}catch{}
 }
 if(typeof IntersectionObserver==='function'&&!local){
  const watch=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return
   watch.disconnect()
   get().catch(()=>{})
  },{rootMargin:'220px'})
  watch.observe(holder)
 }else get().catch(()=>{})
 return get
}

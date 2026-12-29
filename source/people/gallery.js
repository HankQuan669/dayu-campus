// 直达版在视点进入屏幕时取图。单文件版的相册在三维程序之后抵达。
let images
export function pictureOf(id,frame){
 if(!/^[a-zA-Z0-9_-]+$/.test(id))return
 function attach(){
  if(!frame.isConnected)return
  let src
  if(!document.getElementById('campus-pictures')&&document.documentElement.hasAttribute('data-light-campus'))src='./mobile/views/'+id+'.webp'
  else{
   const data=document.getElementById('campus-pictures')
   if(!data)return
   images??=JSON.parse(data.textContent)
   src=images[id]
  }
  if(!src)return
  const img=new Image()
  img.alt='';img.loading='lazy';img.decoding='async'
  img.onerror=()=>img.remove()
  img.src=src;frame.prepend(img)
 }
 if(document.readyState==='loading'&&!document.documentElement.hasAttribute('data-light-campus'))
  document.addEventListener('DOMContentLoaded',attach,{once:true})
 else queueMicrotask(attach)
}

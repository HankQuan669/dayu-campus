// 只在明确点了“截屏留图”时使用横向排版。画面保持完整，不把系统截屏说成原图下载。
export function offerCapture(button,image){
 let view,owns=false,closed=false,timer
 const full=()=>document.fullscreenElement||document.webkitFullscreenElement
 const resize=()=>{
  const w=innerWidth,h=innerHeight
  const turn=(image.naturalWidth>image.naturalHeight)!==(w>h)
  const style=view.firstChild.style
  style.width=(turn?h:w)+'px';style.height=(turn?w:h)+'px'
  style.transform='translate(-50%,-50%)'+(turn?' rotate(90deg)':'')
 }
 const leave=()=>{
  if(!view)return
  clearTimeout(timer)
  window.removeEventListener('resize',resize)
  view.onclose=null;view.close();view.remove();view=null
  if(owns&&full()===document.documentElement){
   try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{})}catch{}
  }
  owns=false
 }
 button.onclick=()=>{
  if(view||closed||!image.naturalWidth)return
  const dialog=document.createElement('dialog'),img=new Image(),hint=document.createElement('div')
  view=dialog
  dialog.id='photoCapture'
  dialog.setAttribute('aria-label','请用手机截屏。轻点图片返回。')
  dialog.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;overflow:hidden;background:#101616;border:none;border-radius:0;box-sizing:border-box;pointer-events:auto;display:block;touch-action:manipulation'
  img.alt='轻点返回';img.src=image.currentSrc||image.src
  img.style.cssText='display:block;position:absolute;top:50%;left:50%;object-fit:contain;max-width:none;max-height:none;pointer-events:auto;-webkit-touch-callout:default'
  hint.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border-radius:14px;background:#001914df;color:#fff;padding:12px 20px;text-align:center;font:15px/1.6 system-ui,sans-serif;white-space:pre'
  hint.textContent='提示消失后，用手机截屏\n轻点画面返回'
  dialog.append(img,hint)
  document.body.append(dialog)
  dialog.onclose=dialog.onclick=leave
  dialog.onkeydown=e=>e.stopPropagation()
  dialog.showModal()
  window.addEventListener('resize',resize)
  resize()
  timer=setTimeout(()=>hint.remove(),1550)
  const root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen
  // QQ 等容器可以拒绝隐藏地址栏。此时仍能在整个可见区域截屏。
  if(enter&&!full()){
   try{
    Promise.resolve(enter.call(root,{navigationUI:'hide'})).then(()=>{
     if(full()!==root)return
     if(view===dialog)owns=true
     else if(!view)(document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{})
    }).catch(()=>{})
   }catch{}
  }
 }
 return ()=>{closed=true;button.onclick=null;leave()}
}

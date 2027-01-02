// 下载链接拿不到写入结果。用户选定文件后才写原件，合上写入流再按块核对，不保留文件句柄。
export async function matches(saved,original){
 if(saved.size!==original.size)return false
 const chunk=256*1024
 for(let offset=0;offset<saved.size;offset+=chunk){
  const [a,b]=await Promise.all([saved,original].map(f=>f.slice(offset,offset+chunk).arrayBuffer()))
  const left=new Uint8Array(a),right=new Uint8Array(b)
  if(left.length!==right.length)return false
  for(let i=0;i<left.length;i++)if(left[i]!==right[i])return false
 }
 return true
}

export function offerFile(button,blob,name,say,alternative){
 const type=blob.type.split(';')[0].toLowerCase()
 const ext={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','video/webm':'.webm','video/mp4':'.mp4'}[type]
 const enabled=ext&&window.isSecureContext&&typeof window.showSaveFilePicker==='function'&&
  (window===top||window.origin!=='null')
 button.hidden=!enabled
 button.disabled=false
 let active=true,delay
 if(enabled)button.onclick=async()=>{
  if(button.disabled||!active)return
  button.disabled=true
  const movie=type.startsWith('video/')
  const report=(s,ok=false)=>{if(active)say(s,ok)}
  report('请在系统窗口选择保存位置。',true)
  delay=setTimeout(()=>report('没弹出窗口？'+alternative),5000)
  let handle,writer,closed=false
  try{
   // 必须在点击事件内调用。不能先去读图库或等待转换。
   handle=await window.showSaveFilePicker({
    suggestedName:name,startIn:movie?'videos':'pictures',
    types:[{description:movie?'校园录像':'校园照片',accept:{[type]:[ext]}}]
   })
   clearTimeout(delay)
   if(!active)return
   report('正在写入原件…',true)
   writer=await handle.createWritable()
   await writer.write(blob)
   await writer.close()
   closed=true
   report('正在核对保存的文件…',true)
   const saved=await handle.getFile()
   if(!await matches(saved,blob)){
    report('文件和原件不一致，请保留原件。'+alternative)
    return
   }
   report('已保存并核对原件。请在所选位置查看“'+(saved.name||name)+'”。',true)
  }catch(e){
   if(writer&&!closed)try{await writer.abort()}catch{}
   if(closed)report('写入已结束，没能读回核对。请在所选位置查看。')
   else if(!handle&&e.name==='AbortError')report('已取消，原件还在这里。',true)
   else report((handle?'没有写完，请检查剩余空间或换个位置。':'这里无法选择保存位置。')+alternative)
  }finally{
   clearTimeout(delay)
   if(active)button.disabled=false
  }
 }
 return ()=>{active=false;clearTimeout(delay);button.onclick=null}
}

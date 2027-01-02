// 检查手机看到的是一张可长按的图，下载原件后仍能回到原来的相机、纸条或画笺。
const assert=require('node:assert/strict')
module.exports=async function saveMobile(page,movie=false,root=page,long=false,timeout=24000){
 const dialog=root.locator('#dayuSave dialog')
 await dialog.waitFor({timeout})
 const status=dialog.locator('#saveState'),action=dialog.locator('#saveFile')
 const media=root.locator(movie?'#dayuSave video':'#dayuSave img[src]')
 if(!movie){
  const picture=await media.evaluate(async el=>{
   await el.decode()
   const style=getComputedStyle(el),r=el.getBoundingClientRect()
   return el.naturalWidth>20&&style.pointerEvents==='auto'&&style.userSelect!=='none'&&r.width>100&&r.height>88
  })
  assert(picture,'请在手机上显示可长按保存的原图')
  assert.match(await dialog.locator('#saveHint').textContent(),/长按/)
  await media.tap()
  if(long){
   await dialog.locator('figure').evaluate(el=>el.scrollTop=el.scrollHeight)
   assert(await dialog.locator('figure').evaluate(el=>el.scrollTop>100&&el.scrollWidth<=el.clientWidth+1))
  }
  await dialog.locator('#back').tap()
 }else assert(await media.getAttribute('controls')!==null)
 await action.tap()
 assert.match(await status.textContent(),/已请求下载/)
 await dialog.locator('#saveClose').tap()
 await dialog.waitFor({state:'detached'})
}

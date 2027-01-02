// 只在此设备生成和读取配对卡，不上传截图，也不申请持续摄像权限。
import {inspectPhoto,checkPixels} from '../photo-transfer/inspect.js'
import {inviteRoute} from './wire.js'
export function parseInvitation(text){
 const v=text.trim(),base='https://dayucampus.github.io/dayu-campus/#'
 return inviteRoute.exec(v.startsWith(base)?v.slice(base.length):v)
}
export async function paintCard(canvas,text){
 const make=require('qrcode-generator')
 const qr=make(0,text.length>1100?'L':'M')
 qr.addData(text,'Byte')
 qr.make()
 const n=qr.getModuleCount(),scale=Math.max(5,Math.floor(1080/(n+8)))
 canvas.width=canvas.height=(n+8)*scale
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#0c2824'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*scale,(i+4)*scale,scale,scale)
}
export async function readCard(file){
 if(!file||file.size>20971520||!/^image\/(jpeg|png|webp|avif|bmp)$/i.test(file.type))throw Error('请选 20 MB 内的二维码截图，或粘贴文字码。')
 await inspectPhoto(file,24000000)
 const url=URL.createObjectURL(file)
 try{
  const image=new Image();image.src=url
  await image.decode()
  checkPixels(image.naturalWidth,image.naturalHeight,24000000)
  const decoder=require('jsqr'),scan=decoder.default||decoder
  const canvas=document.createElement('canvas'),w=image.naturalWidth,h=image.naturalHeight
  for(const max of [1700,2400,920]){
   const k=Math.min(max/Math.max(w,h),max===920?1.4:1)
   canvas.width=Math.max(1,w*k);canvas.height=Math.max(1,h*k)
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
   const qr=scan(pixels.data,pixels.width,pixels.height,{inversionAttempts:'dontInvert'})
   if(qr?.data)return qr.data
  }
 }catch{}finally{URL.revokeObjectURL(url)}
 throw Error('没看清二维码。请用保存的原图，或让同学复制整段文字码给你。')
}
export async function copy(field){
 if(navigator.clipboard?.writeText)try{await navigator.clipboard.writeText(field.value);return true}catch{}
 field.focus();field.select()
 try{if(document.execCommand('copy'))return true}catch{}
 return false
}

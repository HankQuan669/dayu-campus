// 本机选图与剪贴板共用头部检查。浏览器解码之前先限制边长和像素量。
export function checkPixels(width,height,limit=40000000){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1)
  throw Error('图片格式不完整，请换一张 JPG 或 PNG。')
 if(width>16384||height>16384||width*height>limit)
  throw Error('图片尺寸过大，请先缩小图片或改用轻巧版。')
 return {width,height}
}
function familySize(v,limit){
 // AVIF / HEIF 仅检查元数据里的图像空间属性，跳过媒体载荷。
 let count=0,best=null
 function walk(begin,end,depth){
  if(depth>4)return
  for(let at=begin;at+8<=end&&at+8<=v.byteLength;){
   const size=v.getUint32(at),type=v.getUint32(at+4)
   if(size<8||++count>512)return
   const next=Math.min(end,at+size)
   if(type===0x69737065&&size>=20&&at+20<=next&&at+20<=v.byteLength){
    const dim=checkPixels(v.getUint32(at+12),v.getUint32(at+16),limit)
    if(!best||best.width*best.height<dim.width*dim.height)best=dim
   }
   if(type===0x6d657461||type===0x69707270||type===0x6970636f)
    walk(at+(type===0x6d657461?12:8),next,depth+1)
   at=next
  }
 }
 walk(0,v.byteLength,0)
 return best
}
export function pictureSize(bytes,type,limit){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=bytes.length
 const size=(w,h)=>checkPixels(w,h,limit)
 if(type==='image/png'&&n>=33&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(8)===13&&v.getUint32(12)===0x49484452){
  return size(v.getUint32(16),v.getUint32(20))
 }
 if(type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216){
  let i=2
  while(i+9<n&&bytes[i]===255){
   while(bytes[i]===255)i++
   const tag=bytes[i++]
   if(i+7>=n||tag===218||tag===217)break
   const length=v.getUint16(i)
   if(length<2||i+length>n)break
   if([192,193,194].includes(tag)&&length>=8)return size(v.getUint16(i+5),v.getUint16(i+3))
   i+=length
  }
 }
 if(type==='image/webp'&&n>=30&&v.getUint32(0)===0x52494646&&v.getUint32(8)===0x57454250){
  const chunk=v.getUint32(12)
  if(chunk===0x56503858)return size(1+(v.getUint32(24,true)&0xffffff),1+(v.getUint32(26,true)>>>8))
  if(chunk===0x5650384c&&bytes[20]===47){
   const dims=v.getUint32(21,true)
   return size(1+(dims&16383),1+((dims>>>14)&16383))
  }
  if(chunk===0x56503820)return size(v.getUint16(26,true)&16383,v.getUint16(28,true)&16383)
 }
 if(type==='image/bmp'&&n>=26&&v.getUint16(0)===0x424d){
  if(v.getUint32(14,true)===12)return size(v.getUint16(18,true),v.getUint16(20,true))
  if(v.getUint32(14,true)>=40)return size(v.getInt32(18,true),Math.abs(v.getInt32(22,true)))
 }
 if(/^image\/(?:avif|heic|heif)$/.test(type)&&n>=32&&v.getUint32(4)===0x66747970){
  const result=familySize(v,limit)
  if(result)return result
 }
 throw Error('图片格式不完整或与文件类型不符，请换一张 JPG 或 PNG。')
}
export async function inspectPhoto(file,limit){
 if(!file?.size||file.size>20*1024**2)throw Error('请选择 20 MB 以内的图片。')
 const bytes=new Uint8Array(await file.slice(0,524288).arrayBuffer())
 return pictureSize(bytes,file.type,limit)
}

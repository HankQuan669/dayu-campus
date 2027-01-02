// 照片码只经用户主动复制的剪贴板传递，不把图片放进网址、站点存储或网络请求。
import {inspectPhoto} from './inspect.js'
export const maxBytes=12*1024*1024
const maxText=4*Math.ceil(maxBytes/3)+64
export const instructions='请粘贴校园里复制的照片码，或直接粘贴一张 PNG、JPG 图片。'
export function readAsData(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onerror=reader.onabort=()=>reject(Error('读图失败，请回原图再试。'))
  reader.onload=()=>resolve(reader.result)
  reader.readAsDataURL(blob)
 })
}
export function packPhoto(url,size){
 return 'DAYUIMG1|'+size+'|'+url+'|END'
}
export function unpackPhoto(text){
 if(!text||text.length>maxText)throw Error(text?'这张照片太大，请改复制轻巧版。':instructions)
 const match=/^DAYUIMG1\|([1-9]\d{0,7})\|data:image\/(jpeg|png);base64,([0-9a-zA-Z+/]+={0,2})\|END$/.exec(text.trim())
 if(!match)throw Error(text.trim().startsWith('DAYUIMG1|')?'照片码没有复制完整。请回到校园，改选「短码」或「轻巧版」。':instructions)
 const [,count,ext,data]=match
 if(+count>maxBytes||data.length!==4*Math.ceil(+count/3))throw Error('照片码长度不对，请重新复制。')
 const raw=atob(data)
 if(raw.length!==+count)throw Error('照片码不完整，请重新复制。')
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return new Blob([bytes],{type:'image/'+ext})
}
// 在解码前核验类型和像素尺寸，避免超大图片耗尽手机内存。
export async function dimensions(blob){
 if(!blob?.size||!['image/jpeg','image/png'].includes(blob.type))throw Error(instructions)
 if(blob.size>maxBytes)throw Error('请使用不超过 12 MB 的 PNG 或 JPG 图片。')
 return inspectPhoto(blob,24000000)
}

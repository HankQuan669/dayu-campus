// 与校牌、校友信箱共用同一枚校徽和校名手迹。相框直接写入图像，录像取相框画布的视频轨。
import {decode} from './negative.cjs'
const address='dayucampus.github.io'
const white='#fff'
let loading,crest,signature,code
function read(url){
 return new Promise(done=>{
  if(!url)return done(null)
  if(!url.startsWith('data:image/')){
   if(!/^https?:$/.test(location.protocol))return done(null)
   try{
    const asset=new URL(url,document.baseURI)
    if(asset.origin!==location.origin)return done(null)
    url=asset.href
   }catch{return done(null)}
  }
  const image=new Image()
  image.onload=()=>done(image)
  image.onerror=()=>done(null)
  image.src=url
 })
}
export function readyPrint(){
 if(loading)return loading
 const logo=document.getElementById('emblem')?.getAttribute('href')||document.querySelector('img[alt="大余中学校徽"]')?.src
 const word=document.querySelector('em.schoolInk')
 const ink=word&&getComputedStyle(word).backgroundImage.match(/(?:data:image|https?:)[^"')]+/)?.[0]
 return loading=Promise.all([read(logo),read(ink)]).then(([a,b])=>{crest=a;signature=b})
}
// 只为已公开、验证过的取景参数生成直达码，不接受外部网址。
export function sceneryLink(shot){
 const q=decode(shot)
 return q?'https://'+address+'/dayu-campus/#'+q.site+'/camera/'+shot:''
}
function qr(g,x,y,max,scenery){
 if(!code||code.link!==scenery){
  const create=require('qrcode-generator')
  const matrix=create(0,'M');matrix.addData(scenery||'https://'+address+'/');matrix.make()
  code={link:scenery,matrix}
 }
 const n=code.matrix.getModuleCount(),d=Math.max(1,Math.floor(max/(n+8))),span=d*(n+8)
 x=Math.round(x-span);y=Math.round(y-span*.5)
 g.fillStyle=white;g.fillRect(x,y,span,span);g.fillStyle='#123b34'
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(code.matrix.isDark(r,c))g.fillRect(x+d*(4+c),y+d*(4+r),d,d)
 return span
}
export function footer(g,width,y,height,pad=0,withQR=false,scenery=''){
 g.save()
 g.fillStyle=white;g.fillRect(0,y,width,height)
 const m=Math.round(y+height*.5),x=Math.round(pad+height*.15)
 const s=Math.floor(Math.min(width*(withQR?.082:.072),height*.62))
 if(crest)g.drawImage(crest,x,m-s/2,s,s)
 const left=x+(crest?s*1.15:0),right=width-x-(withQR?qr(g,width-pad,m,height*.98,scenery)+height*.03:0)
 const w=Math.round(Math.min(s*4.18,width*.311))
 g.fillStyle='#08584c'
 if(signature)g.drawImage(signature,left,m-w*97/1124,w,w*97/562)
 else{
  g.textAlign='left';g.textBaseline='middle';g.font='bold '+Math.round(w*.14)+'px KaiTi,serif'
  g.fillText('江西省大余中学',left,m,w)
 }
 g.fillStyle='#264843';g.textAlign='right';g.textBaseline='middle'
 g.font='600 '+Math.min(Math.ceil(width*.023),Math.round(s*.43))+'px "Segoe UI",Arial,sans-serif'
 const space=Math.max(1,right-left-w-12)
 g.fillText(address,right,m+s*(scenery?-.19:.03),space)
 if(scenery){
  g.font=Math.round(s*.295)+'px "Microsoft YaHei",sans-serif'
  g.fillText('扫码回到取景处',right,m+s*.26,space)
 }
 g.restore()
}
const even=n=>Math.ceil(n*.5)*2
const margin=(w,h)=>even(Math.max(8,Math.min(w,h)*.026))
const footHeight=w=>even(w*.084)
// 老图库保留了整张相纸。用相同的取整规则找回画面边界，和信纸合排只留一套落款。
export function photoArea({width,height}){
 for(let pad=8;pad<=margin(width,height);pad+=2){
  const w=width-2*pad,h=height-pad-footHeight(w)
  if(w>0&&h>0&&pad===margin(w,h))return {pad,w,h}
 }
 return {pad:0,w:width,h:height}
}
export function photoPaper(w,h){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false})
 const pad=margin(w,h),height=footHeight(w)
 canvas.width=w+2*pad;canvas.height=h+pad+height
 g.fillStyle=white;g.fillRect(0,0,canvas.width,canvas.height)
 footer(g,canvas.width,h+pad,height,pad*.64)
 function paint(source,rect){
  if(!rect)rect={x:0,y:0,w:source.width,h:source.height}
  g.drawImage(source,rect.x,rect.y,rect.w,rect.h,pad,pad,w,h)
 }
 return {canvas,paint,repeat:()=>{g.fillStyle=white;g.fillRect(0,0,1,1)}}
}
export function printSize(width,height){
 const pad=even(Math.max(12,width*.021)),w=width+2*pad,footer=even(w*.108)
 return {pad,w,h:height+pad+footer,footer}
}
export function withFooter(input,publicShot){
 const output=document.createElement('canvas')
 const {w,h,footer:height,pad}=printSize(input.width,input.height)
 output.width=w;output.height=h
 const g=output.getContext('2d')
 g.fillStyle=white;g.fillRect(0,0,output.width,output.height)
 g.drawImage(input,pad,pad);footer(g,output.width,input.height+pad,height,pad*.72,true,sceneryLink(publicShot))
 return output
}
export function asBlob(canvas,type='image/png',quality=.94){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图像没能保存')),type,quality))
}
export function miniature(canvas){
 const reduced=document.createElement('canvas')
 const k=Math.min(1,380/Math.max(canvas.width,canvas.height))
 reduced.width=Math.round(canvas.width*k);reduced.height=Math.round(canvas.height*k)
 const g=reduced.getContext('2d')
 g.imageSmoothingQuality='high'
 g.drawImage(canvas,0,0,reduced.width,reduced.height)
 return asBlob(reduced,'image/jpeg',.86)
}
export {saveMedia as downloadBlob} from '../save-media.js'

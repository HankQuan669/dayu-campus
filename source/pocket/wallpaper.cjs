'use strict'
// 余中画笺的两张校门图生成手机壁纸。只在更换画笺原画时运行。
const fs=require('node:fs'),path=require('node:path')
const names=['O01','N124']
async function generate(){
 const {chromium}=require('playwright-core')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const page=await browser.newPage()
  for(const id of names){
   const source=fs.readFileSync(path.join(__dirname,'../../docs/postcards/art',id+'.jpg'))
   const uri=await page.evaluate(async image=>{
    const art=new Image()
    art.src='data:image/jpeg;base64,'+image
    await art.decode()
    const c=document.createElement('canvas')
    c.width=Math.min(1024,art.naturalWidth)
    c.height=Math.round(c.width*art.naturalHeight/art.naturalWidth)
    const g=c.getContext('2d')
    g.imageSmoothingQuality='high'
    g.drawImage(art,0,0,c.width,c.height)
    return c.toDataURL('image/webp',.78)
   },source.toString('base64'))
   if(!uri.startsWith('data:image/webp;'))throw Error(id+' 未能转成 WebP')
   const out=Buffer.from(uri.split(',')[1],'base64')
   fs.writeFileSync(path.join(__dirname,id+'.webp'),out)
   console.log(id,out.length)
  }
 }finally{await browser.close()}
}
if(require.main===module)generate().catch(e=>{console.error(e);process.exitCode=1})
module.exports=function(){
 return names.map((id,i)=>{
  const data=fs.readFileSync(path.join(__dirname,id+'.webp')).toString('base64')
  return '#pkScreen[data-site="'+(i?'new':'old')+'"] .pkArt,#pkScreen .pxGate[data-campus="'+(i?'new':'old')+'"]{background-image:url(data:image/webp;base64,'+data+')}'
 }).join('\n')
}

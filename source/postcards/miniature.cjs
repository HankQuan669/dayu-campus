'use strict'
// 替换一张信箱小图时，把同点号的原图摘要一并记录。所有输入检查通过后才改写目录。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {chromium}=require('playwright-core')
const edition=require('./edition.json')
async function update(id,file){
 if(!file||!edition.some(p=>p.id===id&&p.rack))throw Error('请指定信箱点号和对应的小图。可用点号为 '+edition.filter(p=>p.rack).map(p=>p.id).join('、'))
 const filename=path.join(__dirname,'miniatures.json'),full=fs.readFileSync(path.join(__dirname,'../../docs/postcards/art',id+'.jpg'))
 const thumb=fs.readFileSync(file)
 if(thumb.length>120*1024||thumb.toString('ascii',0,4)!=='RIFF'||thumb.toString('ascii',8,12)!=='WEBP')throw Error('小图需为不超过 120 KB 的 WebP。')
 if(full.readUInt16BE(0)!==0xffd8)throw Error('缺少对应的 JPEG 原图。')
 const src='data:image/webp;base64,'+thumb.toString('base64')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  const sizes=await p.evaluate(arr=>Promise.all(arr.map(async url=>{
   const i=new Image();i.src=url;await i.decode();return [i.naturalWidth,i.naturalHeight]
  })),[src,'data:image/jpeg;base64,'+full.toString('base64')])
  const [[w,h],[fw,fh]]=sizes
  if(w<500||w>850||Math.abs(w/h-fw/fh)>.012||Math.abs(fw/fh-130/81)>.04)throw Error('小图应与画稿等比例，宽 500 至 850 像素，画幅接近 130∶81。')
 }finally{await browser.close()}
 const revision=crypto.createHash('sha256').update(full).digest('hex')
 const book=JSON.parse(fs.readFileSync(filename,'utf8'))
 book[id]={revision,src}
 const result=Object.fromEntries(edition.filter(p=>p.rack).map(p=>[p.id,book[p.id]]).filter(([,item])=>item))
 const next=JSON.stringify(result,null,1)+'\n'
 if(next!==fs.readFileSync(filename,'utf8')){
  const temp=filename+'.'+process.pid+'.tmp'
  fs.writeFileSync(temp,next,{flag:'wx'})
  fs.renameSync(temp,filename)
 }
 console.log(id,revision,thumb.length,'bytes')
}
update(process.argv[2],process.argv[3]).catch(e=>{console.error(e.message);process.exitCode=1})

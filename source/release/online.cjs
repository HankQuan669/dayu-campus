'use strict'
// 网站用小文件装载离线版，校牌、照片和表单状态始终留在运行中的签收桌上。
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto')
const sha=data=>crypto.createHash('sha256').update(data).digest('hex')
function split(portable,dir,id){
 const folder=path.join(dir,'mobile')
 fs.mkdirSync(folder,{recursive:true})
 const slides={}
 fs.mkdirSync(path.join(folder,'album'),{recursive:true})
 for(const [key,value] of Object.entries(require('./previews.cjs').slides())){
  const name=key+'.webp'
  fs.writeFileSync(path.join(folder,'album',name),Buffer.from(value.split(',')[1],'base64'))
  slides[key]='./mobile/album/'+name
 }
 const bytes=Buffer.from(portable),parts=[]
 for(let start=0;start<bytes.length;){
  // 前两段较小，慢网选择轻量版时无需等一整份校园传完。
  const end=Math.min(bytes.length,start+(parts.length<2?64:256)*1024)
  const zip=zlib.gzipSync(bytes.subarray(start,end),{level:9})
  const name='standard-'+String(parts.length).padStart(2,'0')+'.bin'
  fs.writeFileSync(path.join(folder,name),zip)
  parts.push({name,at:start,length:end-start,bytes:zip.length,hash:sha(zip)})
  start=end
 }
 return {parts,id,size:bytes.length,slides}
}
function screen(html,logic,web){
 // 校徽和题字已有同源静态资源，首屏无需等几份重复的内嵌大图。
 for(const file of ['school.webp','school-name.png','favicon.png']){
  const data=fs.readFileSync(path.join(__dirname,'../art',file)).toString('base64')
  html=html.replaceAll('data:image/'+file.split('.')[1]+';base64,'+data,'./mobile/'+file)
 }
 const boot=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['online.js'],bundle:true,
  globalName:'DayuOnline',format:'iife',minify:true,legalComments:'none',charset:'utf8',write:false,
  define:{__STANDARD__:JSON.stringify({parts:web.parts,id:web.id,size:web.size})},target:'es2020'}).outputFiles[0].text
 const js=boot+'\nDayuOnline.start(function(portableTemplate){'+logic+'})'
 return html.replace('/*LAUNCH*/',()=>js.replace(/<\/script/gi,'<\\/script'))
}
module.exports={split,screen}

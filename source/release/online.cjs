'use strict'
// 网站用小文件装载离线版，校牌、照片和表单状态始终留在运行中的签收桌上。
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto')
const sha=data=>crypto.createHash('sha256').update(data).digest('hex')
const galleryStart='<script type="application/json" id="campus-pictures">'
const closing='</body></html>'
function previewOf(scene){
 const start=scene.indexOf(galleryStart)
 if(start<0)return null
 let end=scene.indexOf('</script>',start)
 const bulletin=scene.indexOf('<script type="application/json" id="bulletin-pictures">',end+9)
 if(end>=0&&bulletin>0&&!scene.subarray(end+9,bulletin).toString().trim())end=scene.indexOf('</script>',bulletin)
 if(end<0||scene.subarray(end+9).toString().replace(/\s/g,'')!==closing)throw Error('校园视点必须在正文末尾')
 return Buffer.concat([scene.subarray(0,start),Buffer.from(closing)])
}
function split(portable,dir,id,pack){
 const folder=path.join(dir,'mobile')
 fs.mkdirSync(folder,{recursive:true})
 const slides={}
 fs.mkdirSync(path.join(folder,'album'),{recursive:true})
 for(const [key,value] of Object.entries(require('./previews.cjs').slides(true))){
  const name=key+'.webp'
  fs.writeFileSync(path.join(folder,'album',name),Buffer.from(value.split(',')[1],'base64'))
  slides[key]='./mobile/album/'+name
 }
 const bytes=Buffer.from(portable),parts=[]
 // 对齐 Base64 的四字节边界，后续无重叠地补回原版。
 let preview=null
 if(pack?.manifest.preview){
  const prefix=pack.files.scene.indexOf(galleryStart)
  const marker='"scene":"',offset=bytes.indexOf(marker+pack.files.scene.subarray(0,21).toString('base64'))
  const from=offset+marker.length,end=from+Math.ceil(prefix/3)*4,tail=from+Math.ceil(pack.files.scene.length/3)*4
  if(offset<0||prefix<=0||bytes[tail]!==34)throw Error('无法定位视点相册')
  const album=pack.files.scene.subarray(prefix)
  preview={from,end,tail,prefix,closing,albumLength:album.length,albumHash:sha(album)}
 }
 for(let start=0;start<bytes.length;){
  // 前两段较小，慢网选择轻量版时无需等一整份校园传完。
  let end=Math.min(bytes.length,start+(parts.length<2?64:256)*1024)
  if(preview)for(const at of [preview.from,preview.end,preview.tail])if(start<at&&at<end)end=at
  // 离线文件为便于直接打开，HTML 里还有一层 Base64。网络只传原始场景字节。
  const scene=preview&&start>=preview.from&&start<preview.tail
  const data=scene?pack.files.scene.subarray((start-preview.from)/4*3,(end-preview.from)/4*3):bytes.subarray(start,end)
  if(scene&&data.toString('base64')!==bytes.toString('ascii',start,end))throw Error('场景边界不能还原')
  const zip=zlib.gzipSync(data,{level:9})
  const name='standard-'+String(parts.length).padStart(2,'0')+'.bin'
  fs.writeFileSync(path.join(folder,name),zip)
  parts.push({name,at:start,length:end-start,bytes:zip.length,hash:sha(zip)})
  start=end
 }
 return {parts,id,size:bytes.length,slides,preview}
}
function screen(html,logic,web){
 // 校徽和题字已有同源静态资源，首屏无需等几份重复的内嵌大图。
 for(const file of ['school.webp','school-name.png','favicon.png']){
  const data=fs.readFileSync(path.join(__dirname,'../art',file)).toString('base64')
  html=html.replaceAll('data:image/'+file.split('.')[1]+';base64,'+data,'./mobile/'+file)
 }
 const boot=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['online.js'],bundle:true,
  globalName:'DayuOnline',format:'iife',minify:true,legalComments:'none',charset:'utf8',write:false,
  define:{__STANDARD__:JSON.stringify({parts:web.parts,id:web.id,size:web.size,preview:web.preview})},target:'es2020'}).outputFiles[0].text
 const js=boot+'\nDayuOnline.start(function(portableTemplate,delivery){'+logic+'})'
 return html.replace('/*LAUNCH*/',()=>js.replace(/<\/script/gi,'<\\/script'))
}
module.exports={split,screen,previewOf}

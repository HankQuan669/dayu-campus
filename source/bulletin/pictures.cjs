// 公告图和拍摄视点分开存放。单文件内嵌，轻量版按需取同一批 WebP。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const archive=require('./archive.json')
const lessons=require('./lessons.json')
function image(key){
 assert(/^[\w-]+$/.test(key),'公告配图文件名有误')
 const data=fs.readFileSync(path.join(__dirname,'photos',key+'.webp'))
 assert.equal(data.toString('ascii',8,12),'WEBP',key)
 return 'data:image/webp;base64,'+data.toString('base64')
}
function embed(){
 const images={}
 for(const {photos} of [...Object.values(archive),...lessons]){
  for(const {key,w,h,caption} of photos){
   assert(key&&w>0&&h>0&&caption,key)
   images[key]??=image(key)
  }
 }
 return '<script type="application/json" id="bulletin-pictures">'+JSON.stringify(images)+'</script>'
}
module.exports={archive,lessons,image,embed}

// 从项目已有的漫游视点导出小尺寸 WebP，更新这些视点后再运行。不启动三维场景。
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path')
const ids=['eastfront','rosewalk','libraryfront','magnolia','reunion','atgate','newlesson','comingofage']
const letters=require('../postcards/edition.json').map(q=>q.id)
const folder=path.join(__dirname,'../art/album')
const gallery=Object.keys(require('../postcards/subjects.json').atlas)
function slides(online=false){
 return Object.fromEntries([...ids,...(online?gallery:letters)].map(id=>[id,'data:image/webp;base64,'+fs.readFileSync(path.join(folder,id+'.webp')).toString('base64')]))
}
async function generate(cardsOnly=false){
 const photos=JSON.parse(fs.readFileSync(path.join(__dirname,'../thumbs.js'),'utf8').split('export const thumbs=')[1])
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const tab=await browser.newPage()
  fs.mkdirSync(folder,{recursive:true})
  for(const id of [...(cardsOnly?[]:ids),...gallery]){
   const paper=gallery.includes(id)
   const source=paper?'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'../../docs/postcards/art',id+'.jpg')).toString('base64'):photos[id]
   const url=await tab.evaluate(async ([src,paper])=>{
    const photo=new Image()
    photo.src=src;await photo.decode()
    const frame=document.createElement('canvas'),c=frame.getContext('2d')
    frame.width=paper?368:224;frame.height=paper?229:126
    c.imageSmoothingQuality='high';c.drawImage(photo,0,0,frame.width,frame.height)
    return frame.toDataURL('image/webp',paper ? .64 : .52)
   },[source,paper])
   if(!url.startsWith('data:image/webp;'))throw Error('没有生成预览 '+id)
   const bytes=Buffer.from(url.split(',')[1],'base64')
   fs.writeFileSync(path.join(folder,id+'.webp'),bytes)
   console.log(id,bytes.length)
  }
 }finally{await browser.close()}
}
if(require.main===module)generate(process.argv.includes('--cards')).catch(e=>{console.error(e);process.exitCode=1})
module.exports={slides}

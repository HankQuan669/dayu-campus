// 从同一套校园模型烘焙小样。只需一次解码，不为每个选项建立三维场景。
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const build=require('esbuild').buildSync({
 stdin:{contents:"import {photoStudio} from './studio.js';import {choices} from './profile.js';window.views={photoStudio,choices}",resolveDir:__dirname},
 bundle:true,format:'iife',write:false
})
async function make(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:build.outputFiles[0].text})
  const data=await page.evaluate(()=>{
   const {photoStudio,choices}=window.views
   const size=80,cols=8,index={}
   const frames={
    hair:[.572,1.548],glasses:[.358,1.56],kit:[.6,1.195],bag:[.86,1.093],
    shape:[.438,1.568],brow:[.238,1.611],eyes:[.228,1.569],nose:[.135,1.54,-.144],mouth:[.128,1.498],
    action:[2.018,.951]
   }
   let n=0
   for(const group of Object.keys(frames)){index[group]=n;n+=choices[group].length}
   const rows=Math.ceil(n/cols),sheet=document.createElement('canvas')
   sheet.width=cols*size;sheet.height=rows*size
   const c=sheet.getContext('2d'),studio=photoStudio(document.createElement('canvas'),[300,300])
   if(studio.software)throw Error('生成小样需要 WebGL')
   c.imageSmoothingQuality='high'
   for(const [group,frame] of Object.entries(frames)){
    for(let i=0;i<choices[group].length;i++){
     const cell=index[group]+i
     const yaw=group==='hair'?([4,8].includes(i)?1.13:i===5?.75:i===1||i===7?.245:.54):
      group==='bag'?(i===2?.61:2.69):group==='nose'?-1.36:group==='action'?(i===6?1.08:.32):0
     const look={hair:1,style:group==='hair'&&i>2&&i!==9?1:0,kit:1,[group]:i}
     const el=studio.show(look,.79,group==='action'?i:0,group==='action',yaw,frame)
     c.drawImage(el,(cell%cols)*size,Math.floor(cell/cols)*size,size,size)
    }
   }
   studio.close()
   return {index,cols,rows,image:sheet.toDataURL('image/webp',.79)}
  })
  const file=path.join(__dirname,'samples.json')
  fs.writeFileSync(file,JSON.stringify(data)+'\n')
  console.log('人物小样',data.cols,data.rows,fs.statSync(file).size)
 }finally{await browser.close()}
}
make().catch(e=>{console.error(e);process.exitCode=1})

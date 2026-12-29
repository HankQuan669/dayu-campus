// 从两座校门共用的金字轮廓排印入口校名。窄屏下收紧字距、加重细笔，保留门头的简体“余”。
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const source=buildSync({entryPoints:[path.join(__dirname,'letters.js')],write:false,format:'iife',globalName:'gate'})
  await page.addScriptTag({content:source.outputFiles[0].text})
  const data=await page.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=1686;canvas.height=291
   const c=canvas.getContext('2d')
   c.fillStyle=c.strokeStyle='#104e43'
   c.lineWidth=4.4;c.lineJoin='round'
   const widths=[225,211,177,201,213,169,184]
   const groups=[0,3,5,6,8,10,12,14]
   for(let i=0;i<7;i++){
    const strokes=gate.outlines.slice(groups[i],groups[i+1])
    const xs=strokes.flat(2).map(p=>p[0])
    const a=Math.min(...xs),d=Math.max(...xs)-a
    const x0=122+i*240
    for(const rings of strokes){
     c.beginPath()
     for(const ring of rings){
      ring.forEach(([u,v],j)=>{
       const x=x0+((u-a)/d-.5)*widths[i],y=129-v*.244
       if(j)c.lineTo(x,y)
       else c.moveTo(x,y)
      })
      c.closePath()
     }
     c.fill('evenodd');c.stroke()
    }
   }
   return canvas.toDataURL('image/png').split(',')[1]
  })
  const png=Buffer.from(data,'base64')
  fs.writeFileSync(path.join(__dirname,'school-name.png'),png)
  console.log('江西省大余中学',png.length)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

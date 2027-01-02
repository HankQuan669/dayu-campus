const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(process.argv[3]||'./models')
fs.mkdirSync(root,{recursive:true})
const html=path.resolve(root,'model-task.html')
const code=esbuild.buildSync({entryPoints:['glb.js'],write:false,bundle:true,format:'iife',minify:true,charset:'utf8'}).outputFiles[0].text
fs.writeFileSync(html,require('./art/brand.cjs')('<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; connect-src blob:; font-src data:; base-uri \'none\'; form-action \'none\'"><style>body{margin:0;overflow:hidden}</style><svg width="0" height="0"><image id="emblem" href="__SCHOOL_EMBLEM__"/></svg><input type="file"><script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>'))
;(async()=>{
 let browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  for(let id of (['new','old'].includes(process.argv[2])?[process.argv[2]]:['new','old'])){
   let page=await browser.newPage({viewport:{width:1350,height:880},acceptDownloads:true})
   let file=path.join(root,id==='old'?'大余中学·老校区.glb':'大余中学·新校区.glb')
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>console.error('error',e.stack))
   page.on('console',m=>{if(m.type()!=='log')console.log(m.type(),m.text().slice(0,210))})
   await page.goto(pathToFileURL(html).href)
   if(process.argv[2]!=='read'){
    let [dl,result]=await Promise.all([page.waitForEvent('download'),page.evaluate(id=>window.pack(id),id)])
    console.log(JSON.stringify(result))
    await dl.saveAs(file)
    await page.goto('about:blank')
    await page.goto(pathToFileURL(html).href)
   }
   await page.locator('input').setInputFiles(file)
   console.log(id,'Imported',await page.evaluate(id=>window.imported(id),id))
   await page.screenshot({path:path.join(root,id+'.jpg'),quality:93})
   await page.close()
  }
 }finally{
  await browser.close()
  fs.rmSync(html,{force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})

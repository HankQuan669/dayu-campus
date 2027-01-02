'use strict'
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core'),{buildSync}=require('esbuild'),validator=require('gltf-validator')
const root=path.resolve(__dirname,'../../../outputs/洲洲')
const out=name=>path.join(root,'洲洲·'+name)
const file=name=>path.join(__dirname,name)
const bundle=(name,extra={})=>buildSync({entryPoints:[file(name)],bundle:true,minify:true,format:'iife',write:false,
 legalComments:'inline',target:'es2020',...extra}).outputFiles[0].text
async function model(page){
 await page.addScriptTag({content:bundle('export.js',{globalName:'npc'})})
 const {src,stats}=await page.evaluate(()=>npc.buildModel())
 const bytes=Buffer.from(src,'base64')
 const report=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:12})
 console.log('三角面数',report.info.totalTriangleCount,'动画数',report.info.animationCount,'验证错误',report.issues.numErrors,'警告',report.issues.numWarnings)
 for(const item of report.issues.messages)console.log(item.code,item.message,item.pointer)
 if(report.issues.numErrors||report.issues.numWarnings)throw Error('GLB 检查失败')
 console.log('动作回读',JSON.stringify(stats))
 fs.writeFileSync(out('老款短袖.glb'),bytes)
 fs.copyFileSync(file('lines.json'),out('台词.json'))
}
async function main(){
 fs.mkdirSync(root,{recursive:true})
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({offline:true})
  page.on('console',m=>{if(m.type()==='error'||/THREE|GLTF/.test(m.text()))console.log(m.text().slice(0,240))})
  page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
  if(!process.argv.includes('--view'))await model(page)
  if(!process.argv.includes('--model'))await preview(page)
  console.log(root)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

async function preview(page){
 await page.addScriptTag({content:bundle('stills.js',{globalName:'photos'})})
 const {sheet,poster}=await page.evaluate(()=>photos.stills())
 fs.writeFileSync(out('模型图.jpg'),Buffer.from(sheet.split(',')[1],'base64'))
 const script=bundle('preview.js').replace('__POSTER__',poster).replace(/<\/script/gi,'<\\/script')
 const doc=require('../../art/brand.cjs')(fs.readFileSync(file('preview.html'),'utf8'))
  .replace('<!--script-->',()=>'<script>'+script+'</script>')
 fs.writeFileSync(out('人物预览.html'),doc)
 await page.goto(pathToFileURL(out('人物预览.html')).href)
 await page.waitForFunction(()=>document.querySelector('#saying .read')&&document.getElementById('turn').width>300,null,{timeout:12000})
}

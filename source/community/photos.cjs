'use strict'
// 用与浏览器相同的镜头给已发布的机位做静态相纸。既有相纸不随校园外观改版重拍。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {readBoard}=require('./mail.cjs')
const src=path.resolve(__dirname,'..'),docs=path.join(src,'../docs'),dir=path.join(docs,'print')
const frame=path.join(dir,'scenery.html')
function build(){
 const result=require('esbuild').buildSync({absWorkingDir:src,entryPoints:['community/develop.js'],bundle:true,
  minify:true,charset:'utf8',legalComments:'none',target:'es2020',loader:{'.svg':'text'},write:false})
 const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 const digest=crypto.createHash('sha256').update(js).digest('base64')
 const csp="default-src 'none'; script-src 'sha256-"+digest+"'; img-src data: blob:; base-uri 'none'; form-action 'none'"
 fs.mkdirSync(dir,{recursive:true})
 const notice=['node_modules/three/LICENSE','../licenses/sky.txt'].map(n=>fs.readFileSync(path.join(src,n),'utf8')).join('\n')
 fs.writeFileSync(frame,'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>余中 · 随信相纸</title><!--\n'+notice.replace(/-->/g,'-- >')+'\n--><body><script>'+js+'</script></body></html>')
 console.log('冲印页',Math.ceil(fs.statSync(frame).size/1024),'KiB')
}
function shots(){
 return [...new Set(readBoard(JSON.parse(fs.readFileSync(path.join(docs,'community-camera.json'),'utf8'))).map(r=>{
  if(!r.shot)throw Error('缺少机位')
  return r.shot
 }))]
}
function extra(approved){
 return fs.readdirSync(dir).filter(n=>/^c1(?:\.-?[a-z0-9]{1,6}){20}\.webp$/.test(n)&&!approved.includes(n.slice(0,-5)))
}
async function print(approved){
 const todo=approved.filter(k=>!fs.existsSync(path.join(dir,k+'.webp')))
 if(!todo.length)return
 const browser=await require('playwright-core').chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  for(const code of todo){
   const p=await browser.newPage({viewport:{width:520,height:360}})
   p.on('pageerror',e=>console.error(e.message))
   p.on('console',e=>{if(e.type()==='error'||e.text().startsWith('相纸'))console.error(e.text().slice(0,180))})
   await p.route('**/*',r=>/^(file|data|blob):/.test(r.request().url())?r.continue():r.abort())
   await p.goto(pathToFileURL(frame).href)
   const data=await p.evaluate(shot=>new Promise((ok,fail)=>{
    const {port1,port2}=new MessageChannel()
    const timer=setTimeout(()=>fail(Error('冲印超时')),45000)
    port1.onmessage=e=>{
     clearTimeout(timer)
     if(e.data?.type!=='image/webp')return fail(Error('未能冲印相纸'))
     const reader=new FileReader()
     reader.onload=()=>ok(reader.result.split(',')[1])
     reader.onerror=fail
     reader.readAsDataURL(e.data)
    }
    postMessage(shot,'*',[port2])
   }),code)
   const buf=Buffer.from(data,'base64')
   if(buf.length<300||buf.length>2500000)throw Error('相纸大小异常')
   fs.writeFileSync(path.join(dir,code+'.webp'),buf,{flag:'wx'})
   console.log('已冲印',buf.length,'字节')
   await p.close()
  }
 }finally{await browser.close()}
}
async function run(){
 if(!process.argv.includes('--new'))build()
 if(process.argv.includes('--build'))return
 const approved=shots()
 await print(approved)
 const old=extra(approved)
 if(old.length)throw Error('公开目录中还有已撤下的相纸，请一并撤下 '+old.join(', '))
 console.log('随信相纸共',approved.length,'张')
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={build,shots,print,extra}

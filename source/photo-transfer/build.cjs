const fs=require('node:fs'),path=require('node:path')
const build=(direct=false)=>{
 const js=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:[direct?'get.js':'read.js'],bundle:true,minify:true,charset:'utf8',format:'iife',target:'es2020',write:false}).outputFiles[0].text
 const hash=require('node:crypto').createHash('sha256').update(js).digest('base64')
 const icon='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'../art/favicon.png')).toString('base64')
 let html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace(/\r\n/g,'\n')
 // 本机照片码页继续禁止网络连接。只有临时链接的接收页允许连接信令服务。
 if(direct)html=html.replace("connect-src 'none'","connect-src wss://0.peerjs.com")
  .replaceAll('本机取图','下载原图').replace('<section id="enter">','<section id="enter" hidden>')
  .replace('<section id="ready"',`<section id="waiting">
   <p id="progress" role="status">正在连接原来的拍照窗口…</p>
   <p class="muted">请保留原来的窗口。收到图片后会请求下载，也可以长按原图保存。</p>
   <button id="retry" hidden class="primary">重新连接</button>
   <a href="../">用照片码取图</a>
  </section>
  <section id="ready"`)
  .replace(/<footer>.*<\/footer>/,'<footer><p>原图通过两个浏览器直连传送。临时链接限用一次，3 分钟有效，请勿转发。</p></footer>')
 return html.replace('/*APP*/',()=>js)
  .replace('__HASH__',hash).replaceAll('__ICON__',icon)
}
function write(dir){
 fs.mkdirSync(path.join(dir,'save/get'),{recursive:true})
 fs.writeFileSync(path.join(dir,'save/index.html'),build())
 fs.writeFileSync(path.join(dir,'save/get/index.html'),build(true))
}
if(require.main===module)write(path.resolve(__dirname,'../../docs'))
module.exports={build,write}

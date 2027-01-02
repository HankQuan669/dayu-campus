// 自动更新版在首屏就能拆信、翻面和重新签收，场景接手时沿用已读的那一面。
const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
function preface(){
 const code=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['mailArt.js'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text
 const mod={}
 new Function('module',code)(mod)
 const art=mod.exports.mailArt()
 const front=art.replace(/<section id="arrival" hidden/,'<section id="arrival"')
 if(!front.includes('signMail')||!front.includes('returnMail')||!front.includes('noticePaper'))throw Error('签收桌模板与首屏不一致')
 const vars=read('../style.css').split('\n').filter(line=>/^(:root|\*|svg|i|button|\[hidden\]|h1,h2,h3,p)\{/.test(line)).join('\n').replace(':root{',':host{')
 const css=vars+'\n:host{font:14px var(--ui)}#issue b{font-weight:600}#issue{outline:0}\n'+read('mail.css')+read('leaf.css')+read('album.css')
 const badge='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="badge" viewBox="0 0 280 280"><image width="280" height="280" href="__SCHOOL_EMBLEM__"/></symbol></defs></svg>'
 const init=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['prelude.js'],bundle:true,minify:true,legalComments:'none',charset:'utf8',write:false,format:'iife',target:['es2020']}).outputFiles[0].text
 return `<div id="firstDesk" hidden style="position:fixed;inset:0;z-index:2147483646;background:#e2dac6">
 <template><style>${css}</style>${badge}<div id="issue" tabindex="-1" class="mailOpen"><div id="idDesk" hidden></div>${front}</div></template></div>
 <script>${init.replace(/<\/script/gi,'<\\/script')}</script>`
}
module.exports=(html,shell=false)=>{
 if(shell)return html.replace('<!--FIRST_DESK-->',()=>preface())
 const code=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['entry.js'],bundle:true,minify:true,legalComments:'none',charset:'utf8',write:false,format:'iife',target:['es2020']}).outputFiles[0].text
 if(code.length>200000||!html.includes('<main id="scene"'))throw Error('请检查签收入口的依赖和位置')
 return html.replace('<main id="scene"',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>\n<main id="scene"')
}

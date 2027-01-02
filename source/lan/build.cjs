'use strict'
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process')
const {zipSync,strToU8}=require('fflate')
const src=path.resolve(__dirname,'..'),file=path.resolve(src,'../outputs/大余中学·双校区漫游3.0.html')
const out=path.resolve(src,'../outputs/distribution')
const go=(args,env={})=>execFileSync('go',args,{cwd:__dirname,env:{...process.env,CGO_ENABLED:'0',...env},encoding:'utf8',windowsHide:true}).trim()
const build=(run=true)=>{
 const html=fs.readFileSync(file,'utf8')
 if(!html.includes('dayu-lan')||!html.includes('meetInvite'))throw Error('请先运行 npm run build')
 // 这里与服务端的响应头取交集。每次只允许同源房间的具体主机和端口。
 const local=html.replace('<head>','<head><meta name="dayu-lan" content="wifi">')
  .replace(/connect-src [^;]+;/,"connect-src ws:;")
  .replace(/font-src data: [^;]+;/,'font-src data:;')
  .replace(/https:\/\/dayucampus\.github\.io\/dayu-campus\/fonts\/(dayu-fang-[\da-f]+\.woff2)/g,
   (_,font)=>'data:font/woff2;base64,'+fs.readFileSync(path.resolve(src,'../docs/fonts',font)).toString('base64'))
 fs.writeFileSync(path.join(__dirname,'campus.html.gz'),zlib.gzipSync(Buffer.from(local),{level:9}))
 if(!run)return
 fs.mkdirSync(out,{recursive:true})
 go(['test','-mod=readonly','./...'])
 const name='DayuLAN.exe',target=path.join(out,name)
 go(['build','-mod=readonly','-buildvcs=false','-trimpath','-ldflags=-s -w','-o',target,'.'],{GOOS:'windows',GOARCH:'amd64'})
 const socket=go(['list','-mod=readonly','-m','-f','{{.Dir}}','github.com/coder/websocket'])
 const third='Go\n'+fs.readFileSync(path.join(go(['env','GOROOT']),'LICENSE'),'utf8')+
  '\n\ngithub.com/coder/websocket\n'+fs.readFileSync(path.join(socket,'LICENSE.txt'),'utf8')
 const bytes=fs.readFileSync(target)
 const files={
  [name]:bytes,
  ...require('../meet/help.cjs').guide(out),
  '读我 · 局域网同游.txt':strToU8('\ufeff'+fs.readFileSync(path.join(__dirname,'README.txt'),'utf8').replace(/\r?\n/g,'\r\n')),
  'LICENSES.txt':strToU8(third+'\n'+fs.readFileSync(path.resolve(src,'../licenses/zhuque.txt'),'utf8')+'\n\n'+require('../meet/licenses.cjs').notices())
 }
 fs.writeFileSync(path.join(out,'dayu-lan-windows.zip'),zipSync(files,{level:7,mtime:new Date(2026,11,30)}))
 console.log('DayuLAN · Windows x64',bytes.length,'bytes')
}
if(require.main===module)build(!process.argv.includes('--prepare'))
module.exports={build}

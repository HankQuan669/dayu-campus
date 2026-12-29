'use strict'
// 只有原项目迁往组织时才启用。旧客户端用固定的签名频道校验新版本。
const legacy='https://jelsonwang.github.io/dayu-campus/'
function destination(c){
  const target=c.siteOwner
  if (!target || target.toLowerCase()===c.owner.toLowerCase()) return null
  if(c.owner!=='JelsonWang'||c.repo!=='dayu-campus'||!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(target))
    throw Error('请核对原项目和组织名称')
  return 'https://'+target.toLowerCase()+'.github.io/dayu-campus/'
}
function redirect(c,file) {
  const site=destination(c)
  if (!site || !/^[a-z0-9-]+\.html$/.test(file)) throw Error('跳转目的地或页面名称无效')
  const next=site+file
  // 仅在旧域名直接打开时跳转。保留锚点与参数，绝不从用户输入中读取目标主机。
  return '<script data-dayu-move>if(window.top===window&&location.origin==="https://jelsonwang.github.io"&&'+
    '(location.pathname==="/dayu-campus/'+file+'"'+(file==='index.html'?'||location.pathname==="/dayu-campus/"||location.pathname==="/dayu-campus"':'')+')){'+
    'const to=new URL("'+next+'");'+(file==='index.html'?'if(!location.pathname.endsWith("/index.html"))to.pathname="/dayu-campus/";':'')+
    'to.search=location.search;to.hash=location.hash;location.replace(to.href)}</script>'
}
// 新旧印刷二维码和早期分享的 ?play 都先进标准入口。只有显式选择轻量版才加载分段场景。
function standardRoute(c,file){
 const site=destination(c)
 if(!site||file!=='scene.html')return ''
 return '<script data-dayu-standard>(()=>{if(top!==window||!location.href.startsWith("'+site+'")||!navigator.onLine)return;'+
  'const q=new URLSearchParams(location.search);if(q.get("full")==="1"||!q.has("play"))return;'+
  'const next=new URL("./",location.href);next.search=location.search;next.searchParams.set("full","1");next.hash=location.hash;location.replace(next)})()</script>'
}
function withRedirect(c,file,data){
  if(!destination(c))return data
  const start=data.subarray(0,1024).toString()
  const charset=/<meta charset="utf-8"\s*\/?>/i.exec(start)
  if(!charset)throw Error('不能定位网页头 '+file)
  if(start.includes('data-dayu-move'))throw Error('请从原始构建生成网页，不能重复加入跳转')
  const pos=Buffer.byteLength(start.slice(0,charset.index+charset[0].length))
  const tag='\n<meta name="referrer" content="no-referrer">'+redirect(c,file)+standardRoute(c,file)
  return Buffer.concat([data.subarray(0,pos),Buffer.from(tag),data.subarray(pos)])
}
module.exports={legacy,destination,redirect,withRedirect,standardRoute}

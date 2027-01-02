'use strict'
const fs=require('node:fs'),path=require('node:path')
const included=['jsqr','peerjs','peerjs-js-binarypack','webrtc-adapter','sdp','eventemitter3','@msgpack/msgpack']
function notices(){
 const read=(name,file)=>fs.readFileSync(path.join(__dirname,'../node_modules',name,file),'utf8')
 const parts=included.map(name=>{
  const {version}=JSON.parse(read(name,'package.json'))
  return name+' '+version+'\n'+read(name,name==='webrtc-adapter'?'LICENSE.md':'LICENSE')
 })
 parts.push('qrcode-generator 1.4.4\nCopyright (c) 2009 Kazuhiko Arase\n'+
  'The word "QR Code" is registered trademark of DENSO WAVE INCORPORATED.\n\n'+
  read('three','LICENSE').split('Permission is hereby granted').map((s,i)=>i?'Permission is hereby granted'+s:'').join(''))
 const value=parts.join('\n\n')
 if(value.includes('-->'))throw Error('许可文本中有 HTML 注释结束符')
 return value
}
module.exports={notices}

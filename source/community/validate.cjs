'use strict'
const {readBoard}=require('./mail.cjs')
// 和网页共用地点字典，审核时不从外部获取代码或执行来稿。
const bundle=require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['catalog.js'],write:false,platform:'node',format:'cjs',bundle:true})
const api={}
new Function('module',bundle.outputFiles[0].text)(api)
function validatePlace(row){
 if(row.type==='note'&&!Object.hasOwn(row,'site')&&!Object.hasOwn(row,'room')&&!Object.hasOwn(row,'spot'))return row
 const {room,spot}=api.exports.locate(row)
 if(room!==row.room||spot!==row.spot)throw Error('房间或地点不一致')
 return row
}
const checkBoard=board=>readBoard(board).map(validatePlace)
// 早期客户端严格校验字段。另存带灰框的信，让这些客户端仍能完整读取普通留言。
function archives(){
 const read=name=>checkBoard(JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../../docs/',name),'utf8')))
 const plain=read('community.json'),folded=read('community-folded.json')
 const camera=read('community-camera.json')
 const rows=[...camera,...folded,...plain]
 if(plain.some(r=>r.folds||r.shot)||folded.some(r=>!r.folds||r.shot)||camera.some(r=>!r.shot)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('请检查留言分册及重复编号')
 return {plain,folded,camera,rows}
}
module.exports={...api.exports,validatePlace,checkBoard,archives}

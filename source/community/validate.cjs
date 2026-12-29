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
module.exports={...api.exports,validatePlace,checkBoard}

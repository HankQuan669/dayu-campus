'use strict'
// Chrome 在相同的排版里写入当前制表时间。只有这两个时间字段发生变化时，沿用上次的 PDF。
const fs=require('node:fs')
module.exports=function reusePaper(file,pdf){
 if(!fs.existsSync(file)||fs.statSync(file).size!==pdf.length)return pdf
 const before=fs.readFileSync(file)
 const header=b=>b.subarray(0,1024).toString('latin1').replace(/(\/(?:CreationDate|ModDate) \(D:)\d{14}/g,'$1')
 return header(before)===header(pdf)&&before.subarray(1024).equals(pdf.subarray(1024))?before:pdf
}

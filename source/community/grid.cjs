'use strict'
// 三栏各 25 行，每行 15 格。题目、空格、手动换行占版面，只有正文的非空白字形计入字数。
const columns=3,perLine=15,baseRows=25,warning=1000
const noteLimit=columns*baseRows*perLine
const segments=globalThis.Intl?.Segmenter&&new Intl.Segmenter('zh',{granularity:'grapheme'})
function letters(text){
 return segments?Array.from(segments.segment(text),s=>s.segment):Array.from(text)
}
function measure(text,title=''){
 const head=Math.ceil(letters(title.trim()).length/perLine)
 let used=head*perLine,row=0,words=0,red=-1,index=0
 for(const ch of letters(text)){
  if(ch==='\n'){
   used+=Math.max(1,Math.ceil(row/perLine))*perLine
   row=0
  }else{
   row++
   if(/\S/u.test(ch)&&++words===warning+1)red=index
  }
  index+=ch.length
 }
 const left=noteLimit-used-row
 // 最后一行已经写满，回车即便不带空格也需要下一行。
 return {head,words,red,left,fits:left>=0&&(left>0||row>0)}
}
// 写入和导出共用占格规则。换行保留空段，题目均衡分行，组合字符只占一格。
function answerLayout(body,title=''){
 const {fits,head}=measure(body,title)
 if(!fits)throw Error('文字超出答题卡，请先调整。')
 const lines=[],heading=letters(title.trim())
 let count=0
 for(let i=0;i<head;i++){
  const n=Math.ceil(heading.length/(head-i))
  lines.push(heading.splice(0,n).map(text=>({text})))
 }
 for(const paragraph of body.split('\n')){
  const glyphs=letters(paragraph)
  for(let i=0;i<Math.max(1,glyphs.length);i+=perLine){
   lines.push(glyphs.slice(i,i+perLine).map(text=>({text,red:/\S/u.test(text)&&++count>warning})))
  }
 }
 const panels=Math.ceil(lines.length/baseRows)
 return {head,lines,panels,rows:panels===1?lines.length:baseRows}
}
module.exports={answerLayout,columns,perLine,baseRows,warning,noteLimit,measure,letters}

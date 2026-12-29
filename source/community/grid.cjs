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
module.exports={columns,perLine,baseRows,warning,noteLimit,measure,letters}

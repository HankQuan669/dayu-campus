'use strict'
// 表单和收件箱只共享这些字段。校牌、照片、同学录和浏览器存档均不参加提交。
const {decode}=require('../camera/negative.cjs')
const photoTitle='在余中，按下快门。'
const kinds={note:'校友留言',place:'共建提议'}
const {noteLimit,measure,letters}=require('./grid.cjs')
const {validDay}=require('./day.cjs')
const placeLimit=400,titleLimit=32
const accepts=(v,k)=>v!=null&&Object.prototype.hasOwnProperty.call(v,k)
function cleanText(value,max,required=false){
 if(typeof value!=='string')throw Error('文字格式不正确')
 const text=value.trim().replace(/\r\n?/g,'\n')
 if(required&&!text)throw Error('请先写几句话。')
 if(text.length>max)throw Error('文字超过 '+max+' 字，请精简一下。')
 if(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ufeff]/.test(text))throw Error('文字里有不可见控制符，请重新输入。')
 return text
}
function checkPublic(text){
 text=text.normalize('NFKC').replace(/[\u200b-\u200f\u2060]/g,'')
 const codes=text.replace(/[零〇一幺二两三四五六七八九]/g,x=>String('零一二三四五六七八九'.indexOf(x==='〇'?'零':x==='幺'?'一':x==='两'?'二':x)))
 if(/1[3-9](?:[ .。·-]*\d){9}|(?:^|\n)\s*[1-9]\d{5,10}\s*(?=\n|$)|(?:电话|手机|微信|qq|学号|身份证|住址)[号为是:：\s]*(?:[ .。·-]*\d){5,}/i.test(codes))throw Error('请删掉联系方式、个人号码后再提交。')
 if(/(?:\b1[3-9](?:[\s-]?\d){9}\b|\d{15,18}[xX]?|\S+@\S+[.。]\S+|(?:电话|手机|微信|qq|学号|身份证|住址)\s*[号为是:：\s]*[a-zA-Z0-9_+.-]{5,}|(?:gh[pousr]_|github_pat_|sk-)[a-z0-9_]{12,})/i.test(text))throw Error('请删掉联系方式、个人号码或密钥后再提交。')
}
function readContent(v){
 // 新寄语只属于全校。旧密封件保留校区字段以便继续审核，但不按校区分组。
 const shared=v?.type==='note'&&!accepts(v,'site')&&!accepts(v,'room')&&!accepts(v,'spot')
 if(v?.schema!=='dayu.mail.1'||typeof v.type!=='string'||!accepts(kinds,v.type)||(!shared&&!['old','new'].includes(v.site))||v.allow!==true)throw Error('请确认同意这段内容经审核后公开。')
 const note=v.type==='note'
 const m={schema:v.schema,type:v.type,...(shared?{}:{site:v.site,spot:cleanText(v.spot,64),room:cleanText(v.room,12)}),alias:cleanText(v.alias,16),year:cleanText(v.year,32),body:cleanText(v.body,note?noteLimit*8:placeLimit,true),evidence:note?'':cleanText(v.evidence,150),guess:v.guess===true,allow:true}
 if(note&&v.title!==undefined){
  const title=cleanText(v.title,titleLimit)
  if(/[\n<>]/.test(title))throw Error('请用一行文字填写题目。')
  if(title)m.title=title
 }
 if(v.shot!==undefined){
  if(!note||!shared||!decode(v.shot))throw Error('只能附上校园相机保存的风景照。')
  m.shot=v.shot
 }
 if(note){
  if(v.writtenOn!==undefined&&v.writtenOn!==''){
   if(!validDay(v.writtenOn))throw Error('请检查信末的年月日。')
   m.writtenOn=v.writtenOn
  }
  // 首段原有的缩进和稿面上的位置保持一致。兼容旧信件里的任意换行。
  m.body=v.body.replace(/\r\n?/g,'\n').trimEnd()
  if(!measure(m.body,m.title).fits&&!(v.site&&m.body.length<=400))throw Error('这封信超出答题卡了。请缩短题目、删减文字或合并段落。')
 }
 // 联系方式只在密封信里。公开清单由 publicEntry 逐字段选取。
 if(note&&v.contact!==undefined){
  const contact=cleanText(v.contact,64)
  if(/[\n<>]/.test(contact))throw Error('联系方式请写在一行内。')
  if(contact)m.contact=contact
 }
 if((m.spot&&!/^[\w-]{1,64}$/.test(m.spot))||(m.room&&!/^[A-Z]{1,2}(?:\d{3}[a-z]?|\+)$/.test(m.room)))throw Error('请重新选择地点或检查房间编号。')
 if(!note&&!m.spot&&!m.room)throw Error('请先选一个地点或填写房间编号。')
 if(/[\n<>\/\\@]/.test(m.alias+m.year))throw Error('请用简短的昵称和年份。')
 checkPublic([m.alias,m.year,m.title,m.body,m.evidence].join('\n'))
 if(note&&/(?:https?:\/\/|www\.)/i.test([m.title,m.body].join('\n').normalize('NFKC')))throw Error('留言里请勿放链接。影像出处可以写进共建提议。')
 return m
}
function publicEntry(m,id,date){
 const {type,site,spot,room,alias,year,title,body,guess,writtenOn,shot}=readContent(m)
 if(typeof id!=='string'||typeof date!=='string'||!/^[0-9a-f]{32}$/.test(id)||!/^20\d\d-\d\d-\d\d$/.test(date))throw Error('收件编号或日期格式错误')
 return {id,date,type,...(site?{site,spot,room}:{}),alias,year,...(title?{title}:{}),...(writtenOn?{writtenOn}:{}),...(shot?{shot}:{}),body,guess}
}
// 灰框是读信时的显示选项。只标注已可公开的原文，按 DOM 的 UTF-16 位置记录左闭右开区间。
const boardAccept='application/vnd.dayu.board-camera+json'
function validatedFolds(row,folds){
 const invalid=()=>{throw Error('请在题目或正文中选取完整、互不重叠的文字。')}
 if(row.type!=='note'||!folds||typeof folds!=='object'||Array.isArray(folds)||!Object.keys(folds).length)invalid()
 for(const [field,ranges] of Object.entries(folds)){
  if(!['body','title'].includes(field)||!row[field]||!Array.isArray(ranges)||!ranges.length||ranges.length>32)invalid()
  const text=row[field],edges=new Set([0])
  let offset=0,last=0
  for(const unit of letters(text))edges.add(offset+=unit.length)
  for(const range of ranges){
   if(!Array.isArray(range)||range.length!==2)invalid()
   const [a,b]=range
   if(!edges.has(a)||!edges.has(b)||a<last||a>=b||!text.slice(a,b).trim())invalid()
   last=b
  }
 }
 return folds
}
function readBoard(value){
 if(value?.schema!=='dayu.board.1'||Object.keys(value).some(k=>k!=='schema'&&k!=='entries')||!Array.isArray(value.entries)||value.entries.length>5000)throw Error('留言册格式不正确')
 const ids=new Set()
 return value.entries.map(r=>{
  if(!r||typeof r.guess!=='boolean')throw Error('留言字段有误')
  const row=publicEntry({...r,schema:'dayu.mail.1',allow:true,evidence:''},r.id,r.date)
  if(accepts(r,'folds'))row.folds=validatedFolds(row,r.folds)
  if(ids.has(row.id)||Object.keys(r).some(k=>!accepts(row,k)||r[k]!==row[k]))throw Error('重复的留言或多余字段')
  ids.add(row.id)
  return row
 })
}
const pattern=/^[A-Za-z0-9_-]{5,400}\.[A-Za-z0-9_-]{128,800}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{10,6000}\.[A-Za-z0-9_-]{22}$/
function checkSeal(token){
 if(typeof token!=='string'||token.length>7500||!pattern.test(token))throw Error('无法辨认密封文件。请使用本站导出的 JSON。')
 return token
}
function readFile(value){
 if(value?.schema!=='dayu.sealed.1')throw Error('请选择密封留言文件。')
 return checkSeal(value.envelope)
}
function issueText(token){
 return '校园共建 · 密封投递。请保留下方密文，勿在议题或评论里另贴原文。\n\n'+
  '~~~dayu-mail\n'+checkSeal(token)+'\n~~~'
}
function issueURL(token,kind){
 const url=new URL('https://github.com/DayuCampus/dayu-campus/issues/new')
 url.searchParams.set('title',accepts(kinds,kind)?'【'+kinds[kind]+'】密封投递':'【校园共建】密封代投')
 url.searchParams.set('body',issueText(token))
 return url.href
}
function parseIssue(text){
 const matches=typeof text==='string'&&text.length<12000&&text.trim().replace(/\r\n/g,'\n').match(/(?:^|\n)~~~dayu-mail\n([A-Za-z0-9_.-]+)\n~~~$/)
 if(!matches)throw Error('无有效密封投递')
 return checkSeal(matches[1])
}
module.exports={boardAccept,photoTitle,validatedFolds,readContent,readBoard,publicEntry,issueText,issueURL,parseIssue,readFile,checkSeal,kinds,noteLimit,placeLimit,titleLimit}

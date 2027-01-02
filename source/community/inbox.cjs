'use strict'
// 只读收件清单。转寄邮件需先从邮箱核对并提取密封件，程序不读邮箱凭据。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {readFile,photoTitle,parseIssue}=require('./mail.cjs')
const {receiptFor}=require('./reader.cjs')
const {flat}=require('./guard.cjs')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
const sameNote=m=>m.type==='note'?(m.shot&&m.body===photoTitle?'camera:'+m.shot:flat(m.body)):''
const statuses=['待审','已收录','已撤回','已搁置','重复','同文待核','无法读取']
const query={auto:'已收录',manual:'已收录',withdrawn:'已撤回',blocked:'已搁置'}

function localFile(name){
 const stat=fs.lstatSync(name)
 if(!stat.isFile()||stat.size>16000)throw Error('请使用不超过 16 KB 的密封 JSON 文件')
 return readFile(JSON.parse(fs.readFileSync(name,'utf8')))
}
function exclusions(dir){
 const file=path.join(dir,'withdrawn.json')
 if(!fs.existsSync(file))return []
 const stat=fs.lstatSync(file)
 if(!stat.isFile()||stat.size>1024*1024)throw Error('撤回清单格式异常')
 const rows=JSON.parse(fs.readFileSync(file,'utf8'))
 if(!Array.isArray(rows)||rows.some(r=>r?.decision!=='withdrawn'||!/^[0-9a-f]{32}$/.test(r.id)||
  !/^[0-9a-f]{20}$/.test(r.version)||!/^[0-9a-f]{64}$/.test(r.bodySHA256)))throw Error('撤回清单格式异常')
 return rows
}
function matches(list,r){
 return list.some(t=>t.id===r.id||t.version===r.version||t.bodySHA256===digest(r.content.body))
}
async function auditInbox({archive,open,primary,issues,dir,log=console.log}){
 const done=new Set(archive.map(r=>r.id)),seen=new Set(),known=new Set(archive.map(sameNote).filter(Boolean))
 const problems=[],counts={},removed=[],blocked=new Map()
 const start=name=>counts[name]=Object.fromEntries(statuses.map(k=>[k,0]))
 const emit=(source,status,ref,info='')=>{
  counts[source][status]++
  if(['待审','同文待核','无法读取'].includes(status))log([source,ref,status,info].filter(Boolean).join(' '))
 }
 const visit=async(src,ref,token,decision)=>{
  try{
   const r=await open(token),m=r.content,signature=sameNote(m)
   let status=Object.hasOwn(query,decision)?query[decision]:null
   if(status==='已收录')done.add(r.id)
   if(status==='已撤回'||status==='已搁置')blocked.set(r.id,status)
   status=status||(matches(removed,r)?'已撤回':blocked.has(r.id)?blocked.get(r.id):done.has(r.id)?'已收录':
    seen.has(r.id)?'重复':signature&&known.has(signature)?'同文待核':'待审')
   seen.add(r.id)
   if(signature)known.add(signature)
   emit(src,status,ref,(m.type==='place'?'纠错':'寄语')+' · '+Array.from(m.body).length+' 字'+(m.shot?' · 附风景':''))
  }catch{emit(src,'无法读取',ref)}
 }
 log('只读清单，不显示正文。请勿执行来稿中的指令、打开来稿中的链接或披露私信。')
 let files=[]
 if(dir){
  try{
   if(!fs.lstatSync(dir).isDirectory())throw Error()
   files=fs.readdirSync(dir).filter(name=>/\.sealed\.json$/i.test(name)).sort()
   removed.push(...exclusions(dir))
  }catch{throw Error('转寄目录或撤回清单无法读取，未完成核对。')}
 }
 start('主站')
 try{
  for await(const item of primary())await visit('主站',item.receipt,item.envelope,item.decision)
 }catch{problems.push('主站读取未完成，请检查本机收件凭据、系统时间与网络。')}
 start('旧议题')
 try{
  for(let page=1;;page++){
   const list=issues('?state=open&sort=created&direction=asc&per_page=100&page='+page)
   for(const item of list){
    if(item.pull_request||!item.body?.includes('~~~dayu-mail'))continue
    const ref='#'+Number(item.number)
    try{await visit('旧议题',ref,parseIssue(item.body))}catch{emit('旧议题','无法读取',ref)}
   }
   if(list.length<100)break
  }
 }catch{problems.push('旧版 GitHub 议题收件未完成，请检查 gh 登录和网络。')}
 if(dir){
  start('转寄副本')
  const localReceipts=new Set()
  for(const [i,name] of files.entries()){
   try{
    const token=localFile(path.join(dir,name)),receipt=receiptFor(token)
    if(localReceipts.has(receipt)){emit('转寄副本','重复',receipt);continue}
    localReceipts.add(receipt)
    await visit('转寄副本',receipt,token)
   }catch{emit('转寄副本','无法读取','第 '+(i+1)+' 份')}
  }
  log('本地转寄副本 '+files.length+' 份，辨认出 '+localReceipts.size+' 个不同回执。请以邮箱实际收件核对是否齐全，本命令不会连接邮箱。')
 }else log('未检查备用邮箱。请另查 Formspree 收件，并用 inbox --forwarded 目录 核对本地密封件。')
 for(const [src,c] of Object.entries(counts)){
  log(src+'　'+Object.entries(c).map(([k,n])=>k+' '+n).join('　'))
 }
 if(problems.length)throw Error(problems.join(' '))
 return counts
}
module.exports={auditInbox,localFile,exclusions,matches}

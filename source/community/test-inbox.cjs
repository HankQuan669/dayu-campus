'use strict'
// 全部是模拟信件。只检查汇总与去重，不接触真实邮箱、密钥或公开留言册。
const assert=require('node:assert/strict'),{mkdtempSync,writeFileSync,rmSync}=require('node:fs')
const os=require('node:os'),path=require('node:path'),crypto=require('node:crypto')
const {auditInbox,localFile,exclusions,matches}=require('./inbox.cjs')
const {issueText}=require('./mail.cjs')
const {receiptFor}=require('./reader.cjs')
const token=i=>['hello','a'.repeat(128),'b'.repeat(16),'c'.repeat(11)+i,'d'.repeat(22)].join('.')
const keyOf=i=>i.toString(16).padStart(32,'0')
const r=i=>({id:keyOf(i),version:keyOf(i).slice(12),content:{body:'模拟收件'+i,alias:'非公开署名',type:'note'}})
const items=Array.from({length:12},(_,i)=>r(i))
items[4].content.type='place'
items[6].content.body='模拟收件，1'
items[7].content.body=items[3].content.body
const open=async t=>{
 const pos=items.findIndex((v,i)=>t===token(i))
 if(pos<0)throw Error('异常内容')
 return items[pos]
}
const primary=async function*(){
 for(const [i,decision] of ['manual','sealed','withdrawn'].entries()){
  yield {envelope:token(i),receipt:receiptFor(token(i)),decision}
 }
}
const issues=()=>[{number:12,body:issueText(token(1))},{number:13,body:issueText(token(8))},{number:14,pull_request:{},body:issueText(token(5))}]
async function test(){
 const dir=mkdtempSync(path.join(os.tmpdir(),'dayu-review-'))
 const out=[],base={archive:[{...items[8].content,id:keyOf(8)}],open,primary,issues,log:s=>out.push(s)}
 const put=(name,body)=>writeFileSync(path.join(dir,name),JSON.stringify(body))
 try{
  const first=await auditInbox(base)
  assert.equal(first['主站']['待审'],1)
  assert.equal(first['旧议题']['重复'],1)
  assert.equal(first['旧议题']['已收录'],1)
  assert.match(out.join(' '),/未检查备用邮箱/)
  out.length=0
  for(let i=0;i<=7;i++)put(i+'.sealed.json',{schema:'dayu.sealed.1',envelope:token(i)})
  put('another.sealed.json',{schema:'dayu.sealed.1',envelope:token(0)})
  put('ignore.json',{schema:'dayu.sealed.1',envelope:token(9)})
  put('bad.sealed.json',{})
  put('too-big.sealed.json','.'.repeat(16001))
  assert.throws(()=>localFile(path.join(dir,'too-big.sealed.json')))
  put('withdrawn.json',[{id:items[3].id,version:items[3].version,decision:'withdrawn',
   bodySHA256:crypto.createHash('sha256').update(items[3].content.body).digest('hex')}])
  assert.ok(matches(exclusions(dir),items[7]))
  assert.ok(!matches(exclusions(dir),items[4]))
  const next=await auditInbox({...base,dir})
  assert.deepEqual(next['转寄副本'],{'待审':2,'已收录':1,'已撤回':3,'已搁置':0,'重复':2,'同文待核':1,'无法读取':2})
  const logs=out.join(' ')
  assert.ok(logs.includes(receiptFor(token(5))))
  assert.ok(logs.includes('纠错'))
  assert.match(logs,/辨认出 8 个不同回执/)
  assert.doesNotMatch(logs,/模拟收件|非公开署名|hello\.|ignore\.json/)
  out.length=0
  await assert.rejects(auditInbox({...base,dir,primary(){throw Error('网络中断')}}),/主站读取未完成/)
  assert.ok(out.join(' ').includes(receiptFor(token(5))))
  put('withdrawn.json',[{}])
  await assert.rejects(auditInbox({...base,dir}),/撤回清单/)
  console.log('PASS 主站、旧议题、转寄密封件、同文核对、撤回防重、异常提示与隐私')
 }finally{rmSync(dir,{force:true,recursive:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})

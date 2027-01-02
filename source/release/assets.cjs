'use strict'
// 用已保存的可信版本或发行标签核对清单。下载单件时只需带上同版的清单和签名。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const sums='SHA256SUMS.txt',proof='SHA256SUMS.sig.json'
const docs=path.resolve(__dirname,'../../docs')
const config=require('./channel.json'),version=require('../package.json').version
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')
function records(bytes){
 const result=new Map()
 for(const line of bytes.toString('utf8').trimEnd().split(/\r?\n/)){
  const pair=/^([a-f0-9]{64})  ([a-zA-Z0-9][a-zA-Z0-9._-]*)$/.exec(line)
  assert(pair&&!result.has(pair[2])&&![sums,proof].includes(pair[2]),'清单条目不正确或有重复')
  result.set(pair[2],pair[1])
 }
 assert(result.has('dayu-campus.html'),'清单里缺少自动更新版')
 return result
}
function message(bytes,v,cfg){
 return Buffer.from(['dycampus.release.1',cfg.owner+'/'+cfg.repo+'/'+cfg.branch,v,sha(bytes)].join('\n'))
}
function valid(bytes,ticket,v,cfg){
 const key=crypto.createPublicKey({key:Buffer.from(cfg.key,'base64'),type:'spki',format:'der'})
 return ticket?.version===v&&ticket.sha256===sha(bytes)&&typeof ticket.signature==='string'&&
  crypto.verify('sha256',message(bytes,v,cfg),{key,dsaEncoding:'ieee-p1363'},Buffer.from(ticket.signature,'base64'))
}
function check(dir,sign=false,chosen=[]){
 const read=k=>fs.readFileSync(path.join(dir,k))
 const bytes=read(sums),items=records(bytes)
 const names=chosen.length?chosen:[...items.keys()]
 const ticket=(!sign||fs.existsSync(path.join(dir,proof)))?JSON.parse(read(proof)):null
 if(!sign)assert(valid(bytes,ticket,version,config),'清单签名不符，请使用同一发行版的文件、清单和签名')
 for(const name of names){
  assert(items.has(name),'清单里没有 '+name)
  const file=path.join(dir,name)
  assert(fs.lstatSync(file).isFile()&&sha(read(name))===items.get(name),'文件不符 '+name)
 }
 if(sign){
  assert(!chosen.length,'签名前须核验所有附件')
  const {readManifest}=require('./stage.cjs')
  const pkg=readManifest(docs,config)
  assert.equal(pkg.version,version)
  for(const [name,file] of Object.entries(pkg.files))assert.equal(sha(fs.readFileSync(path.join(docs,name+'.html'))),file.sha256,name)
  assert(bytes.equals(fs.readFileSync(path.join(docs,sums))),'网页和发行包的清单不一致')
  assert.equal(sha(fs.readFileSync(path.join(docs,'dayu-campus.html'))),items.get('dayu-campus.html'))
  assert(fs.readdirSync(dir).every(k=>items.has(k)||[sums,proof].includes(k)),'发行目录有未列入清单的文件')
  const next=valid(bytes,ticket,version,config)?ticket:{version,sha256:sha(bytes),
   signature:crypto.sign('sha256',message(bytes,version,config),{key:require('./key.cjs').load(config),dsaEncoding:'ieee-p1363'}).toString('base64')}
  assert(valid(bytes,next,version,config))
  for(const folder of [dir,docs])fs.writeFileSync(path.join(folder,proof),JSON.stringify(next)+'\n')
 }
 console.log('PASS',version,'发行清单签名与文件',names.length,'项')
}
if(require.main===module){
 const args=process.argv.slice(2),sign=args[0]==='--sign'
 if(sign)args.shift()
 const folder=args.shift()
 if(!folder)throw Error('请指定发行文件目录，后面可列出要核对的文件名')
 check(path.resolve(folder),sign,args)
}
module.exports={message,valid,records}

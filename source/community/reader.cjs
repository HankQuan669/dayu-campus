// 公开网页只能投信。本机审核工具用独立的只读凭据签发短时查询，不上传解密钥匙。
'use strict'
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path')
const {outsideRepository,dpapi,keyName,exportPublic}=require('../release/key.cjs')
const {checkSeal}=require('./mail.cjs')
// 只读凭据和寄语管理凭据分别生成、备份，任何一把都不能代替另一把。
function keys(edit=false){
 const file=path.join(__dirname,edit?'editor.json':'reader.json')
 const field=edit?'editor':'reader'
 const config=()=>JSON.parse(fs.readFileSync(file,'utf8'))
 function keyPath(pub){
  if(!process.env.LOCALAPPDATA||process.platform!=='win32')throw Error('请在保管收件钥匙的 Windows 用户下运行')
  return outsideRepository(path.join(process.env.LOCALAPPDATA,'DayuCampus',edit?'InboxEditors':'InboxReaders',keyName(pub)+'.dpapi'))
 }
 function save(k){
  const dest=keyPath(exportPublic(k)),der=k.export({format:'der',type:'pkcs8'})
  try{
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   fs.writeFileSync(dest,dpapi(der,true),{mode:0o600,flag:'wx'})
  }finally{der.fill(0)}
 }
 function open(){
  const reader=config()[field]
  const raw=dpapi(fs.readFileSync(keyPath(reader)),false)
  try{
   const key=crypto.createPrivateKey({key:raw,type:'pkcs8',format:'der'})
   if(exportPublic(key)!==reader||key.asymmetricKeyType!=='ec')throw Error('收件凭据不匹配')
   return key
  }finally{raw.fill(0)}
 }
 function create(){
  if(fs.existsSync(file))throw Error('已有收件凭据。独立部署请先为自己的副本设置新身份')
  const {privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
  save(privateKey)
  fs.writeFileSync(file,JSON.stringify({[field]:exportPublic(privateKey)},null,2)+'\n',{flag:'wx'})
 }
 function backup(dest,restore){
  const passphrase=process.env.DAYU_MAIL_PASSPHRASE
  if(!dest||!path.isAbsolute(dest)||!passphrase||passphrase.length<16)throw Error('请指定仓库外的完整路径和独立备份口令 DAYU_MAIL_PASSPHRASE（至少 16 位）')
  dest=outsideRepository(dest)
  if(!restore)fs.writeFileSync(dest,open().export({type:'pkcs8',format:'pem',cipher:'aes-256-cbc',passphrase}),{flag:'wx',mode:0o600})
  else{
   const k=crypto.createPrivateKey({key:fs.readFileSync(dest),format:'pem',passphrase})
   if(exportPublic(k)!==config()[field])throw Error('备份不匹配')
   save(k)
  }
 }
 return {open,create,backup,fingerprint:()=>keyName(config()[field])}
}
const validRef=r=>typeof r==='string'&&/^DY-[0-9A-F]{16}$/.test(r)
const receiptFor=token=>'DY-'+crypto.createHash('sha256').update(checkSeal(token)).digest('hex').slice(0,16).toUpperCase()
function readHeaders(key,path){
 const time=String(Date.now()),nonce=crypto.randomUUID()
 const data=['dayu.read.2',require('./server/public-keys.json').kid,time,nonce,path].join('\n')
 const proof=crypto.sign('sha256',Buffer.from(data),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 return {Authorization:'Dayu '+time+'.'+nonce+'.'+proof}
}
function reader(origin=require('./service.json').origin,key=keys().open()){
 const u=new URL(origin)
 if(u.protocol==='https:'&&(process.env.HTTPS_PROXY||process.env.https_proxy))require('node:http').setGlobalProxyFromEnv?.()
 if((u.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(u.hostname))||u.origin!==origin)throw Error('请检查信箱服务地址')
 async function list(cursor=0,ref=''){
  if(!Number.isSafeInteger(cursor)||cursor<0||ref&&!validRef(ref))throw Error('无效收件编号')
  const path='/api/inbox?'+(ref?'receipt='+ref:'after='+cursor)
  const res=await fetch(origin+path,{headers:readHeaders(key,path),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'})
  if(!res.ok)throw Error('未能读取免登录信箱 ('+res.status+')。请检查网络、系统时间和本机收件凭据。')
  const data=await res.json()
  if(data.schema!=='dayu.inbox.1'||!Array.isArray(data.rows)||data.rows.length>(ref?1:25))throw Error('收件列表格式异常')
  for(const row of data.rows){
   if(!Number.isSafeInteger(row.seq)||row.seq<=cursor||!validRef(row.receipt)||row.receipt!==receiptFor(row.envelope)||(ref&&row.receipt!==ref))throw Error('信件校验异常')
   cursor=row.seq
  }
  return data.rows
 }
 return {list,async *each(){
  let cursor=0
  for(;;){
   const rows=await list(cursor)
   for(const row of rows){cursor=row.seq;yield row}
   if(rows.length<25)break
  }
 },async get(ref){
  const [row]=await list(0,ref)
  if(!row)throw Error('未找到该收件编号')
  return row.envelope
 }}
}
if(require.main===module){
 const edit=process.argv.includes('--editor')
 const {open,create,backup,fingerprint}=keys(edit)
 const [cmd,path]=process.argv.slice(2).filter(a=>a!=='--editor')
 if(cmd==='create')create()
 else if(['backup','restore'].includes(cmd))backup(path,cmd==='restore')
 else if(cmd!=='check')throw Error('指定 check、create、backup 或 restore')
 open()
 console.log(edit?'已核对寄语管理凭据':'已核对只读凭据',fingerprint())
}
module.exports={reader,validRef,receiptFor,openEditor:()=>keys(true).open()}

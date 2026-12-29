// Windows 当前用户的留言收件钥匙。网页只使用公开的 SPKI，和版本签名分开。
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {keyName,exportPublic,dpapi}=require('../release/key.cjs')
const pubFile=path.join(__dirname,'mailbox.json')
const cfg=()=>JSON.parse(fs.readFileSync(pubFile,'utf8'))
function privatePath(pub){
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA)throw Error('请在维护者的 Windows 用户下审核收件箱')
 return path.join(process.env.LOCALAPPDATA,'DayuCampus','InboxKeys',keyName(pub)+'.dpapi')
}
function openKey(){
 const c=cfg(),raw=dpapi(fs.readFileSync(privatePath(c.publicKey)),false)
 try{
  const k=crypto.createPrivateKey({key:raw,format:'der',type:'pkcs8'})
  if(exportPublic(k)!==c.publicKey||keyName(c.publicKey)!==c.kid)throw Error('公钥与本地收件钥匙不一致')
  return k
 }finally{raw.fill(0)}
}
function protect(k){
 const file=privatePath(exportPublic(k)),raw=k.export({format:'der',type:'pkcs8'})
 try{
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,dpapi(raw,true),{flag:'wx',mode:0o600})
 }finally{raw.fill(0)}
}
function create(){
 if(fs.existsSync(pubFile))throw Error('已有收件公钥，请勿覆盖')
 const {privateKey:k}=crypto.generateKeyPairSync('rsa',{modulusLength:3072})
 const publicKey=exportPublic(k)
 protect(k)
 fs.writeFileSync(pubFile,JSON.stringify({kid:keyName(publicKey),publicKey},null,2)+'\n',{flag:'wx'})
}
function backup(file,restore){
 const passphrase=process.env.DAYU_MAIL_PASSPHRASE
 if(!file||!path.isAbsolute(file)||!passphrase||passphrase.length<16)throw Error('需要仓库外的完整路径和口令 DAYU_MAIL_PASSPHRASE（至少 16 位）')
 const rel=path.relative(path.resolve(__dirname,'../..'),path.resolve(file))
 if(!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel))throw Error('收件钥匙不能存入仓库')
 if(restore){
  const k=crypto.createPrivateKey({key:fs.readFileSync(file),format:'pem',passphrase})
  if(exportPublic(k)!==cfg().publicKey)throw Error('备份和现有收件公钥不对应')
  protect(k)
 }else fs.writeFileSync(file,openKey().export({type:'pkcs8',format:'pem',cipher:'aes-256-cbc',passphrase}),{flag:'wx',mode:0o600})
}
if(require.main===module){
 const [cmd,file]=process.argv.slice(2)
 if(cmd==='create')create()
 else if(cmd==='backup'||cmd==='restore')backup(file,cmd==='restore')
 else if(cmd!=='check')throw Error('指定 check、create、backup 或 restore')
 openKey()
 console.log('本机收件箱可用',cfg().kid)
}
module.exports={openKey}

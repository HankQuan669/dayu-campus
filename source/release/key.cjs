/* Generate an independent P-256 release key. The GitHub login and the AMap key play no part in signing. */
'use strict'
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto')
const configPath=path.join(__dirname,'channel.json')
const exportPublic=key=>crypto.createPublicKey(key).export({type:'spki',format:'der'}).toString('base64')
const keyName=k=>crypto.createHash('sha256').update(k).digest('hex').slice(0,24)
// 同时检查用户输入和真实位置。新备份的末段可能还不存在，先解析最近的已存在目录。
function outsideRepository(value){
 const root=path.resolve(__dirname,'../..'),file=path.resolve(value)
 const away=(base,p)=>{
  const rel=path.relative(base,p)
  if(!(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)))throw Error('密钥与备份必须保存在仓库以外')
 }
 away(root,file)
 let base=file
 while(!fs.lstatSync(base,{throwIfNoEntry:false})){
  const next=path.dirname(base)
  if(base===next)throw Error('无法核对保存位置')
  base=next
 }
 const resolved=path.join(fs.realpathSync.native(base),path.relative(base,file))
 away(fs.realpathSync.native(root),resolved)
 return resolved
}
function keyPath(pub){
 if(process.env.DAYU_SIGNING_KEY)return outsideRepository(process.env.DAYU_SIGNING_KEY)
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA)throw Error('请用 DAYU_SIGNING_KEY 指定项目之外的 PKCS#8 私钥文件路径')
 return outsideRepository(path.join(process.env.LOCALAPPDATA,'DayuCampus','ReleaseKeys',keyName(pub)+'.dpapi'))
}
function dpapi(bytes,encode){
 const op=encode?'Protect':'Unprotect'
 const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const proc=cp.spawnSync(shell,['-NoProfile','-NonInteractive','-Command',[
  "$ErrorActionPreference='Stop'",
  'Add-Type -AssemblyName System.Security',
  '$b=[Convert]::FromBase64String([Console]::In.ReadToEnd())',
  '$p=[Security.Cryptography.ProtectedData]::'+op+'($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)',
  '[Console]::Out.Write([Convert]::ToBase64String($p))'
 ].join(';')],{input:bytes.toString('base64'),encoding:'utf8',windowsHide:true})
 if(proc.status!==0||!proc.stdout)throw Error('Windows 当前用户无法访问本机密钥')
 return Buffer.from(proc.stdout.trim(),'base64')
}
function create(owner,repo){
 if(!/^[\w-]{1,39}$/.test(owner||'')||!/^[\w-][\w.-]{0,95}$/.test(repo||''))throw Error('请提供 GitHub 账号和仓库名')
 if(fs.existsSync(configPath))throw Error('已有发布公钥。为分支创建独立发布渠道前，请先备份并移走 channel.json')
 let {privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 const key=exportPublic(privateKey),file=keyPath(key)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const raw=privateKey.export({format:'der',type:'pkcs8'})
 fs.writeFileSync(file,process.env.DAYU_SIGNING_KEY?raw:dpapi(raw,true),{flag:'wx',mode:0o600})
 raw.fill(0)
 const cfg={owner,repo,branch:'main',key}
 load(cfg)
 fs.writeFileSync(configPath,JSON.stringify(cfg,null,2)+'\n',{flag:'wx'})
 console.log('公钥指纹',keyName(key))
}
function load(cfg){
 const file=keyPath(cfg.key)
 if(!fs.existsSync(file))throw Error('本机没有该渠道的签名密钥。普通构建可直接运行 npm run build')
 const raw=fs.readFileSync(file),der=process.env.DAYU_SIGNING_KEY?raw:dpapi(raw,false)
 const key=crypto.createPrivateKey({key:der,type:'pkcs8',format:'der'})
 der.fill(0)
 if(exportPublic(key)!==cfg.key)throw Error('发布私钥与渠道公钥不符')
 return key
}
function backup(dest){
 const cfg=require('./channel.json'),out=outsideRepository(dest)
 if(!process.env.DAYU_BACKUP_PASSPHRASE||process.env.DAYU_BACKUP_PASSPHRASE.length<16) throw Error('请用 DAYU_BACKUP_PASSPHRASE 设置至少 16 位的备份口令')
 fs.writeFileSync(out,load(cfg).export({format:'pem',type:'pkcs8',cipher:'aes-256-cbc',passphrase:process.env.DAYU_BACKUP_PASSPHRASE}),{flag:'wx',mode:0o600})
}
function restore(src){
 const cfg=require('./channel.json')
 const key=crypto.createPrivateKey({key:fs.readFileSync(outsideRepository(src)),format:'pem',passphrase:process.env.DAYU_BACKUP_PASSPHRASE})
 if(exportPublic(key)!==cfg.key)throw Error('备份与渠道公钥不符')
 const file=keyPath(cfg.key),raw=key.export({format:'der',type:'pkcs8'})
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,process.env.DAYU_SIGNING_KEY?raw:dpapi(raw,true),{flag:'wx',mode:0o600})
 raw.fill(0)
}
if(require.main===module){
 const [action,...args]=process.argv.slice(2)
 if(action==='create')create(...args)
 else if(action==='check'){const cfg=require('./channel.json');load(cfg);console.log('发布密钥可用',keyName(cfg.key))}
 else if(action==='backup')backup(...args)
 else if(action==='restore')restore(...args)
 else throw Error('请指定 create、check、backup 或 restore')
}
module.exports={outsideRepository,keyName,exportPublic,load,dpapi}

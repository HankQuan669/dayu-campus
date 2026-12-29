import {CompactEncrypt,importSPKI} from 'jose'
import {readContent} from './mail.cjs'
import {kid,publicKey} from './mailbox.json'
export async function seal(content){
 return (await sealWithId(content)).envelope
}
export async function sealWithId(content){
 if(!globalThis.crypto?.subtle)throw Error('此窗口不支持加密。请在浏览器中打开正式 HTTPS 共建页。')
 const pk=await importSPKI('-----BEGIN PUBLIC KEY-----\n'+publicKey.match(/.{1,64}/g).join('\n')+'\n-----END PUBLIC KEY-----','RSA-OAEP-256')
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 const data=new TextEncoder().encode(JSON.stringify({...readContent(content),id}))
 try{
  if(data.length>4275)throw Error('密封信太大了，请减少一些表情或特殊符号后再投递。草稿仍在本机。')
  const envelope=await new CompactEncrypt(data)
   .setProtectedHeader({alg:'RSA-OAEP-256',enc:'A256GCM',typ:'dayu.mail.1',kid})
   .encrypt(pk)
  return {id,envelope}
 }finally{data.fill(0)}
}

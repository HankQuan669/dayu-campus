'use strict'
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const {message,valid,records}=require('./assets.cjs')
const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
const key=publicKey.export({format:'der',type:'spki'}).toString('base64')
const cfg={owner:'school',repo:'campus',branch:'main',key}
const contents=Buffer.from('0'.repeat(64)+'  dayu-campus.html\n')
const version='1.0.0'
const ticket={version,sha256:crypto.createHash('sha256').update(contents).digest('hex'),
 signature:crypto.sign('sha256',message(contents,version,cfg),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')}
assert(valid(contents,ticket,version,cfg))
assert(!valid(contents,ticket,'1.0.1',cfg))
assert(!valid(contents,ticket,version,{...cfg,repo:'other'}))
assert(!valid(Buffer.from(contents.toString().replace('0','1')),ticket,version,cfg))
assert.equal(records(contents).size,1)
assert.throws(()=>records(Buffer.concat([contents,contents])))
assert.throws(()=>records(Buffer.from(contents+'1'.repeat(64)+'  ../image.jpg\n')))
console.log('PASS 发行清单、版本、频道及文件名')

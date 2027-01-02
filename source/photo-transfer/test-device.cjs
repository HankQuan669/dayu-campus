'use strict'
// 在一次触摸中打开选择器。用可控的文件句柄覆盖取消、拒绝、写入异常和核对失败，实际文件写入见 camera/test-saving.cjs。
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const api=buildSync({entryPoints:[require.resolve('./device.js')],bundle:true,write:false,format:'cjs',platform:'browser'}).outputFiles[0].text
const {offerFile}=new Function('module','exports',api+'\nreturn module.exports')({exports:{}},{})
const bytes=new Uint8Array(2*256*1024+17)
for(let i=0;i<bytes.length;i++)bytes[i]=i%197
const original=new Blob([bytes],{type:'image/png'})
async function check(mode,match,steps,blob=original){
 const history=[],status=[]
 const movie=blob.type.startsWith('video/')
 const name=movie?'校门.webm':'校门.png'
 let inGesture=false,release
 const fake=global.top=global.window={isSecureContext:mode!=='insecure',origin:'https://test.invalid'}
 const button={}
 if(mode!=='missing')fake.showSaveFilePicker=async opts=>{
  history.push(inGesture?'tap':'late')
  assert.equal(opts.suggestedName,name)
  assert.equal(opts.startIn,movie?'videos':'pictures')
  assert.deepEqual(opts.types[0].accept,movie?{'video/webm':['.webm']}:{'image/png':['.png']})
  if(mode==='cancel')throw new DOMException('取消','AbortError')
  if(mode==='deny')throw new DOMException('拒绝','NotAllowedError')
  if(mode==='leave')await new Promise(done=>release=done)
  return {
   async createWritable(){
    history.push('create')
    if(mode==='readonly')throw Error()
    return {
     async write(data){history.push('write');assert.equal(data,blob);if(mode==='space')throw Error()},
     async close(){history.push('close');if(mode==='close')throw Error()},
     async abort(){history.push('abort')}
    }
   },
   async getFile(){
    history.push('read')
    if(mode==='unreadable')throw Error()
    if(mode==='partial')return blob.slice(0,blob.size-1)
    if(mode==='wrong')return new Blob([blob.slice(0,blob.size-1),'!'])
    return blob
   }
  }
 }
 const done=offerFile(button,blob,name,(msg,ok)=>status.push({msg,ok}),'其他办法')
 if(mode==='missing'||mode==='insecure'){
  assert(button.hidden&&!button.onclick)
  done()
  return
 }
 assert(!button.hidden)
 inGesture=true
 const first=button.onclick()
 assert(button.disabled)
 await button.onclick()
 inGesture=false
 if(mode==='leave'){done();release()}
 await first
 if(mode!=='leave')assert(!button.disabled)
 done()
 assert.equal(button.onclick,null)
 assert.equal(history.join(' '),steps,mode)
 assert.match(status.at(-1).msg,match,mode)
 assert.equal(status.some(v=>v.msg.includes('已保存并核对')),mode==='exact',mode)
}
async function run(){
 for(const mode of ['missing','insecure'])await check(mode)
 for(const [mode,notice] of [['cancel',/已取消/],['deny',/无法选择/],['leave',/选择保存位置/]])await check(mode,notice,'tap')
 await check('readonly',/没有写完/,'tap create')
 await check('space',/没有写完/,'tap create write abort')
 await check('close',/没有写完/,'tap create write close abort')
 const full='tap create write close read'
 await check('unreadable',/没能读回核对/,full)
 for(const mode of ['partial','wrong'])await check(mode,/不一致/,full)
 await check('exact',/已保存并核对/,full)
 await check('exact',/已保存并核对/,full,new Blob([bytes],{type:'video/webm;codecs=vp8'}))
 console.log('PASS 文件选择、无权限与取消、关闭页面、空间不足、重复触摸、回读异常、跨块末字节不一致、照片与录像')
}
run().catch(e=>{console.error(e);process.exitCode=1})

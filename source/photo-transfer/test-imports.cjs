'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {zipSync}=require('fflate'),{get}=require('../rooms/build.cjs')
const {pictureSize,inspectPhoto}=get('../photo-transfer/inspect.js')
const {checkModel}=get('../model-check.js')
const {readRole}=get('../roles/profile.js')
async function run(){
 const image=relative=>fs.readFileSync(path.resolve(__dirname,'../../docs',relative))
 for(const [f,mime]of [['postcards/art/O03.jpg','image/jpeg'],['postcards/notes/station.png','image/png'],['mobile/school.webp','image/webp']]){
  const data=image(f),size=pictureSize(data,mime)
  assert(size.width>0&&size.height>0)
  assert.deepEqual(await inspectPhoto(new Blob([data],{type:mime})),size)
  assert.throws(()=>pictureSize(data,mime,1),/过大/)
  assert.throws(()=>pictureSize(data.subarray(0,6),mime))
  assert.throws(()=>pictureSize(data,'image/bmp'))
 }
 const data=image('resources/postcard.glb')
 const model=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
 checkModel(model)
 assert.throws(()=>checkModel(model.slice(0,20)))
 const zip=entries=>new File([zipSync(entries)],'角色.zip')
 const lots=Object.fromEntries(Array.from({length:33},(_,n)=>[n+'.txt',new Uint8Array(1)]))
 await assert.rejects(readRole(zip(lots)),/过多/)
 await assert.rejects(readRole(zip({'角色.json':new Uint8Array(70001)})),/格式/)
 await assert.rejects(readRole(zip({'无关文件.txt':new Uint8Array(1)})),/没有可用/)
 console.log('PASS 照片格式、像素预算、内嵌模型与角色包限额')
}
run().catch(e=>{console.error(e);process.exitCode=1})

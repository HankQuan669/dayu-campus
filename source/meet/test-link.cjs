'use strict'
// 只用内存里的临时房间，不连接外部信令服务器。
const assert=require('node:assert/strict')
const {get}=require('../rooms/build.cjs')
const {table,pack,nickname,randomKey}=get('../meet/wire.js')
const {checkIn}=get('../meet/check-in.js')
const {relay}=get('../meet/relay.js')
const events={change(){}}
const pair=async()=>{
 const token=randomKey(24)
 const host=table(true,()=>pack('蓝天',{},null),events)
 const guest=table(false,()=>pack('白云',{},null),events)
 const lines=[],a={},b={}
 const socket=(from,to)=>({
  listen(open,data,close){Object.assign(from,{open,data,close})},buffered(){return 0},
  send(text){lines.push(text);queueMicrotask(()=>to.data(text))},close(){}
 })
 try{
  const ready=new Promise((resolve,reject)=>{
   host.add(socket(a,b),token,()=>{},reject,true)
   guest.add(socket(b,a),token,resolve,reject,true)
   a.open();b.open()
  })
  let timer
  try{await Promise.race([ready,new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('加入超时')),2500)})])}finally{clearTimeout(timer)}
  assert.equal(host.people.size,2)
  assert.equal(guest.people.size,2)
  assert(lines.every(s=>!s.includes(token)))
  host.renew()
  assert.equal(host.people.size,2)
  assert(!nickname('房 主').length)
  const proof=checkIn(false,token),old=checkIn(true,randomKey(24))
  await assert.rejects(proof.step((await old.step(proof.first)).answer))
 }finally{guest.close();host.close()}
}
async function pass(){
 let n=0
 const room=new Map([[0,{}],[1,{}],[2,{}]]),sent=[]
 const route=relay(true,room,()=>0,()=>{},(to,cmd)=>{sent.push([to,cmd[2][0]]);return true})
 const send=(a,b,kind,data=null)=>route.receive(a,['pass',b,[kind,n.toString(16).padStart(24,'0'),data]])
 const id=randomKey()
 send(1,2,'offer');send(2,1,'take')
 send(1,2,'give',[id,'红',[[[0,'白云']]],[]])
 assert(!sent.some(x=>x[1]==='give'))
 n++
 send(1,2,'offer')
 assert.equal(sent.at(-1)[1],'no')
 route.reset()
 send(1,2,'offer');send(2,1,'take')
 send(1,2,'give',[id,'黄',[[[1,'白云']]],[]])
 assert.equal(sent.at(-1)[1],'give')
 send(2,1,'got')
 n++
 send(2,1,'offer');send(1,2,'take')
 send(2,1,'give',[id,'黄',[[[1,'别的字']]],[]])
 await new Promise(r=>setTimeout(r,40))
 assert.equal(sent.at(-1)[1],'no')
 route.reset()
}
Promise.all([pair(),pass()]).then(()=>console.log('PASS 房间互认、换邀请、纸条接力与重邀间隔')).catch(e=>{console.error(e);process.exitCode=1})

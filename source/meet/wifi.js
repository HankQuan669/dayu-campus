// 仅在用户启动的局域网版里使用当前房主的地址。无需 PeerJS、STUN 或其他信令。
export const localRoom=!!document.querySelector('meta[name="dayu-lan"]')&&location.protocol==='http:'
export const localOwner=localRoom&&location.hostname==='127.0.0.1'
export function wifi(owner,key,table,events){
 const ws=new WebSocket('ws://'+location.host+'/bridge')
 let stopped=false
 const sessions=new Map()
 const send=(Op,ID=0,Body='')=>{if(ws.readyState===1)ws.send(JSON.stringify({Op,ID,Body}))}
 const pulse=setInterval(()=>send('alive'),18000)
 const timeout=setTimeout(()=>fail('lost'),12000)
 function stop(){
  if(stopped)return
  stopped=true;clearInterval(pulse);clearTimeout(timeout);ws.close()
  sessions.clear()
 }
 function fail(msg){
  if(stopped)return
  stop();events.end(msg)
 }
 function attach(id){
  if(sessions.has(id))return
  const socket={
   buffered:()=>ws.bufferedAmount,send:v=>send('data',id,v),
   close(){
    sessions.delete(id)
    if(owner)send('end',id)
   },
   listen(start,data,end){sessions.set(id,{data,end});start()}
  }
  table.add(socket,'wifi',()=>{if(!owner)events.ready()},reason=>{if(!owner)fail(reason)})
 }
 ws.onopen=()=>send('join',0,key)
 ws.onmessage=e=>{
  if(stopped||typeof e.data!=='string'||e.data.length>8192)return
  let packet
  try{packet=JSON.parse(e.data)}catch{return fail('invalid')}
  const {Op,ID,Body}=packet
  if(Op==='owner'&&owner){
   if(!/^[0-9.]+:\d+\/[a-f0-9]{48}$/.test(Body))return fail('invalid')
   clearTimeout(timeout);events.ready(...Body.split('/'))
  }else if(Op==='rotated'&&owner&&/^[a-f0-9]{48}$/.test(Body))events.rotate(Body)
  else if(Op==='guest'&&!owner){
   clearTimeout(timeout);attach(0)
  }else if(Op==='enter'&&owner)attach(ID)
  else if(Op==='exit'&&owner)sessions.get(ID)?.end()
  else if(Op==='data')sessions.get(ID)?.data(Body)
  else if(Op==='bye')fail(Body)
 }
 ws.onerror=ws.onclose=()=>fail('lost')
 return {stop,rotate(){if(owner)send('rotate')}}
}

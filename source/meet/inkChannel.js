// 与人物共用已连接的可靠通道。每轮优先发人物，再交付一包笔迹。
// 还没抬笔的轨迹只保留最近一次，完成的笔画、撤销和快照则严格按顺序发送。
const budget=2890,cap=1500000
const utf8=new TextEncoder()
const part=2600
function split(command){
 const json=JSON.stringify(command)
 if(utf8.encode(json).length<budget)return [json]
 if(json.length>cap)throw Error('board too large')
 const {deflateSync}=require('fflate')
 const bytes=deflateSync(utf8.encode(json),{level:3})
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 const data=btoa(binary),all=Math.ceil(data.length/part)
 if(all>500)throw Error('too many board fragments')
 return Array.from({length:all},(_,i)=>JSON.stringify(['part',i,all,data.slice(i*part,(i+1)*part)]))
}
function expand(s){
 const {inflateSync,strFromU8}=require('fflate')
 const compressed=Uint8Array.from(atob(s),x=>x.charCodeAt(0))
 const data=inflateSync(compressed,{out:new Uint8Array(cap+1)})
 if(data.byteLength>cap)throw Error('too many board points')
 return JSON.parse(strFromU8(data))
}
export function inkChannel(){
 const queue=[],pencils=new Map()
 let size=0,pieces=null
 function push(command){
  const [op,,id]=command
  if(op==='live'){pencils.set(id,command);return true}
  if(op==='add'||op==='watch')pencils.delete(id)
  for(const text of split(command)){
   const bytes=utf8.encode(text).length+1
   if((size+=bytes)>cap||queue.length>6000)return false
   queue.push({text,bytes})
  }
  return true
 }
 function pump(send,now){
  if(!queue.length&&!pencils.size)return
  let n=0,total=0
  const batch=[],used=[]
  while(n<queue.length&&n<36&&total+queue[n].bytes<=budget){
   total+=queue[n].bytes;batch.push(queue[n++].text)
  }
  if(n===queue.length)for(const [id,cmd]of pencils){
   const text=JSON.stringify(cmd),bytes=utf8.encode(text).length+1
   if(total+bytes>budget||batch.length>=36)break
   total+=bytes;batch.push(text);used.push(id)
  }
  if(!batch.length||!send('["ink",'+now+',['+batch.join(',')+']]'))return
  for(const item of queue.splice(0,n))size-=item.bytes
  for(const id of used)pencils.delete(id)
 }
 function receive(batch,t,accept){
  if(!Number.isSafeInteger(t)||t<=0||!Array.isArray(batch)||batch.length>36)return false
  for(let command of batch){
   if(!Array.isArray(command))return false
   if(command[0]==='part'){
    const [,n,max,raw]=command
    if(!Number.isInteger(max)||max<1||max>500||typeof raw!=='string'||raw.length>part)return false
    if(n===0&&!pieces)pieces={max,all:[]}
    if(!pieces||max!==pieces.max||pieces.all.length!==n)return false
    pieces.all.push(raw)
    if(n+1<max)continue
    command=expand(pieces.all.join(''));pieces=null
    if(!Array.isArray(command))return false
   }else if(pieces)return false
   if(!accept(command,t))return false
  }
  return true
 }
 return {push,pump,receive}
}

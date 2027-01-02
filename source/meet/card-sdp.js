// 仅接受本项目的数据通道。局域网允许浏览器隐去真实地址的 mDNS 名，跨网卡可带 STUN 映射。
function usableAddress(s,online,localName){
 if(localName&&/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\.local\.?$/i.test(s))return true
 if(s.includes(':')){
  if(!/^[0-9a-f:]{2,39}$/i.test(s))return false
  let address
  try{address=new URL('http://['+s+']/').hostname.slice(1,-1)}catch{return false}
  return /^f[cd][a-f0-9]{2}:/i.test(address)||online&&/^[23][a-f0-9]{3}:/i.test(address)
 }
 if(!/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(s))return false
 const ip=s.split('.').map(Number),[a,b]=ip
 if(ip.some(n=>n>255)||a===0||a>=224||a===127||a===169&&b===254||ip[3]===255)return false
 const lan=a===10||a===172&&b>=16&&b<=31||a===192&&b===168
 return lan||online
}
const port=s=>/^\d{4,5}$/.test(s)&&Number(s)>=1024&&Number(s)<=65535
function candidate(line,online){
 const [base,component,protocol,rank,ip,p,typ,kind,...extras]=line.split(' ')
 if(!/^a=candidate:[A-Za-z0-9+/]{1,32}$/.test(base)||component!=='1'||!/^udp$/i.test(protocol)||
    !/^\d{1,10}$/.test(rank)||Number(rank)>4294967295||!port(p)||typ!=='typ'||
    !(kind==='host'||online&&kind==='srflx')||!usableAddress(ip,online,kind==='host')||extras.length%2)return ''
 const seen=new Set()
 for(let i=0;i<extras.length;i+=2){
  const key=extras[i],val=extras[i+1]
  if(seen.has(key))return ''
  seen.add(key)
  if(key==='raddr'){
   if(val!=='0.0.0.0'&&val!=='::'&&!usableAddress(val,online,false))return ''
  }else if(key==='rport'){
   if(val!=='0'&&!port(val))return ''
  }else if(key==='ufrag'){
   if(!/^[a-zA-Z0-9+/]{4,256}$/.test(val))return ''
  }else if(!['generation','network-id','network-cost'].includes(key)||!/^\d{1,10}$/.test(val))return ''
 }
 return ip.toLowerCase()+':'+p
}
export function cardDescription(sdp,online,type,writing=false){
 const bad=()=>{throw Error('这张卡不完整或不适合当前网络，请重新生成配对卡。')}
 if(typeof sdp!=='string'||sdp.length>16000||(!writing&&sdp.length>=10000)||!/^[\x20-\x7e\r\n]+$/.test(sdp)||/\r(?!\n)/.test(sdp))bad()
 const lines=sdp.trimEnd().split(/\r?\n/),output=[],targets=new Set(),required=new Set()
 if(lines[0]!=='v=0'||lines.length>180)bad()
 for(const line of lines){
  if(!/^[a-z]=/.test(line)||line.length>768)bad()
  if(/^a=candidate:/i.test(line)){
   const id=candidate(line,online)
   if(!id||targets.size>=16){
    if(writing)continue
    bad()
   }
   if(!targets.has(id))output.push(line)
   targets.add(id)
   continue
  }
  if(/^a=(?:remote-candidates|candidate|ice-mismatch)/i.test(line))bad()
  if(line.startsWith('m=')){
   if(required.has('m')||!/^m=application \d{1,5} UDP\/DTLS\/SCTP webrtc-datachannel$/.test(line))bad()
   required.add('m')
  }
  if(line.startsWith('c=')){
   const a=/^c=IN IP[46] ([\w:.-]+)$/.exec(line)?.[1]
   if(!a||a!=='0.0.0.0'&&a!=='::'&&!usableAddress(a,online,true)){
    if(!writing)bad()
    output.push('c=IN IP4 0.0.0.0')
    continue
   }
  }
  const field=/^a=(fingerprint|ice-ufrag|ice-pwd|setup):(.+)$/i.exec(line)
  if(field){
   const [,key,value]=field
   if(required.has(key))bad()
   if(key==='fingerprint'&&!/^sha-256 (?:[a-f0-9]{2}:){31}[a-f0-9]{2}$/i.test(value))bad()
   if(key==='ice-ufrag'&&!/^[a-zA-Z0-9+/]{4,256}$/.test(value))bad()
   if(key==='ice-pwd'&&!/^[a-zA-Z0-9+/]{22,256}$/.test(value))bad()
   if(key==='setup'&&!(type==='offer'?value==='actpass':['active','passive'].includes(value)))bad()
   required.add(key)
  }
  output.push(line)
 }
 if(!targets.size||!['m','fingerprint','ice-ufrag','ice-pwd','setup'].every(k=>required.has(k)))bad()
 const value=output.join('\r\n')+'\r\n'
 if(value.length>=10000)bad()
 return value
}

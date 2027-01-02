// 房主只维护短时、单向的传递许可。邀请包中没有笔迹和正文，接收后只转发给指定座位。
const ticket=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s)
export function relay(host,people,self,deliver,forward){
 const invites=new Map(),recent=new Map(),history=new Map()
 // 记录交接座位和纸面摘要，不留纸条正文。续传时只允许末页追加自己的字。
 const digest=async pages=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(pages))))
 function passPaper(from,to,packet,route){
  const [,code,body]=packet,[id,tone,pages]=body
  function refuse(){
   if(invites.get(code)!==route)return true
   invites.delete(code)
   transmit(from,to,['stop',code,null])
   transmit(to,from,['no',code,null])
   return true
  }
  if(body.length!==4||!ticket(id)||!Array.isArray(pages)||!pages.length||pages.length>32||!globalThis.crypto?.subtle)return refuse()
  const prior=history.get(id),lengths=prior?.lengths||[]
  if(prior&&(prior.owner!==from||prior.tone!==tone||pages.length<lengths.length))return refuse()
  for(const [i,page]of pages.entries()){
   const count=lengths[i]||0
   if(!Array.isArray(page)||!page.length||page.length>72||page.length<count||i<lengths.length-1&&page.length!==count||
      page.slice(count).some(r=>!Array.isArray(r)||r[0]!==from))return refuse()
  }
  const stamp={id,owner:to,tone,lengths:pages.map(p=>p.length),proof:digest(pages).catch(()=>null)}
  function give(){
   if(invites.get(code)!==route)return true
   route.stamp=stamp
   return transmit(from,to,packet)
  }
  if(!prior)return give()
  const before=lengths.map((n,i)=>pages[i].slice(0,n))
  Promise.all([prior.proof,digest(before)]).then(([a,b])=>{
   if(!a||!a.every((v,i)=>v===b[i])||history.get(id)!==prior)return refuse()
   give()
  }).catch(refuse)
  return true
 }
 function transmit(from,to,packet){
  if(to!==self())return forward(host?to:0,['pass',host?from:to,packet])
  deliver?.(from,packet)
  return true
 }
 function sweep(now){
  for(const [key,expiry]of recent)if(expiry<=now)recent.delete(key)
  for(const [key,x]of invites)if(x.until<now||!people.has(x.src)||!people.has(x.dst))invites.delete(key)
 }
 function dispatch(from,to,packet){
  if(!Array.isArray(packet)||packet.length!==3||from===to||!Number.isSafeInteger(to)||to<0||!Number.isSafeInteger(from)||from<0)return false
  const [kind,code,body]=packet
  if(!ticket(code)||!['offer','take','no','stop','give','got'].includes(kind))return false
  if(kind==='give'?(!Array.isArray(body)||JSON.stringify(body).length>48000):body!==null)return false
  if(!people.has(to)||!people.has(from))return true
  if(host){
   const now=Date.now()
   sweep(now)
   if(kind==='offer'){
    if(invites.has(code))return true
    const all=[...invites.values()],pair=from+'-'+to
    if(recent.has(pair)||all.filter(x=>x.src===from).length>=12||all.some(x=>x.dst===to&&x.src===from)){
     transmit(to,from,['no',code,null]);return true
    }
    recent.set(pair,now+3000)
    invites.set(code,{src:from,dst:to,phase:'offer',until:now+130000})
   }else{
    const route=invites.get(code)
    if(!route)return true
    const back=kind==='no'||kind==='take'||kind==='got'
    if(route.src!==(back?to:from)||route.dst!==(back?from:to))return true
    if(kind==='take'||kind==='give'){
     if(route.phase!==(kind==='take'?'offer':'take'))return true
     route.phase=kind;route.until=now+60000
     if(kind==='give')return passPaper(from,to,packet,route)
    }else{
     if(kind==='got'){
      if(route.phase!=='give'||!route.stamp)return true
      const stamp=route.stamp
      history.delete(stamp.id);history.set(stamp.id,stamp)
      if(history.size>256)history.delete(history.keys().next().value)
     }
     if(kind==='stop'&&route.phase==='give')return true
     invites.delete(code)
    }
   }
  }
  return transmit(from,to,packet)
 }
 const post=(to,data)=>people.has(to)&&people.has(self())&&dispatch(self(),to,data)
 function receive(linkId,cmd){
  if(cmd.length!==3)return false
  return host?dispatch(linkId,cmd[1],cmd[2]):dispatch(cmd[1],self(),cmd[2])
 }
 return {post,receive,reset(){invites.clear();recent.clear();history.clear()},sweep}
}

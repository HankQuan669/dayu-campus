import { reader, kid } from './public-keys.json'
import { editor } from '../editor.json'
import { classify, flat, restore } from '../guard.cjs'
import { photoTitle, publicEntry, validatedFolds, boardAccept } from '../mail.cjs'

// 旧版和疑难稿仅收密文。自动审核只取新寄语允许公开的字段，不采纳客户端的审核结果。
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer', 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'" }
const cors = { ...headers, 'Vary':'Origin', 'Access-Control-Expose-Headers':'Retry-After',
  'Access-Control-Allow-Headers':'Content-Type', 'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
  'Access-Control-Max-Age':'3600' }
const answer = (value:unknown, status=200, isPublic=true) =>
  Response.json(value, {status,headers:isPublic?cors:headers})
const bytes = new TextEncoder()
const decode=(s:string)=> Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
const match=/^[\w-]{40,360}\.[\w-]{512}\.[\w-]{16}\.[\w-]{110,5700}\.[\w-]{22}$/
function valid(data:string){
  if(!match.test(data))return false
  try{
    const obj=JSON.parse(atob(data.split('.',1)[0].replaceAll('-','+').replaceAll('_','/')))
    return obj.alg==='RSA-OAEP-256' && obj.enc==='A256GCM' && obj.typ==='dayu.mail.1'
      && obj.kid===kid && Object.keys(obj).length===4
  }catch{return false}
}
async function receipt(data:string){
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(data)))
  return 'DY-'+Array.from(hash.slice(0,8),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
}
// 独立读、审权限，签名绑定目标信箱和完整请求。同一凭证只能使用一次。
async function authorize(request:Request,db:D1Database,raw?:string){
  const edit=raw!==undefined, url=new URL(request.url)
  const auth=/^(DayuEdit|Dayu) ([0-9]{13})\.([a-f0-9-]{36})\.([a-zA-Z0-9_-]{86})$/.exec(request.headers.get('authorization')||'')
  const now=Date.now()
  if(!auth||auth[1]!== (edit?'DayuEdit':'Dayu')||Math.abs(now-Number(auth[2]))>60000)return false
  const message=[edit?'dayu.edit.2':'dayu.read.2',kid,auth[2],auth[3],url.pathname+url.search]
  if(edit)message.push(raw!)
  try{
    const key=await crypto.subtle.importKey('spki',decode(edit?editor:reader),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(auth[4]),bytes.encode(message.join('\n'))))return false
  }catch{return false}
  const [,result]=await db.batch<{bucket:string}>([
    db.prepare('DELETE FROM mail_limits WHERE expires<=?1').bind(now),
    db.prepare('INSERT INTO mail_limits(bucket,hits,expires) VALUES(?1,1,?2) ON CONFLICT(bucket) DO NOTHING RETURNING bucket')
      .bind('used:'+auth[3],Number(auth[2])+60001)
  ])
  return result.results.length===1
}
async function readSmall(r:Request,limit=7500) {
  if(!r.body||Number(r.headers.get('content-length')||0)>limit)return ''
  const stream=r.body.getReader(),buf=new Uint8Array(limit)
  let p=0,expired=false
  const timeout=setTimeout(()=>{expired=true;void stream.cancel().catch(()=>{})},10000)
  try{for(;;){
    const {value,done}=await stream.read()
    if(expired)return ''
    if(done)return new TextDecoder().decode(buf.subarray(0,p))
    if(p+value.length>buf.length){void stream.cancel().catch(()=>{});return ''}
    buf.set(value,p);p+=value.length
  }}finally{clearTimeout(timeout)}
}
async function hash(value:string){
  const bytesOfHash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(value)))
  return Array.from(bytesOfHash,n=>n.toString(16).padStart(2,'0')).join('')
}
const dateAt=(time:number)=>new Date(time+28800000).toISOString().slice(0,10)
async function prepareNote(note:unknown,envelope:string,now:number,automatic:boolean,folds?:unknown){
  const m=restore(note)
  if(automatic&&(classify(m)!=='auto'||(m.writtenOn&&m.writtenOn>dateAt(now+86400000))))return null
  const id=(await hash('dayu.public.1\n'+envelope)).slice(0,32)
  const entry=publicEntry(m,id,dateAt(now))
  const publication=folds===undefined?entry:{...entry,folds:validatedFolds(entry,folds)}
  return {json:JSON.stringify(publication),dedup:await hash(m.shot&&m.body===photoTitle?'camera:'+m.shot:(flat(m.body)||m.body))}
}
// 仅使用平台传入的访问地址。每小时换盐，计数表不记录原址、正文或回执号。
async function allowance(r:Request,db:D1Database,now:number,staff=false,peek=false){
  const address=r.headers.get('CF-Connecting-IP')
  if(!address)return {ok:true,publish:true,wait:60}
  const hour=(Math.floor(now/3600000)+1)*3600000,minute=(Math.floor(now/60000)+1)*60000
  const find='SELECT bucket FROM mail_limits WHERE expires=?1 AND hits=0 LIMIT 1'
  let seed=await db.prepare(find).bind(hour).first<{bucket:string}>()
  if(!seed&&peek)return {ok:true,publish:false,wait:60}
  if(!seed){
    await db.batch([
      db.prepare('DELETE FROM mail_limits WHERE expires<=?1').bind(now),
      db.prepare('INSERT INTO mail_limits(bucket,hits,expires) SELECT ?2,0,?1 WHERE NOT EXISTS('+find+')').bind(hour,crypto.randomUUID())
    ])
    seed=await db.prepare(find).bind(hour).first<{bucket:string}>()
    if(!seed)throw Error('quota')
  }
  const prefix=await hash(seed.bucket+'|'+(staff?'admin':'mail')+'|'+address)
  const hit=(key:string,end:number)=>peek?
    db.prepare('SELECT COALESCE((SELECT hits FROM mail_limits WHERE bucket=?1),0) AS hits').bind(prefix+key):
    db.prepare('INSERT INTO mail_limits(bucket,hits,expires) VALUES(?1,1,?2) '+
    'ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits').bind(prefix+key,end)
  const [a,b]=await db.batch<{hits:number}>([hit('m'+minute,minute),hit('h'+hour,hour)])
  const m=a.results[0].hits,h=b.results[0].hits,over=h>(staff?120:48)
  return {ok:!over&&m<=(staff?12:6),publish:m<=2&&h<=12,wait:Math.max(1,Math.ceil(((over?hour:minute)-now)/1000))}
}
function busy(wait:number,isPublic=true){
  const response=answer({error:'busy'},429,isPublic)
  response.headers.set('Retry-After',String(wait))
  return response
}
async function deliver(request:Request,db:D1Database,automatic=false){
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  if(request.method!=='POST')return answer({error:'method'},405)
  if(!/^text\/plain(?:;|$)/i.test(request.headers.get('content-type')||''))return answer({error:'format'},415)
  const raw=await readSmall(request,automatic?15500:7500)
  let data=raw, note
  if(automatic){
    try{
      const packet=JSON.parse(raw)
      if(packet.schema!=='dayu.auto.1'||packet.allow!==true||
        Object.keys(packet).some(k=>!['schema','allow','envelope','note'].includes(k)))throw Error()
      data=packet.envelope;note=packet.note
    }catch{return answer({error:'format'},400)}
  }
  if(typeof data!=='string'||data.length>7500||!valid(data))return answer({error:'envelope'},400)
  const id=await receipt(data),now=Date.now()
  const rate=await allowance(request,db,now)
  let draft=null
  if(automatic){
    try{draft=await prepareNote(note,data,now,true)}catch{return answer({error:'fields'},400)}
  }
  // 一次写入完成收信和发布。重复信、突发投稿或不确定的文字只留密封包。
  // 已有回执的重试永不改变审核结果，即使换了文字或该信已经撤下。
  const write=db.prepare(
    "INSERT INTO letters(receipt,envelope,received,decision,changed,publication,dedup) "+
    "SELECT ?1,?2,?3,CASE WHEN ok THEN 'auto' WHEN ?6 IS NOT NULL THEN 'held' ELSE 'sealed' END,"+
    "CASE WHEN ok THEN ?3 ELSE 0 END,CASE WHEN ok THEN ?6 END,CASE WHEN ok THEN ?7 END FROM ("+
    "SELECT ?8=1 AND ?6 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM letters WHERE dedup=?7) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE decision='auto' AND changed>?4 LIMIT 1 OFFSET 4) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE decision='auto' AND changed>?5 LIMIT 1 OFFSET 39) AS ok) "+
    "WHERE ?9=1 AND NOT EXISTS(SELECT 1 FROM letters WHERE receipt=?1) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE received>?4 LIMIT 1 OFFSET 39) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE received>?5 LIMIT 1 OFFSET 599) "+
    "ON CONFLICT(receipt) DO NOTHING"
  ).bind(id,data,now,now-60000,now-3600000,draft?.json??null,draft?.dedup??null,+rate.publish,+rate.ok)
  const read=db.prepare('SELECT received, envelope=?1 AS matches, publication FROM letters WHERE receipt=?2').bind(data,id)
  const [,result]=await db.batch<{received:number,matches:number,publication:string|null}>([write,read])
  const row=result.results?.[0]
  if(!row)return busy(rate.ok?60:rate.wait)
  if(!row.matches)return answer({error:'conflict'},409)
  const published=!!draft&&!!row.publication&&row.publication===JSON.stringify({...JSON.parse(draft.json),date:JSON.parse(row.publication).date})
  return answer({schema:'dayu.received.1',receipt:id,received:row.received,...(automatic?{published}:{})})
}
async function list(request:Request,db:D1Database,url:URL){
  if(request.method!=='GET'||!await authorize(request,db))return answer({error:'private'},403,false)
  const columns='SELECT seq,receipt,envelope,received,decision,revision,changed,publication FROM letters WHERE '
  let query:D1PreparedStatement
  if(/^\?receipt=DY-[0-9A-F]{16}$/.test(url.search)){
    query=db.prepare(columns+'receipt=?1').bind(url.searchParams.get('receipt'))
  }else if(/^\?after=[0-9]{1,15}$/.test(url.search)){
    query=db.prepare(columns+'seq>?1 ORDER BY seq ASC LIMIT 25').bind(Number(url.searchParams.get('after')))
  }else return answer({error:'query'},400,false)
  const result=await query.all()
  return answer({schema:'dayu.inbox.1',rows:result.results},200,false)
}
async function board(request:Request,db:D1Database,url:URL){
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  if(request.method!=='GET')return answer({error:'method'},405)
  if(url.search&&!/^\?offset=\d{1,4}$/.test(url.search))return answer({error:'query'},400)
  const offset=Number(url.searchParams.get('offset')||0)
  if(offset>=5000)return answer({error:'query'},400)
  // 旧版页面不支持折叠。分页前先筛掉这些信，保证每一页的条数和游标一致。
  const format=request.headers.get('accept')
  const visible=format===boardAccept?'':" AND json_type(publication,'$.shot') IS NULL"+
    (format==='application/vnd.dayu.board+json'?'':" AND json_type(publication,'$.folds') IS NULL")
  const rows=await db.prepare("SELECT publication FROM letters WHERE publication IS NOT NULL AND decision IN ('auto','manual')"+visible+" ORDER BY changed DESC,seq DESC LIMIT 101 OFFSET ?1")
    .bind(offset).all<{publication:string}>()
  return answer({schema:'dayu.board.1',entries:rows.results.slice(0,100).map(r=>JSON.parse(r.publication)),more:rows.results.length>100&&offset<4900})
}
// 维护者只能对指定密封信的当前版本作决定。旧签名不能重新上架已经撤下的内容。
async function edit(request:Request,db:D1Database){
  const deny=(error:string,status:number)=>answer({error},status,false)
  if(request.method!=='POST'||!request.headers.has('authorization'))return deny('private',403)
  const raw=await readSmall(request,12000)
  if(!raw||!await authorize(request,db,raw))return deny('private',403)
  let p
  try{p=JSON.parse(raw)}catch{return deny('format',400)}
  if(!p||!/^DY-[0-9A-F]{16}$/.test(p.receipt)||typeof p.receipt!=='string'||!Number.isSafeInteger(p.revision)||
    !['manual','manual-folded','withdrawn','blocked','sealed'].includes(p.action))return deny('request',400)
  if((p.action==='manual-folded')!==(p.folds!==undefined))return deny('fields',400)
  if(p.action==='manual-folded')p.action='manual'
  const item=await db.prepare('SELECT envelope,revision,decision FROM letters WHERE receipt=?1').bind(p.receipt)
    .first<{envelope:string,revision:number,decision:string}>()
  if(!item||item.revision!==p.revision||await hash(item.envelope)!==p.version)return deny('conflict',409)
  const published=['auto','manual'].includes(item.decision)
  if(published!==(p.action==='withdrawn')||p.action===item.decision||p.action==='sealed'&&item.decision!=='blocked')return deny('transition',409)
  const now=Date.now()
  let draft=null
  if(p.action==='manual'){
    try{draft=await prepareNote(p.note,item.envelope,now,false,p.folds)}catch{return deny('fields',400)}
  }
  const result=await db.prepare(
    "UPDATE letters SET decision=?1,revision=revision+1,changed=?2,publication=?3,dedup=COALESCE(?4,dedup) "+
    "WHERE receipt=?5 AND revision=?6 AND NOT EXISTS(SELECT 1 FROM letters WHERE dedup=?4 AND receipt!=?5)"
  ).bind(p.action,now,draft?.json??null,draft?.dedup??null,p.receipt,p.revision).run()
  if(result.meta.changes!==1)return deny('duplicate_or_changed',409)
  return answer({schema:'dayu.edit.1',receipt:p.receipt,decision:p.action,revision:p.revision+1},200,false)
}
export async function inbox(request:Request,db:D1Database){
  const url=new URL(request.url),origin=request.headers.get('origin')
  const pub=['/api/deliver','/api/submit','/api/board','/api/health'].includes(url.pathname)
  // 隔离漫游页和 file: 旧版会发 Origin: null。它绝不是身份凭证，只能访问匿名接口。
  if(origin&&origin!==url.origin&&(!pub||!['https://dayucampus.github.io','https://jelsonwang.github.io','null'].includes(origin)))
    return answer({error:'origin'},403,false)
  const result=await dispatch(request,db)
  if(pub&&origin&&result.headers.has('Access-Control-Allow-Methods'))result.headers.set('Access-Control-Allow-Origin',origin)
  return result
}
async function dispatch(request:Request,db:D1Database){
  const url=new URL(request.url)
  try{
    if(url.pathname==='/api/deliver'&&!url.search)return await deliver(request,db)
    if(url.pathname==='/api/submit'&&!url.search)return await deliver(request,db,true)
    if(url.pathname==='/api/board')return await board(request,db,url)
    if(url.pathname==='/api/moderate'&&!url.search||url.pathname==='/api/inbox'){
      const check=await allowance(request,db,Date.now(),true,true)
      if(!check.ok)return busy(check.wait,false)
      const res=url.pathname==='/api/inbox'?await list(request,db,url):await edit(request,db)
      if(res.status===403){
        const rate=await allowance(request,db,Date.now(),true)
        if(!rate.ok)return busy(rate.wait,false)
      }
      return res
    }
    if(url.pathname==='/api/health'&&request.method==='GET'){
      await db.batch([db.prepare('SELECT seq,decision,publication,revision FROM letters LIMIT 0'),db.prepare('SELECT hits FROM mail_limits LIMIT 0')])
      return answer({schema:'dayu.inbox.1',ready:true,kid,auto:'dayu.auto.1'})
    }
    return answer({error:'unknown'},404,false)
  }catch{return answer({error:'unavailable'},503,['/api/deliver','/api/submit','/api/board'].includes(url.pathname))}
}

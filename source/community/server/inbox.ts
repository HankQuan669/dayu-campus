import { reader, kid } from './public-keys.json'
import { editor } from '../editor.json'
import { classify, flat, restore } from '../guard.cjs'
import { publicEntry } from '../mail.cjs'

// 旧版和疑难稿仅收密文。自动审核只取新寄语允许公开的字段，不采纳客户端的审核结果。
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer', 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'" }
const cors = { ...headers, 'Access-Control-Allow-Origin':'*',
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
async function canRead(r:Request,url:URL) {
  const m=/^Dayu ([0-9]{13})\.([a-zA-Z0-9_-]{86})$/.exec(r.headers.get('authorization')||'')
  if(!m||Math.abs(Date.now()-Number(m[1]))>120000)return false
  try {
    const k=await crypto.subtle.importKey('spki',decode(reader),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
    return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,decode(m[2]),
      bytes.encode('dayu.read.1\n'+m[1]+'\n'+url.pathname+url.search))
  }catch{return false}
}
async function readSmall(r:Request,limit=7500) {
  if(!r.body||Number(r.headers.get('content-length')||0)>limit)return ''
  const stream=r.body.getReader(),buf=new Uint8Array(limit)
  let p=0
  for(;;){
    const {value,done}=await stream.read()
    if(done)return new TextDecoder().decode(buf.subarray(0,p))
    if(p+value.length>buf.length){void stream.cancel().catch(()=>{});return ''}
    buf.set(value,p);p+=value.length
  }
}
async function hash(value:string){
  const bytesOfHash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(value)))
  return Array.from(bytesOfHash,n=>n.toString(16).padStart(2,'0')).join('')
}
const dateAt=(time:number)=>new Date(time+28800000).toISOString().slice(0,10)
async function prepareNote(note:unknown,envelope:string,now:number,automatic:boolean){
  const m=restore(note)
  if(automatic && classify(m)!=='auto')return null
  const id=(await hash('dayu.public.1\n'+envelope)).slice(0,32)
  const entry=publicEntry(m,id,dateAt(now))
  return {json:JSON.stringify(entry),dedup:await hash(flat(m.body)||m.body)}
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
    "SELECT ?6 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM letters WHERE dedup=?7) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE decision='auto' AND changed>?4 LIMIT 1 OFFSET 4) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE decision='auto' AND changed>?5 LIMIT 1 OFFSET 39) AS ok) "+
    "WHERE NOT EXISTS(SELECT 1 FROM letters WHERE receipt=?1) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE received>?4 LIMIT 1 OFFSET 39) "+
    "AND NOT EXISTS(SELECT 1 FROM letters WHERE received>?5 LIMIT 1 OFFSET 599) "+
    "ON CONFLICT(receipt) DO NOTHING"
  ).bind(id,data,now,now-60000,now-3600000,draft?.json??null,draft?.dedup??null)
  const read=db.prepare('SELECT received, envelope=?1 AS matches, publication FROM letters WHERE receipt=?2').bind(data,id)
  const [,result]=await db.batch<{received:number,matches:number,publication:string|null}>([write,read])
  const row=result.results?.[0]
  if(!row)return answer({error:'busy'},429)
  if(!row.matches)return answer({error:'conflict'},409)
  const published=!!draft&&!!row.publication&&row.publication===JSON.stringify({...JSON.parse(draft.json),date:JSON.parse(row.publication).date})
  return answer({schema:'dayu.received.1',receipt:id,received:row.received,...(automatic?{published}:{})})
}
async function list(request:Request,db:D1Database,url:URL){
  if(request.method!=='GET'||!await canRead(request,url))return answer({error:'private'},403,false)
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
  const rows=await db.prepare("SELECT publication FROM letters WHERE publication IS NOT NULL AND decision IN ('auto','manual') ORDER BY changed DESC,seq DESC LIMIT 101 OFFSET ?1")
    .bind(offset).all<{publication:string}>()
  return answer({schema:'dayu.board.1',entries:rows.results.slice(0,100).map(r=>JSON.parse(r.publication)),more:rows.results.length>100&&offset<4900})
}
// 维护者只能对指定密封信的当前版本作决定。旧签名不能重新上架已经撤下的内容。
async function edit(request:Request,db:D1Database){
  const deny=(error:string,status:number)=>answer({error},status,false)
  const auth=/^DayuEdit (\d{13})\.([A-Za-z0-9_-]{86})$/.exec(request.headers.get('authorization')||'')
  if(request.method!=='POST'||!auth||Math.abs(Date.now()-Number(auth[1]))>120000)return deny('private',403)
  const raw=await readSmall(request,12000)
  const key=await crypto.subtle.importKey('spki',decode(editor),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(auth[2]),bytes.encode('dayu.edit.1\n'+auth[1]+'\n'+raw)))return deny('private',403)
  let p
  try{p=JSON.parse(raw)}catch{return deny('format',400)}
  if(!p||!/^DY-[0-9A-F]{16}$/.test(p.receipt)||typeof p.receipt!=='string'||!Number.isSafeInteger(p.revision)||
    !['manual','withdrawn','blocked','sealed'].includes(p.action))return deny('request',400)
  const item=await db.prepare('SELECT envelope,revision,decision FROM letters WHERE receipt=?1').bind(p.receipt)
    .first<{envelope:string,revision:number,decision:string}>()
  if(!item||item.revision!==p.revision||await hash(item.envelope)!==p.version)return deny('conflict',409)
  const published=['auto','manual'].includes(item.decision)
  if(published!==(p.action==='withdrawn')||p.action===item.decision||p.action==='sealed'&&item.decision!=='blocked')return deny('transition',409)
  const now=Date.now()
  let draft=null
  if(p.action==='manual'){
    try{draft=await prepareNote(p.note,item.envelope,now,false)}catch{return deny('fields',400)}
  }
  const result=await db.prepare(
    "UPDATE letters SET decision=?1,revision=revision+1,changed=?2,publication=?3,dedup=COALESCE(?4,dedup) "+
    "WHERE receipt=?5 AND revision=?6 AND NOT EXISTS(SELECT 1 FROM letters WHERE dedup=?4 AND receipt!=?5)"
  ).bind(p.action,now,draft?.json??null,draft?.dedup??null,p.receipt,p.revision).run()
  if(result.meta.changes!==1)return deny('duplicate_or_changed',409)
  return answer({schema:'dayu.edit.1',receipt:p.receipt,decision:p.action,revision:p.revision+1},200,false)
}
export async function inbox(request:Request,db:D1Database){
  const url=new URL(request.url)
  try{
    if(url.pathname==='/api/deliver'&&!url.search)return await deliver(request,db)
    if(url.pathname==='/api/submit'&&!url.search)return await deliver(request,db,true)
    if(url.pathname==='/api/board')return await board(request,db,url)
    if(url.pathname==='/api/moderate'&&!url.search)return await edit(request,db)
    if(url.pathname==='/api/inbox')return await list(request,db,url)
    if(url.pathname==='/api/health'&&request.method==='GET'){
      await db.prepare('SELECT seq,decision,publication,revision FROM letters LIMIT 0').all()
      return answer({schema:'dayu.inbox.1',ready:true,kid,auto:'dayu.auto.1'})
    }
    return answer({error:'unknown'},404,false)
  }catch{return answer({error:'unavailable'},503,['/api/deliver','/api/submit','/api/board'].includes(url.pathname))}
}

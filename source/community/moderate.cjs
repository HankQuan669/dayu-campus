'use strict'
// 只能在维护者的电脑打开。管理页无法提交新正文，只能按回执号和版本处理已有密封信。
const {readFileSync}=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const http=require('node:http'),{spawn}=require('node:child_process')
const {openKey}=require('./key.cjs')
const {reader,validRef,openEditor}=require('./reader.cjs')
const {openLetter}=require('./review.cjs')
const {classify,extract,flat}=require('./guard.cjs')
const {decode}=require('../camera/negative.cjs')
const {readBoard,validatedFolds,photoTitle}=require('./mail.cjs')
const {archives}=require('./validate.cjs')
const {origin}=require('./service.json')
const versionOf=s=>crypto.createHash('sha256').update(s).digest('hex')
const why={
 auto:'符合公开规则，等待人工确认',manual:'旧版或地点稿件，请核对原意',
 invalid:'格式需要检查',unknown:'含有规则不认识的词，请留意人名、隐私和广告',
 signature:'昵称、日期或其他信息需要确认',privacy:'可能包含个人信息或外链',
 blocked:'疑似广告、辱骂或要求改变审核结果的文字',context:'请确认与校园有关',
 unusual:'篇幅、标点或重复文字需要确认'
}
function signedCommand(key,p,time=Date.now()){
 const body=JSON.stringify(p)
 const nonce=crypto.randomUUID()
 const data=['dayu.edit.2',require('./server/public-keys.json').kid,time,nonce,'/api/moderate',body].join('\n')
 const signature=crypto.sign('sha256',Buffer.from(data),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 return {method:'POST',headers:{'Content-Type':'application/json',Authorization:'DayuEdit '+time+'.'+nonce+'.'+signature},body,redirect:'error',cache:'no-store'}
}
const allowed={sealed:['manual','blocked'],held:['manual','blocked'],auto:['withdrawn'],manual:['withdrawn'],blocked:['sealed'],withdrawn:['manual']}
function mailbox({box=reader(),key=openKey(),editKey=openEditor(),url=origin,archive=archives().rows}={}){
 const addr=new URL(url)
 if(addr.origin!==url||url!==origin&&addr.hostname!=='127.0.0.1')throw Error('请核对收件地址')
 const dedup=r=>r.shot&&r.body===photoTitle?'camera:'+r.shot:flat(r.body)
 const known=new Set(archive.map(r=>r.id)),knownBodies=new Set(archive.filter(r=>r.type==='note').map(dedup))
 let current=new Map()
 async function load(){
  const next=new Map(),items=[],seen=new Set(known)
  for await(const row of box.each()){
   const {receipt,decision,revision,received,envelope}=row
   if(!Object.hasOwn(allowed,decision)||!Number.isSafeInteger(revision))throw Error('请更新信箱服务')
   const version=versionOf(envelope),published=decision==='auto'||decision==='manual'
   let m,id,problem=false
   try{
    const opened=await openLetter(envelope,key)
    id=opened.id;m=opened.content
   }catch{problem=true}
   if(!published&&id&&known.has(id))continue
   const duplicate=m?.type==='note'&&knownBodies.has(dedup(m))
   let view=m?extract(m):{}
   if(published){
    const r=readBoard({schema:'dayu.board.1',entries:[JSON.parse(row.publication)]})[0]
    view=extract(r)
    if(!m||JSON.stringify(view)!==JSON.stringify(extract(m)))problem=true
    if(r.folds)view.folds=r.folds
   }
   const reason=problem?'信封无法核对，请查看原始密封件':duplicate?'与以往收录的寄语重复':seen.has(id)?'重复的信件编号':
    decision==='auto'?'按规则公开':decision==='manual'?'维护者已确认':decision==='withdrawn'?'已从网页撤下':
    decision==='blocked'?'已搁置，不会公开':decision==='held'?'与其他寄语重复或遇到集中投稿':why[classify(m)]
   const grade=classify(m)
   // 维护者明确移回的信保留风险提示，但不要又被相同的规则送回拦截栏。
   const restored=decision==='sealed'&&revision>0
   const group=published?'public':decision==='withdrawn'?'withdrawn':decision==='blocked'||!restored&&(grade==='blocked'||duplicate)?'blocked':
    m?.type==='place'?'place':'pending'
   const ok=m&&m.type==='note'&&!problem&&!duplicate&&!seen.has(id)&&!Object.hasOwn(m,'site')
   if(id)seen.add(id)
   const actions=allowed[decision].filter(a=>a!=='manual'||ok)
   const shot=decode(view.shot)
   const spot=shot?[shot.site==='new'?'新校区':'老校区',shot.sky.date,Math.floor(shot.sky.minute/60)+'时'+shot.sky.minute%60+'分',shot.model].join(' · '):''
   const item={receipt,revision,received,group,reason,...view,actions,warning:grade==='blocked'||grade==='privacy',
    dot:!!ok&&group==='pending'&&grade!=='privacy'&&grade!=='blocked',location:spot?'附校园风景 · '+spot:m?.type==='place'?[m.site==='new'?'新校区':'老校区',m.room||m.spot].join(' · '):''}
   items.unshift(item)
   next.set(receipt,{version,item})
  }
  current=next
  return items
 }
 async function edit({receipt,revision,action,folds}){
  const letter=current.get(receipt)
  if(!validRef(receipt)||!letter||letter.item.revision!==revision||!letter.item.actions.includes(action))throw Error('请刷新后确认当前版本')
  const command={receipt,revision,action,version:letter.version}
  if(action==='manual')command.note=extract(letter.item)
  if(folds!==undefined){
   if(!command.note)throw Error('仅公开时能标注选段')
   command.folds=validatedFolds({...command.note,type:'note'},folds)
   // 旧收件端不认识该指令时会拒绝，避免忽略标记后直接展示。
   command.action='manual-folded'
  }
  const result=await fetch(url+'/api/moderate',{...signedCommand(editKey,command),signal:AbortSignal.timeout(20000)})
  if(!result.ok)throw Error(result.status===409?'内容重复或状态已变化，请刷新。':'操作尚未确认，请刷新。')
  const ack=await result.json()
  if(ack.schema!=='dayu.edit.1'||ack.receipt!==receipt||ack.decision!==action||ack.revision!==revision+1)throw Error('回执异常')
  current.delete(receipt)
  return {ok:true}
 }
 return {load,edit}
}
async function panel(api){
 const token=crypto.randomBytes(32).toString('hex')
 const assets=new Map([['/',['panel.html','text/html']],['/panel.css',['panel.css','text/css']],['/panel.js',['panel.js','text/javascript']]])
 let timer,url='',active=false
 const server=http.createServer(async(req,res)=>{
  const send=(code,body,mime='application/json')=>{
   res.writeHead(code,{'content-type':mime+'; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
   res.end(mime==='application/json'?JSON.stringify(body):body)
  }
  if('http://'+req.headers.host!==url)return send(403,{})
  if(req.method==='GET'&&assets.has(req.url)){
   const [file,mime]=assets.get(req.url)
   return send(200,readFileSync(path.join(__dirname,file)),mime)
  }
  if(req.method!=='POST'||req.headers.origin!==url||req.headers.authorization!=='Bearer '+token||
   req.headers['content-type']!=='application/json'||!['/list','/act','/exit'].includes(req.url))return send(403,{})
  if(active)return send(409,{error:'上一项操作还在进行。'})
  active=true
  try{
   if(req.url==='/exit'){send(200,{ok:true});close();return}
   timer.refresh()
   if(req.url==='/list')return send(200,{items:await api.load()})
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>2400)return send(413,{})}
   const data=JSON.parse(body)
   if(!['action,receipt,revision','action,folds,receipt,revision'].includes(Object.keys(data).sort().join(',')))return send(400,{})
   return send(200,await api.edit(data))
  }catch(e){
   send(409,{error:req.url==='/list'?'读取未完成，请检查网络、系统时间和本机收件凭据。':'未确认成功。可能是重复稿件、版本已变化或网络中断，请刷新后核对。'})
  }finally{active=false}
 })
 function close(){clearTimeout(timer);server.close()}
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
 url='http://127.0.0.1:'+server.address().port
 timer=setTimeout(close,30*60*1000)
 return {url:url+'/#'+token,close}
}
if(require.main===module){
 ;(async()=>{
  const page=await panel(mailbox())
  const win=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Start-Process -FilePath '"+page.url+"'"],{windowsHide:true,stdio:'ignore'})
  win.once('error',()=>{console.error('未能启动默认浏览器。');page.close()})
  console.log('校友信箱管理页已在本机启动。关闭此窗口即可退出，30 分钟无操作会自动关闭。')
 })().catch(()=>{console.error('无法启动，请先检查收件钥匙、管理凭据及 Node.js。');process.exitCode=1})
}
module.exports={signedCommand,mailbox,panel,versionOf}

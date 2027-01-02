import {paperChoices} from './leaflet.js'
import {stamp} from './postmark.js'
import {readTools} from './reader-art.js'
import {specialLetters,showOriginal} from './special.js'
import {drawLetters,isOriginal} from './draw.cjs'
import gallery from './gallery.json'
import records from './records.json'
import {locations,locate,caption} from './catalog.js'
import {readFile,readContent,kinds,noteLimit,placeLimit} from './mail.cjs'
import {consent} from './guard.cjs'
import {signatureHint,byline} from './byline.js'
import {foldedName} from './surname.cjs'
import {letterFeed,unfold} from './board.js'
import {letterFilter,letterTally,isExcerpt,nameOfExcerpt,excerptLabel,showExcerpt} from './memoir.js'
import {readNote,writingGrid} from './manuscript.js'
import {locationOf,readJSON,idOf} from '../rooms/replies.js'
import {stationery,outbox} from './deliver.js'

const $=id=>document.getElementById(id)
$('letterMark').insertAdjacentHTML('beforeend',stamp)
const repo='DayuCampus/dayu-campus',hub='https://github.com/'+repo
const route=(place,mode='still')=>'./scene.html?'+mode+'=1#'+locate(place).hash
function node(tag,cls='',text=''){
 const n=document.createElement(tag)
 if(cls)n.className=cls
 n.textContent=text
 return n
}
function link(title,href,cls='text'){
 const a=node('a',cls,title)
 a.href=href
 a.rel='noopener noreferrer'
 a.target='_blank'
 return a
}
function img(id,alt){
 const image=node('img')
 image.src='./film/'+id+'.webp'
 image.alt=alt
 image.loading='lazy'
 return image
}
const text=(id,t)=>$(id).textContent=t
function status(id,t,failed=false){
 text(id,t);$(id).toggleAttribute('data-failed',failed)
}
const displayTime=()=>new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
let page='',galleryName='',frame=0
const sceneFor=id=>({site:'old',spot:'view-'+id})
function showGallery(name,index=0){
 const {scenes,title,intro}=gallery[name]
 if(galleryName!==name){
  galleryName=name
  text('title',title);text('summary',intro)
  document.querySelectorAll('[data-gallery]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gallery===name))
  $('steps').replaceChildren(...scenes.map(([id,place],j)=>{
   const b=node('button')
   b.append(img(id,''),node('span','',String(j+1).padStart(2,'0')),place)
   b.onclick=()=>showGallery(name,j)
   return b
  }))
 }
 frame=(index+scenes.length)%scenes.length
 const [id,place,description]=scenes[frame]
 $('view').src='./film/'+id+'.webp';$('view').alt=place+'，三维校园画面'
 text('place',place);text('counter',(frame+1)+' / '+scenes.length);text('caption',description)
 Array.from($('steps').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===frame))
 $('walk').href='./scene.html?walk=1#old/walk/'+name
 $('stay').href=route(sceneFor(id))
 $('suggest').href='?site=old&spot=view-'+id+'#add'
}
$('prev').onclick=()=>showGallery(galleryName,frame-1)
$('next').onclick=()=>showGallery(galleryName,frame+1)
document.querySelectorAll('[data-gallery]').forEach(b=>b.onclick=()=>showGallery(b.dataset.gallery))

function credits(){
 if($('records').childElementCount)return
 for(const r of records){
  const article=node('article'),place=r.room?{site:'old',room:r.room}:sceneFor(r.view)
  const links=node('div','recordLinks')
  links.append(link('到现场看看 ↗',route(place)))
  for(const commit of r.commits||[])links.append(link(commit,hub+'/commit/'+commit,'commit'))
  article.append(img(r.view||r.room,r.title),node('small','',r.where+'　/　'+r.author),
    node('h3','',r.title),node('p','',r.text),links)
  $('records').append(article)
 }
}
$('formTitle').insertAdjacentHTML('afterend',signatureHint)
$('noteKinds').insertAdjacentHTML('beforebegin',signatureHint)
function card(r){
 const entry=node('article','entry'),meta=node('div','meta')
 if(isExcerpt(r)){
  const paper=node('div')
  meta.append(node('b','',nameOfExcerpt(r)),node('small','memoirMark',excerptLabel(r)))
  entry.append(meta,paper)
  showExcerpt(paper,r)
  entry.append(readTools(r,paper,excerptLabel(r)))
  return entry
 }
 meta.append(byline(node('b',''),r))
 if(r.type!=='note'||r.writtenOn)meta.append(node('time','',r.type==='note'?'收录于 '+r.date:r.date))
 entry.append(meta)
 if(r.type==='note'){
  const body=node('div')
  entry.append(body)
  readNote(body,r)
  entry.append(readTools(r,body))
  return entry
 }
 entry.append(node('p','',r.body))
 if(r.guess)entry.append(node('small','sub','部分细节为模糊记忆'))
 const chips=node('div','chips')
 chips.append(link(caption(r)+' ↗',route(r)))
 entry.append(chips)
 return entry
}
function empty(title,description){
 const e=node('div','empty')
 e.append(node('h3','',title),node('p','',description))
 return e
}
const feed=letterFeed('./community.json',refreshFeed,r=>{if(r.type==='place')locate(r)})
const inbox=feed.data
let shown=8,addedCount=6,issueTime=0,syncing=false
const cards=new WeakMap()
function readyCard(row){
 if(row.folds||foldedName(row.alias))return card(row)
 if(!cards.has(row))cards.set(row,card(row))
 return cards.get(row)
}
const special=specialLetters($('boardLetters'))
const args=new URLSearchParams(location.search),from=args.get('from')
const collection=letterFilter($('noteKinds'),$('filter'),()=>{
 reading=null;shown=8;listBoard()
},['memoir','press'].includes(from)?from:'all')
function listBoard(){
 const notes=collection.items(inbox.entries)
 const filtered=collection.find(notes)
 const query=$('filter').value.trim()
 const pinned=collection.kind==='all'&&!reading?special.pinned(query):null
 const featured=Number(!!pinned)
 $('randomNote').disabled=!notes.length
 if(reading)return
 $('more').textContent='再看一些'
 $('notes').replaceChildren(...filtered.slice(0,shown-featured).map(readyCard))
 if(pinned)$('notes').prepend(pinned)
 $('more').hidden=shown>=filtered.length+featured
 if(!filtered.length&&!featured&&(!inbox.pending||collection.curated))$('notes').append(notes.length?empty('没有找到这一条','试试标题、作者、正文或年份。'):
    collection.kind==='mine'?empty('还没有找到已公开的信','未收到回执或还在审核的信，请到写信区的本机信夹查看。'):
    empty('当年在食堂，你最常排哪一队？','还没有公开的留言。写一段你在余中的日子，等下一位同学来读。'))
 const edits=inbox.entries.filter(r=>r.type==='place')
 $('added').replaceChildren(...edits.slice(0,addedCount).map(card))
 $('morePlaces').hidden=edits.length<=addedCount
 if(!edits.length)$('added').append(empty('再添一笔','你熟悉的那扇门、那棵树，或者一段走过许多次的路，都能帮大家把校园补完整。'),link('去补充细节','./join.html#add'))
 const stamp=inbox.time?new Date(inbox.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):''
 const count=(query?'找到 ':'共 ')+letterTally(filtered.length,pinned,collection.kind)
 const only=collection.curated
 $('state').toggleAttribute('data-loading',inbox.pending&&!only)
 const fail=inbox.failed||inbox.partial
 status('state',only?count+(collection.kind==='press'?'　·　点篇名读原文':'　·　摘自腾讯文档'):inbox.pending?count+'　·　正在取信…':
  inbox.failed?inbox.time?'暂时没有连上，保留上次打开的内容。':'来信暂时无法载入，仍可阅读回忆录和校园剪报。':
  inbox.partial?count+'　·　部分来信未取到，已保留可读内容。':count+(stamp?'　·　'+stamp+' 更新':''),!only&&fail)
 status('addedState',inbox.failed?'暂时没有连上，保留已有内容。':'共 '+edits.length+' 条校友补充'+(stamp?'　·　'+stamp+' 更新':''),inbox.failed)
}
async function loadJSON(url){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000)
 try{
  const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:abort.signal,referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error(String(res.status))
  return await res.json()
 }finally{clearTimeout(timeout)}
}
function refreshFeed(){
 $('reload').disabled=inbox.pending
 if(!reading)listBoard()
}
function reload(force=false){
 if(force)feed.cancel()
 if(inbox.pending)return
 feed.load(force)
 if(!inbox.pending)return
 collection.load(false)
 refreshFeed()
}
async function activity(force=false){
 if(syncing||!force&&Date.now()-issueTime<120000)return
 syncing=$('sync').disabled=true
 status('recentStatus','正在读取最新进度…')
 issueTime=Date.now()
 try{
  const rows=await loadJSON('https://api.github.com/repos/'+repo+'/issues?state=all&sort=updated&direction=desc&per_page=30')
  if(!Array.isArray(rows))throw Error()
  // 只显示编号和状态。未审核标题、正文、作者及外部链接一律留在 GitHub。
  const items=rows.filter(r=>Number.isSafeInteger(r?.number)&&r.number>0&&['open','closed'].includes(r.state))
  $('recent').replaceChildren(...items.slice(0,8).map(r=>{
   const pr=!!r.pull_request
   const a=link((pr?'代码提案':'议题')+' #'+r.number,hub+(pr?'/pull/':'/issues/')+r.number,'activity')
   a.append(node('span','',pr&&r.pull_request.merged_at?'已合并':r.state==='open'?'进行中':'已关闭'))
   return a
  }))
  status('recentStatus',items.length?'最近更新　·　'+displayTime():'目前还没有公开议题或提案。')
 }catch{
  status('recentStatus','暂时连不上 GitHub。可稍后刷新，或从下方链接查看。',true)
 }finally{syncing=$('sync').disabled=false}
}
function refresh(){
 if(document.hidden)return
 if(page==='board'||page==='progress')reload()
 if(page==='progress')activity()
}
$('more').onclick=()=>{reading=null;shown+=8;listBoard()}
$('morePlaces').onclick=()=>{addedCount+=6;listBoard()}
let lastNote,reading
const draw=drawLetters()
$('randomNote').disabled=true
$('randomNote').onclick=()=>{
 const all=collection.items(inbox.entries)
 if(!all?.length)return
 const r=draw(all,collection.kind,lastNote)
 if(!r)return
 lastNote=reading=r.id;$('filter').value=''
 showNote(r)
}
function showNote(r){
 $('state').removeAttribute('data-loading')
 $('state').removeAttribute('data-failed')
 const original=isOriginal(r)
 $('notes').replaceChildren(original?showOriginal(r):readyCard(r))
 unfold($('notes').firstElementChild)
 text('state',original?'ChatGPT 小笺':isExcerpt(r)?'抽到一篇摘选':'抽到一封校友来信')
 $('more').hidden=false;text('more','返回列表')
}
$('filter').oninput=()=>{reading=null;shown=8;listBoard()}
$('reload').onclick=()=>reload(true)
$('sync').onclick=()=>{activity(true);reload(true)}
document.addEventListener('visibilitychange',refresh)
window.addEventListener('focus',refresh)
setInterval(refresh,120000)

const drafts=new Map()
let generation=0,imported=[]
const sealDraft={board:stationery(),add:stationery()}
const destination={site:args.get('site')==='new'?'new':'old',room:args.get('room')||'',spot:args.get('spot')||''}
const note=()=>page==='board'
const editor=writingGrid($('body'),$('sender'),$('limit'))
const paper=paperChoices($('compose'),'allowText',editor)
const placeTip=$('postTip').textContent
function pickSite(site,spot=''){
 $('site').value=site
 const groups=new Map()
 for(const [key,p] of locations.get(site)){
  if(!groups.has(p.group)){
   const group=node('optgroup')
   group.label=p.group;groups.set(p.group,group)
  }
  groups.get(p.group).append(new Option(p.name,key))
 }
 $('spot').replaceChildren(...groups.values())
 $('spot').value=locations.get(site).has(spot)?spot:''
}
function where(){
 if(note())return {}
 const room=idOf($('room').value)
 return locate({site:$('site').value,room,spot:room?'':$('spot').value})
}
function updateSelected(){
 if(!note())text('limit',$('body').value.length+' / '+$('body').maxLength)
 if(note()){$('check').removeAttribute('href');text('selected','');return}
 try{
  const loc=where()
  status('selected',caption(loc))
  $('check').href=route(loc);$('check').hidden=false
 }catch(e){
  $('check').hidden=true;status('selected',e.message,true)
 }
}
function focusForm(){
 $('composer').scrollIntoView({block:'start'})
 $('composer').focus({preventScroll:true})
}
$('toWrite').onclick=focusForm
function snapshot(){
 const d={guess:$('guess').checked}
 if(note()){d.contact=$('contact').value;d.title=editor.title.value;d.writtenOn=editor.writtenOn.value}
 for(const k of ['site','spot','room','body','evidence','year','alias'])d[k]=$(k).value
 return d
}
function formError(e){
 $('error').hidden=!e;text('error',e||'')
}
function readyToPost(){
 paper.ready()
 $('seal').disabled=$('spare').disabled=false
 text('seal','投信');text('spare','备用投递')
}
function resetDelivery(){
 generation++
 dispatch.reset()
 text('preview','');text('signature','');text('relayStatus','')
 $('preview').classList.remove('manuscript','examPaper')
 $('envelopeFile').value='';$('sentPaper').open=false
 readyToPost()
 $('delivery').hidden=true;$('compose').hidden=false;$('relay').hidden=false;$('relay').open=false
}
function showWriter(){
 resetDelivery();formError('')
 const board=note()
 $('feed').hidden=!board;$('toWrite').hidden=!board;$('placeHelp').hidden=board
 text('writingTitle',board?'校友留言板':'补上一处细节')
 text('alternative',board?'去补充细节 →':'去留言板 →')
 $('alternative').href=board?'#add':'#board'
 $('letterMark').hidden=!board
 $('composer').classList.toggle('stationery',board)
 $('writing').classList.toggle('isBoard',board)
 text('aliasTitle',board?'昵称':'署名')
 text('yearTitle',board?'其他信息':'年份或届别')
 $('year').placeholder=board?'':'如 2022 届'
 $('alias').placeholder=board?'':'选填，可用昵称'
 $('contact').closest('label').hidden=!board
 $('contact').disabled=!board
 text('postTip',board?'昵称、联系方式和其他信息均可选填。联系方式只随密封信交给维护者。请勿在题目或正文中填入联系方式、学号或他人的个人信息。':placeTip)
 text('ask',board?'亲爱的余中校友，':'你记得这里是什么样子？')
 text('formTitle',board?'写一封寄语':'把细节写下来')
 $('body').maxLength=board?noteLimit:placeLimit
 $('body').placeholder=board?'亲爱的余中校友，':'请描述具体的方向、位置和用途。'
 text('allowText',board?consent:'投递即同意审核后公开署名、年份、地点和正文，含公开仓库。主站未回执时，自动由 Formspree 转寄密文。')
 $('addLocation').hidden=$('proof').hidden=$('uncertain').hidden=board
 const data=drafts.get(page)||(board?{}:destination)
 if(!board)pickSite(data.site,data.spot)
 for(const k of ['room','body','evidence','year','alias','contact'])$(k).value=data[k]||''
 $('guess').checked=!!data.guess
 editor.title.value=data.title||''
 editor.writtenOn.value=data.writtenOn||''
 editor(board)
 paper.sync(board)
 updateSelected()
}
$('site').onchange=()=>{pickSite($('site').value);$('room').value='';updateSelected()}
$('spot').onchange=()=>{$('room').value='';updateSelected()}
$('room').oninput=()=>{
 if($('room').value.trim())$('spot').value=''
 const cell=locationOf($('room').value)
 if(cell&&cell.building.site!==$('site').value)pickSite(cell.building.site)
 updateSelected()
}
$('compose').oninput=()=>{
 generation++;readyToPost()
 formError('')
 updateSelected()
}
async function inputFile(control,max){
 const file=control.files[0]
 if(!file||file.size>max)throw Error('文件为空或太大。请使用项目导出的 JSON 文件。')
 return file.text()
}
$('roomFile').onchange=async()=>{
 imported=[];$('chooseRow').hidden=$('insert').hidden=true
 try{
  imported=readJSON(await inputFile($('roomFile'),5e6))
  if(!imported.length)throw Error()
  $('rows').replaceChildren(...imported.map((r,i)=>new Option([r.id,r.year,(r.usage||r.detail).slice(0,30)].filter(Boolean).join(' · '),String(i))))
  $('chooseRow').hidden=$('insert').hidden=false
  status('importStatus','读到 '+imported.length+' 条。选中一条后点“填入这条标注”，再检查正文。')
 }catch{status('importStatus','没有找到可用的标注。请使用在房间图上导出的回忆 JSON 文件。',true)}
}
$('insert').onclick=()=>{
 const r=imported[Number($('rows').value)]
 if(!r)return
 if(($('body').value.trim()||$('year').value.trim())&&!confirm('用选中的标注替换表单里的房间、年份和正文吗？'))return
 pickSite(locationOf(r.id).building.site)
 $('room').value=r.id;$('year').value=r.year
 $('body').value=[r.usage,r.detail].filter(Boolean).join('。')
 $('guess').checked=r.guess;$('evidence').value=''
 updateSelected();formError('');focusForm()
}
const dispatch=outbox($('sendStatus'),{
 backId:'edit',onRecord:collection.record,
 onSent(relay,published){
  if(relay)return
  if(published)reload(true)
  sealDraft[page]=stationery()
  if(paper.active()){paper.sent();return}
  if(note()){editor.sent();paper.resetStyle()}
  drafts.delete(page)
  for(const id of ['body','alias','year','evidence','contact'])$(id).value=''
  $('guess').checked=false
  editor.title.value=''
  editor(note())
  updateSelected()
 },
 onBack(){resetDelivery();if(note())editor.refresh();focusForm()}
})
function deliver(token,m,backup=false){
 text('envelopeInfo',m?.type==='note'?'校友寄语':m?caption(m)+(m.guess?' · 有些细节记不太准':''):'')
 text('signature',m?[m.alias||'一位校友',m.year].filter(Boolean).join('　·　'):'')
 $('sentPaper').hidden=!m;$('preview').hidden=!m
 if(m?.type==='note'){readNote($('preview'),m);paper.attach($('preview'),m)}
 else text('preview',m?.body||'')
 dispatch.start(token,!m,m,backup)
 $('delivery').hidden=false;$('relay').hidden=true;$('compose').hidden=true
 focusForm()
}
$('compose').onsubmit=async e=>{
 e.preventDefault()
 if($('seal').disabled)return
 formError('')
 const own=++generation,backup=e.submitter===$('spare')
 $('spare').disabled=$('seal').disabled=true;text(backup?'spare':'seal','密封中…')
 try{
  const d=snapshot(),loc=where()
  for(const k of ['site','room','spot'])delete d[k]
  const m=paper.active()?paper.compose():readContent(paper.style({...d,...loc,schema:'dayu.mail.1',type:note()?'note':'place',guess:!note()&&d.guess,allow:true}))
  const token=await sealDraft[page](m)
  if(generation===own)deliver(token,m,backup)
 }catch(e){if(generation===own)formError(e.message)}
 finally{if(generation===own){readyToPost()}}
}
$('envelopeFile').onchange=async()=>{
 const own=++generation
 try{
  const token=readFile(JSON.parse(await inputFile($('envelopeFile'),16000)))
  if(generation===own)deliver(token,null)
 }catch{status('relayStatus','请选择共建簿导出的密封文件，后缀是 .sealed.json。',true)}
}
collection.load(false)
function navigate(){
 paper.cancel()
 const letter=special.match(location.hash)
 if(letter==='author'&&location.hash==='#letter-chatgpt')history.replaceState(null,'','#letter-author')
 const value=letter?'board':location.hash.slice(1),next=['board','add','progress'].includes(value)?value:'home'
 function showLetter(){
  $('writing').classList.toggle('letterOpen',!!letter)
  const title=special.show(letter,true)
  document.title=(title||document.querySelector('nav [aria-current]').textContent)+' · 余中共建簿'
 }
 if(page===next){
  const back=page==='board'&&!letter&&special.active
  showLetter()
  if(back){
   listBoard()
   const target=$('notes').querySelector('.pinnedLetter')||$('noteKinds')
   target.scrollIntoView({block:'start'})
   target.focus({preventScroll:true})
  }
  return
 }
 if(page==='board'||page==='add'){drafts.set(page,snapshot());resetDelivery()}
 page=next
 document.querySelectorAll('[data-page]').forEach(s=>s.hidden=s.dataset.page!==page)
 document.querySelectorAll('nav a').forEach(a=>{
  if(a.hash==='#'+page)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 $('writing').hidden=page!=='add'&&page!=='board'
 if(!$('writing').hidden)showWriter()
 if(page==='home')showGallery(galleryName||'axis',frame)
 if(page==='progress')credits()
 if(page==='board'&&inbox.time)listBoard()
 window.scrollTo(0,0)
 showLetter()
 refresh()
 if(page==='board'&&!letter&&args.get('recover')==='1'){
  editor.recover();requestAnimationFrame(()=>{if(page==='board'&&!special.active)focusForm()})
 }else if(page==='board'&&!letter&&collection.curated){
  requestAnimationFrame(()=>{if(page==='board'&&!special.active)$('feed').querySelector('.feedHead').scrollIntoView({block:'start'})})
 }
}
window.addEventListener('hashchange',navigate)
navigate()

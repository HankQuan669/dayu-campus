import {paperChoices} from './leaflet.js'
import {stamp} from './postmark.js'
import {mountCards} from '../postcards/desk.js'
import {pictureOf} from '../people/gallery.js'
import {readTools} from './reader-art.js'
import {specialLetters,showOriginal} from './special.js'
import {deviceDraft} from './draft.js'
import {drawLetters,isOriginal} from './draw.cjs'
import {readContent,noteLimit} from './mail.cjs'
import {signatureHint,byline} from './byline.js'
import {letterPreview} from './folds.js'
import {letterFeed,unfold} from './board.js'
import {letterFilter,letterTally,isExcerpt,nameOfExcerpt,excerptLabel,showExcerpt} from './memoir.js'
import {consent} from './guard.cjs'
import {readNote,writingGrid} from './manuscript.js'
import {outbox,stationery} from './deliver.js'
import {notify} from '../newYear.js'

// 只读已审核的公开清单。写信与密封在当前页完成，投递由写信人亲自确认。
const approvedURL='https://dayucampus.github.io/dayu-campus/community.json'
const $=id=>document.getElementById(id)
const txt=(id,s)=>$(id).textContent=s
const hidden=(id,yes)=>$(id).hidden=yes
const button=(id,fn)=>$(id).onclick=fn
const reminder='<a href="mailto:jelson@qq.com?subject=校友寄语催审" target="_blank" rel="noopener noreferrer">jelson@qq.com</a>'
const randomIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" width="18" height="18" aria-hidden="true"><path d="M3 6h2c5 0 7 12 12 12h4m-4-4 4 4-4 4M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-4-4 4 4-4 4"/></svg>'
function template(){
 return `<div class="deskHead">
  <nav aria-label="校友信箱">
   <button id="writeLetter">写寄语</button>
   <button id="drawLetter" aria-label="随机抽信和便签" title="随机抽一封信或一张便签">${randomIcon}<span><span class="longTab">随机</span>抽信</span></button>
   <button id="allLetters" aria-label="全部来信"><span><span class="longTab">全部</span>来信</span></button>
   <button id="showPostcards">明信片</button>
   <button id="myLetters" data-kind="mine" hidden>我的信</button>
  </nav>
  <button type="button" id="closeDesk" aria-label="关闭信箱" title="关闭信箱">×</button>
 </div>
 <div id="letterSheet">
  <header class="letterhead"><svg aria-hidden="true"><use href="#badge"/></svg>
    <div><em class="schoolInk">江西省大余中学</em><b id="letterWhere"></b></div>
    ${stamp}
  </header>
  ${signatureHint}
  <section id="deskLetters" aria-label="给校友的信"></section>
  <section id="letterWrite">
   <form id="letterForm" autocomplete="off" novalidate>
    <div id="noteSender">
     <label>昵称<input id="noteAlias" maxlength="16" title="选填"></label>
     <label>其他信息<input id="noteYear" maxlength="32" title="选填，如届别、班级"></label>
     <label class="privateLine">联系方式<input id="noteContact" maxlength="64" autocomplete="off" spellcheck="false" title="选填，仅维护者可见，不存入本机草稿" placeholder="选填，不存入草稿"></label>
    </div>
    <textarea id="noteBody" maxlength="${noteLimit}" rows="6" aria-describedby="noteLength" aria-label="校友寄语" required placeholder="亲爱的余中校友，"></textarea>
    <output id="noteLength" for="noteBody">0 / ${noteLimit}</output>
    <p class="allowPost" id="noteTerms">${consent}</p>
    <p id="noteError" role="alert" hidden></p>
    <div class="writeBottom"><span>免登录 · 不附校牌和证件照</span><div class="sendChoices"><button id="letterSeal" type="submit" class="primary" aria-describedby="noteTerms">投信</button><button id="letterSpare" type="submit" aria-describedby="noteTerms">备用投递</button></div></div>
   </form>
   <section id="letterDispatch" hidden>
    <div id="dispatchStatus"></div>
    <details class="sentPaper"><summary>查看这封信</summary>
     <div id="dispatchBody"></div>
     <p class="noteAuthor" id="dispatchFrom"></p>
    </details>
   </section>
  </section>
  <section id="letterShelf" hidden>
   <div class="deskSubhead"><h3 id="readerTitle"></h3><button id="freshLetters">刷新</button></div>
   <p id="readState" role="status" hidden></p>
   <input id="findLetter" type="search" maxlength="40" placeholder="搜标题、作者、正文或年份" aria-label="搜索标题、作者、正文或年份">
   <div class="letterKinds" id="shelfKinds" role="group" aria-label="留言来源"></div>
   <div id="letterIndex"></div>
   <div class="readerTools">
    <button id="moreLetters" hidden>再看一页</button>
    <button id="beginLetter" hidden>写下我的寄语</button>
   </div>
  </section>
  <article id="letterRead" hidden>
   <div id="deskSample" hidden></div>
   <p class="letterSalute" id="readerSalute">亲爱的余中校友，</p>
   <div id="approvedBody"></div>
   <p id="approvedBy" class="noteAuthor"></p>
   <div id="keepLetter"></div>
   <div class="readerTools"><button id="toMailbox">全部来信</button><button id="nextLetter" class="primary">${randomIcon}再抽一封</button></div>
  </article>
  <footer class="deskFoot">催审请联系 ${reminder}，注明回执号或投递日期。</footer>
 </div>`
}

const signature=r=>[r.alias||'一位校友',r.year].filter(Boolean).join('　·　')
function box(tag,content){
 const el=document.createElement(tag);el.textContent=content;return el
}
export function letterDesk({onOpen,onClose,campus}){
 const classroom=document.createElement('div')
 classroom.id='writingClassroom'
 classroom.setAttribute('aria-hidden','true')
 const dlg=$('postOffice')
 let special,editor,paper,collection,cards,welcome=false
 let active='',shelfTop=0,amount=12,ticket=0,request=0,dispatch,seal=stationery(),pendingAction=''
 const feed=letterFeed(approvedURL,updateFeed)
 const inbox=feed.data
 const items=()=>collection.items(inbox.entries)
 const draw=drawLetters(deviceDraft())
 function updateLength(){
  hidden('noteError',true)
 }
 function readyToPost(){
  paper?.ready()
  $('letterSeal').disabled=$('letterSpare').disabled=false
  txt('letterSeal','投信');txt('letterSpare','备用投递')
 }
 function clearSeal(){
  ticket++;dispatch.reset()
  txt('dispatchBody','');txt('dispatchFrom','')
  $('letterDispatch').querySelector('details.sentPaper').open=false
  readyToPost()
  hidden('letterDispatch',true);hidden('letterForm',false)
  updateLength()
 }
 function switchView(page,title){
  paper?.cancel()
  welcome=false
  special.show()
  $('closeDesk').setAttribute('aria-label','关闭信箱')
  $('closeDesk').title='关闭信箱'
  hidden('letterSheet',page==='cards')
  hidden('letterCards',page!=='cards')
  hidden('letterRead',page!=='read')
  if(page!=='read')$('deskSample').replaceChildren()
  hidden('letterWrite',page!=='write')
  hidden('letterShelf',page!=='shelf')
  pendingAction=''
  const selection=collection.kind==='mine'&&(page==='read'||page==='shelf')?'mine':page
  for(const [id,k]of [['writeLetter','write'],['drawLetter','read'],['allLetters','shelf'],['showPostcards','cards'],['myLetters','mine']])
   $(id).setAttribute('aria-pressed',String(selection===k))
  txt('letterWhere',title)
  dlg.scrollTop=0
 }
 function openCards(id){
  ++request
  switchView('cards','校友信箱 · 明信片')
  cards(campus?.()||'old',id)
 }
 function write(){
  ++request
  switchView('write','校友信箱 · 写给余中')
  if(editor)editor.refresh()
  else{
   // 首次收起信纸时才恢复草稿，提示会和写信页一起出现。
   editor=writingGrid($('noteBody'),$('noteSender'),$('noteLength'))
   editor()
   paper=paperChoices($('letterForm'),'noteTerms',editor)
   paper.sync(true)
  }
 }
 function compose(){
  if(paper.active())return paper.compose()
  const story=readContent(paper.style({schema:'dayu.mail.1',type:'note',
    alias:$('noteAlias').value,year:$('noteYear').value,contact:$('noteContact').value,title:editor.title.value,writtenOn:editor.writtenOn.value,body:$('noteBody').value,
    allow:true,evidence:'',guess:false}))
  return story
 }
 async function send(e){
  e.preventDefault()
  if($('letterSeal').disabled)return
  const seq=++ticket,backup=e.submitter===$('letterSpare')
  $('letterSpare').disabled=$('letterSeal').disabled=true;txt(backup?'letterSpare':'letterSeal','密封中…')
  try{
   const content=compose(),sealed=await seal(content)
   if(seq!==ticket)return
   readNote($('dispatchBody'),content);paper.attach($('dispatchBody'),content);txt('dispatchFrom',signature(content))
   dispatch.start(sealed,false,content,backup)
   hidden('letterForm',true);hidden('letterDispatch',false);dlg.scrollTop=0
  }catch(err){
   if(seq!==ticket)return
   txt('noteError',err.message);hidden('noteError',false)
   $('noteError').scrollIntoView({block:'nearest'})
  }finally{if(seq===ticket)readyToPost()}
 }
 function list(reset=true){
  const filter=$('findLetter').value.trim()
  const items=collection.find(collection.items(inbox.entries))
  const waiting=!collection.curated&&inbox.pending
  readStatus()
  const pinned=collection.kind==='all'?special.pinned(filter):null
  const index=$('letterIndex')
  index.replaceChildren()
  if(pinned)index.append(pinned)
  const total=items.length+Number(!!pinned)
  const heading={all:'全部来信',letters:'校友来信',memoir:'回忆录摘选',press:'校园剪报',mine:'我的信'}[collection.kind]
  txt('readerTitle',(filter?'找到 ':heading+' · ')+letterTally(items.length,pinned,collection.kind,true))
  if(reset){amount=12;shelfTop=0}
  for(const r of items.slice(0,amount-index.childElementCount)){
   const leaf=document.createElement('button'),top=document.createElement('div')
   if(isExcerpt(r)){
    const mark=box('small',excerptLabel(r))
    mark.className='memoirMark'
    top.append(box('strong',nameOfExcerpt(r,true)),mark)
   }else top.append(byline(box('strong',''),r,' · '),box('time',r.date))
   const preview=letterPreview(r)
   leaf.onclick=()=>{shelfTop=dlg.scrollTop;openLetter(r)}
   // 展开署名和读信是两个独立操作，触屏的短按会转交给离触点最近的按钮。
   if(top.querySelector('.nameMask')){
    const row=document.createElement('div')
    row.className='namedLeaf'
    leaf.className='openLeaf'
    leaf.append(preview);row.append(top,leaf);index.append(row)
   }else{
    leaf.append(top,preview)
    index.append(leaf)
   }
  }
  if(!total&&!waiting){
   const page=box('p',filter?'没有找到这样的寄语，换个关键词试试。':collection.kind==='mine'?'公开列表里还没找到这台设备投递的信。未收到回执或尚在审核的信，请到「写寄语」的本机信夹查看。':inbox.time?'第一封寄语还在等人落笔。':'还没有收到来信，联网后可刷新。')
   page.className='emptyDesk';index.append(page)
  }
  hidden('moreLetters',amount>=total)
  hidden('beginLetter',!!total||waiting)
 }
 function openLetter(r){
  active=r.id
  const original=isOriginal(r)
  for(const id of ['readerSalute','approvedBody','approvedBy','keepLetter'])hidden(id,original)
  hidden('deskSample',!original)
  $('deskSample').replaceChildren()
  if(original){
   switchView('read','校友信箱 · ChatGPT 小笺')
   $('letterRead').classList.add('excerpt')
   const sample=showOriginal(r)
   $('deskSample').append(sample)
   unfold(sample)
   hidden('nextLetter',false)
   txt('toMailbox','全部来信')
   return
  }
  const excerpt=isExcerpt(r)
  switchView('read',excerpt?'校友信箱 · '+excerptLabel(r):'校友信箱 · 见字如面')
  $('letterRead').classList.toggle('excerpt',excerpt)
  txt('readerSalute',excerpt?nameOfExcerpt(r):'亲爱的余中校友，')
  hidden('approvedBy',excerpt)
  if(excerpt)showExcerpt($('approvedBody'),r)
  else{
   const full=readNote($('approvedBody'),r)
   $('letterRead').classList.toggle('excerpt',!full)
   byline($('approvedBy'),r)
  }
  $('keepLetter').replaceChildren(readTools(r,$('approvedBody'),excerpt?excerptLabel(r):''))
  unfold($('approvedBody'))
  hidden('nextLetter',items().length<2)
  txt('toMailbox',collection.kind==='all'?'全部来信':'返回列表')
 }
 function pick(){
  const available=items()
  if(!available.length){switchView('shelf','校友来信');list();return}
  const seq=++request,kind=collection.kind
  pendingAction=''
  const show=r=>{if(r&&dlg.open&&request===seq&&kind===collection.kind)openLetter(r)}
  const item=draw(available,kind,active,show)
  if(item)show(item)
 }
 function readStatus(){
  const waiting=inbox.pending&&!collection.curated
  $('freshLetters').disabled=inbox.pending
  $('readState').toggleAttribute('data-loading',waiting)
  const msg=collection.curated?'':waiting?'正在取回校友来信…':
   inbox.failed?inbox.time?'暂时没有连上，保留刚才读到的寄语。请联网刷新。':'请联网刷新，仍可阅读回忆录和校园剪报。':
   inbox.partial?'部分来信没有取到，已保留可读的内容。请联网刷新。':''
  hidden('readState',!msg)
  txt('readState',msg)
 }
 function updateFeed(state,changed){
  if(!dlg.open||special.active)return
  if(!$('letterRead').hidden){
   hidden('nextLetter',items().length<2)
   return
  }
  if($('letterShelf').hidden)return
  const pool=items()
  if(pendingAction==='random'&&pool.length){pick();return}
  if(pendingAction==='mine'&&pool.length===1){openLetter(pool[0]);return}
  if(!state.pending)pendingAction=''
  if(!collection.curated&&(changed||!pool.length))list(false)
  else readStatus()
 }
 function read({random=false,fresh=false,direct=false,resume=false}={}){
  ++request
  switchView('shelf','校友来信')
  if(!random)collection.load(false)
  if(!collection.curated||fresh)feed.load(fresh)
  const pool=items()
  if(random&&pool.length){pick();return}
  if(direct&&pool.length===1){openLetter(pool[0]);return}
  if(inbox.pending)pendingAction=random?'random':direct?'mine':''
  list(!resume)
  if(resume)dlg.scrollTop=shelfTop
 }
 function init(){
  const sizeDialog=()=>{
   const win=window.visualViewport
   if(win&&win.scale<1.05)dlg.style.setProperty('--mailViewport',Math.floor(win.height)+'px')
  }
  sizeDialog()
  window.visualViewport?.addEventListener('resize',sizeDialog)
  document.body.append(classroom)
  dlg.innerHTML=template()
  cards=mountCards(dlg)
  button('showPostcards',()=>openCards())
  special=specialLetters($('deskLetters'),{desk:true,onClose(){
   if(!welcome)return
   if(welcome==='phone'){dlg.close();return true}
   write();$('writeLetter').focus({preventScroll:true})
   return true
  }})
  collection=letterFilter($('shelfKinds'),$('findLetter'),()=>{
   pendingAction=''
   if(!collection.curated)feed.load()
   list()
  },'all',$('myLetters'))
  button('writeLetter',write);button('beginLetter',write)
  button('drawLetter',()=>{
   if(!$('letterWrite').hidden||!$('letterCards').hidden||welcome||collection.kind==='mine'||special.active)collection.choose('all')
   amount=12;shelfTop=0
   $('findLetter').value='';read({random:true})
  })
  button('nextLetter',()=>read({random:true}));button('allLetters',()=>{collection.choose('all');$('findLetter').value='';read()})
  button('toMailbox',()=>read({resume:true}));button('freshLetters',()=>read({fresh:true}))
  button('moreLetters',()=>{amount+=12;list(false)})
  button('myLetters',()=>{
   collection.choose('mine');$('findLetter').value='';shelfTop=0;read({fresh:true,direct:true})
  })
  button('closeDesk',()=>special.active?special.close():dlg.close())
  dlg.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&special.active){
    e.preventDefault();e.stopPropagation();special.close()
   }
  })
  $('findLetter').oninput=()=>{pendingAction='';list()}
  dispatch=outbox($('dispatchStatus'),{desk:true,backId:'letterAmend',onRecord:collection.record,
   onSent(){
    feed.cancel();seal=stationery()
    if(paper.active())paper.sent()
    else{
     editor.sent();paper.resetStyle()
     for(const el of [$('noteBody'),editor.title,...$('noteSender').querySelectorAll('input')])el.value=''
     editor()
    }
    updateLength()
   },
   onBack(){clearSeal();write();(paper.active()?paper:editor).focus()}})
  $('letterForm').onsubmit=send
  $('letterForm').oninput=()=>{
   updateLength()
   ticket++;readyToPost()
  }
  dlg.onclose=()=>{
   paper?.cancel()
   ++request;feed.cancel()
   $('findLetter').value=''
   if(!$('letterForm').hidden){ticket++;readyToPost()}
   notify(false);onClose()
  }
 }
 function greet(phone=false){
  welcome=phone?'phone':true
  const label=phone?'收起信纸，返回校友信箱':'收起信纸，开始写信'
  $('closeDesk').setAttribute('aria-label',label)
  $('closeDesk').title=label
  special.show('author',true)
 }
 function open(print,action){
  if(dlg.open)return
  if(!dlg.childElementCount)init()
  const view=campus?.()==='new'?'newlesson':'lesson'
  if(classroom.dataset.view!==view||!classroom.childElementCount){
   classroom.dataset.view=view
   classroom.replaceChildren()
   pictureOf(view,classroom)
  }
  onOpen();notify(true)
  updateLength();switchView('opening','校友信箱')
  dlg.showModal();dlg.focus({preventScroll:true})
  if(print){openCards(print);collection.load(false);return}
  // 手机里的四个入口使用同一份草稿、筛选器与来信，保留实体信箱的首次开信流程。
  if(action==='welcome'){greet(true);return}
  if(action==='write'){write();return}
  if(action==='cards'){openCards();return}
  if(action==='read'||action==='random'){
   collection.choose('all');$('findLetter').value='';shelfTop=0;amount=12
   collection.load(false)
   read({random:action==='random'})
   return
  }
  const seq=++request
  collection.load(true,first=>{
   if(!dlg.open||seq!==request)return
   if(!first||!special.match('#letter-author')){write();return}
   greet()
  })
 }
 // 手机主屏和场景里的信箱共用首次开信记录。收起作者信后回到手机的收寄菜单。
 open.welcome=show=>{
  if(!dlg.childElementCount)init()
  if(dlg.open||!special.match('#letter-author'))return
  const seq=++request
  collection.load(true,first=>{
   if(first&&seq===request&&!dlg.open)show()
  })
 }
 return open
}

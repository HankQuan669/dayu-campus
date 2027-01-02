import {committedInput} from '../community/ime.js'
import {postSlip} from '../community/deliver.js'
import {sealWithId} from '../community/seal.js'
import {readContent} from '../community/mail.cjs'
import {exchanges,grid,tint,colors,visiblePages,trimDraft} from './fold.js'
import {souvenir,where,when,paper} from './print.js'

const template=`<dialog id="pnDesk" aria-labelledby="pnTitle">
 <header><div><small>大余中学　/　课间</small><h2 id="pnTitle">传纸条</h2></div><button id="pnClose" aria-label="合上纸条">×</button></header>
 <p class="pnWarning">离房或刷新后清空。收到纸条的同学可以保存、转传或投稿，请别写隐私。</p>
 <div id="pnInbox"></div>
 <div id="pnPick"><select id="pnList" aria-label="手边的纸条"></select><button id="pnStart">新纸条</button></div>
 <p id="pnEmpty">还没有纸条。点同学名字旁的「传纸条」，悄悄写上第一句。</p>
 <section id="pnView">
  <div class="pnWork">
   <div id="pnPreview">
    <div class="slipPad"><div class="slipFront"><canvas id="pnPage" width="1000" height="1000" role="img" aria-label="纸条"></canvas></div></div>
    <div id="pnTurns"><button id="pnPrev">上一张</button><span id="pnNo"></span><button id="pnNext">下一张</button></div>
    <div id="pnTones" role="group" aria-label="纸张颜色"></div>
   </div>
   <div class="pnTools">
    <div class="pnKey"><i>我的字</i>　<b>同学的字</b></div>
    <div id="pnWrite">
     <textarea id="pnText" aria-label="要续写的话" placeholder="在这里写，接在同学后面……" rows="3" maxlength="1024" spellcheck="false" autocomplete="off"></textarea>
     <p id="pnLeft"></p>
    </div>
    <p id="pnState"></p>
    <label id="pnTarget">传给<select id="pnTo" aria-label="传给谁"></select></label>
    <button id="pnSend">传递</button><button id="pnStop">收回邀请</button>
    <p id="pnTime"></p>
    <div id="pnPrint"><button id="pnOnly">存纸条</button><button id="pnGift">做纪念图</button><button id="pnPost" aria-describedby="pnTerms">投稿本张</button></div>
    <small id="pnTerms">点「投稿本张」即寄出这张的文字和纸色，审核后可公开。不会附上昵称、位置、时间或图片。</small>
    <p id="pnResult" role="status" hidden></p>
   </div>
  </div>
  <small>对方同意后才传正文。转交时会带上前面每一页的字。由房主设备转递，请只和信任的同学传，不写隐私。</small>
 </section>
 <section id="pnStudio" hidden>
  <div class="pnStrip"><button id="pnReturn">‹ 回到纸条</button>
   <select id="pnBorder" aria-label="存图样式"><option value="simple">只存纸条</option><option value="card">纪念 · 明信片</option><option value="instant">纪念 · 拍立得</option></select>
   <button id="pnSave">保存图片</button></div>
  <canvas id="pnLarge" aria-label="下载预览"></canvas>
  <div id="pnDesign">
   <label id="pnHandOver">选择交接<select id="pnStamp"></select></label>
   <div class="pnStrip"><select id="pnArt" aria-label="挑选画笺"></select><button id="pnMore">更多画笺</button><button id="pnChoose">选自己的照片</button></div>
   <input type="file" id="pnFile" accept="image/png,image/jpeg,image/webp,image/avif" hidden>
   <label><input type="checkbox" id="pnFit"> 保留完整图片</label>
   <small>纪念图会带上双方昵称、时间和校园地图。照片只在本机排版，收纸条的人看不到。画笺为校园取景插画。</small>
  </div>
  <p id="pnInfo" role="status"></p>
 </section>
 <p id="pnMsg" role="status" aria-live="polite"></p>
</dialog>`
export function paperDesk({me,student,list,post,app}){
 const el=id=>document.getElementById(id)
 document.body.insertAdjacentHTML('beforeend',template)
 const $=k=>el('pn'+k),on=(k,fn)=>$(k).onclick=fn,show=(k,v)=>$(k).hidden=!v
 const text=(k,v)=>$(k).textContent=v
 const root=$('Desk'),field=$('Text'),view=$('Page'),to=$('To'),studio=souvenir(root)
 const incoming=el('meetInbox'),launcher=el('meetNotes')
 const {notes,offers,receive,offer,start,stop,decide,tick,clear}=exchanges({post,self:me,student,notify})
 let current,details=false,clock=0,opening=false
 const mine=()=>current?.state==='mine'
 const available=()=>list().filter(p=>p.id!==me())
 const sheets=()=>visiblePages(current,me())
 const submitted=new Map()
 const pageKey=rows=>current.tone+rows.map(r=>r[1]).join('')
 const noteList=()=>[...notes.values()]
 const keep=()=>{show('Msg',false);text('Msg','')}
 const msg=s=>{show('Msg',!!s);text('Msg',s)}
 function badge(){
  const count=offers.size
  el('friendsBtn').classList.toggle('pnWaiting',!!count)
  launcher.textContent=count?'纸条 · '+count+' 张待接':'手里的纸条'+(notes.size?' · '+notes.size:'')
 }
 function inbox(node){
  node.replaceChildren()
  for(const [key,item]of offers){
   const row=document.createElement('div'),question=document.createElement('span')
   question.textContent=item.name+(item.taking?' 的纸条正在传来…':' 递来一张纸条')
   row.append(question)
   if(!item.taking)for(const accept of [false,true]){
    const b=document.createElement('button')
    b.textContent=accept?'接收':'不接';b.className=accept?'pnYes':'pnNo'
    b.onclick=()=>{opening=accept;decide(key,accept)}
    row.append(b)
   }
   node.append(row)
  }
 }
 function roster(){
  const peers=available()
  to.replaceChildren(...peers.map(p=>new Option(p.name+' · '+(p.id?'座位 '+(p.id+1):'房主'),p.id)))
  if(current){
   if(peers.some(p=>p.id===current.to))to.value=String(current.to)
   else{
    to.insertBefore(new Option(peers.length?'请选一位同学':'等同学加入',''),to.firstChild)
    to.value=''
   }
   $('Send').disabled=!peers.length||!to.value
  }
  $('Start').disabled=!peers.length
 }
 function reflect(){
  const names={mine:'在手里',copy:'已传出',waiting:'等接收',sending:'传递中'}
  $('List').replaceChildren(...noteList().map((n,i)=>{
   const at=n.stamps.at(-1)
   const name=student(n.to)?.name||at?.[2][0]||'新纸条'
   return new Option('第 '+(i+1)+' 份 · '+name+' · '+names[n.state],n.id)
  }))
  if(current)$('List').value=current.id
  $('List').disabled=!notes.size
 }
 function page(){
  if(!current)return
  const pages=sheets(),n=current.page,rows=pages[n],writable=mine()&&n===pages.length-1
  const {left}=grid(rows)
  view.parentElement.parentElement.style.setProperty('--slip',tint(current.tone))
  view.setAttribute('aria-label',rows.map(([id,v])=>(id===me()?'我':'同学')+'写的 '+v).join('，')||'空白纸条')
  paper(view.getContext('2d'),rows,current.tone,me(),n,pages.length)
  text('No','第 '+(n+1)+' / '+pages.length+' 张')
  $('Prev').disabled=n===0
  const create=n===pages.length-1
  $('Next').disabled=create&&(!mine()||!rows.length||!rows.some(v=>v[1].trim())||pages.length>=32)
  text('Next',create&&mine()?'另起一张':'下一张')
  show('Tones',mine()&&!current.stamps.length)
  for(const b of $('Tones').children)b.setAttribute('aria-pressed',String(current.tone===b.dataset.tone))
  show('Write',writable);show('Target',mine());show('Send',mine())
  show('Stop',current.state==='waiting')
  text('Left',left?'还可以写 '+left+' 格。换行也占格。':'写满了。直接传递，或另起一张继续。')
  if(writable&&!ime.active&&field.value!==current.draft)field.value=current.draft
  if(!writable)field.value=''
  const at=current.stamps.at(-1)
  text('Time',at?when(at[0])+'\n'+at[1][0]+' · '+where(at[1][1])+'\n→ '+at[2][0]+' · '+where(at[2][1]):'对方接到时，记下双方昵称、时间和地图位置。')
  text('Send',current.draft.trim()?'传递':at&&current.pages.length===current.received?'原样传递':'传递')
  text('State',current.message||'')
  show('State',!!current.message)
  $('Gift').title=at?'选择画笺或本机图片':'传递后会附上双方实际地点'
  $('Only').disabled=$('Gift').disabled=!rows.some(row=>row[1].trim())
  const row=submitted.get(pageKey(rows))
  $('Post').disabled=$('Only').disabled||!!row?.pending||!!row?.done
  text('Post',row?.pending?'寄出中…':row?.done?'已投稿':'投稿本张')
  text('Result',row?.status||'');show('Result',!!row?.status)
 }
 function turn(n){
  if(n<0||!ime.ready())return
  if(n>=current.pages.length){
   if(!mine()||n>=32)return
   if(current.draft.trim())current.pages=sheets()
   if(!current.pages.at(-1).length)return
   current.pages.push([]);current.draft=''
  }
  current.page=n;page();keep()
 }
 function redraw(){
  badge();inbox(incoming);inbox($('Inbox'))
  if(!root.open||details)return
  reflect();roster();show('View',!!current);show('Empty',!current&&!offers.size)
  if(current)page()
 }
 function notify(s,note){
  if(note&&opening&&!details&&el('meetRoom').open){
   opening=false;open(note);return
  }
  redraw()
  if(s){
   if(root.open)msg(s)
   else if(el('meetRoom').open){el('meetNote').textContent=s;el('meetNote').hidden=false}
   else app.toast(s,5300)
  }
 }
 function layout(on){
  details=on;root.classList.toggle('pnExpanded',on)
  text('Title',on?'把这一刻带回家':'传纸条')
  show('Studio',on);show('Pick',!on);show('Inbox',!on);show('Empty',false);show('View',!on&&!!current)
  keep();root.scrollTop=0
  if(!on){studio.close();redraw()}
 }
 function open(note){
  if(note&&note!==current){ime.ready();ime.reset()}
  current=note||current||noteList().at(-1)
  if(!root.open)root.showModal()
  layout(false)
 }
 function startTo(id){
  if(!student(id))return
  const existing=noteList().find(n=>n.state==='mine'&&n.to===id&&!n.stamps.length&&!n.pages[0].length&&!n.draft)
  open(existing||start(id))
 }
 function close(){
  if(root.open)root.close()
  studio.close()
  ime.ready();ime.reset()
  details=opening=false;field.value=''
 }
 function clearAll(){
  clearInterval(clock);clock=0
  close();clear();current=null;submitted.clear()
  for(const k of ['Inbox','List','To'])$(k).replaceChildren()
  for(const k of ['State','Time','Msg'])text(k,'')
  view.width=1000;view.removeAttribute('aria-label')
  incoming.replaceChildren();badge()
 }
 function print(full){
  if(!ime.ready())return
  const pages=sheets()
  const stamps=[...current.stamps]
  if(!stamps.length){
   const point=p=>p?[p.name,p.site?[p.site,p.x,p.z]:null]:['未传出',null]
   stamps.push([Date.now(),point(student(me())),point(student(current.to))])
  }
  layout(true)
  studio.open({rows:pages[current.page],index:current.page,total:pages.length,tone:current.tone,mine:me(),stamps,site:app.site(),draft:current.stamps.length===0},full)
 }
 for(const tone of colors){
  const b=document.createElement('button')
  b.dataset.tone=tone;b.style.setProperty('--paperColor',tint(tone))
  b.setAttribute('aria-label',tone+'色')
  b.onclick=()=>{if(current&&mine()&&!current.stamps.length){current.tone=tone;page()}}
  $('Tones').append(b)
 }
 launcher.onclick=()=>open()
 $('List').onchange=e=>open(notes.get(e.target.value))
 $('To').onchange=()=>{current.to=to.value===''?-1:+to.value;$('Send').disabled=!to.value;current.message='';page()}
 function input(){
  if(!current||!mine()||!root.open)return
  const ok=trimDraft(current,field.value,me())
  current.message='';page()
  if(ok)keep()
  else msg('这张纸写满了，可以继续写下一张。')
 }
 const ime=committedInput(field,input)
 on('Start',()=>startTo(student(current?.to)?current.to:available()[0]?.id))
 on('Close',close)
 on('Prev',()=>turn(current.page-1));on('Next',()=>turn(current.page+1))
 on('Stop',()=>stop(current))
 on('Send',()=>{
  if(!ime.ready()||!mine())return
  if(!current.pages.at(-1).length&&current.pages.length>1&&!current.draft.trim()){
   current.pages.pop();current.draft='';current.page=current.pages.length-1;page()
  }
  msg(offer(current))
 })
 on('Post',async()=>{
  if(!current||!ime.ready()||$('Post').disabled)return
  const rows=sheets()[current.page],key=pageKey(rows)
  const entry=submitted.get(key)||{}
  entry.pending=true;entry.status='正在密封本页文字…'
  submitted.set(key,entry);page()
  try{
   const m=readContent({schema:'dayu.mail.1',type:'note',alias:'',year:'',body:rows.map(r=>r[1]).join(''),
    title:'〔'+current.tone+'色便签〕',allow:true,guess:false,evidence:''})
   entry.packet||=await sealWithId(m)
   entry.status=await postSlip(entry.packet);entry.done=true
   entry.packet=null
  }catch(e){entry.status=e.message||'暂时寄不出去，请稍后再试。'}
  finally{entry.pending=false;if(current&&submitted.get(key)===entry)page()}
 })
 on('Only',()=>print(false));on('Gift',()=>print(true));on('Return',()=>layout(false))
 root.addEventListener('cancel',e=>{e.preventDefault();if(details)layout(false);else close()})
 root.addEventListener('keydown',e=>e.stopPropagation())
 return {startTo,receive,redraw,clear:clearAll,begin(){clearAll();clock=setInterval(tick,1000)}}
}

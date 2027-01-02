import {showSlip} from './leaflet.js'
import {foldPassages} from './folds.js'
import {committedInput} from './ime.js'
import {titleLimit} from './mail.cjs'
import {columns,perLine,baseRows,warning,measure,letters} from './grid.cjs'
import {localDay,validDay,chineseDay} from './day.cjs'
import {draftSession} from './draft.js'
import {examClock} from './exam-clock.js'

// 作文页用一个可连续输入的纯文本区。分栏、底格、百字标不写入正文。
function span(cls){
 const el=document.createElement('span')
 el.className=cls
 return el
}
function line(text,group,indent){
 const p=document.createElement('p')
 const units=letters(text)
 let words=0,row,used
 function begin(skip=0){
  row=span('inkRow')
  used=skip
  if(skip)row.style.paddingLeft='calc('+skip+' * var(--square))'
  p.append(row)
 }
 begin(indent)
 // 作者信的引号、停顿标点和英文短词尽量同排。一般来信与写入时的占格一致。
 const close=/^[，。、；：！？）】》」’”….?!,;:]$/u,open=/^[“‘《（【「]$/u
 for(let i=0;i<units.length;){
  if(units[i]==='\n'){row.append('\n');i++;begin();continue}
  let end=i+1
  while(group&&end<units.length&&end-i<9&&(
   open.test(units[end-1])||close.test(units[end])||/^[A-Za-z0-9]{2}$/.test(units[end-1]+units[end])
  ))end++
  if(used+end-i>perLine)begin()
  for(;i<end;i++){
   const ink=span('inkCell')
   ink.textContent=units[i]
   if(!group&&/\S/u.test(units[i])&&++words>warning)ink.classList.add('extraInk')
   row.append(ink)
   used++
  }
 }
 return p
}


// 题目独占第一栏顶部，不写进正文。长题目分行，每行都按整格居中。
function setTitle(page,value){
 const text=value.trim()
 const heading=page.querySelector('.gridTitle')
 if(heading.textContent===text)return
 const chars=letters(text)
 const rows=Math.ceil(chars.length/perLine)
 page.dataset.head=rows
 page.style.setProperty('--headRows',rows)
 heading.hidden=!rows
 heading.replaceChildren()
 let start=0
 for(let i=0;i<rows;i++){
  const n=Math.ceil((chars.length-start)/(rows-i))
  const row=span('titleRow')
  row.style.paddingLeft='calc('+Math.floor((perLine-n)/2)+' * var(--square))'
  for(const letter of chars.slice(start,start+n)){
   const cell=span('titleCell')
   cell.textContent=letter
   row.append(cell)
  }
  start+=n
  heading.append(row)
 }
}
function trim(index,total){
 const line=span('panelTrim')
 line.setAttribute('aria-hidden','true')
 line.dataset.note='请在答题区域内作答，超出答题区域的答案无效'
 line.dataset.number=total===1?'语文　作文':'语文　第 '+(index+1)+' 栏（共 '+total+' 栏）'
 const rule=span('blackRule')
 rule.dataset.number=line.dataset.number
 line.append(rule)
 return line
}
// 整栏画在同一个坐标系里，避免手机的非整数像素比把每一小块重复背景分别取整。
function rules(rows,cell,pitch){
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 const width=perLine*cell
 svg.setAttribute('viewBox','0 0 '+width+' '+rows*pitch)
 svg.setAttribute('class','gridRules')
 let d=''
 for(let i=0;i<rows;i++){
  const y=i*pitch+(pitch-cell+1)/2
  d+='M.5 '+y+'h'+(width-1)+'v'+(cell-1)+'H.5Z'
  for(let j=1;j<perLine;j++)d+='M'+j*cell+' '+y+'v'+(cell-1)
 }
 path.setAttribute('d',d)
 svg.append(path)
 return svg
}
function markPage(layer,rows,cell,pitch,panels,head){
 const key=[rows,panels,cell,pitch,head].join('/')
 if(layer.dataset.size===key)return
 layer.dataset.size=key
 layer.replaceChildren()
 for(let i=0;i<panels;i++){
  const panel=span('squarePanel')
  const first=(i*rows-head)*perLine
  panel.append(rules(rows,cell,pitch),trim(i,panels))
  for(let n=Math.max(100,Math.floor(first/100)*100+100);n<=Math.min(first+rows*perLine,warning);n+=100){
   const row=Math.ceil((n-first)/perLine),col=(n-1)%perLine+1
   const mark=span('hundred'+(n===800?' targetMark':''))
   mark.dataset.label='▲'+n
   mark.style.top=row*pitch-(pitch-cell)/2+'px'
   mark.style.setProperty('--mark-x',Math.max(col*cell,32)+'px')
   panel.append(mark)
  }
  layer.append(panel)
 }
}
function layout(view){
 const available=view.clientWidth
 if(available<150||view.parentElement?.hidden)return
 const frame=view.parentElement,page=view.firstElementChild,marks=page.firstElementChild,ink=page.lastElementChild
 const full=view.classList.contains('wholeSheet')
 const overview=view.dataset.mode==='all'&&available<744
 const panels=Number(view.dataset.panels)||columns
 const wide=full&&(overview||available>=(panels===2?496:744)&&view.dataset.mode!=='follow')
 const count=wide?panels:1
 // 参考 420 × 285 mm 横式三栏作文页。整格取整，缩放时不累积小数像素误差。
 const desk=!!view.closest('#postOffice')
 const writing=view.classList.contains('gridEditor')
 const reserved=writing?(desk?318:294):(desk?286:235)
 const maxPitch=Math.max(19,Math.floor((innerHeight-reserved)/baseRows))
 const desired=Math.max(15,Math.min(28,Math.floor(maxPitch*.78)))
 const cell=overview?17:wide?Math.min(desired,Math.floor(available/(panels*perLine+(panels-1)*2.2))):Math.min(28,Math.floor(available/perLine))
 const gap=wide?Math.floor(cell*2.2):0
 const font=cell<19?Math.max(12,cell-2):Math.round(cell*.82)
 const pitch=overview?22:wide?Math.min(cell+Math.max(5,Math.round(cell*.28)),maxPitch):cell+Math.max(7,Math.round(cell*.32))
 const width=cell*perLine
 const cols=full?panels:1
 const paper=view.closest('.examPaper')
 if(full&&paper)paper.style.setProperty('--sheetFit',Math.ceil(desired*(panels*15+(panels-1)*2.2)+112)+'px')
 view.classList.toggle('parallel',wide)
 view.classList.toggle('overview',overview)
 if(writing)for(const b of paper.parentElement.querySelectorAll('.gridZoom button')){
  b.setAttribute('aria-pressed',String(wide===(b.dataset.mode==='all')))
 }
 const grid=[cell,pitch,count,gap].join('/')
 if(page.dataset.grid!==grid){
  page.dataset.grid=grid
  frame.style.setProperty('--square',cell+'px')
  frame.style.setProperty('--halfGap',Math.floor((pitch-cell)/2)+'px')
  frame.style.setProperty('--gridLine',pitch+'px')
  frame.style.setProperty('--inkSize',font+'px')
  frame.style.setProperty('--columnGap',gap+'px')
  frame.style.setProperty('--lineWidth',width+'px')
  frame.style.setProperty('--areaWidth',(width*count+gap*(count-1))+'px')
 }
 const head=Number(page.dataset.head||0)
 const textLength=Number(ink.dataset.lines||0)
 // 读信按实际占用的整行分栏，旧信或特刊需要时整行扩展。
 const rows=Math.max(full?baseRows:1,Math.ceil((textLength+head)/cols))
 page.style.setProperty('--panelHeight',rows*pitch+'px')
 ink.style.height=wide?rows*pitch+'px':'auto'
 markPage(marks,rows,cell,pitch,cols,head)
 if(overview){
  page.style.transform='scale('+available/(width*count+gap*(count-1))+')'
  view.style.height=rows*pitch*available/(width*count+gap*(count-1))+'px'
 }else{page.style.transform='';view.style.height=''}
}
window.addEventListener('resize',()=>document.querySelectorAll('.gridView.wholeSheet').forEach(layout))
const observer=new ResizeObserver(entries=>{for(const e of entries)layout(e.target)})
let extraFang
async function loadFang(){
 if(!window.crypto?.subtle||typeof FontFace!=='function')return
 const asset=await fetch('https://dayucampus.github.io/dayu-campus/fonts/dayu-fang-2d55eb51.woff2',{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
 if(!asset.ok)return
 const data=await asset.arrayBuffer()
 if(data.byteLength!==2423828)return
 const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
 if(Array.from(sum,x=>x.toString(16).padStart(2,'0')).join('')!=='2d55eb511335871286c6139b27929700bbbb83f88cc90e3ffd91f082d2a040eb')return
 document.fonts.add(await new FontFace('DayuFangExtra',data,{unicodeRange:'U+4E00-9FFF'}).load())
}
function mount(host,ink,full,writing,title='',panels=columns){
 const frame=span('gridFrame')
 // 单文件和离线入口只用内嵌字体与设备字体。正式站按需补充常用汉字。
 if(document.baseURI.startsWith('https://dayucampus.github.io/dayu-campus/')){
  extraFang??=loadFang().catch(()=>{})
  frame.style.setProperty('--extraFang','DayuFangExtra')
 }
 const view=span('gridView'+(full?' wholeSheet':'')+(writing?' gridEditor':' gridReader'))
 const page=span('gridArea'),layer=span('gridMarks')
 layer.setAttribute('aria-hidden','true')
 const caption=document.createElement(writing?'div':'h2')
 caption.className='gridTitle'
 caption.hidden=true
 if(writing)caption.setAttribute('aria-hidden','true')
 page.append(layer,caption,ink)
 setTitle(page,title)
 view.append(page)
 view.dataset.panels=panels
 frame.style.setProperty('--paperCount',panels)
 const single=trim(0,full?panels:1)
 frame.append(view,single)
 host.append(frame)
 if(full){
  const nav=span('columnTabs')
  function highlight(){
   const h=layer.firstElementChild?.offsetHeight||1
   const current=Math.min(panels-1,Math.floor((view.scrollTop+view.clientHeight*.3)/h))
   // 横屏或浏览器工具栏压缩可视区域时，要让卷末真正落在弹窗可见范围内。
   if(view.scrollTop>0&&current===panels-1&&view.scrollHeight-view.clientHeight-view.scrollTop<=1){
    const dialog=view.closest('#postOffice')
    if(dialog){
     const cut=view.getBoundingClientRect().bottom-dialog.getBoundingClientRect().bottom
     if(cut>0)dialog.scrollTop+=cut+22
    }
   }
   for(let i=0;i<panels;i++)nav.children[i].setAttribute('aria-pressed',String(i===current))
   single.firstElementChild.dataset.number='语文　第 '+(current+1)+' 栏（共 '+panels+' 栏）'
  }
  for(let i=0;i<panels;i++){
   const b=document.createElement('button')
   b.type='button'
   b.textContent=['第一栏','第二栏','第三栏'][i]
   b.setAttribute('aria-pressed',String(i===0))
   b.onclick=()=>{
    const end=i===panels-1&&b.getAttribute('aria-pressed')==='true'
    view.scrollTop=end?view.scrollHeight:layer.children[i].offsetTop
    highlight()
   }
   nav.append(b)
  }
  view.addEventListener('scroll',highlight,{passive:true})
  frame.before(nav)
 }
 observer.observe(view)
 layout(view)
 return view
}
// 新信保存作者选择的落款。旧信只有审核收录日或首发日，保留日期来源。
export function dateline(host,letter){
 const day=letter.writtenOn||letter.publishedOn||letter.date
 if(!validDay(day))return
 const line=span('letterDate'),time=document.createElement('time')
 time.dateTime=day
 time.textContent=chineseDay(day)
 if(!letter.writtenOn)line.append(letter.publishedOn?'首发于 ':'收录于 ')
 line.append(time)
 host.append(line)
}
function editableDate(paper,id,onEdit){
 const line=span('letterDate'),label=document.createElement('label')
 const time=document.createElement('time'),picker=document.createElement('input')
 picker.type='date'
 picker.id=id+'Date'
 picker.min='1000-01-01'
 picker.max='9999-12-31'
 picker.setAttribute('aria-label','落款日期')
 label.title='第一次写题目或正文时自动落款，点此修改日期'
 label.append(time,picker)
 line.append(label)
 paper.append(line)
 let day=''
 const field={
  picker,
  get value(){return day},
  set value(next){
   day=validDay(next)?next:''
   time.dateTime=picker.value=day||localDay()
   time.textContent=chineseDay(time.dateTime)
  }
 }
 field.value=''
 function change(){
  if(picker.value===day&&day)return
  field.value=picker.value
  onEdit()
 }
 picker.addEventListener('input',()=>{if(validDay(picker.value))change()})
 picker.addEventListener('change',change)
 return field
}
export function readNote(host,note){
 if(showSlip(host,note)){dateline(host,note);return false}
 // 包含题目、段首空格和换行。只有真正占满第一栏才使用三栏整卷。
 const length=measure(note.body,note.title).left
 const full=length<(columns-1)*baseRows*perLine||length===(columns-1)*baseRows*perLine&&note.body.endsWith('\n')
 readGrid(host,note.body,full,note.title,note)
 foldPassages(host,note.folds)
 return full
}
export function readGrid(host,text,full=false,title='',letter={},postscript=null){
 const ink=document.createElement('div')
 ink.className='gridText'
 const group=Array.isArray(text),parts=group?text:[text]
 for(const [i,t] of parts.entries())ink.append(line(t,group,i?2:0))
 ink.dataset.lines=ink.querySelectorAll('.inkRow').length+(postscript?1:0)
 host.replaceChildren()
 host.classList.add('manuscript')
 if(!host.closest('.examPaper'))host.classList.add('examPaper')
 host.style.removeProperty('--sheetFit')
 const lines=Number(ink.dataset.lines)+Math.ceil(letters(title.trim()).length/perLine)
 const panels=full&&!group?Math.min(columns,Math.ceil(lines/baseRows)):columns
 mount(host,ink,full,false,title,panels)
 if(postscript){
  // 卷末链接与正文共用格宽，在三栏整卷和逐栏阅读时都贴齐最后一格。
  const text=postscript.textContent
  postscript.setAttribute('aria-label',text)
  postscript.replaceChildren(...letters(text).map(ch=>{
   const cell=span('inkCell')
   cell.textContent=ch
   return cell
  }))
  ink.before(postscript)
 }
 dateline(host,letter)
}
// 纯文本编辑器的换行可能是文本、br，也可能是浏览器生成的 div。
function content(ink){
 let value=''
 const nodes=[]
 function walk(root){
  for(const node of root.childNodes){
   if(node.nodeType===3){
    nodes.push({node,start:value.length})
    value+=node.data
   }else if(node.nodeName==='BR'){
    if(node.nextSibling)value+='\n'
   }else{
    if(node.previousSibling)value+='\n'
    walk(node)
   }
  }
 }
 walk(ink)
 // Chromium 纯文本区在末尾软换行后补一个占位换行。
 if(ink.lastChild?.nodeType===3&&value.endsWith('\n'))value=value.slice(0,-1)
 function point(pos){
  for(const {node,start} of nodes){
   if(start+node.length>=pos)return [node,Math.max(0,pos-start)]
  }
  return [ink,ink.childNodes.length]
 }
 function offset(node,index){
  const item=nodes.find(item=>item.node===node)
  if(item)return Math.min(value.length,item.start+index)
  if(!node||!ink.contains(node))return value.length
  const r=document.createRange()
  r.selectNodeContents(ink);r.setEnd(node,index)
  return content(r.cloneContents()).value.length
 }
 function selection(){
  const sel=window.getSelection()
  if(!sel.rangeCount||!ink.contains(sel.anchorNode))return [value.length,value.length]
  const r=sel.getRangeAt(0)
  return [offset(r.startContainer,r.startOffset),offset(r.endContainer,r.endOffset)]
 }
 return {value,point,selection}
}
// 用原生 Highlight 覆盖颜色，不拆开可编辑节点，避免打断拼音、选区或撤销。
function colorTail(ink,red){
 if(globalThis.CSS?.highlights&&globalThis.Highlight){
  if(red<0){CSS.highlights.delete('dayu-extra');return}
  const r=document.createRange()
  r.setStart(...content(ink).point(red))
  r.setEnd(ink,ink.childNodes.length)
  CSS.highlights.set('dayu-extra',new Highlight(r))
 }else{
  // 旧浏览器用透明的文字层叠印，仍由原编辑区处理光标。
  let copy=ink.parentElement.querySelector('.inkOverlay')
  if(red<0){copy?.remove();return}
  if(!copy){
   copy=span('gridWriting inkOverlay')
   copy.setAttribute('aria-hidden','true')
   ink.before(copy)
  }
  copy.style.height=ink.style.height
  const text=content(ink).value,tail=span('extraInk')
  tail.textContent=text.slice(red)
  copy.replaceChildren(text.slice(0,red),tail)
 }
}
export function writingGrid(input,sender,limit){
 const wrapper=document.createElement('div')
 wrapper.className='manuscript writingGrid'
 const paper=document.createElement('div')
 paper.className='examPaper'
 const fieldsHome=document.createComment('sender'),limitHome=document.createComment('limit')
 sender.before(fieldsHome);limit.before(limitHome)
 const header=document.createElement('div')
 header.className='examHeader'
 const subject=document.createElement('label'),entry=document.createElement('input')
 subject.className='subjectField'
 entry.id=input.id+'Title'
 entry.type='text'
 entry.placeholder='选填，自动居中'
 entry.setAttribute('aria-description','最多 '+titleLimit+' 字，选字中的拼音不计入。')
 entry.autocomplete='off'
 subject.append('题目',entry)
 const prompt=span('gridPrompt')
 const title=span('gridTopic'),hint=span('gridHint')
 title.textContent='写给校友的信'
 hint.textContent='约 800 字，超过 1000 字标红，写满为止。'
 prompt.id=input.id+'Prompt'
 prompt.append(title,hint,subject)
 const ink=document.createElement('div')
 ink.setAttribute('contenteditable','plaintext-only')
 if(!('plaintext-only'===ink.contentEditable))ink.contentEditable='true'
 ink.id=input.id+'Ink'
 ink.className='gridWriting'
 ink.setAttribute('role','textbox')
 ink.setAttribute('aria-multiline','true')
 ink.setAttribute('aria-label','给余中校友写一封信')
 ink.setAttribute('aria-describedby',prompt.id+' '+input.getAttribute('aria-describedby'))
 ink.setAttribute('aria-required','true')
 ink.spellcheck=false
 const notice=span('gridWarning')
 notice.setAttribute('role','status')
 input.before(wrapper)
 wrapper.append(prompt,paper)
 paper.append(header)
 const view=mount(paper,ink,true,true)
 const writtenOn=editableDate(paper,input.id,()=>draft.save())
 const guide=span('inputGuide')
 const help=span('gridHelp')
 help.textContent='回车另起一段，自动空两格。退格可收回，Shift + 回车顶格换行。点右下角日期可改落款。'
 guide.append(help)
 wrapper.append(notice,guide)
 const [alias,year,contact]=sender.querySelectorAll('input')
 const fields={title:entry,alias,contact,year,body:input,writtenOn}
 let active=false,lastTitle='',flushLeft=false,caret=0
 const draft=draftSession(guide,fields,examClock(header,wrapper),data=>{
  if(!measure(data.body,data.title).fits)return
  for(const [k,f]of Object.entries(fields))f.value=data[k]
  input.dataset.paperTone=data.paperTone||''
  input.dispatchEvent(new Event('papertint'))
  lastTitle=entry.value
  writeText(input.value)
  repaint()
 })
 const zoom=span('gridZoom')
 zoom.setAttribute('role','group')
 zoom.setAttribute('aria-label','卷面视角')
 function mode(value){
  view.dataset.mode=value
  paper.classList.toggle('closeWriting',value==='follow')
  layout(view)
  if(value==='all')view.scrollTop=0
  else requestAnimationFrame(()=>{layout(view);focusCaret()})
 }
 for(const [id,label,desc]of [['all','整卷','查看完整三栏'],['follow','跟写','放大当前栏，跟随光标']]){
  const b=document.createElement('button')
  b.type='button'
  b.dataset.mode=id
  b.title=desc
  b.textContent=label
  b.onmousedown=e=>e.preventDefault()
  b.onclick=()=>mode(id)
  zoom.append(b)
 }
 function writeText(value,pos){
  // 仅恢复草稿和拒绝不可取消的溢出输入时重建文本。
  ink.textContent=value+(value.endsWith('\n')?'\n':'')
  if(pos!=null){
   const sel=window.getSelection()
   sel.collapse(...content(ink).point(Math.min(pos,value.length)))
  }
 }
 function repaint(){
  const value=input.value,stats=measure(value,entry.value)
  setTitle(view.firstElementChild,entry.value)
  ink.dataset.empty=String(!value)
  notice.textContent=''
  limit.textContent=stats.words+' 字 · '+(stats.left>0?'余 '+stats.left+' 格':'已满')
  limit.classList.toggle('extraCount',stats.red>=0)
  layout(view)
  colorTail(ink,stats.red)
  input.dispatchEvent(new Event('manuscriptchange'))
 }
 function focusCaret(){
  if(view.classList.contains('parallel')||document.activeElement!==ink)return
  const sel=window.getSelection()
  if(!sel.rangeCount||!sel.isCollapsed||!ink.contains(sel.focusNode))return
  const pos=sel.getRangeAt(0).getBoundingClientRect(),box=view.getBoundingClientRect()
  if(!pos.height)return
  const win=window.visualViewport
  const top=Math.max(box.top,(win?.offsetTop||0)+(view.closest('#postOffice')?50:0))
  const bottom=Math.min(box.bottom,(win?.offsetTop||0)+(win?.height||innerHeight))
  const pitch=parseFloat(getComputedStyle(ink).lineHeight)
  if(pos.bottom>bottom-9)view.scrollTop=Math.ceil((view.scrollTop+pos.bottom-bottom+9)/pitch)*pitch
  else if(pos.top<top+6)view.scrollTop=Math.floor((view.scrollTop+pos.top-top-6)/pitch)*pitch
 }
 function update(enabled=true){
  active=enabled
  sender.classList.toggle('examFields',active)
  if(active){
   header.append(sender)
   prompt.append(limit,zoom)
  }else{
   fieldsHome.after(sender)
   limitHome.after(limit)
  }
  wrapper.hidden=!active
  entry.disabled=writtenOn.picker.disabled=!active
  if(active&&!writtenOn.value)writtenOn.value=''
  input.hidden=active
  input.required=!active
  lastTitle=entry.value
  writeText(active?input.value:'')
  ink.dataset.placeholder=input.placeholder
  if(active)repaint()
  view.scrollTop=0
  draft.open(active)
 }
 const fullMessage='剩余格子放不下了。可以删几个字，或合并段落再写。'
 function sync(){
  if(!active||bodyIME.active)return
  const current=content(ink)
  if(!measure(current.value,entry.value).fits){
   writeText(input.value,caret)
   repaint()
   notice.textContent=fullMessage
  }else{
   input.value=current.value
   repaint()
   draft.save()
  }
  focusCaret()
 }
 function changedTitle(){
  const long=entry.value.length>titleLimit
  const valid=!long&&measure(input.value,entry.value).fits
  if(!valid)entry.value=lastTitle
  lastTitle=entry.value
  repaint()
  if(!valid)notice.textContent=long?'题目最多 '+titleLimit+' 字，已保留原题。':'题目另占整行，剩余格数不足。已保留原题和正文。'
  else draft.save()
 }
 const titleIME=committedInput(entry,changedTitle)
 entry.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!titleIME.active&&!e.isComposing&&e.keyCode!==229){e.preventDefault();ink.focus();focusCaret()}
 })
 sender.addEventListener('input',()=>draft.save())
 const bodyIME=committedInput(ink,sync,()=>{caret=content(ink).selection()[0];flushLeft=false})
 ink.addEventListener('keydown',e=>{flushLeft=!bodyIME.active&&!e.isComposing&&e.keyCode!==229&&e.key==='Enter'&&e.shiftKey})
 ink.addEventListener('keyup',()=>{flushLeft=false})
 ink.addEventListener('blur',()=>{flushLeft=false})
 ink.addEventListener('drop',e=>e.preventDefault())
 ink.addEventListener('click',()=>{if(view.classList.contains('overview'))mode('follow')})
 document.addEventListener('selectionchange',()=>{if(active&&document.activeElement===ink)focusCaret()})
 window.visualViewport?.addEventListener('resize',focusCaret)
 function insert(e,delta,manual=false){
  const {value,selection}=content(ink)
  const [start,end]=selection()
  caret=start
  const fits=part=>measure(value.slice(0,start)+part+value.slice(end),entry.value).fits
  if(!fits(delta)){
   e.preventDefault()
   // 粘贴只取能放下的完整字形，保留选区之后原有的所有文字。
   if(manual&&delta.length>1){
    const chars=letters(delta.slice(0,16384))
    let lo=0,hi=chars.length
    while(lo<hi){
     const mid=Math.ceil((lo+hi)/2)
     if(fits(chars.slice(0,mid).join('')))lo=mid
     else hi=mid-1
    }
    if(lo>0){
     document.execCommand('insertText',false,chars.slice(0,lo).join(''))
     notice.textContent='已粘贴能放下的部分，其余内容未写入。'
     return
    }
   }
   notice.textContent=fullMessage
  }else if(manual){
   e.preventDefault()
   document.execCommand('insertText',false,delta)
  }
 }
 ink.addEventListener('paste',e=>{
  if(bodyIME.active){e.preventDefault();return}
  if(e.clipboardData)insert(e,e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').replace(/\t/g,'　　'),true)
 })
 ink.addEventListener('beforeinput',e=>{
  if(view.classList.contains('overview'))mode('follow')
  if(!e.cancelable||bodyIME.active||e.isComposing||!e.inputType?.startsWith('insert'))return
  const newline=['insertParagraph','insertLineBreak'].includes(e.inputType)
  if(newline&&!flushLeft){
   const [start,end]=content(ink).selection()
   const candidate=input.value.slice(0,start)+'\n　　'+input.value.slice(end)
   e.preventDefault()
   if(!measure(candidate,entry.value).fits){notice.textContent=fullMessage;return}
   // 一次编辑写入换行与两个全角空格，逐格退回或一次撤销。
   document.execCommand('insertText',false,'\n　　')
  }else insert(e,newline?'\n':e.data??e.dataTransfer?.getData('text/plain')??'')
 })
 // 保留浏览器对输入法、光标、撤销和选区替换的原生处理。
 input.addEventListener('input',()=>{if(active){writeText(input.value);sync()}})
 update.ready=()=>bodyIME.ready()&&titleIME.ready()
 update.text=input
 update.autograph={alias,year}
 update.saveTone=k=>{
  input.dataset.paperTone=k
  if(input.value||entry.value)draft.save()
 }
 update.title=entry
 update.writtenOn=writtenOn
 update.focus=()=>active?ink.focus({preventScroll:true}):input.focus({preventScroll:true})
 update.refresh=()=>draft.refresh()
 update.sent=()=>draft.sent()
 update.recover=()=>draft.recover()
 return update
}

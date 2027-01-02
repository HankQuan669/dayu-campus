import {readTools} from './reader-art.js'
import {layLeaf} from '../people/leaf.js'
import mark from '../people/chatgpt.svg'
import {readGrid,dateline} from './manuscript.js'
import edition from './special.json'
import covers from './home-covers.json'
import {memoirLink} from './memoir.js'

// 特别来信随网页排版。只有编入本期的正文会出现在这里，不根据普通来信的署名认领作者。
const order=['author','chatgpt']
const nameOf=id=>'letter-'+id
const pin='<svg class="letterPin" role="img" aria-label="置顶" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><title>置顶</title><g transform="rotate(36 12 12)"><path fill="#f6d7b5" d="M7 3h10v2l-2 1v5l3 3v1H6v-1l3-3V6L7 5z"/><path d="M12 15v7"/></g></svg>'
function el(tag,cl,txt){
 const a=document.createElement(tag)
 if(cl)a.className=cl
 if(txt)a.textContent=txt
 return a
}
function photoList(guide){
 const list=el('details','photoList')
 list.append(el('summary','',guide.title))
 list.append(el('div','photoTip','指南针读数不稳，就换个远离车辆和金属护栏的地方。要让纸边贴着砖缝量尺寸，先拍好指北的照片，再翻到空白面另拍一张。'))
 for(const {title,shots} of guide.sections){
  const group=el('dl')
  for(const [place,direction] of shots)group.append(el('dt','',place),el('dd','',direction))
  list.append(el('h3','',title),group)
 }
 return list
}

const field='https://dayucampus.github.io/dayu-campus/field/'
const files=[
 ['home-old.pdf','《回家》老校区','48 页 · 132 个点位','oldBook'],
 ['home-new.pdf','《回家》新校区','44 页 · 124 个点位','newBook'],
 ['scale-a4.pdf','A4 实物标尺','单面 · 100% 原大打印','scaleSheet'],
 ['checklist.xlsx','双校区采集登记表','256 个点位 · 可导入在线文档','fieldSheet']
]
const arrow='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
function saveFile(blob,filename){
 const a=el('a')
 a.download=filename
 a.href=URL.createObjectURL(blob)
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
function attachments(){
 const section=el('div','attachments')
 section.setAttribute('aria-label','随信附件')
 section.tabIndex=-1
 const message=el('div','fileMessage')
 message.setAttribute('role','status')
 const points=el('a','pointGuide','手机查点 · 选校区、找位置、看取景图 ↗')
 points.href=field;points.target='_blank';points.rel='noopener noreferrer'
 section.append(points)
 for(const [file,title,tip,cl] of files){
  const row=el('div','fileTile')
  const href=field+file,excel=file.endsWith('.xlsx')
  const link=el('a',cl+' filePreview'),save=el('a','fileSave')
  link.href=save.href=href
  link.dataset.file=save.dataset.file=file
  link.target=save.target='_blank'
  link.rel=save.rel='noopener noreferrer'
  link.title='打开'+title
  const info=el('span')
  info.append(el('b','',title),el('small','',tip))
  if(covers[file]){
   const thumb=el('img','bookCover')
   thumb.src=covers[file];thumb.alt=''
   link.append(thumb)
  }else link.append(el('i','',excel?'XLSX':'PDF'))
  link.append(info)
  save.download=title+(excel?'.xlsx':'.pdf')
  save.title='下载'+title
  save.setAttribute('aria-label',save.title)
  save.innerHTML=arrow
  save.onclick=async e=>{
   if(save.protocol==='blob:'||window.origin===save.origin||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   // 漫游可在离线文件或隔离的游戏页面中运行，此时跨域链接不会自动下载。
   e.preventDefault()
   if(save.hasAttribute('aria-busy'))return
   save.setAttribute('aria-busy','true')
   message.textContent='正在取回「'+title+'」…'
   try{
    const r=await fetch(href,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
    if(!r.ok)throw Error()
    const data=await r.blob()
    if((await data.slice(0,4).text())!==(excel?'PK\u0003\u0004':'%PDF'))throw Error()
    saveFile(data,save.download)
    message.textContent=''
   }catch{message.textContent='未能下载。联网后点文件名打开，再从预览中保存。'}
   finally{save.removeAttribute('aria-busy')}
  }
  row.append(link,save)
  section.append(row)
 }
 section.append(message)
 return section
}
function chatTools(text,title){
 const tools=el('div','chatTools')
 const copy=el('button','','复制全文'),download=el('button','','保存为文本'),info=el('span','copyState')
 copy.type=download.type='button'
 info.setAttribute('role','status')
 copy.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(text)
   info.textContent='已复制'
  }catch{
   const range=document.createRange()
   range.selectNodeContents(tools.parentNode.querySelector('.answerBody'))
   const s=window.getSelection()
   s.removeAllRanges()
   s.addRange(range)
   info.textContent=document.execCommand('copy')?'已复制':'已选中正文，请复制'
  }
 }
 download.onclick=()=>saveFile(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}),title+'.txt')
 tools.append(copy,download,info)
 return tools
}
function layoutLetter(paper,id,note,back,header,postscript){
 const {title,name,role,paragraphs,photoGuide}=note
 const author=el('div','specialBy')
 author.append(el('b','',name),el('small','',role))
 paper.setAttribute('aria-label',title)
 if(id==='author'){
  paper.className='campusNote authorNote'
  header.append(el('span','','致余中校友'),back)
  const leaf=el('div','examPaper'),top=el('div','examHeader'),body=el('div')
  top.append(author)
  leaf.append(top,body)
  paper.append(header,leaf)
  readGrid(body,paragraphs,true,title,note,postscript)
  paper.append(readTools(note,body,'',true))
  return
 }
 paper.className='campusNote chatLetter'
 const chat=el('div','chatStream'),intro=el('div','chatBrand'),files=attachments()
 const brand=el('img')
 brand.alt='ChatGPT'
 brand.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mark)
 intro.append(brand,el('span','','只读'))
 const jump=el('button','getFiles','附件 ↓')
 jump.type='button'
 jump.onclick=()=>{
  files.focus({preventScroll:true})
  files.scrollIntoView({block:'center'})
 }
 header.append(intro,jump)
 if(back)header.append(back)
 const body=el('div','answerBody')
 body.append(el('h2','',title))
 for(const text of paragraphs){
  if(!photoGuide?.qq||!text.includes(photoGuide.qq)){
   const p=el('p')
   for(const part of text.split(/(《余中回忆录》)/g))p.append(part==='《余中回忆录》'?memoirLink():part)
   body.append(p)
   continue
  }
  const [before,after]=text.split(photoGuide.qq)
  const invitation=el('p')
  invitation.append(before,el('strong','groupNumber',photoGuide.qq),after)
  body.append(invitation,photoList(photoGuide))
 }
 body.append(author)
 const plain=[title,...paragraphs,name+'\n'+role].join('\n\n')
 const question=el('div','chatQuestion','你是谁？')
 chat.append(question,body,chatTools(plain,title),readTools(note,body,'',{brand,files,question}),files)
 paper.append(header,chat)
 dateline(paper,note)
}

// 随机池里只有短笺。两封特别来信仅由下面的信箱阅读器打开。
export function showOriginal(row){
 const frame=el('div','drawnOriginal'),leaf=el('article','dayuLeaf')
 layLeaf(leaf,row,mark)
 frame.append(leaf,readTools(row,leaf))
 return frame
}

export function specialLetters(host,{desk=false,letters=edition,onClose}={}){
 const ids=order.filter(id=>letters[id]?.paragraphs?.length)
 const paper=el('article','campusNote')
 const base=desk?'https://dayucampus.github.io/dayu-campus/join.html':''
 host.className='campusLetters'
 host.hidden=paper.hidden=true
 paper.tabIndex=-1
 host.replaceChildren(paper)
 let fromPostscript=false
 const match=hash=>{
  const id=ids.find(k=>hash==='#'+nameOf(k))
  const direct=id==='chatgpt'&&!fromPostscript
  fromPostscript=false
  return direct?(ids.includes('author')?'author':undefined):id
 }
 let current,preview
 const normalize=value=>value.normalize('NFKC').toLowerCase().trim()
 // 列表只置顶作者信。旧版附信书签也先打开作者信，读者可从信末那一行进入附信。
 function pinned(query=''){
  const r=letters.author
  if(!ids.includes('author')||!normalize([r.title,r.name,r.role,...r.paragraphs].join(' ')).includes(normalize(query)))return null
  const row=desk?el('button','pinnedLetter'):link('author','entry pinnedLetter')
  if(desk){
   row.type='button'
   row.onclick=()=>show('author',true)
  }
  const meta=el('div','meta'),date=el('time','',r.publishedOn)
  date.dateTime=r.publishedOn
  meta.append(el(desk?'strong':'b','',[r.name,r.role].filter(Boolean).join(' · ')),date)
  meta.insertAdjacentHTML('beforeend',pin)
  row.append(meta,el('span','','《'+r.title+'》　'+r.paragraphs[0]))
  preview=row
  return row
 }
 function link(id,cl,label){
  const a=el('a',cl,label)
  a.href=base+'#'+nameOf(id)
  a.onclick=e=>{
   if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   if(!desk&&location.hash!==a.hash){
    fromPostscript=id==='chatgpt'&&current==='author'
    return
   }
   e.preventDefault()
   if(current===id){if(desk)close();else location.hash='board'}
   else show(id,true)
  }
  return a
 }
 function close(){
  if(!current)return
  show()
  if(onClose?.())return
  if(preview?.isConnected){
   preview.focus({preventScroll:true})
   preview.scrollIntoView({block:'nearest'})
  }
 }
 function show(id,focus=false){
  if(id&&!ids.includes(id))return
  current=id
  host.hidden=!id
  paper.hidden=!id
  paper.replaceChildren()
  if(!id)return
  const {title}=letters[id]
  const header=el('div','specialHead')
  const back=el('a','returnToBoard','收起信纸 ↑')
  back.href='#board'
  if(desk)back.onclick=e=>{e.preventDefault();close()}
  else back.onclick=()=>{host.scrollIntoView({block:'start'})}
  const ps=id==='author'&&ids.includes('chatgpt')?link('chatgpt','postscript','你好人类，点我看看呗'):null
  layoutLetter(paper,id,letters[id],back,header,ps)
  const end=el('div','specialEnd'),again=back.cloneNode(false)
  again.textContent='收起信纸 ↑'
  again.onclick=back.onclick
  if(id==='chatgpt'&&ids.includes('author')){
   end.append(link('author','postscript','回到王怀信的信'))
  }
  end.append(again)
  paper.append(end)
  if(id==='chatgpt')paper.append(el('div','modelLabel','GPT-6.3 Astra Persistent'))
  if(focus){
   paper.focus({preventScroll:true})
   host.scrollIntoView({block:'start'})
  }
  return title
 }
 return {match,show,pinned,close,get active(){return current}}
}

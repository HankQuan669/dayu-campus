import source from './memoir.json'
import clippings from './clippings.json'
import chapters from './chapters.cjs'
import {showSlip} from './leaflet.js'
import {readGrid} from './manuscript.js'
import {deviceDraft} from './draft.js'

// 摘录是随网页编入的文选，和收信、投稿审核及回执分开。链接只用于本地选定的原文。
const excerpts=source.map(r=>({...r,id:'memoir-'+r.key}))
const press=clippings.map(r=>({...r,id:'press-'+r.key}))
const pressSet=new Set(press)
// 老书签和署名随原文保留。只建立一次校友文选目录，无需等待信箱请求。
const shelves=new Map([['all',excerpts],['new',excerpts.slice(excerpts.findIndex(r=>r.key==='snow-rush'))]])
for(const {id,keys} of chapters){
 const set=new Set(keys)
 shelves.set(id,excerpts.filter(r=>set.has(r.key)))
}
// 两类摘选交错编排，校友投来的信仍然排在前面。
const anthology=excerpts.slice()
const stride=Math.ceil(excerpts.length/Math.max(1,press.length))+1
press.forEach((row,i)=>anthology.splice(2+i*stride,0,row))
const origin=new Set(anthology)
export const excerptLabel=r=>pressSet.has(r)?'校园剪报':'回忆录摘选'
export const isExcerpt=r=>origin.has(r)
// 置顶作者信占一行，但不作为投稿或抽读条目。目录两端用同一种计数口径。
export function letterTally(amount,pinned,kind,short=false){
 if(kind==='press')return amount+(short?' 则':' 则剪报')
 if(kind==='memoir')return amount+(short?' 条':' 条摘选')
 const unit=short?' 条':kind==='all'?' 条留言与摘选':' 条留言'
 if(!pinned)return amount+unit
 if(!amount)return '1 封作者信'
 return amount+unit+' ＋ 作者信'
}
export const nameOfExcerpt=(r,index=false)=>r.alias&&(index||!pressSet.has(r))?r.topic+' · '+r.alias:r.topic

function external(href,label,title){
 const link=document.createElement('a')
 link.href=href
 link.target='_blank'
 link.rel='noopener noreferrer'
 link.textContent=label
 link.title=title
 return link
}
export function memoirLink(){
 return external('https://m.q.qq.com/a/s/2a77d94ced467f824c57d8446d0adbea','《余中回忆录》','用腾讯文档小程序打开原文')
}
export function showExcerpt(paper,r){
 if(pressSet.has(r)||!showSlip(paper,r,true))readGrid(paper,[r.body])
 const line=document.createElement('div')
 line.className='memoirCredit'
 if(pressSet.has(r)){
  line.classList.add('pressCredit')
  const info=document.createElement('span')
  info.textContent=['原文',r.alias,r.source].filter(Boolean).join(' · ')
  const link=external(r.href,'《'+r.article+'》','打开原文')
  line.append(info,link)
 }else line.append('取自',memoirLink())
 paper.append(line)
}

const sourceText=r=>pressSet.has(r)?[r.article,r.source,'校园剪报'].join(' '):isExcerpt(r)?'余中回忆录 摘选':''
const normalized=s=>s.normalize('NFKC').toLowerCase().trim()
export function letterFilter(host,search,onChange,initial='all',shortcut=null){
 const kinds=[['all',shortcut?'全部':'全部来信'],['letters','校友来信'],['memoir','余中回忆录'],['press','校园剪报']]
 if(!shortcut)kinds.push(['mine','我的信'])
 const forum=external('https://tieba.baidu.com/f?kw=%E5%A4%A7%E4%BD%99%E4%B8%AD%E5%AD%A6','去大余中学吧逛逛 ↗','在百度贴吧浏览更多帖子')
 forum.className='memoirForum'
 const nav=document.createElement('div')
 nav.className='memoirNav'
 host.before(nav)
 const chapter=document.createElement('select')
 chapter.className='memoirChapter'
 chapter.setAttribute('aria-label','按篇章读《余中回忆录》')
 for(const {id,title} of [{id:'all',title:'全部篇目'},{id:'new',title:'新选篇目'},...chapters])
  chapter.add(new Option(title+' · '+shelves.get(id).length,id))
 const start=initial==='memoir'&&new URLSearchParams(location.search).get('chapter')
 if(shelves.has(start))chapter.value=start
 chapter.onchange=()=>{search.value='';onChange()}
 nav.append(host,chapter,forum)
 const access=deviceDraft(),mine=new Set()
 let kind,opened=false
 const buttons=kinds.map(([id,label])=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.kind=id
  button.textContent=label
  button.onclick=()=>{
   choose(id)
   onChange()
  }
  host.append(button)
  return button
 })
 const own=shortcut||buttons.find(b=>b.dataset.kind==='mine')
 own.hidden=true
 function choose(value){
  kind=value
  forum.hidden=kind!=='press'
  chapter.hidden=kind!=='memoir'
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.kind===value))
 }
 function update(result){
  if(result.ok)mine.clear()
  for(const pair of result.refs||[])for(const id of pair)mine.add(id)
  own.hidden=!mine.size
 }
 function load(open,done){
  access(open?'openMailbox':'listLetters',null,result=>{
   update(result)
   const first=open&&!opened&&(result.ok?result.first:true)
   if(open)opened=true
   done?.(first)
  })
 }
 function record(pair){
  access('saveLetter',pair,result=>update(result.ok?result:{refs:[pair]}))
 }
 choose(initial)
 function items(rows){
  // 纯文字、折叠段落和随信风景来自不同清单，合起来按收录日期排序。
  const letters=rows.filter(r=>r.type==='note').sort((a,b)=>b.date.localeCompare(a.date)||Number(!!b.shot)-Number(!!a.shot))
  if(kind==='mine')return letters.filter(r=>mine.has(r.id))
  if(kind==='memoir')return shelves.get(chapter.value)||excerpts
  if(kind==='press')return press
  return kind==='letters'?letters:[...letters,...anthology]
 }
 function find(notes){
  const q=normalized(search.value)
  return q?notes.filter(r=>normalized([r.alias,r.year,r.title,r.topic,r.body,sourceText(r)].join(' ')).includes(q)):notes
 }
 return {items,find,choose,load,record,get kind(){return kind},get curated(){return kind==='memoir'||kind==='press'}}
}

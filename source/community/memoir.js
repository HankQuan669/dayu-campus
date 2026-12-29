import source from './memoir.json'
import {readGrid} from './manuscript.js'
import {deviceDraft} from './draft.js'

// 摘录是随网页编入的文选，和收信、投稿审核及回执分开。链接只用于本地选定的原文。
const excerpts=source.map(r=>({...r,id:'memoir-'+r.key}))
const origin=new Set(excerpts)
export const isExcerpt=r=>origin.has(r)
export const nameOfExcerpt=r=>r.alias?r.topic+' · '+r.alias:r.topic

export function memoirLink(){
 const link=document.createElement('a')
 link.href='https://m.q.qq.com/a/s/2a77d94ced467f824c57d8446d0adbea'
 link.target='_blank'
 link.rel='noopener noreferrer'
 link.textContent='《余中回忆录》'
 link.title='用腾讯文档小程序打开原文'
 return link
}
export function showExcerpt(paper,r){
 readGrid(paper,r.body)
 const line=document.createElement('div')
 line.className='memoirCredit'
 line.append('取自',memoirLink())
 paper.append(line)
}

const normalized=s=>s.normalize('NFKC').toLowerCase().trim()
export function letterFilter(host,search,onChange,initial='all',shortcut=null){
 const kinds=[['all',shortcut?'全部':'全部来信'],['letters','校友来信'],['memoir','余中回忆录']]
 if(!shortcut)kinds.push(['mine','我的信'])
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
  const letters=rows.filter(r=>r.type==='note')
  if(kind==='mine')return letters.filter(r=>mine.has(r.id))
  return kind==='letters'?letters:kind==='memoir'?excerpts:[...letters,...excerpts]
 }
 function find(notes){
  const q=normalized(search.value)
  return q?notes.filter(r=>normalized([r.alias,r.year,r.title,r.topic,r.body,isExcerpt(r)?'余中回忆录 摘选':''].join(' ')).includes(q)):notes
 }
 return {items,find,choose,load,record,get kind(){return kind}}
}

import {letters} from '../community/grid.cjs'
import {shades} from '../community/leaflet.js'
import {nickname,randomKey} from './wire.js'
const inkOK=v=>typeof v==='string'&&v.length<=1024&&!/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(v)
const seat=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000
export const colors=Object.keys(shades)
export const tint=hue=>shades[hue]||'#fff4bd'
export function grid(rows){
 const cells=[]
 let x=0,y=0
 for(const [id,text] of rows)for(const glyph of letters(text)){
  if(glyph==='\n'){x=0;y++;continue}
  if(x===12){x=0;y++}
  if(y>=6)return {fits:false,left:0,cells}
  cells.push([id,glyph,x++,y])
 }
 return {cells,left:Math.max(0,(6-y)*12-x),fits:y<6}
}
function legitimate(sheet){
 if(!Array.isArray(sheet)||sheet.length<1||sheet.length>72)return false
 if(sheet.some(v=>!Array.isArray(v)||v.length!==2||!seat(v[0])||!inkOK(v[1])||!v[1].trim()))return false
 return grid(sheet).fits
}
const coordinates=p=>p?.site?[p.site,p.x,p.z]:null
const person=p=>[p.name,coordinates(p)]
const checkSpot=q=>Array.isArray(q)&&q.length===2&&typeof q[0]==='string'&&q[0]&&nickname(q[0])===q[0]&&
 (q[1]===null||Array.isArray(q[1])&&q[1].length===3&&['new','old'].includes(q[1][0])&&q[1].slice(1).every(n=>Number.isFinite(n)&&Math.abs(n)<=5000))
function acceptable(data){
 if(!Array.isArray(data)||data.length!==4)return false
 const [id,tone,pages,stamp]=data
 return typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&colors.includes(tone)&&
  Array.isArray(pages)&&pages.length>0&&pages.length<=32&&pages.every(legitimate)&&
  Array.isArray(stamp)&&stamp.length===3&&Number.isSafeInteger(stamp[0])&&stamp[0]>0&&stamp[0]<9e12&&checkSpot(stamp[1])&&checkSpot(stamp[2])
}
export function visiblePages(note,mine){
 const pages=note.pages.slice()
 if(note.draft.trim()||note.draft.length){
  const i=pages.length-1
  pages[i]=[...pages[i],[mine,note.draft]]
 }
 return pages
}
export function trimDraft(note,text,mine){
 const last=note.pages.at(-1)
 let q=text.replace(/\r\n?/g,'\n').replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/gu,'')
 const units=letters(q.slice(0,1024)).slice(0,80)
 while(units.length&&!grid([...last,[mine,units.join('')]]).fits)units.pop()
 note.draft=units.join('')
 return note.draft===text
}
// 所有对象都由本次同游持有。只把已被接收的正文交给下一位，手上的照片与旧交接地点都不转交。
export function exchanges({post,self,student,notify}){
 const notes=new Map(),offers=new Map(),outbox=new Map(),nextOffer=new Map()
 const act=(to,kind,code,data=null)=>post(to,[kind,code,data])
 function start(to){
  const note={id:randomKey(),to,tone:'黄',pages:[[]],draft:'',stamps:[],state:'mine',page:0}
  notes.set(note.id,note)
  return note
 }
 function offer(note){
  const to=note.to
  if(note.state!=='mine'||!student(to)||to===self())return '先选一位在线同学。'
  if([...outbox.values()].some(x=>x.to===to))return '这位同学还有一张在等接收。'
  if((nextOffer.get(to)||0)>Date.now())return '先等几秒，再问问同学愿不愿意接。'
  const pages=note.draft.trim()?visiblePages(note,self()):note.pages
  if(!pages.at(-1).length)return '写几个字再传吧。'
  if(!pages.every(legitimate)||JSON.stringify(pages).length>47000)return '纸条太厚了。先存图，再写一张新的吧。'
  const code=randomKey()
  if(!act(to,'offer',code))return '同学已经离线。'
  nextOffer.set(to,Date.now()+3000)
  outbox.set(code,{to,pages,note,until:Date.now()+120000})
  note.state='waiting';note.code=code;note.message='等'+student(to).name+'接收，还没有发出正文。'
  notify()
  return ''
 }
 function stop(note,why='已收回。'){
  if(note.state!=='waiting')return
  act(note.to,'stop',note.code)
  finish(note.code,why)
 }
 function finish(code,why,sent=false){
  const mail=outbox.get(code)
  if(!mail)return
  outbox.delete(code)
  const {note,stamp,pages}=mail
  note.message=why
  if(sent){
   note.pages=pages;note.draft=''
   if(stamp)note.stamps.push([...stamp,true])
  }
  note.state=sent?'copy':'mine'
  notify(why)
 }
 function decide(code,accept){
  const item=offers.get(code)
  if(!item||item.taking)return
  if(accept&&act(item.from,'take',code)){
   item.taking=true;item.until=Date.now()+50000
  }else{act(item.from,'no',code);offers.delete(code)}
  notify()
 }
 function receive(from,[kind,code,data]){
  const peer=student(from),mine=student(self())
  if(!peer||!mine||self()===from)return
  if(kind==='offer'){
   if(offers.size>=10||offers.has(code)){act(from,'no',code);return}
   offers.set(code,{from,name:peer.name,until:Date.now()+120000})
   notify(peer.name+' 递来一张纸条，点「联机」接收。')
   return
  }
  if(kind==='stop'||kind==='give'){
   const item=offers.get(code)
   if(!item||item.from!==from)return
   offers.delete(code)
   if(kind==='stop'){notify(peer.name+' 收回了纸条。');return}
   if(!item.taking||!acceptable(data)){act(from,'no',code);notify('没有接好这张纸条。');return}
   const [id,tone,pages,stamp]=data
   const original=notes.get(id)
   if(original&&(original.state!=='copy'||original.tone!==tone||original.pages.some((sheet,i)=>
    !pages[i]||JSON.stringify(sheet)!==JSON.stringify(pages[i].slice(0,sheet.length))))){
    act(from,'no',code);notify('手里还有另一份，保留了原来的纸条。');return
   }
   // 见过的笔迹不能被改写，新行也不能冒作本人的字。时间和位置以接收时的场景为准。
   if(pages.some((page,i)=>page.slice(original?.pages[i]?.length||0).some(([id])=>id===self()))){
    act(from,'no',code);notify('这份纸条与本机的笔迹记录不符。');return
   }
   stamp[0]=Date.now();stamp[1]=person(peer);stamp[2]=person(mine)
   const note={id,tone,pages,received:pages.length,draft:'',page:pages.length-1,to:from,state:'mine',message:'从'+peer.name+'手里接到。',stamps:[...(original?.stamps||[]),[...stamp,false]]}
   notes.set(id,note)
   act(from,'got',code)
   notify('收到了'+peer.name+'的纸条。',note)
   return
  }
  const mail=outbox.get(code)
  if(!mail||mail.to!==from)return
  if(kind==='no'){finish(code,'对方没有接收，纸条还在你手里。');return}
  if(kind==='take'&&mail.note.state==='waiting'){
   const {note,pages}=mail
   mail.stamp=[Date.now(),person(mine),person(peer)]
   if(!act(from,'give',code,[note.id,note.tone,pages,mail.stamp])){finish(code,'没传过去，纸条还在。');return}
   mail.until=Date.now()+50000;note.state='sending';note.message='递给'+peer.name+'了，正在等回执。';notify()
  }else if(kind==='got'&&mail.note.state==='sending')finish(code,peer.name+'接到了。你可以下载留念。',true)
 }
 function tick(){
  const now=Date.now()
  for(const [code,item]of offers)if(!student(item.from)||item.until<now){
   offers.delete(code);act(item.from,'no',code);notify('有一张邀请已过期。')
  }
  for(const [code,item]of outbox)if(!student(item.to)||item.until<now){
   if(item.note.state==='sending')finish(code,'没有收到回执。请向同学确认，可先存图。',true)
   else stop(item.note,'对方已离开或邀请过期，纸条还在。')
  }
 }
 return {notes,offers,receive,offer,start,stop,decide,tick,clear(){nextOffer.clear();notes.clear();offers.clear();outbox.clear()}}
}

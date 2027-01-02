import {validDraw,turn} from './turn.cjs'
import {history as readingHistory,remember} from '../community/rotation.cjs'
import groups from './leaf-ids.cjs'
const byIndex=groups.flatMap(([a,b,c,d,e],i)=>[
 'memoir-'+a,'memoir-'+b,'gpt-'+(i*2+1),'memoir-'+c,'memoir-'+d,'gpt-'+(i*2+2),'memoir-'+e
])
// 保留旧版数字进度。洗牌队列另存，即使旧网页写回数字也能接着往下翻。
const key='dayu-reading-v1',queue='dayu-rotation-v2'
let next=0,pile={},memory=false
function count(){
 if(!memory)try{
  const n=Number(localStorage.getItem(key)??next)
  if(Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER)return n
 }catch{memory=true}
 return next
}
function load(){
 if(!memory)try{
  const data=localStorage.getItem(queue)
  const old=data&&data.length<40000?JSON.parse(data):null
  if(old&&typeof old==='object'&&!Array.isArray(old))pile=old
 }catch{}
 return pile
}
export function position(){
 const n=count(),last=load().last
 return n&&last?.count===n&&Number.isInteger(last.leaf)&&last.leaf>=0&&last.leaf<1792?last.leaf+1:n
}
export function nextIndex(d){
 const draw=validDraw(d)
 const recent=draw&&d.groups?readingHistory():null
 const index=count(),page=draw?turn(load(),index,d,Math.random,recent&&(i=>recent.recent.includes(byIndex[i]))):index
 if(recent)remember(recent,byIndex[page.leaf])
 if(!draw||d.groups)next=index+1
 if(!memory)try{
  if(!draw||d.groups)localStorage.setItem(key,String(next))
  if(draw)localStorage.setItem(queue,JSON.stringify(pile))
 }catch{memory=true}
 return page
}
export function takeLeaf(book,show,site,pictures,tips){
 const groups=book?.leaves.length/7||0
 requestIndex(true,result=>{
  if(typeof result==='number')return show(book?.leaves[result%book.leaves.length],result%pictures,result%tips)
  show(book?.leaves[result.leaf],result.image,result.tip)
 },{groups,site,pictures,tips})
}
export function requestIndex(advance,render,draw){
 const local=()=>advance?nextIndex(draw):position()
 if(parent===window||location.href.split('#')[0]!=='about:srcdoc'||
    document.querySelector('meta[name="dayu-host"]')?.content!=='launcher')return render(local())
 // 沙盒只向启动页索取序号。旧版启动页仍可返回单个数字。
 const {port1,port2}=new MessageChannel()
 const finish=i=>{
  clearTimeout(timer);port1.close()
  const ok=advance&&draw&&Number.isInteger(i?.image)&&i.image>=0&&i.image<draw.pictures&&
   Number.isInteger(i.tip)&&i.tip>=0&&i.tip<draw.tips&&Number.isInteger(i.leaf)&&
   (draw.groups?i.leaf>=0&&i.leaf<draw.groups*7:i.leaf===-1)
  render(ok||Number.isSafeInteger(i)&&i>=0?i:local())
 }
 const timer=setTimeout(finish,1000)
 port1.onmessage=e=>finish(e.data)
 parent.postMessage({type:'dy:turn-leaf',advance,draw},'*',[port2])
}
export function layLeaf(el,leaf,mark){
 el.classList.toggle('fromGPT',!!leaf.ai)
 el.dataset.key=leaf.key
 el.dataset.size=leaf.body.length<=22?'short':leaf.body.length>42?'long':'mid'
 const name=document.createElement('div'),words=document.createElement('p')
 name.className='leafBy'
 if(leaf.ai){
  const brand=document.createElement('img')
  brand.alt='ChatGPT'
  brand.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mark)
  name.append(brand)
 }else name.textContent='《余中回忆录》'+(leaf.alias?'　·　'+leaf.alias:'')
 words.className='leafWords'
 words.textContent=leaf.body
 el.replaceChildren(name,words)
}

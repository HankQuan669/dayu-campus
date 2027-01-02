import {layLeaf,requestIndex} from './leaf.js'

// 信箱和全幅画笺共用这一叠小笺。主动翻读不改变下次等候时的次序。
export function reader(edition,onClose){
 const root=document.createElement('dialog')
 root.id='leafReader'
 root.setAttribute('aria-labelledby','leafTitle')
 root.innerHTML=`<div class="leafTop"><h2 id="leafTitle">等候小笺</h2>
 <select class="leafGroup" aria-label="选一组小笺"></select>
 <button class="leafClose" type="button" aria-label="收好小笺">×</button></div>
 <div class="leafMenu" role="group" aria-label="选读">
  <button type="button">一起读</button><button type="button">余中回忆录</button><button type="button">ChatGPT</button>
 </div>
 <div class="leafTray"><article class="dayuLeaf" aria-live="polite" aria-atomic="true"></article></div>
 <div class="leafBottom">
  <button type="button" class="leafPrev">‹　上一张</button>
  <span class="leafCount"></span>
  <button type="button" class="leafNext">下一张　›</button>
 </div>
 <div class="leafTail"><button type="button" class="leafLast">刚才等候时读到的那张</button>
 <small>校友原文摘自《余中回忆录》。署名 ChatGPT 的小笺由 AI 写给返校的人。</small></div>`
 document.body.append(root)
 const $=s=>root.querySelector(s),menu=[...root.querySelectorAll('.leafMenu button')]
 const card=$('.dayuLeaf'),last=$('.leafLast'),group=$('.leafGroup')
 let book,list,at=0,index=0,remember=0,opening=0
 const currentGroup=()=>Math.floor(book.leaves.indexOf(list[index])/7)
 group.onchange=()=>{index=Number(group.value)*[7,5,2][at];draw(0)}
 function choose(tab,item,animate=true){
  at=tab
  menu.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===tab)))
  list=book.leaves.filter(row=>tab===0||!!row.ai===(tab===2))
  index=list.indexOf(item)
  if(index===-1)index=Math.max(0,Math.floor(book.leaves.indexOf(item)/7))*[7,5,2][tab]
  draw(0,animate)
 }
 function draw(direction,animate=true){
  index=(index+list.length+direction)%list.length
  layLeaf(card,list[index],book.mark)
  group.value=String(currentGroup())
  $('.leafCount').textContent=String(index+1).padStart(2,'0')+' / '+list.length
  last.hidden=!remember||list[index]===book.leaves[(remember-1)%book.leaves.length]
  if(animate&&card.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
   for(const a of card.getAnimations())a.cancel()
   card.animate([{opacity:.4,transform:'translateX('+direction*12+'px) rotate('+direction*1.6+'deg)'},{opacity:1,transform:'none'}],{duration:250,easing:'ease-out'})
  }
 }
 menu.forEach((button,i)=>button.onclick=()=>choose(i,list[index]))
 $('.leafClose').onclick=()=>root.close()
 $('.leafNext').onclick=()=>draw(1)
 $('.leafPrev').onclick=()=>draw(-1)
 last.onclick=()=>{choose(0,book.leaves[(remember-1)%book.leaves.length]);$('.leafNext').focus()}
 root.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();draw(e.key==='ArrowLeft'?-1:1)}
  if(e.key==='Escape'){e.preventDefault();root.close()}
 }
 root.onclose=()=>{opening++;onClose?.()}
 root.onclick=e=>{
  if(e.target!==root)return
  const r=root.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)root.close()
 }
 function open(key){
  book??=edition()
  if(!book)return false
  const linked=key&&book.leaves.find(v=>v.key===key)
  if(root.open){if(linked)choose(0,linked);return true}
  group.hidden=!book.chapters
  if(book.chapters&&!group.options.length)book.chapters.forEach((title,i)=>group.add(new Option(String(i+1).padStart(2,'0')+' · '+title,String(i))))
  const stamp=++opening
  requestIndex(false,n=>{
   if(stamp!==opening||root.open)return
   const here=list?.[index]
   if(linked||!here||n!==remember){
    remember=n
    choose(0,linked||book.leaves[n?(n-1)%book.leaves.length:0],false)
   }else choose(at,here,false)
   root.showModal()
   root.scrollTop=0
  })
  return true
 }
 return {open,close(){opening++;if(root.open)root.close()}}
}

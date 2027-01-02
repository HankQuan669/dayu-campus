import {choices,sliders,kitOrder,lookKeys} from './profile.js'

const tabs=[
 ['常用'],['发型','hair'],['五官','shape','brow','eyes','nose','mouth'],
 ['微调','width','spacing','eyeSize','chin'],['穿搭','kit','glasses','bag'],['动作','action']
]
const captions={hair:'发型',shape:'脸型',brow:'眉形',eyes:'眼形',nose:'鼻形',mouth:'嘴形',kit:'校服',glasses:'眼镜',bag:'背包',action:'动作'}
const hairOrder=[0,1,9,2,3,6,7,4,8,5]
function node(parent,tag,name,text){
 const e=document.createElement(tag)
 if(name)e.className=name
 if(text)e.textContent=text
 if(tag==='button')e.type='button'
 parent.append(e)
 return e
}
// 入校校牌和独立角色卡共用小样与微调逻辑。仅活动页创建选项，不为小样启动 WebGL。
export function fitting(target,quick,samples,read,write,view,role=false){
 const {image,index,cols,rows}=samples
 const parent=target.parentNode
 const top=node(target,'div','fitTabs')
 top.setAttribute('aria-label','形象分类')
 const pane=node(target,'div','fitBody'),options=node(pane,'div','fitOptions')
 pane.prepend(quick)
 const history=[]
 const start={...read()}
 let page=0,previous={...start},changing=false
 function snapshot(q){return Object.fromEntries(lookKeys.map(k=>[k,q[k]]))}
 function sample(host,k,i){
  const n=index[k]+i,x=n%cols,y=Math.floor(n/cols)
  const el=node(host,'i','fitSample');el.setAttribute('aria-hidden','true')
  el.style.backgroundSize=cols*100+'% '+rows*100+'%'
  el.style.backgroundPosition=x/(cols-1)*100+'% '+y/(rows-1)*100+'%'
  host.prepend(el)
 }
 target.style.setProperty('--samples','url('+image+')')
 const summary=node(target,'div','fitTools')
 const text=node(summary,'span','fitChoice')
 const undo=node(summary,'button','','撤销'),reset=node(summary,'button','','还原')
 reset.title='还原到打开时的形象'
 function apply(q,remember=true){
  changing=true
  if(remember)save(read())
  write(q)
  previous={...read()};changing=false
  sync()
 }
 function save(q){
  history.push({...snapshot(q),action:q.action})
  if(history.length>36)history.shift()
 }
 undo.onclick=()=>{if(history.length)apply(history.pop(),false)}
 reset.onclick=()=>apply(start)
 function sync(){
  const q=read()
  if(!changing&&Object.keys(previous).some(k=>previous[k]!==q[k])){
   save(previous);previous={...q}
  }
  const selected=page===5?choices.action[q.action]:''
  text.textContent=page===5?(role?'平时动作 · '+selected:'动作预览 · '+selected):
   choices.hair[q.hair]+' · '+choices.kit[q.kit].split(' · ')[1]
  undo.disabled=!history.length
  reset.disabled=Object.keys(start).every(k=>q[k]===start[k])
  for(const b of options.querySelectorAll('[data-look]')){
   const k=b.dataset.look
   if(b.type==='range'){
    b.value=q[k];b.previousElementSibling.lastChild.textContent=String(q[k])
   }else b.setAttribute('aria-pressed',q[k]===+b.dataset.n?'true':'false')
  }
 }
 function group(k){
  const row=node(options,'div','fitRow')
  row.dataset.group=k
  if(sliders[k]){
   const [name,a,b]=sliders[k]
   const label=node(row,'label','fitRange'),bar=node(label,'span','',name)
   node(bar,'output')
   const input=node(label,'input')
   input.type='range';input.dataset.look=k;input.min=0;input.max=100;input.step=1
   input.setAttribute('aria-label',name)
   const ends=node(label,'span','fitEnds')
   node(ends,'small','',a);node(ends,'small','',b)
   let saved=false
   input.oninput=()=>{apply({...read(),[k]:+input.value},!saved);saved=true}
   input.onchange=input.onblur=()=>{saved=false}
   return
  }
  const grid=node(row,'div','fitGrid')
  grid.setAttribute('role','group');grid.setAttribute('aria-label',captions[k])
  const layout=k==='kit'?kitOrder:k==='hair'?hairOrder:choices[k].map((_,i)=>i)
  grid.style.setProperty('--cells',Math.min(layout.length,k==='action'?4:k==='glasses'?3:5))
  for(const i of layout){
   const name=choices[k][i]
   const b=node(grid,'button','fitOption')
   b.dataset.look=k;b.dataset.n=i;b.setAttribute('aria-label',name)
   sample(b,k,i);node(b,'span','',k==='kit'?name.split(' · ')[1]:name)
   b.onclick=()=>{
    view(page,k,i)
    const q=read()
    if(q[k]!==i)apply({...q,[k]:i})
    else write(q)
   }
  }
 }
 function choose(i,initial=false){
  page=i;quick.hidden=!!page;options.hidden=!page
  const tab=tabs[i]
  for(const [j,b] of [...top.children].entries())b.setAttribute('aria-pressed',i===j?'true':'false')
  options.replaceChildren()
  target.dataset.fit=i
  for(const k of tab.slice(1))group(k)
  pane.scrollTop=0
  if(!initial)view(i)
  sync()
 }
 tabs.forEach(([name],i)=>{
  const b=node(top,'button','',name)
  b.onclick=()=>choose(i)
  b.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   const j=(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length
   top.children[j].focus();choose(j)
  }
 })
 if(!role){
  const kits=parent.querySelectorAll('#kitSet button')
  kits.forEach((b,i)=>sample(b,'kit',kitOrder[i]))
 }
 choose(0,true)
 return {sync,get page(){return page},home(){choose(0)}}
}

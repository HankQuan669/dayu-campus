import {studioScene} from './scene.js'
import {notebook} from './notebook.js'
import {collectionsUI} from './files.js'
import {editor} from './editor.js'

// 由真实的讲台朝向、教室区间和石板分缝决定命中，鸟瞰和楼外不弹出工具。
export function writingRoom({player,prepare,leave,dirty}){
 const tap=document.createElement('button'),name=document.createElement('span')
 const key=document.createElement('kbd')
 tap.id='inkTap';tap.hidden=true;key.textContent='E'
 tap.append(key,name)
 document.getElementById('boxTap').after(tap)
 const personal=notebook()
 let book=personal,binding
 const files=collectionsUI(personal,key=>scene?.at(key),dirty)
 let scene,panel,pending=false,visit=0
 const active=()=>files.active||pending||!!panel?.active
 const search=xy=>!active()&&scene?.pick(player(),xy)
 // 从课桌也能点板面。E 在前排靠近讲台时才接管，远处仍然留给座位。
 function withinReach(board){
  if(board.water)return true
  const foot=player(),dx=foot.x-board.p[0],dz=foot.z-board.p[2]
  return dx*board.s+dz*board.c<=1.95&&Math.abs(dx*board.c-dz*board.s)<=board.width/2+.56
 }
 function hide(){tap.hidden=true}
 function hud(){
  const b=search()
  if(!b)return hide()
  const hint=withinReach(b)?'E':'Shift + E'
  if(key.textContent!==hint)key.textContent=hint
  const text=b.water?'蘸水写字 · '+b.number+' 号板':'写黑板'+(b.side?(b.side>0?' · 左':' · 右'):'')
  if(name.textContent!==text)name.textContent=text
  tap.hidden=false
 }
 function open(xy,closeOnly=false,key){
  const board=key?scene?.at(key):search(xy)
  if(!board||closeOnly&&!withinReach(board))return false
  const n=++visit
  pending=true;hide()
  prepare()
  const show=()=>{
   if(visit!==n)return
   pending=false
   if(!panel)panel=editor(book,leave,files)
   panel.open(board,scene.siblings(board))
  }
  if(book.loading)book.loading.then(show)
  else show()
  return true
 }
 tap.onclick=()=>open()
 function disconnect(){
  visit++
  if(pending){pending=false;leave()}
  panel?.close()
  scene?.dispose()
  scene=null;binding=null
  hide()
 }
 function connect(w,viewer){
  disconnect()
  binding=[w,viewer]
  scene=studioScene(w,viewer,book)
  book.refresh().then(dirty)
 }
 function share(next,prompt){
  const before=book
  if((next||personal)===book)return
  const current=binding
  disconnect();panel?.destroy();panel=null
  if(before.shared){before.listen(null);files.end(prompt)}
  book=next||personal
  if(book.shared)files.begin()
  if(book.shared)book.listen((key,kind,msg)=>{
   if(kind==='change'&&book.ready&&key&&!key.includes('/stone/'))files.capture(book)
   if(kind==='ready')files.capture(book)
   if(kind==='reset'){panel?.close();visit++;pending=false}
   else panel?.update(key,kind,msg)
   if(kind!=='live')dirty()
  })
  if(current)connect(...current)
  dirty()
 }
 const sync=()=>{if(scene&&!active()&&!document.hidden)book.refresh().then(dirty)}
 window.addEventListener('pageshow',sync)
 document.addEventListener('visibilitychange',sync)
 return {files,active,open,hud,connect,disconnect,hide,share,follow:key=>!!book.shared&&book.ready&&!active()&&open(null,false,key),frame:(v,n)=>scene?.frame(v,n)}
}

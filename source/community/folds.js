// 选段以原文位置为准。格子始终占位，跨行或跨栏的同一段一起开合。
function foldRows(rows,ranges){
 let offset=0,index=0
 const groups=ranges.map(()=>[])
 for(const row of rows){
  let piece
  for(const cell of [...row.childNodes]){
   const value=cell.textContent,start=offset
   offset+=value.length
   while(index<ranges.length&&start>=ranges[index][1]){index++;piece=null}
   if(index===ranges.length)break
   if(cell.nodeType!==1||offset<=ranges[index][0])continue
   if(!piece){
    const button=document.createElement('button')
    button.type='button'
    button.className='inkFold'
    row.insertBefore(button,cell)
    piece={button,cells:[]}
    groups[index].push(piece)
   }
   piece.cells.push([cell,value])
   piece.button.append(cell)
  }
  if(index===ranges.length)break
 }
 for(const [i,pieces] of groups.entries()){
  let open=false
  function draw(){
   for(const {button,cells} of pieces){
    button.dataset.passage=i
    button.setAttribute('aria-expanded',String(open))
    button.setAttribute('aria-label',open?cells.map(([,ch])=>ch).join('')+'，点击收起':'点击可查看')
    for(const [cell,value] of cells)cell.textContent=open?value:''
   }
  }
  for(const {button} of pieces){
   button.onclick=()=>{open=!open;draw()}
   const hint=()=>{
    const panel=button.closest('.gridReader').getBoundingClientRect(),box=button.getBoundingClientRect()
    button.style.setProperty('--hintX',Math.max(panel.left+47,Math.min(panel.right-47,box.left+box.width/2))-box.left+'px')
    button.classList.toggle('hintBelow',box.top<Math.max(0,panel.top)+36)
   }
   button.onpointerenter=button.onfocus=hint
  }
  draw()
 }
}
export function foldPassages(host,folds){
 if(!folds)return
 if(folds.title)foldRows(host.querySelectorAll('.titleRow'),folds.title)
 if(folds.body)foldRows(host.querySelectorAll('.inkRow'),folds.body)
 const help=document.createElement('span')
 help.className='foldHint'
 help.textContent='灰框内保留原文，点击可查看，再点收起。'
 host.prepend(help)
}
// 来信目录本身是打开信件的按钮，预览不包含被遮住的字句。
export function letterPreview(note){
 const line=document.createElement('span')
 function append(field){
  const text=note[field]
  let pos=0
  for(const [a,b] of note.folds?.[field]||[]){
   const mark=document.createElement('i')
   mark.className='foldPreview'
   mark.textContent='…'
   line.append(text.slice(pos,a),mark)
   pos=b
  }
  line.append(text.slice(pos))
 }
 if(note.title){line.append('《');append('title');line.append('》　')}
 append('body')
 return line
}

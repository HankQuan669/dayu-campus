import {unpack,shades,fit} from './leaflet.js'
import {isOriginal} from './draw.cjs'
import {saveLetter,saveEdition,saveShort} from './keepsake.js'
import {letters} from './grid.cjs'
import {sceneryLink} from '../camera/print.js'
import {decode,types} from '../camera/negative.cjs'

import {attachPrint} from './picture.js'
import {foldedName} from './surname.cjs'

// 只从已经展示的信件取文字。灰框按当前的展开状态保留，联系栏和投递回执不入画。
function visible(r,host,key,selector){
 const text=r[key]||''
 const ranges=r.folds?.[key]
 if(!ranges)return text
 let result='',last=0
 for(const [i,[a,b]] of ranges.entries()){
  const open=host.querySelector(selector+' .inkFold[data-passage="'+i+'"][aria-expanded=true]')
  const part=text.slice(a,b)
  result+=text.slice(last,a)+(open?part:letters(part).map(c=>c==='\n'?c:'■').join(''))
  last=b
 }
 return result+text.slice(last)
}
async function printPublic(r,host,series,getPhoto){
 const slip=host.querySelector('.slipFace')
 const data=r.folds?{body:visible(r,host,'body','.inkRow'),title:visible(r,host,'title','.titleRow')}:
  series?{body:r.body,title:r.topic}:slip?unpack(r):r
 const {title,body,tone}=data
 const credit=series==='校园剪报'?[r.source,'《'+r.article+'》'].filter(Boolean).join(' · '):
  series?'摘自《余中回忆录》':''
 const hiddenName=!series&&host.closest('article')?.querySelector('.nameMask[aria-expanded=false]')?foldedName(r.alias):null
 const row={title,body,hiddenName,alias:r.alias||(series?'':'一位校友'),year:r.year,writtenOn:r.writtenOn,
  date:r.date,credit,series,publicShot:r.shot,dense:!fit(body).fits,masked:!!r.folds}
 const compact=slip||(!series&&!r.folds&&!row.dense)
 return saveLetter(row,compact?(shades[tone]||'#fff8d7'):null,await getPhoto?.())
}
const two=n=>String(n).padStart(2,'0')
export function readTools(r,host,series='',special=false){
 const getPhoto=attachPrint(host,r.shot)
 const group=document.createElement('div')
 group.className='readArt'
 const detail=document.createElement('small')
 detail.setAttribute('role','status')
 const save=document.createElement('button')
 save.className='savePublic';save.type='button';save.textContent='保存图片'
 if(r.folds||(!isOriginal(r)&&!series&&!special&&foldedName(r.alias)))detail.textContent='图片按当前展开状态保存。'
 else if(special?.brand){
  save.textContent='保存长图'
  detail.textContent='按阅读版式保存为一张白底长图，含随信附件目录。'
 }
 save.onclick=async()=>{
  if(save.disabled)return
  save.disabled=true
  const status=t=>{detail.textContent=t}
  status(getPhoto?'正在把照片和信纸排在一起…':'正在排版…')
  try{
   const preview=special?await saveEdition(r,status,special):
    isOriginal(r)?await saveShort(r,host.querySelector('.leafBy img')):await printPublic(r,host,series,getPhoto)
   status(preview?'已生成图片，可再次打开保存。':'已请求下载，请查看浏览器下载记录。')
  }catch(e){status(e.message||'图片暂时没能保存。')}
  finally{save.disabled=false}
 }
 const q=decode(r.shot)
 if(q){
  const a=document.createElement('a')
  const m=q.sky.minute
  a.className='openScenery'
  a.textContent='看随信风景 · '+(q.site==='old'?'老校区':'新校区')+' '+two(Math.floor(m/60))+':'+two(m%60)+' · '+types[q.model]
  a.href=sceneryLink(r.shot)
  a.target='_blank';a.rel='noopener noreferrer'
  a.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   if(!a.dispatchEvent(new CustomEvent('dayu-scenery',{detail:r.shot,bubbles:true,cancelable:true})))e.preventDefault()
  }
  group.append(a)
  detail.textContent='轻点相纸看大图。保存图片会带上风景，扫码可回到取景处。'
 }
 group.append(save,detail)
 return group
}

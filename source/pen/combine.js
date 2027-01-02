import {validPage} from './store.js'
import {stroke,original} from './paint.js'
// 按两种真实黑板的比例检查新旧笔迹，在墨迹外留几像素余量，避免描在同一条线附近。
export const ratio=key=>key.startsWith('old/')?5.545/1.591:1.556/1.659
function mask(key,ops){
 const c=document.createElement('canvas')
 c.height=320;c.width=Math.round(320*ratio(key))
 const g=c.getContext('2d',{willReadFrequently:true})
 for(const op of ops)stroke(g,op)
 return g.getImageData(0,0,c.width,c.height).data
}
function overlaps(key,left,right){
 const a=mask(key,left),b=mask(key,right),w=Math.round(320*ratio(key)),edge=4
 for(let y=0;y<320;y++)for(let x=0;x<w;x++){
  if(!b[(y*w+x)*4+3])continue
  for(let j=Math.max(0,y-edge);j<Math.min(320,y+edge+1);j++){
   for(let i=Math.max(0,x-edge);i<Math.min(w,x+edge+1);i++){
    if(a[(j*w+i)*4+3])return true
   }
  }
 }
 return false
}
export function combine(key,base,other){
 const blocked=why=>({ok:false,why}),same=()=>blocked('这里已经有这些笔迹了')
 if(!other.length)return blocked('没有额外笔迹')
 if(!validPage({key,ops:base})||!validPage({key,ops:other}))return blocked('板面内容无效')
 if(!base.length)return {ok:true,why:'这块板还没有自己的笔迹',next:other,delta:other}
 // 只忽略两边完全相同的片段。长按板擦或整板重置不可凭视觉猜测原意。
 const seen=base.map(v=>JSON.stringify(v)),src=other.map(v=>JSON.stringify(v))
 let common=0
 for(let i=0;i<seen.length&&common<src.length;i++){
  if(seen[i]!==src[0])continue
  let k=1
  while(k<src.length&&seen[i+k]===src[k])k++
  common=Math.max(k,common)
 }
 if(common===src.length)return same()
 const delta=other.slice(common),next=base.concat(delta)
 if(!validPage({key,ops:next}))return blocked('合起来超出本板容量')
 if(next.some(op=>op[0]==='clean'||op[0]==='rub'))return blocked('一边有擦除记录，保留两份更稳妥')
 if(overlaps(key,base,delta))return blocked('两边的笔迹碰到了一起')
 return {ok:true,why:'书写区域分开，可以合并',next,delta}
}
export function sample(canvas,key,ops,board){
 canvas.height=310;canvas.width=Math.round(310*ratio(key))
 const g=canvas.getContext('2d')
 if(board)original(g,board)
 for(const op of ops)stroke(g,op)
 g.globalCompositeOperation='destination-over';g.fillStyle=key.startsWith('old/')?'#244940':'#272b2a';g.fillRect(0,0,canvas.width,canvas.height)
}

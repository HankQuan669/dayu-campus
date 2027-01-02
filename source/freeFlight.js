import {inside,clamp} from './data.js'
import {wingAt,stepY,floorY} from './storey.js'
import {wrongSide} from './washroomPlan.js'

// 本页有效，不写入个人档案。C 仍是校庆快捷键，只有跟上 H 才还原取景。
export function flightCode(snapshot,unlock){
 const word='CHINESECANFLY'
 let cursor=0,start=0,revert=null
 function reset(){cursor=0;revert=null}
 function push(code,now){
  if(code==='ShiftLeft'||code==='ShiftRight')return false
  if(cursor&&now-start>15000)reset()
  if(cursor&&code==='Key'+word[cursor]){
   if(cursor===1){revert?.();revert=null}
   if(++cursor===word.length){reset();unlock()}
   return true
  }
  reset()
  if(code==='KeyC'){start=now;cursor=1;revert=snapshot()}
  return false
 }
 return {push,reset}
}

// 只对主体墙、封闭窗和楼板做三维相交。步行使用的树木、路灯、课桌等碰撞不参与。
const envelope=new Set(['block','stone','cream','flat','slate','glass','windows','brick','greyBrick','agedBrick','tar','floor','clearPane','strips','terrazzo','galleryTile','trim','labStone'])
const indexByWorld=new WeakMap()
const radius=.155
const bucket=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8)
function structure(w){
 if(indexByWorld.has(w))return indexByWorld.get(w)
 const cells=new Map()
 for(const [key,items] of Object.entries(w.batches)){
  if(!key.startsWith('box:')||!envelope.has(key.slice(4)))continue
  for(const [[x,y,z],[sx,sy,sz],,angle,dir,asset] of items){
   if(dir||asset||sy<.045||y+sy/2<.4||Math.max(sx,sz)>180)continue
   if(!(sy>=1.28&&Math.max(sx,sz)>=.9||Math.min(sx,sz)>=1&&sy>=.08))continue
   const c=Math.cos(angle),s=Math.sin(angle)
   const rx=sx*.5+radius,rz=sz*.5+radius,dx=Math.abs(c)*rx+Math.abs(s)*rz,dz=Math.abs(s)*rx+Math.abs(c)*rz
   const ob={x,z,rx,rz,lo:y-sy*.5-radius,hi:y+sy*.5+radius,c,s}
   for(let i=Math.floor((x-dx)/8);i<=Math.floor((x+dx)/8);i++)
    for(let j=Math.floor((z-dz)/8);j<=Math.floor((z+dz)/8);j++){
     const k=i*4096+j
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push(ob)
    }
  }
 }
 indexByWorld.set(w,cells)
 return cells
}
export function canFly(w,x,y,z){
 if(!inside(w.edge,x,z)||y<w.height(x,z)+.54||y>180||y<28&&wrongSide(w,x,z,y))return false
 const list=structure(w).get(bucket(x,z))
 if(!list)return true
 for(const ob of list){
  if(y<ob.lo||y>ob.hi)continue
  const dx=x-ob.x,dz=z-ob.z
  if(Math.abs(dx*ob.c-dz*ob.s)<ob.rx&&Math.abs(dx*ob.s+dz*ob.c)<ob.rz)return false
 }
 return true
}
export function flyBy(w,p,x,y,z,eye){
 const parts=Math.max(1,Math.ceil(Math.hypot(x,y,z)/.115))
 x/=parts;y/=parts;z/=parts
 for(let j=0;j<parts;j++){
  if(y&&canFly(w,p.x,p.y+y,p.z))p.y+=y
  if(x&&canFly(w,p.x+x,p.y,p.z))p.x+=x
  if(z&&canFly(w,p.x,p.y,p.z+z))p.z+=z
 }
 p.level=p.y-eye
}
export function touchdown(w,p,eye){
 // 优先停在脚下最近的有效楼层。屋顶没有可走区域时再找附近的落脚点。
 const inspect=(x,z)=>{
  if(!inside(w.edge,x,z))return
  const b=wingAt(w,x,z)
  const ground=floorY(w,x,z)
  const levels=b?b.levels.map((_,i)=>b.y(i)).reverse():[ground]
  if(b?.roof)levels.unshift(b.roof.top)
  for(let y of levels){
   if(y>p.y-.28)continue
   const level=stepY(w,x,z,y,.39)
   if(level!=null&&canFly(w,x,level+eye,z))return {x,z,level,y:level+eye}
  }
 }
 let result=inspect(p.x,p.z)
 for(let r=.48;!result&&r<7;r+=.48){
  const n=Math.ceil(9*r)+6
  for(let i=0;!result&&i<n;i++)result=inspect(p.x+r*Math.cos(i*2*Math.PI/n),p.z+r*Math.sin(i*2*Math.PI/n))
 }
 if(result)return result
 const safe=w.safe(p.x,p.z,36,.41)
 if(safe){
  const level=floorY(w,...safe)
  return {x:safe[0],z:safe[1],level,y:level+eye}
 }
 return p.launch
}

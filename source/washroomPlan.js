// 萤竹楼一层四处均为女厕。二至六层，女厕靠两端外墙，男厕靠楼梯。
// 卫生间隔间与共用中墙之间留宽过道。门、落点和寻路使用同一排布。
export const washLayout=width=>({stallDepth:2.096,outer:width/2-.049,door:width*.289,opening:1.51})
export const washNames=['男厕','女厕']
export const stallRow={start:3.055,step:1.136,count:5}
export const stallCenters=Array.from({length:stallRow.count},(_,i)=>stallRow.start+(i+.5)*stallRow.step)
export function roleAccess(w,look){
 const style=look?.style===0||look?.style===1?look.style:null
 if(w.washStyle===style)return
 w.washStyle=style
 // 寻路网格缓存了每个采样点能否落脚，角色就绪后再按校牌重建。
 w.nav=null
 w.floorGrids?.clear()
}
// f 从 0 开始，s 表示入口在这一组的西半侧或东半侧。
export function washStyleAt(b,r,f,s){
 return !f||s===(r.x<b.x?-1:1)?1:0
}
export function washSide(w,x,z,y=0){
 if(w.data?.id==='new'){
  for(const wing of w.buildings||[]){
   if(z>=wing.front||z<=wing.N||x<=wing.left||x>=wing.right||y>=wing.y(wing.n))continue
   const r=wing.modules.find(m=>x>=m.l&&x<=m.r)
   return ({g:1,m:0,a:2})[r?.key]??-1
  }
  return -1
 }
 const b=w.washWing
 if(!b||y>=b.roof.top-.05||!Number.isFinite(x)||!Number.isFinite(z)||z>=b.front||z<=b.N||x<=b.left||x>=b.right)return -1
 const r=x<b.x?b.modules[0]:b.modules.at(-1)
 if(x<r.l||x>r.r)return -1
 return washStyleAt(b,r,y>=b.y(1)-.05?1:0,x<r.x?-1:1)
}
export function wrongSide(w,x,z,y=0){
 if(w.washStyle==null)return false
 const n=washSide(w,x,z,y)
 return n>=0&&n<2&&n!==w.washStyle
}
export function washApproach(w,b,f,r){
 if(b.modern)return {id:'wash_'+b.id+'_'+f+'_'+r.key,block:b.id,f,name:b.name+' · '+(f+1)+'楼'+r.label,
  x:r.x,z:b.hall,h:b.y(f)+2,fy:b.y(f),vx:r.x,vz:b.hall,tx:r.x,tz:b.front-2,pitch:-.085,rank:4}
 // 一楼男生直达时停在这组入口之间的外廊，不把人带到某一侧门洞前。
 const outer=r.x<b.x?-1:1
 const s=w.washStyle===1?outer:w.washStyle===0&&f?-outer:0
 const x=r.x+washLayout(r.w).door*s,z=b.F-.769
 return {id:'wash_'+f+'_'+(r.x<b.x?'west':'east'),block:b.id,f,
  name:'萤竹楼 · '+(f+1)+' 楼'+(r.x<b.x?'西':'东')+'端卫生间',
  x,z,h:b.y(f)+2,fy:b.y(f),vx:x,vz:z,tx:x,tz:b.front-2,pitch:-.085,rank:4}
}

// 门轴和门口共用隔间坐标。只认脚下的楼层和当前门框，镜头隔墙看进去不触发。
export function stallAt(w,p,chair=false){
 if(!w?.cubicles||!p||p.jump||washSide(w,p.x,p.z,p.level)<0||wrongSide(w,p.x,p.z,p.level))return null
 if(p.seat)return p.seat.stall||null
 for(const d of w.cubicles){
  if(d.study!==chair||Math.abs(p.level-d.y)>.18||Math.abs(p.z-d.z+.406)>.40)continue
  const depth=(p.x-d.x)*d.s
  if(chair?depth>-.86&&depth<.37:depth>=.406&&depth<.96)return d
 }
 return null
}
export function stallSeat(stall){
 const {x,y,z,s}=stall
 return {x:x+s*.253,z:z-.406,y:y+1.231,floor:y+.02,direction:s*Math.PI/2,stall}
}

// 每层两端原有“卫”格。东端以萤竹、梅国之间的连廊定向，西端沿用相同左右次序。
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
export function washSide(w,x,z){
 const b=w.washWing
 if(!b||!Number.isFinite(x)||!Number.isFinite(z)||z>=b.front||z<=b.N||x<=b.left||x>=b.right)return -1
 const r=x<b.x?b.modules[0]:b.modules.at(-1)
 if(x<r.l||x>r.r)return -1
 return x<r.x?0:1
}
export function wrongSide(w,x,z){
 if(w.washStyle==null)return false
 const n=washSide(w,x,z)
 return n!==-1&&n!==w.washStyle
}
export function washApproach(w,b,f,r){
 const s=w.washStyle===0?-1:w.washStyle===1?1:0
 const x=r.x+1.516*s,z=b.F-.769
 return {id:'wash_'+f+'_'+(r.x<b.x?'west':'east'),block:b.id,f,
  name:'萤竹楼 · '+(f+1)+' 楼'+(r.x<b.x?'西':'东')+'端卫生间',
  x,z,h:b.y(f)+2,fy:b.y(f),vx:x,vz:z,tx:x,tz:b.front-2,pitch:-.085,rank:4}
}

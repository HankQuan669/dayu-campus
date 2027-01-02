import {southCourt} from './dimensions.js'

// 站在南门面向丽泽，左手为西。沿用校友原编号，按 05、04、03、02、01 排列。
// 西侧两间的门朝内廊，梯井在北侧。未确认用途的楼层仅开放内廊。
const roomOffset=slot=>[15,9,0,-9,-15][slot-1]
export const roomFront=1.806,officeDoor=1.94
const uses={F103:'穿堂旁',F104:'打印室',F105:'档案室、仓库',F204:'团委学生会',F205:'团委办公室'}
export function librarySign(ref){
 const {x,z,H}=southCourt
 if(!Object.hasOwn(uses,ref))return null
 const slot=Number(ref.slice(-1)),f=+ref[1]-1
 if(slot===3)return {xx:x-5.494,yy:2.58,zz:z+4.908,vx:x-4.11,vz:z+2.67,flip:true,f}
 return {xx:x+roomOffset(slot),yy:H*f+2.961,zz:z+roomFront-.184,vx:x+roomOffset(slot),vz:z-.84,flip:true,f}
}
export function libraryWing(base){
 const {x,z,width,depth:d,H,floors:n}=southCourt
 const left=x-width/2,right=x+width/2,F=z+d/2,N=z-d/2,B=z-2.4,T=z-5.6
 const stairs=[-1,1].map((k,index)=>{
  const u=x+k*8.04,label=index?'东梯':'西梯'
  return {x:u,w:4.08,l:u-2.04,r:u+2.04,index,key:'s',kind:'S',dir:-k,label,short:label}
 })
 const b={id:'library',name:'图书馆',group:'library',interior:true,x,z,d,H,n,width,left,right,N,F,B,T,
  front:z-1.74,hall:z,stairs,steps:11,y:f=>base+f*H}
 b.levels=Array.from({length:n},(_,f)=>{
  const cell=slot=>{
   const ref='F'+(f+1)+'0'+slot,room=uses[ref]
   const reading=f===0&&slot===1
   const label=reading?'阅览室':room||(slot===3?'内廊':'待补充')
   const cx=x+roomOffset(slot),side=reading?-1:1,w=slot===3?12:6
   const open=!!room||reading
   return {key:'r',index:slot-1,kind:open?'L':'X',ref:reading?'':ref,short:label,label,open,
     x:cx,l:cx-w/2,r:cx+w/2,w,cz:z+side*4.78,side,reading,slot,f}
  }
  const cells=[cell(5),cell(4),stairs[0],cell(3),stairs[1],cell(2),cell(1)]
  return {cells,f,y:b.y(f),left,right,rooms:cells.filter(r=>r.open)}
 })
 return b
}
export function libraryPose(b,f,r,door=false){
 let {x,cz:z,side,ref}=r
 let vx=x,vz=b.z+side*3.19,tx=x,tz=b.z+side*6.12,pitch=-.094
 if(r.reading){vx+=.37;tx=x+2.11;tz=b.z-6.84}
 if(r.slot===3){vx=b.x-3.68;vz=b.z+3.03;tx=b.x-5.52;tz=b.z+5.44}
 if(door){
  const s=librarySign(ref)
  if(s){vx=s.vx;vz=s.vz;tx=s.xx;tz=s.zz;pitch=.199}
  else{vz=b.z;tx=x;tz=b.z+side*1.8;pitch=.117}
 }
 return {id:'library_'+(ref||'reading'),name:'图书馆 · '+(ref?ref+' ':'')+r.label+(door?'门口':''),
  rank:4,block:b.id,f,slot:r.index,x,z,h:b.y(f)+2,fy:b.y(f),vx,vz,tx,tz,pitch}
}
export function libraryCell(b,f,x,z){
 const dx=x-b.x,dz=z-b.z,s=b.stairs.find(k=>x>=k.l&&x<=k.r)
 if(dz< -1.59&&s)return s
 if(Math.abs(dz)<1.78)return null
 const l=b.levels[f]
 if(dz<0)return l.rooms.find(r=>r.reading&&dx>10.08)
 if(!f&&Math.abs(dx)<6)return l.rooms.find(r=>r.slot===3)
 return l.rooms.find(r=>!r.reading&&x>=r.l&&x<=r.r)
}

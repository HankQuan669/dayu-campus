// 教学楼的分间和楼层。数组从西到东，层号由下至上。数字只表示 2024 年春季的考场号。
// O 办公室，B 备用教室，P 穿堂，R 阅览室，C 未编号教室，X 未标明用途，- 为屋面退台。
import {homeroom} from './rooms/homerooms.js'
import {diningPose} from './diningPlan.js'
import {libraryPose} from './libraryPlan.js'
import {D} from './data.js'
import {dimensions,southBlock,liPorch,terrace,oldHalls} from './dimensions.js'
const rows={
 guang:[['X','B','B','B','O'],[70,71,72,73,74],[69,68,67,66,65],[60,61,62,63,64],[59,58,57,56,55]],
 li:[[54,53,'P',52,51],[48,49,'O',50,'O'],[47,46,'O',45,44],[39,40,41,42,43],['-',38,37,36,'-']],
 ying:[['R','R','R','R','R','R'],[31,32,33,34,35,'O'],[30,29,28,27,26,'O'],[21,22,23,24,25,'O'],[20,19,18,17,16,'O'],['C','C','C','C','C','C']],
 mei:[['X',15,14,'X'],['O',12,13,'O'],['O',11,10,9],[5,6,7,8],[4,3,2,1]]
}
export const firstRise=(b,s,f)=>s.rear&&f===0?2.39:b.H*.5
// 丽泽楼穿堂两侧各一副折返梯，在三扇圆窗后共用最后一跑。各段踏步数和尺寸按层高推算。
// 首层的梯下与穿堂相通。朝北的凸窗和后门在转台之后，二楼从共用梯段直接进入横廊。
function liEntry(b){
 const {B,H}=b,steps=8,finish=4,unit=H/(steps*2+finish)
 // 首层转台向南错开，回梯起步处避开二层横廊的板边。
 return {porch:{...liPorch,front:b.F+liPorch.depth},start:B+2.72,knee:B+.906,turn:B+.186,back:B-.534,aisle:B+3.47,
  join:B+3.54,top:B+.883,exit:B+.388,office:B-.92,half:2.96,
  steps,finish,rise:steps*unit,merge:2*steps*unit}
}
export function corridorZ(b,f,x){
 if(b.lobby&&Math.abs(x-b.x)<=b.stairs[1].x-b.x+.48){
  if(f===1)return b.lobby.exit
  if(f===0)return b.lobby.aisle
 }
 return b.hall
}
export const CN='一二三四五六七八九'
export const floorLabel=f=>CN[f]+'层'
export const homeY=.173
// 第一实验楼只开放梯井、梯下穿廊和南向外廊。两侧仍按体量表示，保留原有 H 区标注。
export function labWing(){
 const {lab1w:a,lab1e:e}=oldHalls
 const {z,depth:d,H}=a,left=a.x-a.width/2,right=90.52
 const x=82.18,F=z+d/2,front=F-2.14
 const s={x,w:4.36,l:80,r:84.36,index:0,key:'s',kind:'S',dir:-1,rear:true,label:'楼梯',short:'楼梯'}
 const b={id:'lab1',name:'第一实验楼',group:'lab1',lab:true,x,z,d,H,n:e.floors,width:right-left,
  left,right,N:z-d/2,F,front,hall:(front+F)/2,B:z+1.55,T:z-2.41,steps:12,stairs:[s],y:f=>homeY+f*H}
 const section=(l,r,label,kind='X')=>({l,r,x:(l+r)/2,w:r-l,kind,label,short:label})
 b.levels=Array.from({length:b.n},(_,f)=>({
  f,y:b.y(f),left:f<a.floors?left:s.l,right,rooms:[],
  cells:[section(left,s.l,'西段',f<a.floors?'X':'-'),s,section(s.r,right,'东段')]
 }))
 return b
}
export function wing(id,name,x,z,width,keys,modern=false){
 let config=modern?southBlock:dimensions[id]
 let {depth:d,H,corridor,stair,run,steps,outer}=config
 let n=modern?5:rows[id].length
 let F=z+d/2,N=z-d/2,front=F-corridor,hall=(front+F)/2
 let B=F-(modern?5.31:corridor+1.85),T=B-run
 let modules=[],stairs=[],slots=[],roomCount=keys.filter(k=>k==='r').length
 const roomSpace=width-keys.reduce((t,k)=>t+(k==='s'?stair:k==='w'?4.29:0),0)
 const weights={s:stair,w:4.29,r:outer?(roomSpace-2*outer)/(roomCount-2):roomSpace/roomCount}
 // 丽泽楼的双梯围着中间一跨，顶层退台下三跨不变。
 if(config.centre)weights.r=(roomSpace-2*outer-config.centre)/(roomCount-3)
 let t=x-width/2
 const b={id,name,x,z,width,n,d,H,F,N,front,hall,B,T,steps,modules,stairs,slots,modern,left:t,right:t+width,group:['mei','ying'].includes(id)?'east':id}
 b.y=f=>homeY+f*H
 if(id==='li')b.lobby=liEntry(b)
 if(id==='ying')b.terrace=terrace
 for(let key of keys){
  let wide=key==='r'&&outer&&(slots.length===0||slots.length===roomCount-1)
  let w=wide?outer:key==='r'&&config.centre&&slots.length===2?config.centre:weights[key],o={key,x:t+w/2,w,l:t,r:t+w}
  if(key==='s'){
   o.index=stairs.length
   // 保留光华楼从走廊看左边上楼、右边出球场的方向。梅国、萤竹从车棚向南看右侧通行。
   o.rear=!modern&&id!=='li'
   o.dir=(id==='mei'||id==='ying'||id==='li'&&o.index===0)?1:-1
   if(b.lobby){
    // 两跑之间为扶手。后门和玻璃凸窗在同一片开敞过厅。
    const split=o.x-o.dir*.47,inner=split+o.dir*.72,outer=split-o.dir*.72
    const width=1.304
    o.entry={outer,inner,split,width,extent:.72+width/2,pass:o.x+o.dir*1.35}
   }
   stairs.push(o)
  }
  if(key==='r'){o.index=slots.length;slots.push(o)}
  modules.push(o);t+=w
 }
 b.levels=Array.from({length:n},(_,f)=>{
  let row=modern?slots.map(()=>'C'):rows[id][f],room=0
  let cells=modules.map(m=>{
   let code=m.key==='r'?row[m.index]:m.key==='s'?'S':'W'
   let kind=typeof code==='number'?'C':code
   let label=({S:m.index?'东梯':'西梯',W:'卫生间',O:'办公室',P:'穿堂',X:'未标注',C:'教室',B:'备用教室',R:'阅览室','-':'屋面'})[kind]
   let open='CBRP'.includes(kind)
   let serial=kind==='C'||kind==='B'?++room:0
   let unit=serial?(f+1)+'0'+(m.index+1):''
   let exam=typeof code==='number'?String(code).padStart(2,'0'):''
   let short=unit||label
   let cx=m.x,cz=(N+front)/2
   let door=m.w/2-1.06
   // 从正面由西往东数。+1 黑板在西端，-1 在东端，整室桌椅与讲台采用同一朝向。
   const eastBoard=id==='li'?[1,4]:id==='guang'?[0,4]:id==='ying'?[3]:[]
   const axis=(kind==='C'||kind==='B')&&eastBoard.includes(m.index)?-1:1
   const plate=modern&&unit?homeroom(id,unit):undefined
   return {...m,kind,code,exam,label,unit,short,plate,open,cx,cz,door,f,wing:id,axis,boardX:m.x-axis*(m.w/2-.32)}
  })
  let inds=cells.filter(q=>q.kind!=='-')
  return {f,cells,left:inds[0].l,right:inds.at(-1).r,y:b.y(f),rooms:cells.filter(q=>q.open)}
 })
 return b
}
const A=['r','s','r','r','r','s','r'],B=['s','r','r','r','r','r','r','s']
function oldWing(id,name,keys){
 const {x,z,width}=dimensions[id]
 return wing(id,name,x,z,width,keys)
}
export const oldBlocks=[
 oldWing('guang','光华楼',A),
 oldWing('li','丽泽楼',['r','r','s','r','s','r','r']),
 oldWing('ying','萤竹楼',['w',...B,'w']),
 oldWing('mei','梅国楼',['r','s','r','r','s','r'])
]
const modern=(id,name,x,z,north=false)=>{
 const b=wing(id+(north?'N':''),name+(north?'北楼':'南楼'),x,z,68,B,true)
 b.mapId=id
 return b
}
export const newBlocks=[
 modern('westclass','萤竹楼',-96,-78),modern('westclass','萤竹楼',-96,-117,true),
 modern('eclass','丽泽楼',96,-78),modern('eclass','丽泽楼',96,-117,true),
 modern('emei','梅国楼',89,-174),modern('emei','梅国楼',89,-218,true)
]
export const allWings={old:oldBlocks,new:newBlocks}
export function roomPose(b,f,r){
 if(b.dining)return diningPose(b,f,r)
 if(b.interior)return libraryPose(b,f,r)
 let through=r.kind==='P',reading=r.kind==='R',x=r.x+(through?0:reading?2.58:r.axis*(r.w/2-1.03)),z=through?b.hall:r.cz
 let suffix=r.unit?r.unit+' 教室':r.label
 return {id:'slot_'+b.id+'_'+f+'_'+r.index,name:b.name+' · '+(r.unit?suffix:floorLabel(f)+suffix),desc:through?'沿南北向穿过门洞。':reading?'书架和长桌沿窗布置。':'沿过道走向讲台，从前门或后门回到外廊。',rank:4,
  x:r.x,z:r.cz,h:b.y(f)+2,vx:x,vz:z,tx:r.boardX,tz:z,fy:b.y(f),pitch:(through?-1:reading?-4:-3)*D,block:b.id,f,slot:r.index}
}
export function hallPose(b,f,x=b.x,dir=1){
 if(b.dining)return diningPose(b,f,null,x)
 let z=corridorZ(b,f,x)
 return {id:'hall_'+b.id+'_'+f,name:b.name+' · '+floorLabel(f)+'走廊',rank:4,x,z,h:b.y(f)+2,fy:b.y(f),vx:x,vz:z,tx:x+dir*10,tz:z,pitch:-4.5*D,block:b.id,f}
}
export const roomByExam=num=>{
 for(let b of oldBlocks)for(let l of b.levels)for(let r of l.rooms)if(r.exam&&+r.exam===num)return {b,f:l.f,r}
}


// 行列与模型放置课桌使用同一组尺寸，坐下时仍保留走道内的起身点。
export function deskRows(b,r){
 const n=r.w>11.8?8:r.w>=9.85?7:r.w<8.5?4:6
 const columns=b.front-b.N<8.5?[-3.456,-2.782,-1.406,-.732,.732,1.406,2.782,3.456]:[-3.52,-2.844,-1.488,-.812,.812,1.488,2.844,3.52]
 // 行号从黑板向后算，外窗在北侧。桌椅随教室转向时，北侧对应的列也要翻转。
 const taken=b.id==='guang'&&r.unit==='205'?{row:3,col:r.axis===1?0:columns.length-1}:null
 return {n,columns,first:-r.w/2+2.19,last:r.w/2-2.226,taken}
}
function windowSeat(){
 const b=oldBlocks.find(b=>b.id==='guang'),r=b.levels[1].rooms.find(r=>r.unit==='205')
 const {n,columns,first,last,taken}=deskRows(b,r)
 const x=r.x+r.axis*(first+(last-first)*taken.row/(n-1)),z=r.cz+r.axis*columns[taken.col]
 return {x,y:b.y(r.f),z,b,r,dir:-r.axis*Math.PI/2}
}
export const coralDesk=windowSeat()

// 丽泽二楼 B202 门外，斜披与外廊交界的西侧。给楼下仰望的人留出视线。
const lize=oldBlocks.find(b=>b.id==='li')
export const frogSpot={b:lize,x:lize.x-lize.lobby.porch.half-1.44,z:lize.F-.605,y:lize.y(1),dir:-1.396,balcony:true}
export function seatNear(b,r,x,z){
 const {n,columns,first,last,taken}=deskRows(b,r)
 let best=null,min=Infinity
 for(let i=0;i<n;i++)for(let [j,col] of columns.entries()){
  if(i===taken?.row&&j===taken.col)continue
  let u=r.x+r.axis*(first+(last-first)*i/(n-1)+.365),v=r.cz+r.axis*col
  let d=(x-u)**2+(z-v)**2
  if(d<min){best=[u,v];min=d}
 }
 return best
}

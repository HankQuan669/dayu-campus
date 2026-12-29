import {W,at,box,cyl,ell,face,beam,sign,shadow,block,lineMark} from './world.js'
import {brickHouse as b} from './dimensions.js'
import {rng} from './data.js'
import {flight as f} from './fortPlan.js'

const {edge,start,knee,back,out,top,center,turn,deck,lower,upper,rise,shelf}=f
const brick='#d5d6cd',rim='#888a80',red='#c62626'

// 台顶剖开一段，留出最后一跑，原有的两面射孔墙在洞口收边。
export function eastFacade(width,facade){
 const half=width/2
 for(const [a,z] of [[-half,-knee],[-back,half]]){
  const u=(a+z)/2
  at(u,0,0,()=>facade(z-a,u<0?[[-4.61-u,1.29]]:[]))
 }
 box(-turn,shelf/2-.46,0,knee-back,shelf+.92,.426,brick,'agedBrick')
}
function topStone(){
 const d=b.depth/2-.18,w=edge-.18,k=1.23
 const stone=pts=>face(pts.map(([x,z])=>[x,deck,z]),'#deddd0','agedBrick')
 stone([[-w,back],[-w,-d+k],[k-w,-d],[w-k,-d],[w,k-d],[w,back]])
 stone([[-w,knee],[w,knee],[w,d-k],[w-k,d],[k-w,d],[-w,d-k]])
 stone([[-w,back],[top,back],[top,knee],[-w,knee]])
 for(const z of [knee+.12,back-.12]){
  box((top+edge)/2,(shelf+deck)/2,z,edge-top,deck-shelf,.24,brick,'agedBrick')
  box((top+edge)/2,deck-.023,z,edge-top,.077,.249,rim,'stone')
 }
}
// 搪瓷告示牌的背面、管柱、禁令图形和四个铆钉。
function notice(){
 const ink='#303333',rail='#878b89'
 at(4.38,8.969,.23,()=>{
  block(0,0,1.37,.16,1.715)
  for(const k of [-1,1]){
   const x=k*.463
   cyl(x,.78,-.072,.036,1.567,rail,'metal')
   cyl(x,.068,-.072,.083,.136,'#878178','stone')
   cyl(x,1.565,-.072,.039,.02,'#474947','metal')
  }
  box(0,1.397,0,1.38,.526,.055,rail,'metal')
  box(0,1.397,.03,1.365,.511,.012,red)
  box(0,1.397,.038,1.322,.469,.012,'#fffdf0')
  for(const i of [-1,1])for(const j of [-1,1]){
   ell(i*.621,1.397+j*.196,.047,.014,.014,.008,rail,'metal')
  }
  sign('禁止攀登',.182,1.398,.051,.894,.273,'#ac1218','',0,'sans')
  const point=(x,y,h=0)=>[x-.437,1.397+y,.057+h]
  const rod=(u,v,r=.009,c=ink)=>beam(point(...u),point(...v),r,c,'flat',8)
  for(let i=0;i<24;i++){
   const q=a=>[.167*Math.cos(a*Math.PI/12),.167*Math.sin(a*Math.PI/12),.013]
   rod(q(i),q(i+1),.0175,red)
  }
  ell(...point(-.04,.087),.025,.025,.012,ink)
  rod([-.041,.052],[-.066,-.031],.019)
  rod([-.069,-.022],[.001,-.032],.012)
  rod([.001,-.032],[.018,-.086],.012)
  rod([-.066,-.03],[-.093,-.103],.012)
  rod([-.051,.032],[-.004,.018],.012)
  rod([-.004,.018],[.04,.055],.012)
  rod([.005,-.142],[.073,.124],.008)
  rod([.075,-.11],[.119,.061],.008)
  for(let i=0;i<4;i++)rod([.024+i*.015,-.084+i*.06],[.083+i*.015,-.084+i*.06],.007)
  rod([-.118,.118,.026],[.118,-.118,.026],.016,red)
  shadow(0,0,1.81,.67,.48,.022)
 })
}

export function fortStairs(){
 W.fort=true
 W.part='水城古城墙 · 烽火台砖阶'
 topStone()
 const rand=rng(8931),run=(start-knee)/lower,span=out-.26-edge,x=edge+span/2
 const stone=()=>['#afb0a5','#a2a496','#ada99b','#a4a496'][Math.floor(rand()*4)]
 const edgeStone=(x,z,w,d,h)=>{
  box(x,h/2-.057,z,w,h+.08,d,brick,'agedBrick')
  box(x,h+.003,z,w+.055,.074,d+.021,rim,'stone')
 }
 block((edge+out)/2,(start+back)/2,out-edge,start-back,shelf+.51)
 lineMark([[center,start],[center,turn],[top,turn]],out-edge-.27,'#a19d8c',4.3)
 for(let j=0;j<lower;j++){
  const z=start-(j+.5)*run,h=(j+1)*rise
  box(x,h/2-.074,z,span,h+.004,run,brick,'agedBrick')
  box(x,h-.039,z,span+.02,.078,run+.029,stone(),'stone')
  edgeStone(out-.13,z,.26,run,h+.379)
  if(j%3!==1)ell(edge+.134+rand()*.095,h+.007,z,.113+rand()*.094,.012,.066,'#747e52','grass','bush')
  if(j%4===1)ell(out-.343,h+.004,z+.02,.116,.016,.115,'#747e52','grass','bush')
  if(j%3===0){
   const u=edge+.48+rand()*(span-1.1)
   box(u,h-.038,z,.01,.08,run+.029,'#727465','stone')
  }
 }
 // 拐角有一小块水平平台。内梯两边是剖开的原灰砖墙。
 box(x,shelf/2-.061,turn,span,shelf+.041,knee-back,brick,'agedBrick')
 box(x,shelf-.026,turn,span,.052,knee-back,rim,'stone')
 edgeStone(out-.13,turn,.26,knee-back,shelf+.379)
 edgeStone((edge+out)/2,back-.13,out-edge,.26,shelf+.379)
 const length=(edge-top)/upper
 for(let j=0;j<upper;j++){
  const x=edge-(j+.5)*length,h=shelf+(j+1)*rise
  box(x,h-rise/2-.059,turn,length,rise+.02,knee-back,brick,'agedBrick')
  box(x,h-.039,turn,length+.027,.078,knee-back+.013,stone(),'stone')
  ell(x,h+.005,j%3===0?knee-.12:back+.096,.087,.011,.103+rand()*.06,'#7c865d','grass','bush')
 }
 for(const side of [-1,1]){
  let u=0
  for(let j=0;j<7;j++){
   u+=.08+rand()*.172
   ell(top-u,deck+.013,turn+side*(.83+rand()*.31),.173+rand()*.152,.026+rand()*.04,.18,'#686e4b','grass','bush')
  }
 }
 notice()
}

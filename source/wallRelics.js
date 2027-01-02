import {W,at,box,cyl,beam,sign,block,mark,shadow,pad,seg,face} from './world.js'
import {PI,rng,oldWalls} from './data.js'

// 两个点都能辨清碑名。小字按全景的行距留金色刻线。
export function wallTablet(x,z){
 at(x,z,0,()=>{
  block(0,0,1.23,.52,1.45)
  for(const [y,w,h,d] of [[.142,1.27,.26,.57],[.34,1.17,.14,.511],[.532,1.064,.25,.46],[1.019,1.195,.739,.457],[1.424,1.23,.08,.49]])
   box(0,y,0,w,h,d,'#9b9c99','agedBrick')
  box(0,1.018,.236,1.009,.641,.033,'#292931','stone')
  sign('水城古城墙',0,1.026,.257,.861,.198,'#e0b474')
  for(const [v,len] of [[1.217,.63],[.843,.478],[.789,.412]]){
   for(let j=-5;j<=5;j++)box(j*len/11,v,.255,len/14,.019,.006,'#af9766')
  }
 })
}

// 南端沿原院墙走向，与南校界求交。地图、墙体和阻挡线共用起讫点。
const start=[-85.36,64.65],southX=-84.86
const [a,b]=oldWalls.west.slice(2,4)
const end=[southX,a[1]+(southX-a[0])*(b[1]-a[1])/(b[0]-a[0])]
export const labWallLine=[start,end]
function southRun(){
 // 校友确认墙体直达南围墙。被棚顶遮挡处沿前端续砌，残高和横截面为推算。
 seg(start,end,length=>{
  const half=length/2,top=2.47,width=1.33,foot=1.73
  block(0,0,length+.12,foot,top+.36)
  mark(0,0,length,foot,'#625d56',4)
  shadow(0,0,length+.79,foot+.99,.66,.118)
  for(const s of [-1,1]){
   const u=s*foot/2,v=s*width/2
   face([[-half,0,u],[half,0,u],[half,top,v],[-half,top,v]],'#8d9094','agedBrick',
    [[0,0],[length,0],[length,top],[0,top]])
   // 两侧压顶沿墙线保持平直，留出中间较低的砖面。
   box(0,top+.147,s*.539,length,.307,.258,'#81858b','greyBrick')
   box(0,top+.326,s*.539,length,.062,.279,'#737374','stone')
  }
  box(0,top-.036,0,length,.074,width,'#85868a','greyBrick')
  for(const s of [-1,1]){
   const x=s*half
   face([[x,0,-foot/2],[x,0,foot/2],[x,top,width/2],[x,top,-width/2]],'#8d9094','agedBrick',
    [[0,0],[foot,0],[foot,top],[0,top]])
  }
 })
}

// 第二实验楼全景向南看。按东侧弯道与蓝色棚檐定位，保留棚口通道。
// 迎路端留出垛口和城墙碑，向南与长墙相接。
export function labRemnant(){
 W.part='第二实验楼 · 水城古城墙遗段'
 southRun()
 at(-85.68,63.56,PI,()=>{
  const depth=2.34,rand=rng(2113)
  block(0,0,3.42,depth,3.24)
  mark(0,0,3.42,depth,'#625d56',4)
  pad(0,.254,3.76,depth+.97,.104,'#999892','stone')
  shadow(0,0,5,3.32,.74,.127)
  // 斜收分的右沿逐皮退砌。每行错开竖缝，压顶处保留浅色嵌板。
  const shades=['#4f5155','#46464b','#5b595a','#686660','#59585b','#504c47']
  for(let j=0;j<32;j++){
   const h=.1,y=.148+j*h,end=1.71-Math.min(j,20)*.034
   for(const [l,r] of j<19?[[-1.71,end]]:[[-1.71,-.883],[.068,end]]){
    if(j>=29&&l<0)continue
    box((l+r)/2,y,0,r-l,h,depth-.018,'#a69d8c','greyBrick')
    let u=l
    while(u<r-.008){
     const next=Math.min(r,u+(j%2&&u===l ? .151 : .272+rand()*.095))
     box((u+next)/2,y,depth/2,(next-u)-.008,.089,.032+rand()*.014,shades[Math.floor(rand()*shades.length)],'stone')
     u=next
    }
   }
  }
  box(-.41,2.22,1.116,.95,.447,.129,'#c9b49f','stone')
  for(const [x,y,w] of [[-1.296,3.028,.846],[.552,3.328,.979]])
   box(x,y,0,w,.064,depth+.044,'#625f59','stone')
  wallTablet(.074,1.451)
  // 黄底图示与电杆位于面向遗段时的左侧。
  box(-1.27,1.72,1.217,.553,.295,.032,'#eed235')
  for(let j=0;j<12;j++){
   const q=i=>[-1.383+.111*Math.cos(i*PI/6),1.72+.111*Math.sin(i*PI/6),1.239]
   beam(q(j),q(j+1),.012,'#c34a32','flat',5)
  }
  beam([-1.46,1.799,1.243],[-1.31,1.64,1.243],.012,'#ab4421','flat',6)
  cyl(-2.059,3.218,.013,.088,6.436,'#aaa494','stone',.136)
  block(-2.059,.013,.256,.256,6.44)
  for(const y of [5.83,6.226]){
   box(-2.059,y,.013,1.31,.074,.099,'#686765','metal')
   for(const u of [-.52,0,.52])cyl(-2.059+u,y+.096,.013,.052,.149,'#434346','metal')
  }
  for(const dx of [-.1,.1])beam([-2.059+dx,5.77,.013],[-1.43,2.32,-1.12],.012,'#514c47','metal')
  cyl(-2.054,.471,.946,.177,.739,'#555a59','metal')
  cyl(-2.054,.845,.946,.199,.052,'#777b7b','metal')
  block(-2.054,.946,.355,.355,.874)
 })
}

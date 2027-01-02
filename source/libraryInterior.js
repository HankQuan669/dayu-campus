import {W,box,glassPanel,at,sign,cyl} from './world.js'
import {barrier} from './storey.js'
import {roomFront,officeDoor} from './libraryPlan.js'
import {PI} from './data.js'
const plaster='#eeeDE6',base='#abb4ad',trim='#526868',wood='#af8961',ivory='#f2eedf',ink='#2d5f55'

export function libraryInterior(b){
 const {x,z,H,B,N,F,left,right}=b
 W.part='图书馆 · 内廊'
 for(let f=0;f<b.n;f++){
  const y=b.y(f),Y=y+H
  function wall(cx,cz,w,d,color=plaster,h=H){
   box(x+cx,y+h/2,z+cz,w,h,d,color,'cream')
   barrier(b,f,x+cx,z+cz,w,d)
  }
  function slab(a,u,n,s){
   box(x+(a+u)/2,y-.09,(n+s)/2,u-a,.18,s-n,'#d5d5ce','floor')
  }
  // 楼板绕过北侧两个梯井，馆内走廊东西贯穿；首层南北三跨由外部拱廊接入。
  slab(-23.5,23.5,B,F)
  for(const [a,u] of [[-23.5,-10.08],[-6,6],[10.08,23.5]])slab(a,u,N,B)
  for(const side of [-1,1]){
   wall(side*23.38,0,.24,15.4)
   if(f>0||side>0)at(x+side*23.232,z,-side*PI/2,()=>{
    box(0,y+2,0,2.914,2.19,.087,ivory)
    box(0,y+2,.073,2.741,2.079,.093,'#8eabb3','glass')
    for(const u of [-.73,0,.73])box(u,y+2,.126,.058,2.104,.05,trim)
   })
   wall(side*14.75,7.59,17.5,.218)
   wall(side*16.79,-7.59,13.42,.218)
   box(x+side*19.02,Y-.29,z,8.55,.249,.24,plaster)
   for(const v of [3.8,8,12.2,16.4,20.64]){
    const xx=x+side*v
    if(f||v>6){
     box(xx,Y-.245,z,1.538,.109,.277,'#a3aba7','metal')
     box(xx,Y-.305,z,1.467,.036,.212,'#fffee5','light')
    }
   }
   // 入口在楼里，两侧的门窗均与外墙隔开。
   if(f<2&&side<0){
    for(const dx of [-6,-12,-18])wall(dx,4.731,.171,5.805)
    for(const u of [-9,-15]){
     const xx=x+u
     if(f===1&&u===-15){
      // F205 团委办公室从内廊前后两门进入，外侧窗台保持连续。
      const span=officeDoor-.7,end=3-officeDoor-.7
      wall(u,roomFront,2*span,.2,plaster,1.07)
      for(const k of [-1,1])wall(u+k*(3-end/2),roomFront,end,.2)
      at(xx,z+roomFront,PI,()=>staffFront(y,H,span))
     }else{
      for(const k of [-1,1])wall(u+k*1.959,roomFront,2.082,.2)
      at(xx,z+roomFront,PI,()=>door(6,y,H,true,u===-9?'04':'05',f))
     }
     at(xx,z+7.455,PI,()=>windowDesk(y))
     if(f)office(b,f,xx,z,u===-9)
    }
    wall(-20.76,4.728,5.51,5.851)
    facade(x-20.76,z+roomFront,y,5.38,PI)
   }else{
    wall(side*14.75,4.727,17.5,5.85)
    for(const u of [9,15,20.78])facade(x+side*u,z+roomFront,y,u>20?5.35:5.98,PI)
   }
   if(side===1&&f===0){
    const a=10.08,t=15-.949,d=15+.949
    wall((a+t)/2,-1.82,t-a,.22)
    wall((23.41+d)/2,-1.82,23.41-d,.22)
    at(x+15,z-1.82,0,()=>door(6,y,H,false,'',0))
    sign('阅 览 室',x+15,y+2.838,z-1.626,1.54,.385,ivory,ink,0,'sans')
   }else{
    wall(side*16.79,-4.735,13.42,5.87)
    for(const u of [13.42,20.12])facade(x+side*u,z-1.8,y,6.566,0)
   }
  }
  if(f){
   for(const k of [-1,1]){
    wall(0,4.73*k,12,5.86)
    for(const u of [-3,3])facade(x+u,z+k*1.8,y,5.98,k>0?PI:0)
   }
  }else{
   box(x-5.5,2.58,z+4.964,1.748,.454,.075,ink)
   sign('F103',x-5.5,2.58,z+4.919,.589,.224,ivory,'',PI,'sans')
   box(x-5.914,1.363,z+5.197,.117,2.651,.53,base)
   // 进穿堂时能从开间之间看见两边的楼梯。
   for(const k of [-1,1]){
    const xx=x+k*5.42
    box(xx,Y-.426,z-1.52,1.363,.446,.111,ink)
    sign(k<0?'←  西  梯':'东  梯  →',xx,Y-.42,z-1.46,1.218,.316,ivory,'',0,'sans')
    sign(k<0?'西  梯  →':'←  东  梯',xx,Y-.42,z-1.58,1.218,.316,ivory,'',PI,'sans')
    for(const s of [-1,1])box(xx+.44*s,Y-.196,z-1.52,.023,.208,.026,trim)
   }
  }
 }
}

function facade(x,z,y,w,a){
 at(x,z,a,()=>{
  box(0,y+.567,.012,w,1.148,.058,base)
  box(0,y+.051,.038,w,.105,.059,trim)
  box(0,y+1.143,.037,w,.049,.072,ivory)
  const u=-w/2+.893,v=.676
  box(u,y+1.248,.092,1.366,2.5,.145,trim)
  box(u,y+1.217,.153,1.179,2.398,.096,'#82978c')
  box(u,y+1.769,.211,.902,.895,.041,'#84999b','glass')
  box(u+.492,y+.98,.238,.073,.22,.068,ivory,'metal')
  const span=w-2.411
  box(v,y+1.861,.096,span,1.423,.124,trim)
  for(let i=0;i<4;i++)box(v+span*(i-1.5)/4,y+1.865,.154,span/4-.053,1.305,.067,'#9db0ac','glass')
  box(v,y+2.124,.19,span,.058,.027,trim)
  box(v,y+1.186,.19,span+.108,.078,.232,ivory)
 })
}
function door(w,y,H,staff,num,f){
 box(0,y+(H+2.514)/2,0,w,H-2.514,.2,plaster,'cream')
 for(const k of [-1,1]){
  box(k*.925,y+1.268,.037,.107,2.538,.194,trim,'metal')
  box(k*1.978,y+.55,.113,1.958,1.11,.027,base)
  box(k*1.978,y+1.787,.114,1.47,1.387,.119,ivory)
  box(k*1.978,y+1.787,.167,1.325,1.254,.063,'#9fada9','glass')
  box(k*1.978,y+1.787,.201,.043,1.275,.021,trim)
  box(k*1.978,y+2.038,.201,1.359,.057,.029,trim)
  box(k*1.978,y+1.121,.177,1.536,.066,.235,ivory)
 }
 box(0,y+2.503,.039,1.972,.115,.191,trim)
 box(0,y+2.79,.124,1.831,.472,.074,ink)
 if(staff){
  const ref='F'+(f+1)+num
  sign(ref,-1.186,y+1.703,.145,.34,.185,ivory,ink,0,'sans')
  sign(ref+'　'+(f?num==='04'?'团委学生会':'团委办公室':num==='04'?'打印室':'档案室、仓库'),0,y+2.79,.168,1.605,.294,ivory,'',0,'sans')
 }
}
function staffFront(y,H,span){
 box(0,y+(H+2.514)/2,0,6,H-2.514,.2,plaster,'cream')
 glassPanel(0,y+1.792,0,2*span,1.445)
 for(const k of [-1,0,1])box(k*span,y+1.792,0,.065,1.445,.145,trim)
 box(0,y+1.07,0,2*span,.072,.263,ivory)
 for(const k of [-1,1]){
  const p=k*officeDoor
  for(const j of [-1,1])box(p+j*.7,y+1.253,0,.077,2.506,.24,trim,'metal')
  box(p,y+2.503,0,1.47,.107,.24,trim)
 }
 sign('F205　团委办公室',0,y+2.79,.114,1.805,.353,ivory,ink,0,'sans')
}
function windowDesk(y){
 box(0,y+1.983,0,4.17,1.962,.143,trim)
 for(let j=0;j<4;j++)box((j-1.5)*1.011,y+1.974,.083,.962,1.84,.048,'#ccdedd','glass')
 box(0,y+2.423,.118,4.11,.059,.032,trim)
 box(0,y+1.006,.111,4.211,.074,.386,ivory,'stone')
}
function office(b,f,x,z,student){
 const y=b.y(f)
 // 校友记得的是房间用途。桌子、文件架和公告栏按普通办公室陈设。
 at(x,z,PI,()=>{
  box(0,3.54,-4.721,2.334,.096,.226,'#fffee4','light')
  for(const k of [-1,1]){
   const u=1.64*k
   box(u,.797,-5.316,1.877,.084,.928,wood,'wood')
   for(const s of [-1,1])box(u+.771*s,.392,-5.316,.115,.768,.81,base)
   for(const s of [-1,1])box(u+.22*s,.861,-5.317,.31,.043,.391,ivory)
   for(let j=0;j<7;j++)box(u+.609-(j%3)*.05,.866+j*.037,-5.193,.462,.037,.31,j%2?ivory:'#54837e')
   box(u,.435,-6.203,.53,.082,.557,wood,'wood')
   box(u,.772,-6.456,.516,.644,.075,wood,'wood')
   for(const m of [-1,1])for(const n of [-1,1])cyl(u+.19*m,.196,-6.203+n*.19,.026,.394,trim)
   barrier(b,f,x-u,z+5.716,1.892,1.864)
  }
  const count=student?4:2,depth=.537*count+.073,cz=4.67-depth/2
  box(-2.51,1.068,-cz,.62,2.119,depth,'#b5bcb2','metal')
  barrier(b,f,x+2.51,z+cz,.64,depth)
  for(let j=0;j<count;j++){
    box(-2.186,1.101,-4.37+j*.537,.059,1.956,.507,'#dbe1d6')
    box(-2.148,1.188,-4.37+j*.537,.044,.212,.067,trim)
  }
  box(2.877,1.739,-4.648,.084,1.347,2.873,wood)
  box(2.821,1.739,-4.648,.054,1.21,2.705,student?'#477670':'#914a3a')
  for(let j=0;j<4;j++){
   box(2.782,1.728,-3.775-j*.59,.027,.814,.49,ivory)
   for(let i=0;i<6;i++)box(2.763,2.015-i*.114,-3.777-j*.59,.016,.027,i?.326:.24,i?base:'#a35443')
  }
 },y)
}

// 楼厅北侧的两间办公室、芷宾楼贯通方向来自现场指认。内部开间和家具为示意。
import {at,box,glassPanel,cyl,sign,wall,mark,stair} from './world.js'
import {PI} from './data.js'

const trim='#435761',white='#f5f3e9',oak='#b68b5c',green='#1c5d50'
export function furnishOffice(s,y,width){
 const {x,door,back}=s.office,mid=Math.abs(x),half=width/2,gap=.94
 // 与环廊共用局部平面。只在三层登记隔断和家具，不影响楼下通行。
 const obstacle=(u,z,w,d)=>{
  const a=mid+s.side*u,c=door+z
  s.walls.push([a-w/2,a+w/2,c-d/2,c+d/2])
 }
 at(x,door,0,()=>{
  mark(0,(back-door)/2,width,door-back,'#b37b62',4)
  box(0,2.94,0,width,.94,.19,white,'cream')
  box(0,2.48,0,2*gap+.18,.13,.23,trim)
  sign('办公室',0,2.85,.107,1.38,.39,white,green,0,'sans')
  for(const j of [-1,1]){
   const u=j*(gap+half)/2,w=half-gap
   obstacle(u,0,w,.18)
   box(u,1.23,0,w,2.46,.18,white,'cream')
   box(u,.48,.09,w,.96,.055,'#d2d7cf','block')
   box(u,.1,.12,w,.2,.08,'#777f7d')
   box(j*gap,1.24,0,.13,2.48,.23,trim)
   box(u,1.75,.1,2.35,1.15,.085,trim)
   box(u,1.75,.15,2.21,1.02,.025,'#94acb4','glass')
   box(u,1.75,.18,.05,1.04,.055,trim)
   box(u,1.99,.18,2.25,.055,.055,trim)
   box(u,1.16,.17,2.51,.07,.24,white)
   // 双侧办公桌，中间通道从门口直达窗前。
   const p=j*2.23
   obstacle(p,-3.02,2.04,1.96)
   box(p,.77,-2.65,2.04,.09,.92,oak,'wood')
   box(p,.46,-2.28,1.93,.54,.075,'#98714f','wood')
   for(const m of [-1,1])box(p+m*.91,.37,-2.65,.11,.74,.85,oak,'wood')
   box(p,.43,-3.6,.56,.095,.55,trim)
   box(p,.78,-3.85,.57,.64,.08,trim)
   for(const m of [-1,1])for(const n of [-1,1])cyl(p+.21*m,.2,-3.6+.2*n,.024,.4,trim)
   box(p,.85,-2.62,.39,.055,.32,trim)
   box(p,1.04,-2.58,.068,.37,.07,trim)
   box(p,1.22,-2.58,.68,.43,.066,'#343c40')
   box(p,1.22,-2.618,.62,.37,.014,'#748fa2')
   for(let i=0;i<6;i++)box(p+.63*j,.841+i*.042,-2.68+i*.006,.38,.04,.49,i%2?white:'#436f6a')
   box(p-.63*j,.841,-2.7,.32,.033,.42,white)
  }
  const u=s.side*(half-.56)
  obstacle(u,-3.02,.65,3.2)
  box(u,1.01,-3.02,.65,2.02,3.2,'#abb4ad','metal')
  for(let i=-2;i<=2;i++){
   box(u-s.side*.33,1,-3.02+i*.62,.04,1.91,.59,'#dce0d9')
   box(u-s.side*.37,1.07,-2.82+i*.62,.05,.23,.055,trim)
  }
 },y)
}

// 两扇侧门的轴线与北楼一层走廊重合。仅做门内一跨，内门以后的平面待补。
function sideEntry(width,depth){
 const half=width/2,jamb=1.16
 box(0,.075,-depth/2,width,.15,depth,'#c4c4be','floor')
 stair(0,-depth/2,width,depth,.15,.15)
 mark(0,-depth/2,width,depth+1,'#d8c6a1',4.1)
 box(0,3.49,-depth/2,width,.1,depth,white)
 box(0,3.42,-depth/2,1.32,.04,.32,'#fffce4','light')
 box(0,3.56,.27,width+.55,.17,1.04,white)
 box(0,3.22,.09,width,.49,.25,white)
 sign('芷宾楼',0,3.21,.225,1.28,.36,white,green,0,'sans')
 glassPanel(0,2.76,.02,width-.14,.38,{frame:trim,depth:.13})
 box(0,1.8,-depth,width,3.36,.12,white,'cream')
 for(const k of [-1,1]){
  // 门扇向内敞开，中间留足两人通行宽度。
  const u=k*(half+jamb)/2
  glassPanel(u,1.35,0,half-jamb-.062,2.34,{frame:trim,depth:.17})
  box(k*(half-.08),1.8,.09,.2,3.4,.39,white)
  box(k*half,1.8,-depth/2,.1,3.32,depth,white,'cream')
  box(k*half,.63,-depth/2,.14,.96,depth,'#cfceca','block')
  glassPanel(k*jamb,1.34,-.51,1.055,2.31,{side:true,frame:trim,depth:.1,rail:.068})
  for(const y of [1.04,1.56])box(k*(jamb-.063),y,-.92,.126,.035,.035,'#dcc791','metal')
  box(k*(jamb-.125),1.3,-.92,.05,.63,.05,'#dcc791','metal')
  box(k*.52,1.37,-depth+.09,1.04,2.46,.12,trim)
  box(k*.52,1.78,-depth+.16,.92,1.47,.04,'#acc5c9','glass')
  box(k*.52,.61,-depth+.16,.92,.75,.04,'#819092')
  box(k*.11,1.3,-depth+.22,.05,.53,.06,'#dfc991','metal')
 }
}

export function officeShell(w,d,h,col,z,width,y){
 const top=y+3.1,half=width/2
 const recess=3.45
 wall(0,z,w-2*recess,width,3.5,col,'brick')
 box(0,(3.5+y)/2,z,w,y-3.5,width,col,'brick')
 for(const k of [-1,1])at(k*w/2,z,k*PI/2,()=>sideEntry(width,recess))
 box(0,(top+h)/2,0,w,h-top,d,col,'brick')
 for(const k of [-1,1]){
  const edge=z+k*half,end=k*d/2
  const mid=(edge+end)/2,length=Math.abs(end-edge)
  wall(0,mid,w,length,top,col,'brick')
  for(const side of [-1,1])box(side*(w/2+.132),.481,mid,.29,.96,length,'#d5d6d1','block')
  at(0,edge,k===1?PI:0,()=>{
   box(0,1.55,.04,w,3.1,.1,white,'cream')
   box(0,.53,.1,w,1.06,.06,'#c8d1cb','block')
   box(0,1.08,.12,w,.05,.08,'#939f99')
   box(0,.09,.13,w,.18,.08,'#697673')
   for(let i=-4;i<=4;i++){
    const x=i*8
    box(x,1.21,.13,1.36,2.42,.1,trim)
    box(x,1.16,.19,1.19,2.32,.04,'#ad8056','wood')
    box(x,1.72,.22,.94,.78,.04,'#617683','glass')
    box(x+.45,1.02,.25,.14,.04,.06,'#bfc1bf','metal')
    for(let j of [-1,1]){
     box(x+j*2.27,1.86,.12,2.32,1.09,.05,trim)
     box(x+j*2.27,1.86,.16,2.21,.97,.04,'#819299','glass')
     box(x+j*2.27,1.86,.19,.053,1,.04,trim)
    }
   }
  },y)
 }
 at(0,z,0,()=>{
  mark(0,0,w,width,'#d8c6a1',4.1)
  box(0,.004,0,w,.012,width,'#dad7ce','floor')
  box(0,3.1,0,w,.08,width,white)
  for(let i=-8;i<=8;i++){
   box(i*4.3,3,0,.47,.08,1.53,white)
   box(i*4.3,2.95,0,.4,.025,1.44,'#fffde9','light')
  }
  for(const k of [-1,1]){
   at(k*w/2,0,-k*PI/2,()=>{
    box(0,2.82,0,width,.42,.24,white)
    sign('芷宾楼 · 三层',0,2.81,-.13,1.8,.31,white,green,PI,'sans')
    sign(k>0?'丽泽楼':'萤竹楼',0,2.81,.13,1.43,.32,white,green,0,'sans')
   })
  }
 },y)
}

import {W,at,mark,block,box,ell,cyl,beam,face,sign,pad,wall,zone,floorplan,medallion} from './world.js'
import {PI,TAU} from './data.js'
import {noticeStand} from './bulletin/stand.js'
import {inscription} from './art/inscription.js'
import {lamp,flag} from './landscape.js'
import {steps,glass,pitched,archWindow} from './architecture.js'

const white='#fbfaf6',ceramic='#e2e3e4',brick='#bb674e',slate='#515962',iron='#4b545d',steel='#b3bbc0'
function order(x,z,base,top,r,tone=white){
 cyl(x,(base+top)/2,z,r,top-base,tone,'stone',r*.943,16)
 for(const s of [base+.094,top-.094]){
  cyl(x,s,z,r*1.36,.156,white,'cream')
  cyl(x,s+(s<base+.2?.144:-.144),z,r*1.14,.112,ceramic)
 }
}
function transom(w,h,x,y,z,round=false){
 if(round){
  archWindow(x,y-h/2,z,w,h,brick)
  const r=w*.5,m=y+h/2-r
  for(let j=0;j<20;j++){
   const p=i=>[x+r*Math.cos(i*PI/20),m+r*Math.sin(i*PI/20),z+.116]
   beam(p(j),p(j+1),.125,white,'cream',8)
  }
  for(let side of [-1,1])box(x+side*r,(m+y-h/2)/2,z+.125,.202,h-r,.28,white)
  h-=r;y-=r/2
 }else glass(x,y,z,w,h,0,false,true)
 for(let j of [-1,1]){
  box(x+j*w/6,y,z+.17,.059,h,.064,iron,'metal')
  box(x,y+j*h/6,z+.17,w,.06,.064,iron,'metal')
 }
}
function gateTower(){
 wall(0,0,7.47,7.93,12.22,ceramic,'block')
 floorplan(7.48,7.95,0,0,'#b06953')
 for(let j=0;j<4;j++)at(0,0,PI*j/2,()=>{
  const z=j%2?3.77:4,w=j%2?7.93:7.47
  box(0,6.18,z,5.08,11.57,.156,brick,'brick')
  transom(3.27,4.16,0,8.445,z+.12)
  transom(3.37,4.84,0,2.797,z+.12,j===0)
  for(let s of [-1,1]){
   let x=s*(w/2-.628)
   box(x,6.25,z+.06,1.255,12.46,.485,ceramic,'block')
   box(x,2.61,z+.17,1.37,5.23,.619,ceramic,'block')
   for(let y of [5.338,11.344,12.435])box(x,y,z+.209,1.531,.216,.69,white)
  }
  for(let y of [5.52,11.477,12.48])box(0,y,z+.048,w+.259,.188,.49,white)
  box(0,12.042,z+.03,w,.839,.344,ceramic,'block')
 })
 for(let x of [-1,1])for(let z of [-1,1]){
  order(x*2.998,z*3.196,12.49,14.119,.222)
  order(x*2.123,z*3.196,12.49,14.119,.222)
  order(x*2.998,z*2.321,12.49,14.119,.222)
 }
 box(0,14.163,0,7.76,.512,8.118,white)
 box(0,14.416,0,9.837,.152,9.948,white)
 pitched(7.8,7.83,14.839,1.452,slate,1.145)
}
function sideWing(){
 wall(0,0,13.31,5.17,6.286,ceramic,'block');floorplan(13.34,5.17)
 box(0,6.24,0,13.44,.523,5.52,white)
 box(0,6.577,0,13.74,.183,5.63,ceramic,'block')
 for(let j of [0,PI])at(0,0,j,()=>{
  box(0,3.08,2.62,13,5.717,.152,brick,'brick')
  for(let s of [-1,1])transom(4.01,4.606,s*3.132,2.54,2.729,true)
  for(let i of [-1,0,1]){
   box(i*6.31,3.18,2.705,.773,6.294,.425,ceramic,'block')
   box(i*6.31,.247,2.717,1.021,.493,.567,white)
  }
 })
}
function supports(side){
 // 门卫室内侧是两层小圆柱，再往里是独立的挂牌方柱。
 at(side*13.15,0,0,()=>{
  wall(0,0,3.28,5.564,10.96,brick,'brick')
  floorplan(3.28,5.564)
  for(let y of [1.1,6.826,8.211,10.927])box(0,y,0,3.829,.324,6.78,white)
  for(let y of [.499,7.471])box(0,y,0,3.58,1.138,6.37,ceramic,'block')
  for(let z of [-3.109,3.109])for(let x of [-.752,.752]){
   order(x,z,1.195,6.74,.366,'#a9a8a2');order(x,z,8.28,10.848,.341,'#afb1b1')
  }
  for(let z of [-3.19,3.19])block(0,z,3.58,.623,6.83)
  at(-side*1.67,0,-side*PI/2,()=>glass(0,3.311,.035,2.2,2.116))
 })
 at(side*9.21,0,0,()=>{
  for(let z of [-1.696,1.696]){
   box(0,3.384,z,1.052,6.702,1.164,'#cccdce','block')
   for(let [y,w,h] of [[.188,1.494,.373],[.781,1.268,.884],[1.271,1.377,.143],[6.533,1.28,.285],[6.726,1.471,.178]]){
    box(0,y,z,w,h,w+.11,ceramic,'stone')
   }
   block(0,z,1.324,1.402,6.86)
  }
  const boards=side===1?['中国共产党大余中学总支部委员会']:['大余县第二中学','江西省大余中学︵高中部︶']
  boards.forEach((t,j)=>{
   const x=boards.length===1?0:(j-.5)*.41
   box(x,3.094,2.303,.39,2.965,.065,white)
   sign(t,x,3.11,2.346,.338,2.75,side===1?'#7e1620':'#161b2b','',0,'song',true)
  })
 })
}
function lantern(x){
 cyl(x,6.446,.05,.018,.683,iron)
 ell(x,5.706,.05,.649,.486,.649,'#dd211f','silk','globe')
 for(const y of [5.229,6.17])cyl(x,y,.05,.168,.1,'#c28c39','brass')
 for(let j=-3;j<=3;j++)beam([x+j*.027,5.188,.05],[x+j*.031,4.886+(j%3)*.024,.05],.011,'#e2a236','brass')
}
function entranceSteps(){
 // 可走面的连续高程与大台阶每一级相切，走动时视平线不跟着踏步跳动。
 const width=20.9,run=17
 steps(0,21.5,width,run,3.6,34,-3.53,'#c7c0b4')
 for(let s of [-1,1]){
  const x=s*10.604
  for(let i=0;i<34;i++){
   const h=(34-i)*3.6/34
   box(x,-3.553+h/2,13.25+i/2,.337,h+.177,.512,'#a9a49b','stone')
  }
  function handrail(a,b,count){
   const p=(i,h)=>[a[0]+(b[0]-a[0])*i/count,a[1]+(b[1]-a[1])*i/count+h,a[2]+(b[2]-a[2])*i/count]
   for(let h of [.165,.924,1.073])beam(p(0,h),p(count,h),h>1?.043:.021,steel,'metal',8)
   for(let i=0;i<=count;i++){
    const post=i%8===0||i===count
    beam(p(i,post?-.06:.164),p(i,post?1.082:.92),post?.037:.013,post?iron:steel,'metal',6)
   }
  }
  handrail([x,.18,13],[x,-3.414,30],96)
  handrail([x,.18,13],[x,.18,10.69],12)
  handrail([x,.18,10.69],[s*16,.18,10.69],28)
  block(x,21.526,.295,17.07,1.35,-3.648)
  block(x,11.875,.19,2.371,1.315)
  block(s*13.317,10.69,5.373,.174,1.315)
  lamp(s*17.91,6.65,4.51,2,-.013)
 }
}
export function gate(){
 zone('main',0,0,71,7.96,15)
 for(let s of [-1,1]){
  at(s*18.43,0,0,gateTower)
  at(28.64*s,0,0,sideWing)
  supports(s)
  lantern(5.08*s)
 }
 box(0,8.915,0,30.24,3.981,5.585,brick,'brick')
 for(const y of [7.356,10.478]){
  box(0,y,0,30.32,1.103,6.115,ceramic,'block')
  for(let j of [-1,1])box(0,y+j*.496,0,30.538,.184,6.316,white)
 }
 box(0,11.12,0,30.54,.157,6.376,'#bfc1c2')
 box(0,6.726,0,25.376,.153,6.051,'#d5d6d5','block')
 for(let x=-10.86;x<=11;x+=5.43)cyl(x,6.63,1.105,.228,.093,'#fffcf1','light',.227,16)
 for(let i=-4;i<=4;i++)box(i*2.677,8.003,2.953,.238,.106,.133,iron,'metal')
 inscription(0,8.896,2.812,18.627,1.398,.112)
 for(let i=-8.5;i<9;i++){
  const x=i*1.252
  box(x,8.898,-2.8,.589,1.156,.058,'#d3d4d6')
  box(x,8.898,-2.832,.51,1.083,.039,'#253744','glass')
  for(let t=-3;t<=3;t++)box(x,8.898+t*.124,-2.857,.497,.031,.019,'#424951')
 }
 for(let s of [-1,1])for(let i=0;i<7;i++){
  const x=s*(11.427-i*.214)
  for(let z of [-.283,.283]){
   cyl(x,.913,z,.035,1.639,steel,'metal')
   if(i>0)for(let dir of [-1,1])beam([x,.843+dir*.544,z],[x+s*.214,.843-dir*.544,z],.014,steel,'metal')
  }
  if(i===6)block(s*10.779,0,1.53,.684,1.792)
 }
 entranceSteps()
 noticeStand('new')
}

function pine(x,z){
 at(x,z,0,()=>{
  beam([0,.061,0],[.052,2.256,-.058],.093,'#79503a','bark',7,.043)
  for(let j=0;j<11;j++){
   let a=j*2.407,b=.739-j*.051,y=1.161+j*.137,u=b*Math.cos(a),v=b*Math.sin(a)
   beam([0,y-.4,0],[u,y,v],.047,'#644c36','bark',6,.024)
   for(let i=0;i<3;i++){
    const t=i*2.094+a
    ell(u+.208*Math.cos(t),y+i*.056,v+.204*Math.sin(t),.357,.161,.321,['#355934','#527540','#557e42'][i],'hedge','bush')
   }
  }
  block(0,0,.39,.39,2.12)
 })
}
export function flagIsland(){
 W.part='旗台与校徽'
 pad(0,-56.267,11.4,2.142,.213,'#c4bfba','stone',.407)
 for(let i=-1;i<=1;i++)flag(i*2.52,-56.267,i===0?14.66:13.02,i===0?'national':'school',.186,.61,i<0)
 at(0,-66.724,PI,()=>{
  pad(0,0,10.14,2.218,.155,'#cfcebf','stone',.254)
  pad(0,0,9.95,2.055,.173,'#7d9b46','grass',.21)
  mark(0,0,10,2.089,'#789b52',3)
  for(let s of [-1,1])pine(s*3.474,0)
  const dark='#1b304b',royal='#1555a1',gold='#ceb477'
  box(0,.483,0,4.362,.651,.897,dark,'flat')
  for(let i of [-1,1])face([[i*2.18,.158,.45],[i*2.478,.158,.45],[i*2.18,.807,.45]],dark)
  box(0,.827,0,4.42,.055,.929,'#66686c','metal')
  const middle=2.138
  for(const [r,thickness,z,c] of [[1.259,.148,0,royal],[1.172,.117,.092,'#719ec9']]){
   const pt=(i,z)=>[r*Math.cos(PI*(.93+1.14*i/40)),middle+r*Math.sin(PI*(.93+1.14*i/40)),z]
   for(let i=0;i<40;i++)beam(pt(i,z),pt(i+1,z),thickness,c,'flat',8)
  }
  beam([0,middle,-.141],[0,middle,.141],1.033,gold,'brass',64)
  medallion(0,middle,.158,1.973,0,true)
  medallion(0,middle,-.158,1.973,PI,true)
  block(0,0,4.56,.908,1.29)
  block(0,0,2.551,.446,3.284)
 })
}

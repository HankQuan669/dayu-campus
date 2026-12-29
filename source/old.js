import {use,W,random as R,choose,loc,pos,at,mark,polyMark,lineMark,block,curb,item,box,ell,cyl,beam,face,sign,seg,strip,arc,rounded,pad,shadow,wall,zone,floorplan,stair} from './world.js'
import {TAU,PI,D,clamp,mix,rng,inside,trackSite,trackRoad,flagCourt,flagTrees,ground,oldWalls,oldCourt,diningRoad} from './data.js'
import {tree,hedge,bench,flowerbed,lamp,flag,fence,street} from './landscape.js'
import {cycleYard,sideShelters} from './cycleShelters.js'
import {eastGarden,shadeCourt,libraryGarden,sidelines,labGarden,trackCorner,avenueDetails,canopyGroups} from './oldGarden.js'
import {labI,labII,comprehensive,dorm} from './heritage.js'
import {labAprons,labTreeWells} from './labAprons.js'
import {canteen} from './canteen.js'
import {annexes} from './oldAnnexes.js'
import {riverWalls} from './riverWalls.js'
import {oldHalls,schoolAxis,diningWestZ} from './dimensions.js'
import {schoolBlocks} from './school.js'
import {libraryLandings} from './school.js'
import {library,iron} from './architecture.js'
import {gateStreet} from './gateDetails.js'
import {letterboxes} from './community/letterboxes.js'
import {eastGate} from './eastEntrance.js'
import {southGate} from './southEntrance.js'
import {stadium,basketball,oldCourts} from './sports.js'
const gray='#a7a699',pave='#e1d5c4'
// 弯道各断面在角平分线上对接，路面和两条石边与行走地形共用采样高度。
function gradedRoad(points,width,h,color='#797c7a',material='asphalt'){
 const half=width/2,offsets=[-half-.28,-half,-half/2,0,half/2,half,half+.28]
 const normals=points.slice(1).map(([x,z],i)=>{
  const dx=x-points[i][0],dz=z-points[i][1],l=Math.hypot(dx,dz)
  return [-dz/l,dx/l]
 })
 const cuts=points.map(([x,z],i)=>{
  const a=normals[i-1]||normals[i],b=normals[i]||a
  const k=1+a[0]*b[0]+a[1]*b[1]
  return offsets.map(d=>[x+d*(a[0]+b[0])/k,z+d*(a[1]+b[1])/k])
 })
 let prev
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],n=Math.ceil(Math.hypot(x-points[i-1][0],z-points[i-1][1])/.7)
  for(let j=i===1?0:1;j<=n;j++){
   const cur=cuts[i].map(([x,z],k)=>{
    const [a,b]=cuts[i-1][k],u=mix(a,x,j/n),v=mix(b,z,j/n)
    return [u,ground(u,v,'old')+h,v]
   })
   if(prev)for(let k=1;k<cur.length;k++){
    const rim=k===1||k===cur.length-1
    face([prev[k-1],prev[k],cur[k],cur[k-1]],rim?'#d4cfc2':color,rim?'stone':material)
   }
   prev=cur
  }
 }
 lineMark(points,width,material==='paving'?'#dfddbd':'#fcfbef',2)
}
export function oldSite(){
 // 东门与主路。北侧一列教学楼和南侧实验区之间留出完整步行道。
 pad(137,-6,142,28,.049,pave,'paving',7)
 pad(139,-10,37,53,.068,'#c6c1b6','paving',9)
 pad(166,-9,66,28,.073,'#888681','asphalt',4)
 gateStreet()
 pad(192,-8,18,20,.082,'#8d867a','paving')
 strip([[201,-42],[199,-48],[191,-49]],10,.075,'#858479','asphalt')
 pad(-5,0,330,24,.044,'#ddd7c8','paving',2)
 pad(-43,39,23,96,.063,'#e2dece','paving')
 pad(35,34,46,70,.058,'#d7d4c3','paving')
 pad(-105,26,75,56,.04,'#d7daca','paving')
 pad(-46.49,-48,77.96,37,.046,'#dfdacb','paving')
 pad(-34.84,-97,100.028,17,.041,pave,'paving')
 pad(33,-53,125,38,.045,pave,'paving')
 pad(167,-31,48,27,.048,pave,'stone')
 street([[-79,61.4],[-79,-118]],6.18,.074)
 street([[-4,51],[-4,-57.2]],6.44,.077)
 // 南门雨篷下是进出平台，横路位于雨篷与车棚之间。
 pad(24.5,-60.864,45.7,2.938,.108,'#d0c8ba','stone')
 street(diningRoad,5.74,.121,true,true)
 street([[-129,54],[-86,53],[-81,61.4],[-38,61.4],[-34,51],[41,51],[48,61.8],[123,44]],5.42,.082,true)
 street([[138.75,.4],[142,12],[142,39],[116,47],[112,13]],5.08,.083)
 // 楼后只留一条推车小路，沿两栋教学楼的后墙错开。
 const rearPath=[[-4,-21.53],[78.8,-21.53],[81,-20.28],[112.8,-20.28],[125,-20.28]]
 strip(rearPath,2.04,.118,'#d4cfc4','paving')
 lineMark(rearPath,2.04,'#e2ddd2',2)
 street([[-151,0],[117,0]],10,.095,false,true)
 // 怀朴大道。十字路口的横道之间留出转弯空间，黄线在横道前收住。
 const crossings=[-85,-73,-10,2]
 for(let x=-148;x<116;x+=4){
  if(crossings.every(u=>Math.abs(x-u)>3.1))pad(x,0,1.88,.153,.116,'#f4cc64','line')
 }
 for(const x of crossings){
  for(let i=-5;i<=5;i++)pad(x,i*.866,3.28,.437,.125,'#f4f1e8','line')
 }
 for(const x of [-79,-4]){
  for(let i=-3;i<=3;i++)pad(x+i*.873,7.42,.446,3.084,.125,'#f4f1e8','line')
  pad(x,10.46,5.98,.146,.116,'#f4f1e8','line')
 }
 street([[117,0],[126,-1.1],[141,.8],[155,-1.5],[164,-9],[191,-9]],6.8,.094)
 for(let x of [171,177,183])pad(x,-9,3.6,.148,.128,'#f5cb6a','line')
 {
   const x=165
   pad(x,-9.68,3.37,.133,.148,'#f1efe4','line')
   face([[x-2.41,.148,-9.68],[x-1.239,.148,-10.441],[x-1.239,.148,-8.901]],'#f1efe4','paint')
 }
 strip([[151,-6.4],[151,-13.75],[160,-9],[151,-6.4]],.163,.131,'#eeeae0','line')
 for(let i=0;i<7;i++){
  let x=151.558+1.061*i
  strip([[x,-13.369+i*.574],[x,-6.751-i*.281]],.133,.133,'#efece3','line')
 }
 street([[118,-1],[124,-15],[134,-20.7],[148,-20.3],[164,-9]],6.34,.09)
 for(let z of [-9,38,68])pad(schoolAxis,z,7.6,16,.119,pave,'paving')
 lineMark([[schoolAxis,-57],[schoolAxis,87]],6,'#fefff2',2.25)
 for(let k of [-117,-67,-40,29,83])cyl(k,.107,-2.956,.374,.019,'#656361','metal',.374,16)
 lineMark([[145,-10],[193,-9]],12,'#fff9ee',2.11)
 // 田径场与河湾。
 stadium(trackSite.x,trackSite.z,trackSite.angle,false)
 W.part='篮球场'
 // 俯视影像中，西侧场地长边横向，东排顺着通往田径场的方向。
 pad(-120.67,-26.59,54.66,11.57,.047,'#a8a59a','stone')
 oldCourts()
 at(0,0,0,()=>zone('court',-119.1,-81,53.1,93.5,.36),-oldCourt.drop)
 trackCorner()
 W.part='道路与绿化'
 gradedRoad(trackRoad,5.36,.083)
 riverWalls()
 fence(oldWalls.bend,1.9,iron,'#ab9f93',0,false)
 pad(55,-74,16,29,.064,'#d4cdb9','paving')
 street([[-78.5,-57.32],[-16,-57.32],[-4,-57.2]],4.42,.091,true)
 street([[-10,-29],[-10,-57.32]],5.2,.079)
 strip([[-16.64,-57.32],[-16.64,-63.6],[-13,-79],[-6,diningWestZ],[1,diningWestZ]],2.78,.103,'#c9c3b8','paving')
 // 门与两排教学建筑。
 eastGate();southGate();letterboxes('old');sculpture()
 schoolBlocks();cycleYard()
 labI();labII();comprehensive()
 // 将馆内和宿舍院景观的随机序列分开，改室内时保留原有树形、枝叶和窗色。
 W.rand=rng(1773725780)
 library()
 libraryLandings(W.buildings.find(b=>b.id==='library'))
 W.rand=rng(-943024400)
 // 北侧宿舍错开布置，食堂临河。
 W.part='学生宿舍'
 for(const name of ['dormK','dormL','dormN','dormM'])dorm(oldHalls[name],name)
 canteen()
 pad(-12.52,-68.52,35,40,.058,'#ceccc3','paving')
 W.part='附属用房'
 annexes()
 shadeCourt();libraryGarden();sidelines();sideShelters();eastGarden()
 W.part='道路与绿化'
 for(let [x,z,scale] of [[8.6,9,1.9],[15,12,1.4],[130.8,-23.4,2.44]]){
  ell(x,scale*.53,z,scale*.69,scale*.76,scale*.438,'#a99a80','stone','rock2')
  block(x,z,scale*1.17,scale*.76,1.88)
 }
 for(let x of [-68,-53])hedge(x,55,2.3,6.3,.67)
 for(let x of [-133,-96,-58,-27,5,42,69,94,117,158]){
   lamp(x,6.44,4.57,1)
   if(x<113&&x!==-58)bench(x+6,7.46,PI)
 }
 for(let j=0;j<4;j++)lamp(-83.34,-52.24-j*23.52,6)
 for(const [x,z] of [[-67,-36],[-16,-36],[.25,-31.5],[8.32,-30.9],[50.6,-31.12],[112,-30.5],[162,-29]])lamp(x,z,4.84,0)
 for(let z of [55,67,81])for(let i of [-1,1])lamp(schoolAxis+i*(z===81?11.4:5.226),z,4.37,1)
 for(let x of [50,111.26])flowerbed(x,16.6,7,1.38)
 labAprons()
 // 单独保留沿道树列的随机种子，地面铺装不影响树形。
 W.rand=rng(-650620845)
 // 从金球往第一实验楼看，升旗台在主路另一侧的香樟之间。
 W.part='升旗台'
 const {x:fx,z:fz,angle,spacing,width,depth}=flagCourt
 at(fx,fz,angle,()=>{
  zone('flags',0,0,width,depth,15.55)
  pad(0,.62,width+2.45,depth+2,.075,'#cfc7b9','paving')
  for(let j=0;j<3;j++)box(0,.18+j*.148,0,width-j*.34,.149,depth-j*.44,j===2?'#dbcebc':'#974841','stone')
  block(0,0,width-.05,depth-.05,.56)
  for(const i of [-1,0,1])flag(i*spacing,0,i===0?15.54:13.93,i===0?'national':'school',.544,.87,i<0)
  const saved=W.rand
  W.rand=rng(19232023)
  for(let j of [-1,1]){
   const x=(width/2+.54)*j
   flowerbed(x,.48,1.06,2.46)
   block(x,.48,1.06,2.46,.48)
  }
  W.rand=saved
  mark(0,0,width,depth,'#be644c',5)
 })
 W.part='道路与绿化'
 for(let k=0;k<4;k++)bench(-62+k*14,-33,PI)
 fence(oldWalls.west,1.93,iron,'#b6a38b',0,false)
 fence(oldWalls.south,1.86,iron,'#bf9a78')
 labGarden()
 avenueDetails()
 canopyGroups()
 labTreeWells()
 // 城上路东门的香樟。枝叶越过墙头，给沿街树灯提供着落。
 W.part='东门行道树'
 const saved=W.rand;W.rand=rng(1923)
 for(let [x,z,h] of [[192.53,-21.71,11.8],[187.35,-24.92,10.8],[187.9,-29.91,11.41],[...flagTrees[0],8.68],[...flagTrees[1],9.26]]){
   tree(x,z,h,'camphor')
 }
 W.rand=saved
 W.seal()
}
function sculpture(){
 at(140,-10,PI/2,()=>{
  W.part='金球雕塑'
  zone('sculpt',0,0,15,15,9)
  shadow(0,0,21,21,.93,.109)
  for(let [y,r,h,c,m] of [[.27,7.25,.439,'#bb8b66','brick'],[.51,7.29,.154,'#dfb395','stone'],[.58,6.64,.096,'#4cabb8','water']])cyl(0,y,0,r,h,c,m,r,68)
  for(let i=0;i<7;i++)cyl(0,.714+i*.134,0,4.54-i*.349,.139,i===6?'#bb9e96':i%2?'#4b5558':'#656a6e','stone',4.498-i*.349,8)
  for(let i=0;i<119;i++){
   let a=i*TAU/119
   ell(Math.sin(a)*6.953,.731,Math.cos(a)*6.953,.33,R(.26,.364),.341,choose(['#6b8537','#9ba548','#627a3a']),'hedge','bush')
   if(i%2===0)ell(Math.sin(a)*6.984,1.008,Math.cos(a)*6.984,.092,.091,.09,'#d9644d','flat','tiny')
  }
  const stops=[[1.527,0,0,.636,.15],[2.5,-.14,.06,.93,.02],[3.39,-1.239,.48,2.278,-.23],[4.09,-1.42,.636,2.368,-.57],[4.671,.93,1.19,1.268,-.54],[5.41,1.62,.41,.78,-.51],[5.91,.86,-.636,.829,-.73],[6.4,-.99,-.49,.71,-.71],[7.31,-.795,.12,.537,-.53],[8.72,.69,.18,.251,-.38],[10.416,3.479,.53,.016,0]]
  let rows=[]
  for(let i=0;i<stops.length-1;i++)for(let s=0;s<9;s++){
   let t=s/9
   let [y,x,z,w,a]=stops[i].map((b,k)=>{
    let a=stops[Math.max(0,i-1)][k],c=stops[i+1][k],d=stops[Math.min(i+2,stops.length-1)][k]
    return b+.5*((c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*(b-c)+d-a)*t*t*t)
   })
   rows.push(Array.from({length:8},(_,i)=>{
    let v=i/7*2-1
    return [x+Math.cos(a)*v*w,y+v*.174*w,z+Math.sin(a)*v*w+(1-v*v)*.65*w]
   }))
  }
  for(let i=1;i<rows.length;i++){
   for(let j=1;j<8;j++)face([rows[i-1][j-1],rows[i-1][j],rows[i][j],rows[i][j-1]],j<=2?'#a6b4b9':'#e2e8e5','metal')
   for(let k of [0,7])beam(rows[i-1][k],rows[i][k],.052,'#cdd3d2','metal',5)
  }
  ell(.07,5.638,.026,1.245,1.245,1.245,'#eec155','brass','globe')
  for(let i=0;i<32;i++){
    let a=TAU*i/32
    cyl(Math.cos(a)*5.88,.705,Math.sin(a)*5.88,.052,.232,iron,'metal',.044,7)
  }
  curb(0,0,7.45,.91)
  mark(0,0,14.53,14.53,'#50a7aa',4,7.24)
 })
}

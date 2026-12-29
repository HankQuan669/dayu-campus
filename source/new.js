import {courtRoad,academyRoad,roadSection} from './academyRoad.js'
import {W,random as R,choose,loc,pos,at,mark,polyMark,lineMark,block,curb,item,box,ell,cyl,beam,face,sign,seg,strip,arc,rounded,pad,shadow,wall,zone,floorplan,stair} from './world.js'
import {TAU,PI,D,clamp,mix,rng,inside,ground} from './data.js'
import {academyFlowers} from './flowerBeds.js'
import {orangeSpot,courtFront} from './dimensions.js'
import {gate,flagIsland} from './newGate.js'
import {inscription as script} from './art/inscription.js'
import {officeLetters} from './art/office.js'
import {tree,smallTree,planter,hedge,bench,flowerbed,lamp,flag,fence,street,rowTrees,parking} from './landscape.js'
import {terrace} from './terrace.js'
import {links,officeCore,skyFloor} from './skyway.js'
import {schoolBlocks} from './school.js'
import {classroom,utilWing,steps,balustrade,glass,windowRow,paneDoor,pitched,arch,ivory,white,blue,tile,gold,roof,iron,footing} from './architecture.js'
import {inscription,busStop} from './arrival.js'
import {stadium,basketball,ballFence} from './sports.js'
import {fitness} from './fitness.js'
import {yardLevel,yardRoads} from './fitnessPlan.js'
const brick='#b4614c',brickDeep='#9e4636',pearl='#f7f4ec',gray='#c2c4c0',pave='#ebe6d8',slate='#525c67'
const gh=(x,z)=>ground(x,z,'new')
function pillar(x,z,w,d,h,b=0){
 box(x,b+h/2,z,w,h,d,pearl,'cream')
 for(let [y,k,hh] of [[.22,.52,.44],[.61,.247,.29],[h-.18,.45,.36],[h-.6,.253,.39]]){
  box(x,b+y,z,w+k,hh,d+k,white,'block')
 }
 if(b<.56)block(x,z,w,d,h+b)
}
function hillsideRoad(pts,width=7,tone='#787f7a',mat='asphalt') {
 lineMark(pts,width,'#faf6e9',2)
 for(let i=1;i<pts.length;i++){
  let a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),count=Math.ceil(l/2.4)
  const pt=(t,s)=>{
   let x=mix(a[0],b[0],t)-dz/l*s,z=mix(a[1],b[1],t)+dx/l*s
   return [x,gh(x,z)+.243,z]
  }
  for(let k=0;k<count;k++){
   let p=k/count,q=(k+1)/count
   for(let j of [-1,1]){
    face([pt(p,0),pt(p,width/2*j),pt(q,width/2*j),pt(q,0)],tone,mat)
    let x=pt(p,width/2*j),y=pt(q,width/2*j)
    for(let u of [x,y])u[1]+=.053
    beam(x,y,.115,'#e3dccb','stone',5)
    if(width>=13){
     const stripe=(offset,w,c)=>{
      let p1=[pt(p,offset),pt(p,offset+w),pt(q,offset+w),pt(q,offset)]
      for(let r of p1)r[1]+=.03
      face(p1,c,'line')
     }
     stripe(j*.11,.123,'#ecc66f')
     if(k%3===0)stripe(j*4.41,.151,white)
     stripe(j*(width/2-.5),.139,white)
    }
   }
  }
  if(i<pts.length-1)for(let t=0;t<18;t++) {
   const end=j=>{let x=b[0]+Math.cos(j*TAU/18)*width/2,z=b[1]+Math.sin(j*TAU/18)*width/2;return [x,gh(x,z)+.212,z]}
   face([[b[0],gh(...b)+.212,b[1]],end(t),end(t+1)],tone,mat)
  }
 }
}
function academyDrive(path){
 const width=7.2
 lineMark(path.map(p=>[p.x,p.z]),width,'#faf6e9',2)
 const edge=(p,k)=>{
  const half=p.half
  return [p.x+k*p.nx*half,p.h+.108,p.z+k*p.nz*half]
 }
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  face([edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],'#787f7a','asphalt')
  for(const k of [-1,1])beam(edge(a,k),edge(b,k),.09,'#e3dccb','stone',5)
 }
}
function backCampus(){
 W.part='生活区道路与绿化'
 // 楼群随地块依次退让。
 let rows=[[-14,-303,51],[-12,-342,86],[-18,-383,100],[-41,-422,93],[-66,-461,91],[-91,-501,83],[-115,-532,66]]
 for(let [i,[x,z,w]] of rows.entries()){
   utilWing(x,z,w,13.856,i===0?6:7,0,'res','','new',yardLevel)
   at(x,z+16,0,()=>{
    street([[-w/2-3,0],[w/2+4,0]],7.66)
    for(let j=-w/2;j<w/2;j+=12){tree(j,7.34,7.52);lamp(j,-5,4.76)}
    for(let j=-w/2;j<w/2-5;j+=20)planter(j,-7.99,10.2,3.85,1.12)
   },yardLevel)
 }
 fitness()
 hillsideRoad([yardRoads.dorm[0],[34,-392],[10,-433],[-17,-474],[-41,-513],[-57,-548]],8)
 hillsideRoad([[-47,-269],[-47,-276],[-48,-317],[-74,-358],[-86,-400],[-115,-443],[-140,-487],[-158,-530],[-155,-546],[-55,-547]],7)
 hillsideRoad([[-219,-245],[-208,-257],[-164,-261],[-135,-269],[-109,-269]],7.56)
 hillsideRoad([[-47,-269],[-28,-269],[-16,-263],yardRoads.west[0]],7.56)
 hillsideRoad([[-84,-334],[-61,-324],[-46,-323],yardRoads.cross[0]])
 hillsideRoad([[-76,-366],[-16,-366],yardRoads.dorm[0]])
 academyDrive(courtRoad)
 academyDrive(academyRoad)
 hillsideRoad([[-53,-133],[-53,-145],[-53,-158]],9.61,'#ddd4c3','paving')
 at(-117,-320,.51,()=>{
  W.part='学生食堂'
  utilWing(0,0,65,39,3,PI/2,'food','','dining')
  at(0,29.46,0,()=>{
   cyl(0,5.068,0,17.6,10.182,brick,'brick',17.6,40)
   for(let k=0;k<14;k++)at(0,0,(k-6.5)*PI/14,()=>{
    for(let i=0;i<3;i++)glass(0,2.186+i*3.34,17.55,3.18,1.95)
   })
   for(let y of [3.592,7.045,10.229])cyl(0,y,0,18.23,.439,white,'flat',18.23,40)
   cyl(0,10.58,0,18.426,.274,slate,'slate',18.426,40)
   mark(0,0,35.6,35.6,'#ba765c',4,17.8);curb(0,0,17.64,11)
   box(0,3.67,18.72,10.11,.46,3.48,pearl,'block')
   box(0,4.24,20.218,9.43,1.32,.42,brickDeep,'brick')
   box(0,4.99,20.217,9.86,.187,.61,pearl)
   for(let k of [-1,1]){
    pillar(k*4.34,19.724,.49,.52,3.54)
    paneDoor(k*1.187,.14,18.044,2.33,3.13,'#58493c')
   }
   box(0,1.68,17.571,6.33,3.4,.927,'#544238','block')
   sign('食　堂',0,4.231,20.457,5.257,1.043,gold)
  })
 },yardLevel)
 for(let i=0;i<4;i++)rowTrees([[-167+i*30,-385-i*42],[-180+i*23,-493-i*18]],13,9,'regular',yardLevel)
 for(let i=0;i<95;i++){
   let x=R(-164,17),z=R(-256,-142),h=gh(x,z)
   if(Math.abs(x+53)<32.48||(x<-132&&z>-230)||roadSection(x,z,0).distance<6||roadSection(x,z,1).distance<6||x>15)continue
   smallTree(x,z,R(5,10),h-.22)
 }
}
function edges(){
 W.part='校前广场与停车区'
 const stone='#b69a79'
 pad(0,4.22,29.16,17.66,.082,pave,'paving')
 mark(0,5,29,16,'#f4ebdb',2)
 for(let j of [-1,1]){
  pad(9.66*j,7.68,.21,10.4,.089,'#bca487','stone')
  pad(14.356*j,8.39,.215,8.81,.089,'#bca487','stone')
  for(let y of [5.18,12.47])pad(12*j,y,4.87,.213,.091,'#bca487','stone')
 }
 for(let j of [-1,1]){
  let s=j===1?168:138
  fence([[35.32*j,1.56],[s*j,1.56]],2.32,'#42504d','#a64b38')
  for(let x=41;x<s;x+=14.22)lamp(j*x,-2.98,5.67,2)
 }
 entranceParking()
 pad(0,70,790,27,-3.49,'#6b7172','asphalt')
 mark(0,70,670,23,'#cbc8be',2)
 for(let x of [-31,31])for(let i=0;i<19;i++)pad(x,57+i*1.463,5.24,.719,-3.449,white,'line')
 for(let k=-2;k<=2;k++)for(let x=-383;x<396;x+=9.651)pad(x,70+k*4.26,k===0?9.682:4.811,.142,-3.456,k===0?'#edc156':white,'line')
 for(let i=-26;i<27;i++){
  let x=i*13.5
  if(Math.abs(x)>39)smallTree(x,55.96,6.8,-3.627)
  smallTree(x,89,R(7.4,11),-3.694)
 }
 for(let k=0;k<26;k++)smallTree(k<12?-270.7:-263,-6-k*9.54,R(5,9.8))
 for(let k=0;k<17;k++)smallTree(158,-14-k*10.65,R(4.27,8.8))
 if(!W.collect){
  hillsideRoad([[322,76],[287,16],[205,-131],[157,-223],[83,-360],[-29,-567],[-71,-649]],17.87)
  flank()
 }
 for(let i=0;i<3;i++)for(let j=0;j<20;j++){
   let z=-224-j*14.66,x=-253+i*9+R(-4,4)
   smallTree(x,z,R(5,11),gh(x,z))
 }
 for(let i=0;i<37;i++){let z=R(-193,20);smallTree((z>-121?-272.6:-268)+R(-2,5),z,R(5,9),gh(-268,z))}
 fence([[-260,-156],[-260,33],[-151,33],[-145,14]],2.2,'#496153','#ab603f')
}
import {letterboxes} from './community/letterboxes.js'
export function newSite(){
 W.part='教学区与连廊'
 quadrangle();W.part='正大门';gate();letterboxes('new');W.part='场地'
 stadium(-199,-62,0,true)
 street([[-138,1],[-140,-148],[-147,-153],[-195,-156],[-235,-154]],5.2,.092)
 street([[-132,-153],[-147,-153]],4.68,.094)
 street([[-246,-144],[-243,-157],[-237,-163],[-235,-229],[-225,-244],[-219,-245]],4.21,.095)
 W.part='篮球场'
 pad(-191,-202,98,76,.039,'#afbcaa','stone')
 for(let i=0;i<5;i++)for(let j of [-1,1])basketball(-186+(i-2)*18.46,-203+j*16.49,0,true)
 for(let i of [-1,1]){
  let z=-203+i*33.64
  for(let j of [-1,1])ballFence([[-186+j*2.1,z],[-186+j*46.92,z]])
 }
 zone('court',-186,-204,92,64,.4)
 for(let i=0;i<6;i++)lamp(-232+18.442*i,-202.95,7.737)
 for(let i=0;i<3;i++)tree(-212+i*26,-161,6.28)
 utilWing(-187,-259,34,14.5,1,0,'','','old',gh(-187,-259))
 academy();backCampus();edges();academyFlowers();W.seal()
}
function chineseRoof(w,d,y,h,lift=1.74){
 const s='#424b4e',wd=w/2,dep=d/2
 for(let j of [-1,1]){
  function pt(a,b){
   let edge=Math.max(0,(Math.abs(a)-.59)/.41)
   return [a*(wd-b*dep*.65),y+h*b*b*.72+h*.28*b+lift*edge**2*(1-b)**1.26,dep*(1-b)*j]
  }
  let n=Math.max(28,Math.floor(w/.61))
  for(let i=0;i<n;i++){
   let a=-1+2*i/n,b=a+2/n
   for(let v=0;v<5;v++){
    let t=v/5,t2=(v+1)/5
    face([pt(a,t),pt(b,t),pt(b,t2),pt(a,t2)],s,'slate')
    if(v===0){
     let p=pt(a,t),q=pt(b,t)
     beam(p,q,.128,'#363e41','flat',7)
     beam([p[0],p[1]-.177,p[2]],[q[0],q[1]-.177,q[2]],.126,'#775237','wood',6)
    }
    if(i===0||i===n-1)beam(pt(i===0?a:b,t),pt(i===0?a:b,t2),.19,'#343e46','flat',8)
    if(i%2===0)beam(pt(a,t),pt(a,t2),.045,'#656b68','trim',4)
   }
  }
  for(let v=0;v<5;v++){
   let pt1=pt(1,v/5),pt2=pt(1,(v+1)/5)
   for(let i of [-1,1])face([[wd*i,y-.2,0],[pt1[0]*i,pt1[1],pt1[2]],[pt2[0]*i,pt2[1],pt2[2]]],s,'slate')
  }
  for(let i of [-1,1]){
   let p=pt(i,0)
   beam(p,[p[0]+i*.453,p[1]+.676,p[2]+j*.43],.158,'#373e42','flat',8,.047)
  }
 }
 box(0,y+h+.146,0,w-dep*1.13,.42,.47,'#40484c')
 for(let i of [-1,1])cyl(i*(wd-dep*.61),y+h+.51,0,.24,.66,'#3c4043','flat',.071,8)
}
function academy(){
 W.part='道源书院'
 const B=9.62
 at(-53,-224,0,()=>{
  zone('academy',0,0,44,38,12.88)
  box(0,7.91,0,47,3.39,42,'#c8c4b0','stone')
  block(-23.2,0,.46,42,1);block(23.2,0,.46,42,1);block(0,-20.87,47,.4,1)
  for(let i of [-1,1])block(15*i,20.81,16,.52,1)
  stair(0,0,47,42,B,B)
  mark(0,0,47,42,'#e9ddc4',2,2)
  for(let j of [-1,1]){
   lamp(j*7.58,18.67,3.49,0,B)
  }
  at(0,0,0,()=>{
   const c='#754128',whitewashed='#fffbed'
   function hall(w,d,floors=1){
    const h=floors*4.196
    wall(0,0,w,d,h,whitewashed,'cream')
    footing(w,d)
    floorplan(w,d,0,0,'#766a5f')
    for(let j of [1,-1])at(0,0,j===1?0:PI,()=>{
      let n=Math.floor((w-2)/3.485)
      for(let i=0;i<n;i++){
       let x=(i-(n-1)/2)*(w-2)/n
       for(let k=0;k<floors;k++){
        let y=k*4.196+1.91
        box(x,y,d/2+.063,2.66,3.26,.15,c,'wood')
        for(let side of [-.593,.593]){
         glass(x+side,y+.213,d/2+.131,.91,2,0,false,false)
         for(let v of [-1,0,1])box(x+side,y+.343+v*.452,d/2+.305,.995,.055,.042,c)
        }
       }
      }
      for(let i=0;i<=n;i++){
       let x=(i-n*.5)*(w-2)/n
       cyl(x,h/2,d/2+.659,.161,h,c,'wood',.147)
       cyl(x,.238,d/2+.659,.23,.453,'#a39b8c','stone',.221)
      }
      box(0,h-.263,d/2+.689,w,.392,.412,c,'wood')
      if(floors>1)balustrade(0,4.14,d/2+.613,w,1.058,c,'dark')
    })
    chineseRoof(w+2.87,d+3.27,h+.095,2.79,1.2)
   }
   at(0,-12.98,0,()=>hall(23,11.32,2))
   for(let s of [-1,1]){
    at(s*16.47,.09,-s*PI/2,()=>hall(27.42,8.34))
    at(14.41*s,14.81,0,()=>{
      wall(0,0,15.5,.81,3.71,whitewashed,'cream')
      box(0,.37,0,15.56,.621,.932,'#847f73','block')
      chineseRoof(15.88,1.76,3.8,.72,.614)
      floorplan(15.5,1.1)
    })
    planter(8.64*s,1.47,5.87,8.93,2.03,0,true)
    tree(8.64*s,1.47,7.5)
    bench(8.35*s,8.224)
    for(let j of [12.61,16.71]){
     let x=6.61*s
     cyl(x,2.788,j,.263,5.482,c,'wood',.213,16)
     cyl(x,.386,j,.487,.592,'#bab2a4','stone',.376,16)
     block(x,j,.76,.76,5.5)

    }
   }
   pad(0,0,46.85,41.94,.042,'#d3cdc1','paving')
   pad(0,4.526,8.242,28,.064,'#aca7a3','stone')
   for(let j of [12.61,16.71])for(let y of [4.98,5.417])box(0,y,j,16.67,.36,.57,c,'wood')
   // 门廊保留正中通道，左右是白墙与木格长窗。
   box(0,4.412,15.224,13.198,1.253,.341,whitewashed)
   for(let s of [-1,1]){
    wall(4.318*s,15.205,4.594,.402,4.358,whitewashed)
    box(4.144*s,1.471,15.455,2.095,2.898,.193,c,'wood')
    box(4.144*s,2.213,15.565,1.806,1.138,.049,'#69828d','glass')
    for(let dx of [-.567,0,.567])box(4.144*s+dx,1.515,15.619,.054,2.813,.053,c)
    cyl(s*2.056,2.476,15.541,.131,4.977,c,'wood',.124)
    for(let z of [15.54,14.667])box(s*2.057,1.595,z,.157,3.17,.885,'#91613c','wood')
    block(s*2.056,15.081,.25,1.79,3.24)
    for(let a of [-1,1])beam([s*6.59,4.302,16.754],[s*6.59+a*.823,5.31,16.773],.101,c,'wood',6)
   }
   box(0,3.506,15.277,4.04,.646,.18,c,'wood')
   for(let k=-5;k<=5;k++)box(k*.348,3.496,15.382,.292,.44,.038,'#535e68','glass')
   at(0,14.7,0,()=>{
    chineseRoof(19.28,8.35,5.619,1.83,1.605)
    box(0,7.312,0,10.751,1.357,3.941,'#524541','wood')
    chineseRoof(12.708,4.26,7.924,1.14,.296)
   })
   sign('道源书院',0,4.906,-6.48,4.95,1.201,'#e7c884','#462e28')
   mark(0,14.7,15,4.8,'#685f56',4)
  },B)
 })
 block(orangeSpot.x,orangeSpot.z,.602,.615,orangeSpot.y+1.407,orangeSpot.y)
 terrace()
}
function quadrangle(){
 pad(0,-62,294,144,.032,'#b7c38c','grass',6)
 pad(0,-66,115,132,.054,pave,'paving',4)
 mark(0,-63,110,127,'#f4ebdb',1,2)
 for(let i of [-1,1]){
  street([[i*44,-5],[i*44,-116],[i*45,-141]],8.68,.086,false,true)
  street([[i*136,2],[i*136,-128]],7.252,.089,false,true)
  for(let z of [-55,-98]) {
   pad(i*96,z,67,23,.054,'#d4ccba','paving',1)
   planter(i*95,z,45,9,3.48,0,false)
   for(let j of [-1,1]){tree(i*95+j*15,z,6.9);bench(i*95+j*8,z+4.9)}
  }
  for(let j of [-34,-60]){
    planter(i*25,j,24.16,14.43,6.31,0,false)
    for(let s of [-1,1])tree(i*25+s*6.345,j,6.24)
    hedge(i*25,j-5.333,10.8,.74,.49)
    bench(i*25,j+7.58)
  }
  planter(i*27,-85.238,21,18.443,3.167,0,false)
  tree(i*29,-83,7.392)
  hedge(i*27,-89.5,18,1.443,.53)
  for(let j=0;j<4;j++){
   let z=-19-j*15.2
   box(i*34,.083,z,10,.047,.265,'#ac9380','stone')
  }
  for(let x of [7.17,11.64,38.77])pad(i*x,-44,.238,51.18,.077,'#c4ae96','stone')
  for(let z of [-10,-46,-69,-84,-122])lamp(i*39,z,4.6)
 }
 street([[-133,-10],[-55,-10],[-39,-8],[40,-8],[60,-10],[138,-10]],7.94,.094,false,true)
 street([[-44,-72],[44,-72]],7.46,.097,false,true)
 street([[-137,-132],[135,-132]],7.414,.087)
 edgeDrive()
 schoolBlocks()
 links()
 academic(0,-117.9,courtFront.officeWidth,23.6,6,'office','',{office:true})
 for(let i of [-1,1]){
  academic(i*96,courtFront.z,68,courtFront.depth,4,i===1?'eastwing':'west',i===1?'东风楼':'光华楼',{front:true})
  // 南端塔楼贴着前排山墙，三层环廊直接收在塔楼北面。
  const {x,w,d,h}=i>0?courtFront.east:courtFront.west
  tower(x,courtFront.towerZ,w,d,h,i>0?'东风楼':'',i>0)
  for(let k=0;k<5;k++)tree(i*(68+k*13),-18.692,5.24)
 }
 street([[136,-128],[135,-212]],7.25,.084,false,true)
 pad(90,-195,71,24,.036,'#d6d0bb','paving')
 planter(90,-195,48,12,4.35)
 for(let k=-2;k<=2;k++)tree(92+k*9,-195,R(5,8))
 flagIsland()
 // 校训石朝向门外。
 inscription()
}
function academic(x,z,w,d,n,id,name,opt={}){
 at(x,z,0,()=>{
  const H=4.02,h=n*H,e=opt.office,room=opt.room,front=opt.front
  let col=front?'#ad5542':brick
  let span=room?15:0,wallDepth=room?d-2.49:d
  W.part=e?'办公楼':name+(['westclass','eclass','emei'].includes(id)?(z===-78||z===-174?' · 南楼':' · 北楼'):'')
  zone(id,0,0,w,d,h+2);footing(w,d);floorplan(w,d,0,0,'#ba755b')
  if(room){
   for(let j of [-1,1])wall(j*(w/4+3.02),-1.23,w/2-6.04,wallDepth,h,col,'brick')
   box(0,h/2+1.87,-1.21,12.1,h-3.74,wallDepth,col,'brick')
   at(0,d/2-7,0,()=>classroom(true))
   for(let i of [-1,1])wall(i*5.93,-d/2+1.26,.21,2.59,H,col,'brick')
   wall(0,-d/2,12.1,.16,.96,pearl)
   box(0,3.54,-d/2,12.1,1,.29,pearl)
   block(0,-d/2,12.5,.22,4)
  }else if(e)officeCore(w,d,h,col)
  else wall(0,0,w,d,h,col,'brick')
  for(let j=0;j<2;j++)at(0,0,PI*j,()=>{
   let F=d/2,ww=w-12.54,sections=e?15:Math.round(ww/4.277),gap=ww/sections
   if(room&&j===0){
    for(let s of [-1,1])box(s*(w/4+3.03),.527,F+.083,w/2-6.06,1.04,.25,'#deded3','block')
   }else box(0,.527,F+.083,w,1.04,.25,'#deded3','block')
   box(0,h-H/2,F+.05,w+.11,H+.13,.3,pearl,'cream')
   box(0,h-.15,F+.105,w+.78,.381,.739,white)
   box(0,h-H,F+.176,w+.44,.322,.69,white)
   box(0,H+.08,F+.148,w,.333,.54,pearl)
   for(let k=0;k<sections;k++){
    let u=-ww/2+(k+.5)*gap
    if(e&&Math.abs(u)<11){
     if(j===0)continue
    }
    for(let i=0;i<n-1;i++){
     if(i===0&&room&&Math.abs(u)<7)continue
     let y=2.351+i*H
     glass(u,y,F+.088,Math.min(3.136,gap-.754),2.163,0,i===1&&k%2===0,true)
    }
    if(k%2===0&&(!room||Math.abs(u-gap*.5)>7)){
      let x=u-gap*.5
      box(x,h*.502,F+.337,.37,h-2*H,.658,pearl,'cream')
      box(x,h-H-.249,F+.456,.781,.633,.769,white)
      box(x,H+.299,F+.456,.674,.612,.799,white)
    }
    if(j===0&&k%4===0&&(!room||Math.abs(u)>7)&&(!e||Math.abs(u)>12)){
      paneDoor(u,.14,F+.258,1.75,2.786,'#483c36')
      box(u,3.29,F+.649,2.54,.188,1.647,white)
    }
   }
   let crownN=Math.round((w-7.5)/2.217)
   windowRow(w-7.5,crownN,h-1.967,F+.223,2.129,1.68,false,false)
   for(let i=0;i<crownN;i+=2)box((i-crownN/2+.5)*(w-7.5)/crownN,h-.431,F+.414,.344,.695,.513,white)
   for(let side of [-1,1]){
    let x=side*(w/2-3.28)
    box(x,h/2,F+.129,6.02,h,.99,brickDeep,'brick')
    for(let c of [-1,1])box(x+c*2.715,h/2,F+.594,.461,h,.48,pearl)
    for(let i=0;i<n;i++)glass(x,H*(i+.58),F+.686,2.76,2.754,0,false,true)
    for(let y of [.61,H,h-H,h-.142])box(x,y,F+.69,6.53,.407,.852,white)
    if(e){
     box(x,h-H/2,F+.786,6.466,H,1.018,pearl,'cream')
     at(x,F+1.325,0,()=>windowRow(6,3,h-H/2,0,2.118,1.544,false,false))
    }else{
     box(x,h+.75,F-.86,6.562,1.42,4.291,pearl,'cream')
     box(x,h+1.5,F-.849,7.274,.211,4.649,white)
    }
   }
   if(room&&j===0){
    box(0,3.8,F-1.12,w,.372,2.91,pearl)
    box(0,.088,F-.172,w,.212,4.97,'#e5dcc7','paving')
    for(let k=-7;k<=7;k++)if(Math.abs(k)>1)wall(k*(w/16),F+.94,.4,.423,3.82,pearl)
    for(let k of [-1,1])wall(k*6.75,F+.73,.468,.528,4,pearl)
   }
  })
  for(let side of [-1,1])at(w/2*side,0,side*PI/2,()=>{
   box(0,h-H/2,.08,d,H,.35,pearl)
   if(!e)box(0,.481,.132,d,.96,.29,'#d5d6d1','block')
   box(0,h-H,.154,d+.34,.314,.567,white)
   for(let k of [-1,1]){
     box(k*(d/2-.86),h*.498,.13,.45,h,.482,white)
     if(!(side<0&&id==='west'))for(let i=0;i<n-1;i++){
      if(e&&(i===skyFloor||i===0)&&k===-side)continue
      glass(k*d*.265,2.351+i*H,.036,2.36,2.08,0,false,true)
     }
   }
   if(id==='west'&&side===-1){
    for(let i=0;i<n;i++)glass(-1.043,2.34+i*H,.215,2.156,2.18,0,false,true)
    for(let j of [-1,1])box(-1.043+j*1.1,h/2,.248,.136,h,.16,white)
    for(let i=1;i<n;i++)box(-1.043,i*H,.26,2.36,.106,.102,white)
    box(0,h-.16,.184,d+.71,.265,.737,white)
   }else if(name)sign(name,0,h-2.101,.281,Math.min(d*.81,name.length*1.94),1.611,'#ac6b32')
   else windowRow(d-1,Math.round(d/2.48),h-1.85,.232,1.97,1.66,false,false)
  })
  if(e){
    box(0,11.972,d/2+.251,23.12,16.08,.543,'#553d36')
    for(let i=0;i<5;i++)windowRow(19.33,6,2.285+i*H,d/2+.598,3.6,3.02,false,false)
    for(let s of [-1,1])box(s*11.17,11,d/2+.498,.49,17.8,.73,pearl)
    for(let y of [3.74,7.76,11.775,15.79,19.81])box(0,y,d/2+.864,20,.124,.493,white)
    let Z=d/2+5.46
    box(0,2.046,d/2+3.47,31.27,4.091,7.29,'#bcb9ae','stone')
    stair(0,d/2+3.453,31.4,7.325,4.097,4.097)
    for(let s of [-1,1]){
     box(15.62*s,2.421,d/2+3.39,.333,4.81,7.12,pearl,'stone')
     block(15.62*s,d/2+3.39,.49,7.44,4.83)
     wall(13.378*s,Z,3.7,3.18,14.5,brickDeep,'brick')
     for(let dx of [-1.69,1.69])box(s*13.378+dx,8.966,Z+1.623,.414,11.338,.456,white)
     box(13.378*s,14.59,Z,4.79,.457,4.24,white)
     box(13.378*s,15.058,Z,5.231,.456,4.62,white)
     for(let x of [5.924,9.731])pillar(x*s,Z,1.04,1.155,8.52,4.07)
     sign(s===1?'戴月披星酬夙愿':'培桃育李铸师魂',s*13.378,9.197,Z+1.712,1.752,8.96,'#a26729','#e1ded8',0,'kai',true)
    }
    box(0,13.491,d/2+3.482,23.443,2.569,7.126,brickDeep,'brick')
    box(0,14.728,d/2+3.482,23.67,.337,7.384,pearl)
    box(0,12.226,d/2+3.482,23.537,.268,7.73,pearl)
    box(0,13.518,d/2+7.081,18.47,1.632,.154,'#252329')
    box(0,17.31,d/2+2.843,21.584,4.737,5.369,'#383434')
    for(let s of [-1,1])box(s*10.833,17.29,d/2+2.857,.29,4.75,5.718,white)
    for(let i=0;i<6;i++)glass((i-2.5)*3.544,17.281,d/2+5.565,3.366,4.438,0,false,false)
    box(0,17.27,d/2+5.713,21.35,.104,.155,pearl)
    for(let s of [-1,0,1])box(s*4.407,16.287,d/2+5.893,1.958,2.037,.154,'#702532')
    script(0,16.31,d/2+5.99,10.7,2.016,.072,0,officeLetters)
    steps(0,d/2+12.779,21.5,11.521,4.004,24,.085,'#bcb8b1')
    for(let j of [-1,1])for(let k=0;k<4;k++){
      let y=1.009*k+.7
      box(13.79*j,y/2,d/2+17.12-k*2.88,6.13,y,2.91,'#bdb7a9','stone')
      box(13.79*j,y+.224,d/2+17.12-k*2.88,5.49,.484,2.52,'#668935','hedge')
      block(13.79*j,d/2+17.12-k*2.88,6,2.86,y+.6)
    }
    block(0,Z,22,2.36,15)
  }
  pitched(w,d,h+.464,e?3.877:2.537,slate,e?2.158:1.112)
  if(e){
   box(0,h+4.496,0,61.92,.895,.966,white)
   box(0,h+4.976,0,62.13,.148,1.177,pearl)
   for(let side of [-1,1])box(side*30.716,h+4.673,0,.918,1.577,1.233,white)
  }
  for(let s of [-1,1]){
   box(s*w*.285,h+1.675,-1.853,6.51,3.14,4.28,ivory,'cream')
   box(s*w*.285,h+3.365,-1.853,6.93,.26,4.729,pearl)
  }
 })
}
function tower(x,z,w,d,h,name,clock=false){
 at(x,z,0,()=>{
  if(clock)W.part='钟楼'
  wall(0,0,w,d,h,brick,'brick');floorplan(w,d,0,0,'#b0644d');footing(w,d)
  box(0,1.48,0,w+.29,2.96,d+.29,pearl,'block')
  box(0,3.21,0,w+.59,.437,d+.59,white)
  box(0,h-2.04,0,w+.46,4.2,d+.46,pearl,'cream')
  for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>{
   let Wd=j%2?d:w,Z=(j%2?w:d)/2
   for(let i of [-1,1])box(i*(Wd/2-.17),h*.5,Z+.008,.462,h-1,.382,white)
   box(0,h-6.42,Z+.035,Wd*.48,8.67,.27,brickDeep,'brick')
   if(clock){
    box(0,h-6.1,Z+.063,Wd*.58,3.35,.372,brickDeep,'brick')
    item('cyl32_1','metal','#2f4650',loc(0,h-6.17,Z+.325),[1.43,.22,1.43],0,[W.s,0,W.c])
    item('cyl32_1','light','#e7f0de',loc(0,h-6.17,Z+.459),[1.283,.05,1.283],0,[W.s,0,W.c])
    for(let a=0;a<12;a++){
     let t=a*PI/6,fx=Math.sin(t),fy=Math.cos(t)
     beam([fx*.99,h-6.17+fy*.99,Z+.5],[fx*1.218,h-6.17+fy*1.218,Z+.5],.042,'#173e43','flat',5)
    }
    for(let [X,Y]of [[-.57,.4],[.86,.37]])beam([0,h-6.17,Z+.524],[X,h-6.17+Y,Z+.524],.072,'#193946','flat',8)
    box(0,h-6.02,Z+.011,Wd,4.34,.061,brickDeep,'brick')
   }
   for(let y of [h-3.89,h-8.27])box(0,y,Z+.11,Wd+.57,.39,.46,white)
   let height=h-10.12
   if(name&&j===0){
    sign(name,0,1.06+height*.5,Z+.208,1.51,Math.min(10.27,height-2.51),gold,'',0,'kai',true)
   }else{
    for(let s of [-1,0,1]){
     let wx=Wd*.105
     glass(s*wx*1.27,height/2+1.19,Z+.145,wx,height-.66,0,false,false)
     box(s*wx*1.27+wx*.53,height/2+1.12,Z+.21,.115,height,.146,pearl)
    }
    for(let j=0;j<4;j++)box(0,3.3+j*3.82,Z+.245,Wd*.412,.173,.17,pearl)
   }
   for(let i=-2;i<3;i++)box(i*Wd*.184,h-1.6,Z+.232,.229,2.97,.264,ivory)
   box(0,h-2.1,Z+.259,Wd*.724,1.5,.275,'#384653','glass')
  })
  for(let y of [h-3.94,h-.32,h+.083])box(0,y,0,w+1.16,.281,d+1.16,pearl)
  pitched(w,d,h+.45,clock?2.553:1.7,slate,.96)
  if(clock)zone('clock',0,0,w,d,h+2.5)
 })
}
function entranceParking(){
 busStop()
 const road='#818582',court='#d7cbba'
 // 门外缓坡的人行台阶，两侧分别接车棚区和地面停车场。
 pad(0,42.86,51,25.93,-3.461,court,'paving')
 pad(0,53,52,7.93,-3.451,'#ddc7aa','stone')
 for(let x=-24;x<25;x+=3.13)for(let z of [49.3,53.22])pad(x,z,3.063,1.83,-3.438,'#d0b393','paving')
 mark(0,43,51.5,25,'#f1e9d9',2)
 mark(0,21,26,19,'#e0d0b8',2.1)
 for(let s of [-1,1]){
   let x=s<0?-80:99,width=s<0?108:141,left=x-width/2,right=x+width/2
   pad(x,32.19,width,42.5,-3.522,road,'asphalt',3.66)
   mark(x,32,width,42,'#deded1',2,3)
   for(let z of [12.5,51.4]){
    pad(x,z,width-4,2.57,-3.423,'#e2dece','stone',1.1)
    hedge(x,z,width-8,.85,.52,-3.671)
   }
   for(let i=left+7.8;i<right-4.3;i+=11.54) {
    smallTree(i,51.66,R(4.5,6.33),-3.47)
    if(i>left+9)smallTree(i,12.45,R(4.17,6.2),-3.52)
   }
   for(let k=0;k<6;k++){
    pad(left+1.24,18.7+5.6*k,.12,3.8,-3.504,'#eae7d9','line')
    pad(right-1.24,18.7+5.6*k,.12,3.8,-3.503,'#eae7d9','line')
   }
   for(let x of [left+4,right-4])lamp(x,14.9,5.94,0,-3.55)
   for(let t=0;t<12;t++){
    let z=13.34+1.344*t,draw=(a,b,t)=>[s*a,gh(s*a,t)+b,t]
    face([draw(11,.038,z),draw(20,.038,z),draw(20,.038,z+1.344),draw(11,.038,z+1.344)],t%4===0?'#a3ab54':'#83a153','grass')
    if(t===2||t===7||t===11){
     for(let k=0;k<10;k++){
      let x=11.5+k*.89
      ell(...draw(x,.32,z),.68,.53,.83,t===7?'#a45b3c':'#668843','hedge','bush')
     }
    }
   }
   // 红砖矮墙顺坡而下。
   for(let i=0;i<6;i++){
    let x=(26.2+i*1.51)*s,z=4.51+i*.64,y=gh(x,z)
    box(x,y+.36,z,1.62,.792,.56,brick,'brick')
    box(x,y+.78,z,1.84,.134,.66,'#d3c7ac','stone')
   }
 }
 parking(100,26.33,117,22.12,0,-3.545,.2,[-26,59])
 parking(100,43.63,117,9.28,0,-3.535,.36,[-26,59])
 for(let x of [38,74,159]){
  for(let z of [26.61,43.61]){
   planter(x,z,4.76,z>40?7.43:19.51,2,-3.55,false)
   for(let t of (z>40?[0]:[-5.3,5.3]))smallTree(x,z+t,4.68,-3.44)
  }
 }
 // 两轮车采用低面数组件，留出中间的行人通道。
 at(-79,32,0,()=>{
  for(let i of [-1,0,1]){
    let z=i*10.22
    pad(0,z,82.63,5.21,.104,'#c8c2b1','stone',.75)
    for(let j of [-1,1])for(let k=0;k<63;k++){
     let x=-39.68+k*1.276
     if(R()<.29||Math.abs(x)<2.9)continue
     at(x,z+j*1.26,j===1?PI+.08:.065,()=>{
       let c=choose(['#9d4243','#4b797c','#e2d7bd','#ddd8ce','#81979a','#354248'])
       box(0,.59,0,.61,.53,1.23,c)
       box(0,.86,-.18,.49,.174,.73,'#414342','ground')
       box(0,.875,.58,.55,.74,.25,c)
       for(let s of [-1,1])ell(0,.4,s*.597,.128,.297,.325,'#383e43','ground','tiny')
       box(0,1.199,.59,.776,.086,.095,'#414342')
     })
    }
    for(let s of [-1,1]){
     planter(s*43,z,4.27,5.1,1.41,0,false)
     smallTree(s*43,z,4.89,.15)
     block(s*21.5,z,37.3,4.45,1.07)
    }
  }
 },-3.55)
 hillsideRoad([[-136,0],[-136,44],[-131,53],[-125,59]],6.33)
 for(let i=0;i<18;i++){
   let x=-251+i*5.463,z=36.4
   smallTree(x,z,R(4.22,7.91),gh(x,z))
 }
 for(let k=0;k<3;k++)planter(-231+k*35,53.1,28,3,1.4,-3.58,false)
 for(let k=0;k<18;k++){
   let x=185+k*6.35
   smallTree(x,31+R(-9,8),R(4.6,8.6),-3.58)
 }
}
function flank(){
 const treeside=(a,b,dx=0,co=9)=>{
  let l=Math.hypot(a[0]-b[0],a[1]-b[1])
  for(let i=0;i<l;i+=co){
   let x=mix(a[0],b[0],i/l)+dx,z=mix(a[1],b[1],i/l)
   if(x>117&&x<144&&z<-211&&z>-254)continue
   smallTree(x,z,R(5,8.25),gh(x,z)-.06)
  }
 }
 // 荣兴路和山脚之间的绿化与民居仅描述环境尺度。
 let edge=[[267,3],[185,-130],[139,-220],[65,-358],[-46,-566]]
 for(let i=1;i<edge.length;i++){
  treeside(edge[i-1],edge[i],0,9.52)
  treeside(edge[i-1],edge[i],35.6,12.5)
 }
 for(let i=0;i<7;i++){
  let z=-32-i*16.9,x=231-i*8.61+R(-1.2,1.2)
  if(x<182)x=182
  let h=R(3,5)|0,H=h*3.3,d=R(10.5,15.3),w=R(16,23)
  at(x,z,.09,()=>{
   let base=choose(['#e0d6bf','#fbf2df','#d6b08c','#d2d2cc','#ddd4c0'])
   box(0,H/2,0,w,H,d,base,'cream')
   for(let j of [PI/2,-PI/2,0,PI])at(0,0,j,()=>{
    let front=j===0||j===PI?w:d,dep=front===w?d:w
    for(let i=0;i<h;i++)for(let k of [-1,0,1])box(front*.29*k,1.93+i*3.3,dep/2+.06,front*.175,1.72,.133,'#d5d6c9','glass')
    if(j===0||j===PI)for(let i=1;i<h;i++)box(0,3.25*i,dep/2+.072,w+.27,.28,.94,white)
   })
   box(0,H+.21,0,w+.73,.48,d+.71,white)
   if(R()>.27)pitched(w,d,H+.48,1.93,choose(['#9c4e42','#496988','#6d8084']))
   else box(w*.184,H+1.52,0,w*.46,2.46,d*.74,base,'block')
  },gh(x,z))
 }
 hillsideRoad([[272,19],[189,19],[180,5],[157,-45],[156,-124],[144,-181],[137,-209]],4.4,'#a3a495')
 // 围墙外小街与绿带。
 for(let j=0;j<56;j++){
  let z=R(-181,-2),x=R(145,182)
  if(x<153||x>159)smallTree(x,z,R(4.7,10),gh(x,z))
 }
 for(let x=58;x<119;x+=7.46){
  let z=R(-237,-232)
  smallTree(x,z,R(5,7.68),gh(x,z))
 }
}

function edgeDrive(){
 const yellow='#efd08b',white='#f4f2e7',y=.106
 at(136,0,0,()=>{
  const line=(a,b,color=white,w=.096)=>seg(a,b,l=>box(0,y,0,l,.007,w,color,'line'))
  for(let z=-18;z>=-126;z-=4)if(z!==-42&&z!==-98)line([0,z-.89],[0,z+.89],yellow,.132)
  for(let [z,dir] of [[-42,0],[-98,PI]])at(0,z,dir,()=>{
   for(let i of [-1,1]){
    line([i*1.29,-1.35],[i*1.29,1.35],yellow)
    line([-1.336,i*1.35],[1.336,i*1.35],yellow)
    at(i*2.3,0,i<0?PI:0,()=>{
     box(0,y,0,.245,.008,1.69,white,'line')
     face([[-.478,y+.005,-.44],[.478,y+.005,-.44],[0,y+.005,-1.32]],white,'line')
    })
   }
   for(let [s,k] of [['消防',-.59],['通道',.59]])sign(s,0,y+.023,k,2.17,1.07,yellow,'',0,'sans',false,true)
  })
  for(let [z,d] of [[-19,0],[-122,PI]])at(0,z,d,()=>{
   line([0,-.04],[3.17,-.04],white,.13)
   for(let [p,q] of [[[.92,.72],[2.56,.72]],[[.92,.72],[1.74,2.28]],[[2.56,.72],[1.74,2.28]]])line(p,q,white,.13)
  })
  for(let k=0;k<11;k++){
   let z=-22-1.83*k,x=4.3,c=['#6fbcac','#e09a64','#f0d483','#33a38d'][k%4]
   box(x,.26,z,.596,.51,1.44,c,'paint')
   box(x,.518,z,.508,.025,1.347,'#675546','bark')
   block(x,z,.596,1.44,.524)
   for(let j=-1;j<=1;j++){
    cyl(x,.646,z+j*.4,.019,.34,'#6e683e','bark',.019,5)
    ell(x,.8,z+j*.4,.208,.18+(k+j+1)%3*.053,.225,j?'#809751':'#669045','hedge')
   }
  }
 })
}

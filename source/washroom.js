import {W,at,box,cyl,beam,ell,sign} from './world.js'
import {barrier} from './storey.js'
import {desk} from './interior.js'
import {PI} from './data.js'
import {stallCenters,stallRow,washNames,washLayout,washStyleAt} from './washroomPlan.js'

const tile='#f3f3ec',top='#fdfdf9',slip='#c1c7c6',joint='#a9afae',metal='#939d9b',pipe='#c9d1cf'
const hinge=.973
// 靠中墙的两个面池和敞口瓷砖拖把池。局部 +x 从中墙朝隔间，z<0 朝后窗。
function basins(s){
 const x=u=>u*s
 const line=(u,y,z,w,h,d,c=tile,m='flat')=>box(x(u),y,z,w,h,d,c,m)
 line(.317,.106,-1.48,.491,.192,2.81,slip,'block')
 line(.326,.461,-1.917,.508,.641,1.799,tile,'cream')
 line(.579,.456,-1.917,.065,.522,1.778,slip,'cream')
 // 镜子的磨边与铝条
 line(.092,1.545,-1.917,.049,.954,1.774,metal,'metal')
 line(.119,1.55,-1.917,.025,.902,1.726,'#b3c7cc','metal')
 line(.144,1.081,-1.917,.133,.049,1.812,top)
 for(let z of [-1.468,-2.365]){
  line(.349,.807,z,.569,.107,.881,top)
  line(.376,.866,z,.399,.039,.584,'#b4c8c7')
  line(.37,.897,z,.333,.041,.489,'#d4dedc')
  for(let k of [-1,1]){
   line(.347,.896,z+k*.356,.568,.088,.146,top)
   line(.352+k*.231,.896,z,.103,.088,.594,top)
  }
  cyl(x(.338),.924,z,.039,.013,metal,'metal')
  cyl(x(.137),1.013,z,.031,.21,metal,'metal')
  beam([x(.135),1.102,z],[x(.313),1.072,z],.021,metal,'metal',8)
  cyl(x(.312),1.057,z,.024,.053,metal,'metal')
  line(.155,1.138,z,.131,.014,.038,pipe,'metal')
 }
 line(.367,.257,-.555,.567,.094,.786,slip,'floor')
 for(let k of [-1,1])line(.362,.399,-.558+k*.409,.596,.365,.087,tile,'block')
 line(.617,.349,-.555,.095,.341,.787,tile,'block')
 line(.626,.525,-.555,.126,.044,.881,top)
 cyl(x(.398),.313,-.638,.044,.022,metal,'metal')
 beam([x(.073),.869,-.523],[x(.303),.869,-.523],.024,metal,'metal')
 cyl(x(.303),.832,-.523,.027,.112,metal,'metal')
 line(.159,.934,-.522,.062,.076,.038,metal,'metal')
 line(.16,.982,-.522,.049,.022,.135,metal,'metal')
}

// 蹲位沿共用管道墙排开，踏板朝通道。下水口和脚踏防滑纹均低于门板下沿。
function squat(s,z){
 const x=s*1.488
 box(x,.041,z,.938,.074,1.045,'#d8d9d6','floor')
 box(x,.078,z,.753,.037,.563,top)
 for(const k of [-1,1]){
  box(x,.102,z+k*.192,.671,.039,.159,'#efeee8')
  for(let j=-4;j<=4;j++)box(x+j*.062,.129,z+k*.199,.029,.016,.111,'#d8d9d6')
 }
 ell(x,.108,z,.287,.022,.118,'#a9b6b4')
 ell(x+s*.039,.116,z,.218,.019,.083,'#818e8e')
 ell(x+s*.182,.12,z,.057,.022,.063,'#515b5c')
 box(x-s*.321,.16,z,.072,.143,.263,top)
 cyl(s*1.977,.569,z,.029,.944,pipe,'metal')
 beam([s*1.977,.143,z],[s*1.812,.143,z],.044,pipe,'metal')
 box(s*1.961,1.093,z,.148,.573,.484,top)
 box(s*1.963,1.38,z,.183,.053,.519,slip)
 // 贴后角的脚踩阀，经短管接入冲水立管。
 beam([s*1.956,.156,z],[s*1.858,.156,z-.356],.026,metal,'metal')
 box(s*1.842,.149,z-.351,.219,.121,.137,metal,'metal')
 box(s*1.744,.209,z-.351,.197,.022,.105,'#454e4e','metal')
 for(let j=-2;j<=2;j++)box(s*1.744+j*.033,.224,z-.351,.014,.01,.091,slip,'metal')
}

function stall(b,f,r,s,z,i,obstacle){
 const {stallDepth:span}=washLayout(r.w),y=b.y(f),x=r.x+s*(span-hinge),v=b.front+z
 const study=r.x>b.x&&f===1&&i===stallRow.count-1
 if(study){
  at(s*.505,z,s>0?0:PI,()=>desk(0,0,false,null,1,-1),.02)
  obstacle(s*.505,z,.485,.652)
 }else at(s*span,0,0,()=>squat(-s,z))
 const plate=i%2?'#e2e4e2':'#f2f2ee'
 box(s*(span-hinge),1.891,z,.063,.075,stallRow.step,metal,'metal')
 for(let k of [-1,1]){
  box(s*(span-hinge),1,z+.489*k,.045,1.708,.158,plate)
  obstacle(s*(span-hinge),z+.489*k,.062,.159)
 }
 const door={x,y,z:v+.406,s:-s,study}
 if(W.collect){
  // 导出的静态模型保留开门姿态。
  for(const [u,t,d,w,h,l,c] of doorParts(-s))box(s*(span-hinge+(study?d:-d)),t,z+.406+(study?s:-s)*u,w,h,l,c,'flat',s*PI/2)
 }else if(W.render)(W.cubicles??=[]).push(door)
}
export function doorParts(s){
 return [
  [0,1,.401,.043,1.641,.799,'#dee1df'],
  [-.021*s,1,.402,.011,1.561,.741,'#eef0ed'],
  [0,1,.798,.058,1.65,.032,'#939e9e'],
  [0,1.083,.702,.111,.067,.056,'#575f61'],
  [-.036*s,1.635,.391,.017,.073,.178,'#859594']
 ]
}

export function washroom(b,r,f){
 const y=b.y(f),F=b.front,d=F-b.N,H=b.y(f+1)-y
 const {stallDepth:span,outer,door,opening}=washLayout(r.w)
 const blocks=[],obstacle=(x,v,w,l)=>blocks.push([r.x+x,F+v,w,l])
 at(r.x,F,0,()=>{
  W.part=b.name+' · '+(f+1)+'楼'+(r.x<b.x?'西':'东')+'端卫生间'
  box(0,.009,-d/2,r.w,.021,d,slip,'floor')
  box(0,H/2,-d/2,.156,H,d,tile,'cream')
  obstacle(0,-d/2,.156,d)
  // 外廊通到洗手台的开口铺砖收边，只有隔间装门。
  for(const s of [-1,1]){
   const u=s*r.w/4,sex=washStyleAt(b,r,f,s)
   const U=s*door,edge=door+opening/2
   for(const [lo,hi] of [[0,door-opening/2],[edge,r.w/2]]){
    const center=s*(lo+hi)/2
    box(center,H/2,0,hi-lo,H,.184,tile,'cream')
    box(center,.58,.101,hi-lo,1.16,.055,'#d2cabc','cream')
    obstacle(center,0,hi-lo,.23)
   }
   box(U,(H+2.405)/2,0,opening,H-2.405,.184,tile,'cream')
   for(const k of [-1,1])box(U+k*(opening/2+.011),.58,0,.026,1.16,.22,'#d2cabc','cream')
   sign(washNames[sex],U,2.849,.119,.782,.347,'#fffef5',sex?'#934954':'#2c5b78',0,'sans')
   const plaque=sex?'#934954':'#2c5b78'
   box(s*(door-1.148),1.751,.104,.261,.369,.105,plaque)
   sign(sex?'女':'男',s*(door-1.148),1.746,.169,.196,.234,top,'',0,'sans')
   box(s*.089,1.233,-5.81,.038,2.319,5.87,'#f7f7f0','cream')
   box(s*(outer-.085),1.577,-d/2,.048,3.116,d-.19,'#e7ece9','cream')
   box(s*.098,.106,-5.82,.061,.19,5.87,joint)
   obstacle(s*.159,-5.856,.132,5.778)
   obstacle(s*(outer-.075),-d/2,.076,d-.19)
   basins(s)
   obstacle(s*.373,-1.468,.589,2.808)
   for(let j=0;j<=stallRow.count;j++){
    const v=-stallRow.start-j*stallRow.step
    box(s*(span-1.469),1.02,v,1.046,1.729,.045,'#eceeeb')
    box(s*(span-1.012),.101,v,.084,.202,.092,metal,'metal')
    box(s*(span-1.547),1.877,v,.922,.044,.055,joint)
    obstacle(s*(span-1.481),v,1.098,.069)
   }
   for(let [i,v]of stallCenters.entries())stall(b,f,r,s,-v,i,obstacle)
   for(const v of [-1.646,-4.38,-7.231]){
    box(u,H-.249,v,.265,.125,1.23,'#a1a9a1','metal')
    box(u,H-.321,v,.184,.048,1.179,'#fff9df','light')
   }
   // 后墙是高位磨砂气窗，镜面和外廊不直接照见蹲位。
   for(const [h,z,dh] of [[1.132,-d,2.264],[H-.305,-d,.61]])box(u,h,z,r.w/2,dh,.197,tile,'cream')
   box(u,2.694,-d,r.w/2,.889,.123,'#a7b5b5','metal')
   for(let k=-3;k<=3;k++)box(u+k*r.w/12,2.695,-d,.051,.918,.182,'#657474','metal')
   box(u,2.709,-d,r.w/2,.051,.18,'#758788','metal')
   cyl(s*(outer-.155),1.226,-.353,.043,2.447,pipe,'metal')
  }
  obstacle(0,-d,r.w,.218)
 },y)
 for(const ob of blocks)barrier(b,f,...ob)
}

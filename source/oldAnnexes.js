import {W,at,box,wall,pad,mark,seg,shadow,beam,strip,block} from './world.js'
import {PI,rng,oldCourt,oldWalls} from './data.js'
import {riverCourt} from './riversideCourt.js'
import {car} from './landscape.js'
import {pitched,glass} from './architecture.js'

// 只还原校内可辨的低矮屋面。卫星图能约束占地和屋脊方向，不能确定层数与室内分隔。
function wing(x,z,a,w,d,h,roof,front=1,highWindows=false){
 at(x,z,a,()=>{
  const cream='#e1ddce',base='#a9a89e'
  wall(0,0,w,d,h,cream,'cream')
  box(0,.41,0,w+.09,.79,d+.09,base,'stone')
  mark(0,0,w,d,roof,4,.22)
  shadow(0,0,w+4,d+4,.62,.131)
  if(roof==='#8d625a')pitched(w,d,h,.99,roof,.43)
  else{
   box(0,h,0,w+.68,.23,d+.65,cream,'cream')
   box(0,h+.142,0,w+.37,.078,d+.34,roof,'slate')
   for(const s of [-1,1])box(0,h+.23,s*d/2,w+.46,.227,.16,cream)
  }
  for(const s of [-1,1])at(0,0,s===1?0:PI,()=>{
   const n=Math.max(2,Math.round(w/3.3))
   for(let j=0;j<n;j++){
    const u=w*((j+.5)/n-.5)
    if(j===Math.floor(n/2)&&s===front){
     box(u,1.298,d/2+.061,1.635,2.563,.11,'#566761','metal')
     box(u,1.304,d/2+.132,.05,2.592,.05,base)
     box(u,2.78,d/2+.438,2.37,.168,1.057,cream)
     pad(u,d/2+.364,2.01,.709,.154,base,'stone')
    }else{
     const y=highWindows?2.52:1.94,H=highWindows?.589:1.52
     glass(u,y,d/2+.025,1.71,H)
     box(u,y,d/2+.18,.054,H,.066,base)
     box(u,y+H*.19,d/2+.18,1.72,.059,.066,base)
    }
   }
   box(w*.468,h/2,d/2+.089,.13,h,.128,'#a6aba4','metal')
  })
 })
}
function boundary(points){
 for(let i=1;i<points.length;i++)seg(points[i-1],points[i],l=>{
  wall(0,0,l,.25,1.792,'#e5dfd0','cream')
  box(0,.29,0,l,.546,.31,'#a59f94','stone')
  box(0,1.84,0,l+.04,.131,.39,'#777b78','slate')
  mark(0,0,l,.38,'#a49788',3.6)
  const bays=Math.ceil(l/4.7)
  for(let j=0;j<=bays;j++){
   const x=l*(j/bays-.5)
   box(x,1.012,0,.433,2.01,.429,'#dad3c4','cream')
   box(x,2.074,0,.54,.148,.562,'#747773','slate')
  }
 })
}
function carRow(x,z,spaces,occupied,angle=0){
 at(x,z,angle,()=>{
  const w=2.51*spaces
  for(let i=0;i<=spaces;i++)pad(i*2.51,0,.085,5.16,.118,'#eeece0','line')
  for(const s of [-1,1])pad(w/2,2.54*s,w,.084,.118,'#eeece0','line')
  for(const i of occupied)car((i+.5)*2.51,0,i%2?0:PI)
 })
}
export function annexes(){
 const saved=W.rand
 W.rand=rng(3566)
 W.part='东门南侧 · 附房与院墙'
 pad(167,25.2,44,37,.088,'#cebfaa','paving')
 wing(171.6,17.57,-.15,19.8,9.21,3.95,'#8d625a')
 wing(157.6,15.39,-.15,7.95,9.21,3.45,'#dedccc')
 wing(163.05,39.96,.016,24.62,8.69,3.79,'#747479',-1)
 wing(184.44,39.58,.016,9.96,8.47,3.44,'#999e9c',-1)
 boundary([[154,14.9],[145.91,12.2],[145.91,22.1]])
 boundary([[146,29.8],[177.7,29.8],[177.7,35.69]])
 boundary([[181.6,19.4],[188.16,20.65],[188.16,29.8],[183,29.8]])

 riverCourt()
 W.part='东门 · 临河院墙'
 // 河岸旧墙沿车棚延伸至东门前，余下一段南北院墙接门房。
 boundary(oldWalls.bank.slice(-2))
 // 食堂东门到南侧横路是连续开敞的院子。
 pad(56.66,-74.6,17.63,16.2,.072,'#dbd0b8','paving')
 W.part='南门西侧 · 附房与院墙'
 wing(-70.32,74.55,0,21.36,9.53,3.8,'#8d625a',-1)
 wing(-71.96,84.1,0,16.88,4.5,3.09,'#73797e',-1)
 boundary([[-85.36,63.25],[-84.86,84.95],[-80.4,84.95]])
 boundary([[-81,66.53],[-63.8,66.53]])
 boundary([[-58.4,66.53],[-55.73,66.53],[-55.73,85.9]])

 W.part='综合楼南面 · 停车场'
 pad(5.32,60.83,82,19.86,.081,'#7e7e80','asphalt',2)
 mark(5.32,60.83,82,19.86,'#c5c5c2',1.35,2)
 carRow(-32.4,58.06,19,[])
 carRow(-32.4,63.16,19,[])
 carRow(17.6,58.06,9,[5])
 carRow(17.6,63.16,3,[])
 W.part='东门北侧 · 河堤停车位'
 at(159.66,-47.26,-.174,()=>{
  pad(0,-2.34,57,12.73,.088,'#bfb9ab','stone',1.1)
  mark(0,-2.34,57,12.73,'#d6d1c2',1.3,1)
  carRow(-26.25,0,21,[0,3,6,9,11,14,16,19])
 })
 // 两排车棚南端保留后门步道。西南车场接到第二实验楼外的支路。
 pad(-107.9,63.5,43.51,20.58,.086,'#b1aca2','block')
 strip([[-89,61],[-89,68],[-87.53,71]],3.34,.091,'#b1aca2','block')
 W.part='田径场西侧 · 舞台'
 // 卫星图拍摄时尚未完工。按校友指认仅保留面向跑道的舞台，檐口、顶棚与台高按用途估计。
 at(-118.24,-191.24,PI/2+.452,()=>{
  const w=18.5,d=7.64,h=1.39,c='#e9e6da'
  mark(0,0,19.3,11.44,'#949c9b',4,.22)
  box(0,h/2,-1.69,w,h,d,'#a59b8f','stone')
  pad(0,-1.69,w,d,h+.008,'#cdbca6','stone')
  // 平台封边，跑道侧留整片平地。
  block(0,-1.69,w,d,h)
  box(0,h-.07,2.13,w,.14,.09,'#e4dbca','stone')
  for(const s of [-1,1])wall(s*w/2,-1.69,.17,d,2.21,'#dddcd7')
  wall(0,-5.42,w,.24,3.23,c)
  for(let i=-2;i<=2;i++){
   const x=i*4.48
   for(const z of [-5.14,1.52]){
    if(z===1.52&&Math.abs(i)<2)continue
    wall(x,z,.28,.3,5.71,c)
    beam([x,4.72,z],[x,5.674,z+1.208],.074,'#767d7c','metal')
   }
   box(x,5.704,-.09,.18,.231,11.23,c,'metal')
  }
  for(let z of [-5.26,-2.24,1.56,4.93])box(0,5.807,z,w+.7,.252,.193,c,'metal')
  box(0,6.025,-.13,w+1.04,.18,11.58,'#b4c1c5','metal')
  box(0,5.91,5.638,w+1.1,.41,.126,'#647e91','metal')
  for(let i=-23;i<=23;i++)box(i*.416,6.122,-.13,.043,.039,11.5,c,'metal')
  shadow(0,0,22,14,.724,.128)
 },-oldCourt.drop)
 W.rand=saved
}

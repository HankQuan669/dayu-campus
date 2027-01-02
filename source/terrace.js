import {W,at,box,ell,beam,face,block,mark,pad,seg,stair,lineMark} from './world.js'
import {ground,rng,campusLevel} from './data.js'
import {steps} from './architecture.js'
import {tree,lamp} from './landscape.js'

// 道源书院前的中段是白色斜墙，须从两翼绕行。各段标高由 data.js 的同一断面给出。
export function terrace(){
 const X=-53,g=t=>ground(X,-t,'new'),rand=rng(24819)
 const edge='#e3ddcf',warm='#be8965'
 at(X,0,0,()=>{
  W.part='道源书院 · 台地'
  function flight(x,start,end,width,count,color){
   const low=g(start)+.071,high=g(end)+.071
   steps(x,-(start+end)/2,width,end-start,high-low,Math.max(count,Math.ceil((high-low)/.17)),low,color)
   for(const side of [-1,1]){
    const u=x+width*.5*side
    beam([u,low+.054,-start],[u,high+.054,-end],.117,edge,'stone',6)
   }
  }
  function landing(a,b,width){
   const h=g(a)+.079
   pad(0,-(a+b)/2,width,b-a+.024,h,'#d4cec5','stone')
   mark(0,-(a+b)/2,width,b-a,'#ded1bf',2)
  }
  flight(0,158,174,9.04,23,warm)
  landing(174,177,60)
  landing(192,195.5,34.2)
  const front=-176.992,back=-192.017,low=g(177)+.094,high=g(192)+.194
  face([[-7.13,low,front],[7.13,low,front],[6.23,high,back],[-6.23,high,back]],'#f2f0ee','stone')
  for(let i=0;i<5;i++){
   let d=i/5
   block(0,front-(i+.5)*3,14.3-1.8*d,3.024,high+.236)
  }
  mark(0,-184.5,13.4,15,'#e5e4dc',2)
  for(let [y,z,r] of [[low,front,7.13],[high,back,6.23]]){
   box(0,y+.057,z,2*r+.245,.172,.192,edge,'stone')
  }
  for(let i of [-1,1]){
   beam([7.13*i,low+.064,front],[6.23*i,high+.064,back],.135,edge,'stone',5)
   flight(11.15*i,177,192,7.1,23,'#c9bbae')
   tree(22.3*i,-158,5.28,'regular',g(158)-.025)
   // 两侧宽阶席，深色嵌条间隔错开，东端不跨入环山路。
   const width=14,x=23*i
   const run=i===1?13:15,count=Math.ceil((g(192)-g(177))/.17)
   steps(x,-177-run/2,width,run,g(192)-g(177),count,g(177)+.071,'#d6d0c4')
   beam([30*i,g(177)+.12,-177],[30*i,g(192)+.12,-177-run],.18,'#93674c','block',6)
   for(let k=2;k<count;k+=4){
    const t=(k+1)/count
    for(let u of [-4.4,0,4.4]){
     box(x+u+i*(k%8===2?.48:-.48),g(177+15*t)+.085,-177-run*(k+.53)/count,3.06,.042,.21,'#84766d','stone')
    }
   }
   for(let d of [159,165.2,171.8,193.51,197.6,201.3]){
    if(i===1&&d===193.51)continue // 环山路接入东平台
    let x=(d<174?6.976:d>195?8.59:18)*i
    const y=g(d)
    for(let j=0;j<6;j++){
      ell(x+rand()*1.04-.52,y+.46+rand()*.34,-d+rand()*.82-.41,.65,.59,.72,['#749d3c','#739044','#637d34'][j%3],'hedge','bush')
    }
    block(x,-d,1.48,1.38,y+1.11)
   }
   for(let n=0;n<9;n++){
    const x=(11.9+n*1.195)*i
    ell(x,g(203)+.269,-202.434+rand()*.29,.82,.522,.82,n%2?'#5f792e':'#77933b','hedge','bush')
   }
   lamp(22.96*i,-151.674,6.2,2,g(151.674))
  }
  flight(0,195.5,203,11.83,17,'#c6b5a7')
 })
}


import {academyStairs,stairHalf as half} from './newPlan.js'
export function academySteps(){
 const stone='#d9d2bf',brick='#996855',cap='#f0e9d9',metal='#53483f'
 function rail(a,b,low,high=low){
  seg(a,b,l=>{
   // 侧墙下埋到草坡，石压顶与扶手沿踏步坡度连续上升。
   const p=-l/2,q=l/2
   // 坡面高过踏步时，挡墙沿栏外的实际地面封边。
   const count=Math.ceil(l/.35)
   const rim=t=>[p+l*t,Math.max(low+(high-low)*t+.23,campusLevel(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)),0]
   for(let i=0;i<count;i++){
    const u=rim(i/count),v=rim((i+1)/count)
    face([[u[0],low-6,0],[v[0],low-6,0],v,u],brick,'block')
   }
   for(const [h,r,c] of [[.24,.105,cap],[.57,.024,metal],[1.01,.047,metal]]){
    beam([p,low+h,0],[q,high+h,0],r,c,'metal',8)
   }
   const n=Math.ceil(l/1.26)
   for(let k=0;k<=n;k++)box(p+l*k/n,low+(high-low)*k/n+.62,0,.057,.81,.057,metal,'metal')
   block(0,0,l,.18,high+1.06,low-6)
  })
 }
 for(const {name,path,runs,apron=0} of academyStairs){
  W.part='道源书院 · '+name
  for(const r of runs.slice(1))stair(r.x,r.z,3,3,r.top,r.top)
  lineMark(path,half*2,'#ddd1bd',3)
  for(const [i,r] of runs.entries()){
   const {dx,dz,top,base,start,end,length,point}=r
   const angle=Math.atan2(dx,dz)
   // 局部 +Z 指向下坡，踏步与碰撞使用同一段净长度。
   at(...point((start+end)/2),angle,()=>{
    steps(0,0,half*2-.08,end-start,top-base,Math.ceil((top-base)/.16),base,stone)
   })
   for(const sign of [-1,1])rail(point(start,sign*half),point(end,sign*half),top,base)
   // 两段扶手在角平分线上相接，平台中间不设横栏。
   for(const upper of [true,false]){
    const j=i+(upper?0:1),turn=j>0&&j<path.length-1
    const a=upper?start:end,b=turn?(upper?0:length):(upper?r.entry:r.exit)
    const h=upper?top:base
    const edge=upper?r.upper:r.lower
    const xyz=([x,z])=>[x,h,z]
    face([point(a,-half),point(a,half),edge(1),edge(-1)].map(xyz),stone,'stone')

    // 铺石接到步道，栏杆止于步道内缘。
    at(...point((a+b)/2),angle,()=>stair(0,0,half*2,Math.abs(a-b)+.01,h,h))
    const railEnd=!turn&&!upper?end+(apron?.1:0):b
    for(const s of [-1,1])rail(point(a,s*half),turn?edge(s):point(railEnd,s*half),h,h)
   }
  }
 }
}

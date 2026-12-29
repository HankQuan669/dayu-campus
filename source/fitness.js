import {W,at,block,box,cyl,beam,ell,face,lineMark,loc,mark,pad,polyMark,sign,strip} from './world.js'
import {PI,rng,ground,mix} from './data.js'
import {bench,car,smallTree,street} from './landscape.js'
import {yardCorners,yardFrame,yardLevel,yardRoads,roadAxes,lot} from './fitnessPlan.js'

const white='#f9f6e9',yellow='#f6cc59',tar='#697074',silver='#d7e2e7',steel='stainless'
const {u0,u1,u2,u3,v0,v1,v2,v3,depth}=lot,mid=(u1+u2)/2
const center=(v0+v3)/2

function railing(){
 const u=4.36,l=v3-v0
 box(u,.156,center,.44,.316,l,'#b9bdb8','stone')
 block(u,center,.44,l,1.32)
 for(const [y,r] of [[.393,.023],[1.055,.027],[1.29,.049]]){
  beam([u,y,v0],[u,y,v3],r,silver,steel,12)
 }
 // 粗立柱固定在矮坎上，上扶手和竖杆之间留一道透空。
 const panels=Math.ceil(l/2.5)
 for(let i=0;i<=panels;i++){
  const v=v0+i*l/panels
  cyl(u,.789,v,.043,1.015,silver,steel,.043,10)
  cyl(u,.343,v,.078,.06,'#adb7bf',steel,.078,10)
  if(i<panels)for(let k=1;k<16;k++)cyl(u,.721,v+k*l/(16*panels),.015,.662,silver,steel,.015,6)
 }
}

function petalLamp(u,v,h=5.85){
 at(u,v,0,()=>{
  const dark='#414e56'
  cyl(0,h*.5,0,.092,h,'#909fa6','metal',.063,10)
  cyl(0,.365,0,.153,.647,dark,'metal',.111,10)
  cyl(0,h-.1,0,.099,.267,dark,'metal',.173,10)
  for(let k=0;k<3;k++)at(0,0,k*2*PI/3-PI/2,()=>{
   beam([0,h-.14,0],[0,h+.17,.31],.084,dark,'metal',8,.104)
   beam([0,h+.17,.31],[0,h+.318,.73],.094,dark,'metal',8,.051)
   ell(0,h+.19,.534,.139,.072,.241,'#fff8e4','light')
  })
  W.flares.push([loc(0,h+.22,0),8.8])
  block(0,0,.238,.238,h)
 })
}

function lowerParking(){
 W.part='生活区坡下停车场'
 // 草坡接入地形切口，两个出入口的车道与实际行走面同坡度。
 const rim=W.collect?-.043:-.049,base=rim-depth,bottom=.074-depth
 const bank=pts=>face(pts,'#90af64','grass')
 for(const [a,b] of [[u0,u1],[u3,u2]])bank([[a,rim,v0],[a,rim,v3],[b,base,v2],[b,base,v1]])
 for(const [start,end,dir] of [[v0,v1,-1],[v3,v2,1]]){
  bank([[u0,rim,start],[u1,base,end],[u2,base,end],[u3,rim,start]])
  const grade=(u,w,dh,color,mat)=>face([
   [u-w/2,.074+dh,start],[u-w/2,bottom+dh,end],
   [u+w/2,bottom+dh,end],[u+w/2,.074+dh,start]
  ],color,mat)
  grade(mid,7,0,tar,'asphalt')
  for(const side of [-1,1]){
   const x=mid+3.55*side
   beam([x,.055,start],[x,bottom-.019,end],.097,'#d0cfc2','stone',6)
   grade(mid+side*3.23,.108,.012,white,'line')
  }
  const corner=start+dir*3.71
  street([[0,corner],[mid,corner],[mid,start]],7.42,.074)
  lineMark([[mid,start],[mid,end]],7,'#f9f7ed',2)
  at(mid-4.18,corner+dir*4.18,dir<0?-.53:-PI+.53,()=>{
   cyl(0,1.125,0,.056,2.25,silver,'metal')
   box(0,2.039,0,.804,.88,.078,white)
   sign('P',0,2.04,.044,.745,.814,'#ffffff','#2164a8',0,'sans')
   block(0,0,.12,.12,2.43)
  })
 }
 at(mid,(v1+v2)/2,0,()=>{
  const w=u2-u1,l=v2-v1,n=18,step=(l-2)/n
  pad(0,0,w,l,.074,'#80868a','asphalt')
  mark(0,0,w,l,'#bfcbd0',2)
  for(const side of [-1,1]){
   const x=(w/2-2.59)*side
   box(side*(w/2-.061),.111,0,.144,.17,l,'#d3d3c9','stone')
   for(let k=0;k<=n;k++){
    let z=(k-n/2)*step
    box(x,.087,z,4.92,.009,.091,white,'line')
    if(k===n)break
    box(x-side*2.411,.086,z+step*.5,.097,.009,step,white,'line')
    if(W.rand()<.43)car(x,z+step*.5,-side*PI/2)
   }
  }
  for(const z of [-21,-7,7,21])petalLamp(w/2-.166,z,4.53)
 },-depth)
}

function upperRoad(){
 const y=.09
 W.part='生活区上层车道'
 const first=v0-4,last=yardCorners[2][1]
 street([[0,first],[0,last]],8,y)
 for(const v of [first,last])cyl(0,y-.084,v,4,.16,'#797c7a','asphalt',4,24)
 for(const [u,a,b] of [[3.72,v0,v3],[-3.72,first,-25.75],[-3.72,-17.35,-3.66],[-3.72,3.32,46.7]]){
  box(u,y+.011,(a+b)/2,.115,.008,b-a,white,'line')
 }
 for(let v=first+2;v<=last-4;v+=4.4){
  if([-23.2,0,21.4,48].some(k=>Math.abs(v-k)<3))continue
  box(0,y+.011,v,.138,.008,1.99,yellow,'line')
 }
 // 双向箭头、黄框路字与教学区东侧道路一致。
 for(const i of [-1,1]){
  const v=21.4
  box(1.356*i,y+.01,v,.108,.006,3.06,yellow,'line')
  box(0,y+.01,v+1.48*i,2.78,.006,.094,yellow,'line')
  for(const z of [v,-39])at(i*2.34,z,i>0?0:PI,()=>{
   box(0,y+.009,.32,.245,.008,2.1,white,'line')
   face([[-.53,y+.016,-.62],[.53,y+.016,-.62],[0,y+.016,-1.64]],white,'line')
  })
 }
 for(const [t,d] of [['消防',.66],['通道',-.66]])sign(t,0,y+.025,21.4+d,2.28,1.2,yellow,'',PI,'sans',false,true)
 railing()
 for(const v of [-52,-39,-26,-13,0,13,26,39]){
  petalLamp(4.066,v)
  if(v!==-26&&v!==0)petalLamp(-4.62,v)
 }
}

function exerciseGround(){
 W.part='生活区健身操场'
 const [a,b,c,d]=yardCorners
 const ring=[c,d,a,b]
 strip(ring,7.34,.045,'#dbdacc','stone')
 strip(ring,6.84,.081,'#777e7b','asphalt')
 lineMark(ring,6.84,'#fcfaee',2)
 // 操场边界按圈注向内退让，留出路缘和步行带。
 const outline=yardCorners
 function inset(d){
  // 相邻边的单位内法向量相加后沿角平分线收进相同距离。
  const normals=outline.map(([x,z],i)=>{
   const [a,b]=outline[(i+1)%outline.length],l=Math.hypot(x-a,z-b)
   return [(z-b)/l,(a-x)/l]
  })
  return outline.flatMap(([x,z],i)=>{
   const [a,b]=normals[(i+3)%4],[c,e]=normals[i],r=Math.max(.39,2.42-d)
   const k=(5.58+d+r)/(1+a*c+b*e),cx=x+k*(a+c),cz=z+k*(b+e)
   const start=Math.atan2(-b,-a),sweep=Math.acos(a*c+b*e)
   return Array.from({length:8},(_,j)=>[cx+r*Math.cos(start+sweep*j/7),cz+r*Math.sin(start+sweep*j/7)])
  })
 }
 // 相邻色带共享边界，远眺时不会有叠面闪烁。
 const rim=d=>inset(d).map(([u,v])=>[u,.072,v])
 let outer=rim(0)
 for(const [d,col,mat='sport'] of [[.38,'#ddd5c5','paving'],[.65,'#b4634e'],[.74,white,'line'],[2.18,'#b4634e'],[2.27,white,'line'],[2.52,'#b4634e'],[2.89,'#569977'],[2.99,white,'line']]){
  const inner=rim(d)
  for(let i=0;i<outer.length;i++){
   const j=(i+1)%outer.length
   face([outer[i],outer[j],inner[j],inner[i]],col,mat)
  }
  outer=inner
 }
 face(outer,'#569977','sport')
 polyMark(inset(0),'#d68a72',2)
 polyMark(inset(2.52),'#7fba99',2)
 for(const v of [-55,-45,-32,-9,7,19,32,43])smallTree(-4.98,v,4.17)
 for(const u of [-34,-24,-14])bench(u,u*a[1]/a[0]-4.98,-Math.atan(a[1]/a[0]))
}

// 随坡折弯时共用路面截线，路缘在交叉口让开。
function approach(pts,width,start,end){
 lineMark(pts,width,'#fcfaee',2)
 const axes=roadAxes(pts)
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],l=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(l/1.38)
  const point=(k,offset)=>{
   const t=k/n,x=mix(a[0],b[0],t)+offset*mix(axes[i-1][0],axes[i][0],t)
   const z=mix(a[1],b[1],t)+offset*mix(axes[i-1][1],axes[i][1],t)
   const y=i===1&&l*t<6?mix(start,.166,l*t/6):i===pts.length-1&&l*(1-t)<6?mix(end,.166,l*(1-t)/6):.166
   return [x,ground(x,z,'new')+y,z]
  }
  for(let k=0;k<n;k++)for(let side of [-1,1]){
   const band=(u,v,col,mat)=>face([point(k,u),point(k,v),point(k+1,v),point(k+1,u)],col,mat)
   const r=width*.5*side
   band(0,r,'#777e7b','asphalt')
   if((i>1||start>.2||k*l/n>3.5)&&(i<pts.length-1||(n-k)*l/n>4.45))
    band(r,r+.21*side,'#deddd0','stone')
  }
 }
}

export function fitness(){
 const {x,z,a}=yardFrame,random=W.rand
 W.rand=rng(8402)
 approach(yardRoads.west,7.56,.243,.08)
 approach(yardRoads.teaching,6.82,.082,.08)
 approach(yardRoads.east,6.1,.08,.084)
 at(0,0,0,()=>{
  W.part='宿舍区路口'
  street(yardRoads.dorm.slice(0,2),8,.084)
  street(yardRoads.cross,7,.078)
  at(x,z,a,()=>{
   lowerParking()
   exerciseGround()
   upperRoad()
  })
 },yardLevel)
 W.rand=random
}

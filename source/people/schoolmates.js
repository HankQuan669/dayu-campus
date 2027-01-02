import * as T from 'three'
import {figure} from './figure.js'
import {appearance,colors} from './profile.js'
import {sculpt,contact} from './sculpt.js'
import {features} from './features.js'
import {hairCut,lock} from './hair.js'
import {collarColors} from './polo.js'

const pi=Math.PI,V=T.Vector3
function drawingBoard(){
 const {root,mesh,curve,ball,finish}=sculpt()
 root.name='画板'
 const box=(c,x,y,z,w,h,d)=>mesh(root,new T.BoxGeometry(w,h,d),c,x,y,z)
 // 原木板、两层纸、金属压夹和压夹背后的铅笔。
 box('#bf8753',0,0,0,.31,.428,.015)
 for(const x of [-.155,.155])box('#966039',x,0,0,.002,.427,.016)
 box('#f4ead8',.003,-.001,.0085,.284,.396,.003)
 box('#fffaf0',0,.001,.011,.284,.396,.002)
 box('#444c52',0,.203,.014,.097,.032,.006)
 box('#8f9795',0,.201,.018,.087,.023,.004)
 box('#505456',0,.197,.022,.066,.012,.003)
 curve(root,'#576167',.0031,[[-.015,.204,.014],[-.017,.229,.014],[0,.234,.014],[.017,.229,.014],[.015,.204,.014]],14)
 for(const s of [-1,1])ball(root,'#dbdbcd',s*.037,.202,.022,.003,.003,.002,0,0,0,8)
 curve(root,'#c18b3f',.0045,[[-.144,.11,.014],[-.144,.186,.015]],4)
 curve(root,'#523429',.0022,[[-.144,.11,.014],[-.144,.103,.014]],3)
 // 几笔校园楼顶的铅笔线。
 for(const [x,y,w,h]of [[-.125,-.174,.123,.056],[.004,-.174,.08,.045],[.088,-.174,.04,.064]]){
  box('#a9a89c',x+w/2,y+h,.0126,w,.00135,.001)
  box('#b8b8a8',x+w/2,y+h-.004,.0126,w,.001,.001)
  for(let u=x+.005;u<x+w;u+=.018)box('#b6b6aa',u,y+h-.023,.0126,.001,.035,.001)
 }
 finish()
 root.position.set(0,.237,.166)
 root.rotation.set(-.104,0,-.063)
 return root
}
export function skyWatcher(){
 const girl=figure({style:1,kit:1,build:33,skin:1,hair:3,shape:0,eyes:0,eyeSize:47,brow:2,mouth:2})
 const {root,head}=girl
 girl.chest.add(drawingBoard())
 contact(root,0,.011,.018,.71,.49,.49)
 return {root,tagY:1.96,frame(t,age,angle,still){
  // 身体始终朝着实验楼，视线慢慢跟着云往上移。
  const v=still?0:t,look=still?0:Math.sin(v*.49)
  girl.pose(v*.69,6,still);girl.cradle()
  head.rotation.set(-.334-.036*look,.046*Math.sin(v*.35),-.057-.012*look,'YXZ')
 }}
}

function spectacles(a){
 const {root,joint,curve,ball}=a
 const rims=joint(root,-.21,.7916,.193)
 rims.name='折好的玫瑰金圆眼镜'
 rims.rotation.y=-.123
 const front=joint(rims,0,.0021,0)
 front.rotation.x=-.822
 const alloy='#a15d45',gold='#e0a674',shine='#ffe2c6'
 for(const s of [-1,1]){
  const x=.037*s
  const pts=Array.from({length:37},(_,i)=>[x+.0285*Math.sin(pi*i/18),.026*(1+Math.cos(pi*i/18)),0])
  curve(front,alloy,.00196,pts,40)
  curve(front,gold,.00149,pts.slice(0,12).map(([x,y])=>[x,y,.00118]),14)
  curve(front,shine,.00084,[[x-.017,.04,.0007],[x-.012,.044,.0007],[x-.007,.045,.0007]],6)
  ball(front,gold,s*.065,.032,0,.0043,.0041,.0031,0,0,0,9)
  ball(front,'#debd94',s*.011,.023,-.006,.003,.005,.003,0,0,-s*.24,9)
  const h=.012+s*.003
  curve(rims,alloy,.00194,[[s*.066,.024,-.023],[s*.066,.02,-.044],[s*.047,h+.003,-.048],
   [-s*.022,h,-.047],[-s*.046,.005,-.042],[-s*.057,.0026,-.037]],20)
  curve(rims,'#724133',.0024,[[-s*.022,h,-.047],[-s*.046,.005,-.042],[-s*.057,.0026,-.037]],10)
 }
 curve(front,gold,.002,[[-.011,.031,0],[0,.036,.003],[.011,.031,0]],9)
 return ()=>{
  const glass=new T.MeshBasicMaterial({color:'#c0ebfc',transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide})
  for(const s of [-1,1]){
   const lens=new T.Mesh(new T.CircleGeometry(.0282,28),glass)
   lens.scale.y=.918;lens.position.set(.037*s,.026,0);front.add(lens)
  }
  contact(rims,0,.00015,-.023,.196,.099,.58)
 }
}

function fruitStack(a,parent){
 const {ball,curve,mesh,joint}=a
 // 三颗相切的脐橙托着第四颗。果实与衣背使用相同的呼吸变换。
 const stack=joint(parent,0,1.023,-.243)
 stack.name='四枚脐橙'
 const r=.044,spread=2*r/Math.sqrt(3)
 for(let i=0;i<4;i++){
  const theta=i*2*pi/3,base=i<3
  const fruit=joint(stack,base?spread*Math.sin(theta):0,base?(i?.0395:.0403):.1106,base?-spread*Math.cos(theta):0)
  fruit.name='脐橙 '+(i+1)
  fruit.rotation.set(base?.142:-.12,theta+.42,base?-.186:.233)
  const g=new T.SphereGeometry(r,26,18),p=g.attributes.position,clr=[]
  const warm=new T.Color(['#ed7617','#ff9322','#ff8213','#ffa022'][i])
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j),angle=Math.atan2(x,z)
   const rib=1+.009*Math.cos(angle*10)
   const pit=.006*Math.exp(-(x*x+z*z)/.000047)
   p.setXYZ(j,x*rib,y*.96-Math.sign(y)*pit,z*rib)
   const color=warm.clone().lerp(new T.Color('#b2460c'),.31*(1-y/r)+.29*pit/.006)
   color.multiplyScalar(1+.047*Math.sin(47*angle+8.66*p.getY(j)/r))
   clr.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.computeVertexNormals()
  mesh(fruit,g,'#f38c1b')
  for(let n=0;n<5;n++){
   const u=n*2*pi/5
   ball(fruit,'#7e8731',.004*Math.sin(u),.038,.004*Math.cos(u),.002,.0019,.006,.02,u,0,8)
  }
  curve(fruit,'#765328',.0025,[[0,.036,0],[.0005,.043,0],[.003,.046,-.002]],4)
  if(!base||i===1){
   ball(fruit,'#578539',.015,.047,0,.017,.0025,.007,.2,-.12,.26,12)
   curve(fruit,'#abbd58',.00072,[[0,.044,0],[.015,.049,.001],[.03,.051,.002]],5)
  }
 }
 return ()=>{
  contact(stack,0,-.001,-.008,.234,.198,.47)
  for(let i=0;i<3;i++){
   const t=i*2*pi/3
   contact(stack,spread*Math.sin(t),.0008,-spread*Math.cos(t),.097,.081,.67)
  }
 }
}

function uniform(a,parent){
 const {mesh,shape,joint,ball,curve}=a
 // 沿弯曲的脊背逐节放置横截面，肩胛上方留出一小块平整的衣料。
 const rows=[[.561,-.35,.16,.122,0],[.617,-.351,.157,.124,.01],[.662,-.359,.149,.121,.08],
  [.681,-.36,.156,.125,.064],[.719,-.36,.148,.114,.133],[.78,-.36,.151,.117,.274],
  [.849,-.34,.166,.132,.818],[.893,-.295,.176,.132,1.365],[.903,-.248,.185,.122,1.549],
  [.905,-.194,.19,.121,1.576],[.903,-.155,.184,.12,1.63],[.901,-.121,.145,.104,1.657],[.899,-.089,.095,.085,1.67]]
 const pts=[],index=[],rgb=[],n=44
 const navy=collarColors[2]
 for(const [i,[y,z,w,d,t]] of rows.entries())for(let j=0;j<n;j++){
  const u=j*2*pi/n,x=w*Math.sin(u),r=d*Math.cos(u)
  const fold=.003*Math.sin(14*u+i*.81)*Math.abs(Math.sin(u))
  pts.push(x,y-r*Math.sin(t)+fold,z+r*Math.cos(t))
  const c=new T.Color('#fbfaf4').multiplyScalar(.965-.065*Math.sin(u*6+i*.42))
  rgb.push(c.r,c.g,c.b)
  if(i){
   const k=(i-1)*n+j,b=(i-1)*n+(j+1)%n
   index.push(k,b,k+n,b,b+n,k+n)
  }
 }
 const g=new T.BufferGeometry()
 for(let [id,v] of [['position',pts],['color',rgb]])g.setAttribute(id,new T.Float32BufferAttribute(v,3))
 g.setIndex(index);g.computeVertexNormals()
 mesh(parent,g,'#fff')
 const neck=joint(parent,0,.904,-.118);neck.rotation.x=1.49
 shape(neck,colors.skin[0],[[-.02,.069,.067],[.075,.069,.073],[.141,.076,.076]])
 shape(neck,navy,[[-.042,.113,.127],[-.025,.115,.124],[.027,.107,.099],[.044,.077,.083]])
 for(const [y,h,c]of [[-.037,.026,'#fdf9ee'],[-.032,.014,'#b22940']]){
  shape(neck,c,[[y,.117,.128],[y+h,.117,.125]])
 }
 for(const s of [-1,1]){
  ball(parent,navy,s*.165,.908,-.155,.079,.092,.09,.22,0,0,19)
  curve(parent,'#ba2136',.0027,[[s*.095,1.012,-.134],[s*.144,.995,-.163],[s*.179,.969,-.219],[s*.19,.925,-.239]],12)
 }
}

export function siesta(){
 const a=sculpt(),{root,joint,shape,sweep,ball,curve,finish}=a
 const q=appearance({style:1,hair:7,kit:2,skin:0,shape:0,eyes:0,nose:0,build:28,brow:2,mouth:1})
 const ink='#293951',skin=colors.skin[0],white='#fffaf2',navy=collarColors[2]
 const back=joint(root),head=joint(root,-.006,1.009,.012)
 // 台面高度 79.1 cm，座面 47.2 cm。鞋尖和手肘都收在这张课桌的宽度内。
 ball(root,ink,0,.557,-.355,.169,.092,.141)
 for(const s of [-1,1]){
  const x=s*.089
  sweep(root,ink,[[x,.56,-.379],[x,.55,-.272],[x,.53,-.162],[x,.493,-.063],
   [x,.416,-.022],[x,.256,-.014],[x,.132,-.012]],[.08,.081,.072,.069,.065,.064,.058],24)
  for(const dz of [-.009,.009])curve(root,'#dce5ee',.003,[[x+s*.08,.559,-.36+dz],[x+s*.072,.53,-.162+dz],
   [x+s*.068,.49,-.066+dz],[x+s*.065,.402,-.019+dz],[x+s*.064,.245,-.014+dz],[x+s*.058,.13,-.012+dz]],20)
  const foot=joint(root,x,.011,-.017);foot.rotation.y=s*.104
  shape(foot,'#f5f6f1',[[.009,.062,.112,.036],[.041,.067,.126,.036],[.066,.065,.119,.035],
   [.105,.053,.072,.009],[.139,.05,.055,.001],[.153,.046,.048]],20)
  shape(foot,'#c5cace',[[0,.056,.111,.035],[.012,.067,.126,.036],[.026,.068,.127,.036]],20)
  curve(foot,'#4a7686',.005,[[s*.051,.072,-.034],[s*.065,.054,.046],[s*.062,.073,.086]],6)
  // 袖口贴着肘弯，两只胳膊交叉，手指向另一侧前臂自然弯曲。
  const h=s<0?.845:.85,z=s<0?.061:-.018
  sweep(root,navy,[[s*.132,.929,-.174],[s*.184,.917,-.14],[s*.208,.89,(z-.141)*.5-.043],[s*.216,h+.026,z-.067]],
   [.065,.078,.073,.066],18)
  sweep(root,white,[[s*.215,h+.032,z-.078],[s*.218,h+.019,z-.048],[s*.22,h+.014,z-.043]],[.069,.068,.052],6)
  sweep(root,skin,[[s*.216,h+.025,z-.069],[s*.222,h,z],[s*.201,h+.001,z+.027],
   [s*.126,h+.002,z+.043],[s*.026,h+.004,z+.05],[-s*.081,h+.009,z+.059]],[.048,.05,.049,.045,.038,.034],24)
  ball(root,skin,s*.219,h,z,.05,.05,.049)
  ball(root,skin,-s*.112,h,z+.063,.058,.03,.044,.08,0,.1*s)
  for(let j=0;j<4;j++){
   const l=[.051,.058,.052,.041][j]
   const dz=z+.038+j*.016
   sweep(root,skin,[[-s*.141,h,dz],[-s*(.131+l*.7),h-.003,dz+.006],[-s*(.142+l),h-.018,dz+.009]],[.011,.01,.0075],6,7)
   ball(root,skin,-s*(.142+l),h-.018,dz+.009,.008,.008,.008,0,0,0,8)
  }
  ball(root,skin,-s*.123,h+.01,z+.105,.031,.014,.014,0,0,s*.18,11)
 }
 uniform(a,back)
 const fruitShadow=fruitStack(a,back)
 const up=new V(.05,.29,.956).normalize(),fore=new V(-.958,-.265,.117).normalize()
 const right=new V().crossVectors(up,fore).normalize()
 up.crossVectors(fore,right).normalize()
 head.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,fore))
 head.scale.setScalar(.942)
 features(a,head,q,true);hairCut(a,head,q,true)
 // 自然中分。靠桌角的发尾贴住桌面，另一侧顺手臂垂下，避开背上的橙子。
 // 长发的后层绕过耳后和衣领，发梢分向两肩。
 for(let j=-5;j<=5;j++){
  const x=j*.017
  lock(a,root,j%2?'#222127':colors.hair,[[.037+x,1.129,-.025],[.054+x,1.117,-.071],[.06+x,1.074,-.116],
   [.054+x,1.037,-.139],[.045+x,1.025,-.158],[.027+x,1.021,-.177]],
   [.016,.026,.027,.023,.015,.0006],[1,0,0],.47,15)
 }
 for(let i=-3;i<=3;i++){
  const z=i*.02,c=i%2?colors.hair:'#28272c'
  lock(a,root,c,[[.035,1.151,z+.069],[.121,1.097,z+.066],[.159,1.012,z+.027],
   [.202,.996,z-.033],[.252,.947,z-.114],[.28,.854,z-.18],[.267,.782,z-.204]],
  [.026,.034,.035,.032,.027,.023,.001],[0,0,1],.5,21)
 }
 for(let j=0;j<4;j++){
  const x=.019*j
  lock(a,root,colors.hair,[[.024,1.142,.021-x],[-.038,1.154,-.026-x],
   [-.107,1.114,-.069-x],[-.177,1.027,-.087-x],[-.245,.976,-.126-x],[-.276,.888,-.156-x],[-.279,.78,-.193-x]],
  [.011,.029,.029,.025,.024,.021,.001],[0,0,1],.53,17)
 }
 for(let i=-3;i<=3;i++){
  const x=.023*i
  lock(a,root,i%2?colors.hair:'#2d2a2a',[[x*.76,1.061,.139],[x,1.017,.177],[x-.024,.923,.178],
   [x+.024,.85,.174],[x+.048,.801,.171],[x+.104,.797,.16-.059*Math.sin(i)]],
   [.028,.027,.024,.022,.012,.001],[1,0,0],.56,18)
 }
 // 从头顶顺着躺倒的头型覆盖后脑，发尾贴着两袖外侧垂落。
 for(const s of [-1,1])for(let j=0;j<5;j++){
  const z=j*.017
  lock(a,root,j%2?'#252429':colors.hair,[[s*.014,1.138,-.052+z],[s*.055,1.131,-.086+z],
   [s*.104,1.068,-.101+z],[s*.171,1.018,-.11+z],[s*.228,.982,-.121+z],
   [s*.26,.922,-.147+z],[s*.274,.835,-.179+z],[s*.278,.76-.01*Math.cos(j*2),-.231+z]],
   [.02,.032,.032,.034,.032,.03,.021,.0006],[0,0,1],.52,23)
 }
 const lenses=spectacles(a)
 finish()
 lenses();fruitShadow()
 contact(root,0,.793,.018,.64,.455,.59)
 contact(root,0,.009,.036,.54,.492,.42)
 const rest=head.quaternion.clone()
 return {root,tagY:1.39,frame(t,age,angle,still){
  const breath=still?0:Math.sin(t*1.49)+.161*Math.sin(t*2.98)
  back.position.y=breath*.0034
  head.position.y=1.009+breath*.0019
  head.quaternion.copy(rest);head.rotateZ(.0042*breath)
 }}
}

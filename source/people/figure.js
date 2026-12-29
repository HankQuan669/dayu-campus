import {sampleMotion} from './motion.js'
import * as T from 'three'
const pi=Math.PI,TAU=pi*2,V=T.Vector3
import {appearance} from './profile.js'
export {choices,appearance} from './profile.js'
export function loft(profile,num=28){
 const p=[],i=[]
 for(let [y,w,d,z=0,x=0]of profile){
  for(let a=0;a<num;a++)p.push(x+w*Math.sin(TAU*a/num),y,z+d*Math.cos(TAU*a/num))
 }
 for(let n=0;n<profile.length-1;n++)for(let j=0;j<num;j++){
  let a=n*num+j,b=n*num+(j+1)%num
  i.push(a,b,b+num,a,b+num,a+num)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals()
 return g
}
// 把随同一关节移动的实色小部件合并。眼睛、头、手臂和道具仍可单独活动。
export function consolidate(pivot,mat){
 let data=[],norm=[],rgb=[],index=[],parts=pivot.children.filter(o=>o.isMesh)
 if(parts.length<2)return
 for(let part of parts){
  part.updateMatrix()
  const g=part.geometry
  g.applyMatrix4(part.matrix)
  const p=g.attributes.position,n=g.attributes.normal,c=part.material.color
  let off=data.length/3
  for(let j=0;j<p.count;j++){
   data.push(p.getX(j),p.getY(j),p.getZ(j));norm.push(n.getX(j),n.getY(j),n.getZ(j));rgb.push(c.r,c.g,c.b)
  }
  if(g.index)for(let a of g.index.array)index.push(a+off)
  else for(let j=0;j<p.count;j++)index.push(j+off)
  g.dispose();pivot.remove(part)
 }
 let geom=new T.BufferGeometry()
 for(let [k,v]of [['position',data],['normal',norm],['color',rgb]])geom.setAttribute(k,new T.Float32BufferAttribute(v,3))
 geom.setIndex(index);pivot.add(new T.Mesh(geom,mat))
}
export function figure(input={},animatedLegs=false){
 let q=appearance(input)
 const root=new T.Group(),skin=['#f4cfb0','#edb38a','#cd8e63','#9f6847'][q.skin],rosy=['#e4a688','#d68a6a','#b26d4d','#88503b'][q.skin]
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:0}),variants={},segments=[]
 const ink='#252332',hair='#28232b',shine='#362e34',dark='#181826',blue='#265983',trim='#f9fbf5'
 const old=q.kit===1,navy='#172d51',slate='#698996'
 const color=old?'#e4eaf3':'#77bfbc', collar=old?navy:'#789ba2',pants='#27384d'
 const broad=(q.build-50)/50,feminine=q.style===1,factor=1+broad*.185
 function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);segments.push(g);return g}
 function place(p,g,c,x=0,y=0,z=0,a=0,b=0,r=0){
  let o=new T.Mesh(g,variants[c]??=new T.MeshStandardMaterial({color:c,roughness:.76}))
  o.position.set(x,y,z);o.rotation.set(a,b,r);p.add(o);return o
 }
 function ball(p,c,x,y,z,w,h,d,a=0,b=0,r=0,n=16){
  return place(p,new T.SphereGeometry(1,n,Math.max(7,Math.floor(n*.67))).scale(w,h,d),c,x,y,z,a,b,r)
 }
 function rect(p,c,x,y,z,w,h,d,a=0,b=0,r=0){return place(p,new T.BoxGeometry(w,h,d),c,x,y,z,a,b,r)}
 function curve(p,c,r,pts,n=12,rad=6){
  let path=new T.CatmullRomCurve3(pts.map(t=>new V(...t)))
  return place(p,new T.TubeGeometry(path,n,r,rad,false),c)
 }
 function line(p,c,r,a,b){return curve(p,c,r,[a,b],1)}
 function face(p,c,pts){
  const list=[]
  for(let i=2;i<pts.length;i++)for(let k of [0,i-1,i,0,i,i-1])list.push(new V(...pts[k]))
  const g=new T.BufferGeometry().setFromPoints(list)
  g.computeVertexNormals();return place(p,g,c)
 }
 const base=group(root)
 root.scale.setScalar(feminine?.963:1)
 const chest=group(base,0,.835,0),head=group(chest,0,.733,0)
 const tw=(feminine?.94:1)*(1+broad*.124),faceWidth=(feminine?.97:1)*(1+broad*.11)
 const hparts=group(head)
 hparts.scale.set(faceWidth,1,1+broad*.036)
 const H=(p,c,rows,n)=>place(p,loft(rows,n),c)
 const eyes=[]
 H(hparts,skin,[[-.167,.009,.016,.032],[-.161,.046,.059,.034],[-.141,.082,.091,.024],[-.105,.122,.123,.011],[-.069,.145,.138,.004],[-.022,.15,.148,.001],[.032,.151,.146],[.082,.139,.132],[.125,.109,.104],[.155,.081,.094],[.17,.016,.02]],44)
 for(let s of [-1,1]){
  ball(hparts,skin,s*.15,-.025,-.003,.029,.042,.026)
  ball(hparts,rosy,s*.16,-.025,.012,.015,.025,.008)
  const eye=group(hparts,s*.061,-.025,.134)
  eye.rotation.y=s*.38
  eyes.push(eye)
  ball(eye,trim,0,0,0,.028,.018,.006)
  ball(eye,'#443329',-.001*s,0,.004,.0155,.017,.005)
  ball(eye,'#201c25',-.001*s,.002,.008,.0105,.013,.0037)
  ball(eye,'#fff',-.004,.008,.012,.0047,.005,.0025)
  curve(eye,ink,feminine?.0036:.0027,[[-.03,.003,.001],[-.016,.015,.005],[.002,.017,.006],[.018,.015,.004],[.03,.006,.001]])
  if(feminine)line(eye,ink,.0023,[s*.021,.014,0],[s*.032,.02,.001])
  curve(hparts,hair,feminine?.0042:.0062,[[s*.033,.016,.145],[s*.061,.022,.138],[s*.084,.019,.128],[s*.098,.013,.118]])
  ball(hparts,rosy,s*.094,-.059,.114,.018,.005,.0023,0,s*.74,0,12)
 }
 ball(hparts,skin,0,-.049,.144,.014,.015,.011)
 ball(hparts,rosy,-.003,-.061,.149,.007,.0015,.002)
 curve(hparts,'#913c36',.00315,[[-.032,-.084,.137],[-.020,-.092,.138],[.002,-.095,.139],[.021,-.092,.137],[.032,-.084,.136]])
 const short=[0,1,2].includes(q.hair)
 const buzz=q.hair===2
 // 发际线在前额抬起，鬓角与后脑下降。
 let geo=new T.SphereGeometry(1,56,23)
 let gp=geo.attributes.position
 for(let i=0;i<gp.count;i++){
  let u=geo.attributes.uv.getX(i),v=geo.attributes.uv.getY(i)
  let a=TAU*u,co=Math.cos(a),si=Math.sin(a)
  let limit=1.624-.46*co+.062*Math.sin(a*2)+(co>0?.056*Math.cos(a*3):.194)
  if(!short)limit=1.6-.52*co+.09*Math.sin(2*a)+(co<.2?.31:0)
  if(buzz)limit=1.69-.46*co
  const t=limit*v
  const r=Math.sin(t)*(1+(buzz?.008:.019)*Math.sin(9*a))
  gp.setXYZ(i,r*si*(buzz?.164:.172),.014+Math.cos(t)*(buzz?.181:.193),r*co*(buzz?.164:.17)-.004)
 }
 geo.computeVertexNormals()
 // 顶点绕序由发帽参数重新定义。
 for(let j=0;j<geo.index.count;j+=3){
  const i=geo.index.getX(j)
  const pt=new V().fromBufferAttribute(gp,i),n=new V().fromBufferAttribute(geo.attributes.normal,i)
  if(pt.dot(n)<0){let tmp=geo.index.getX(j+1);geo.index.setX(j+1,geo.index.getX(j+2));geo.index.setX(j+2,tmp)}
 }
 geo.computeVertexNormals();place(hparts,geo,hair)
 ball(hparts,hair,0,.041,-.066,.155,.149,.111,0,0,0,22)
 if(!buzz){
  for(let s of [-1,1])ball(hparts,hair,s*.141,.039,.016,.024,.073,.069,0,0,-s*.18)
  const lobes=q.hair===0?10:q.hair===1?7:8
  for(let j=0;j<lobes;j++){
   const u=j/(lobes-1),x=(u-.5)*.281,side=Math.abs((u-.5)*2)
   let v=q.hair===0?.108+.017*Math.sin(j*4.5):q.hair===1?.11+.039*Math.sin(u*3.4):.112+.019*Math.sin(j*2.4)
   let a=q.hair===1?(u<.7?-.69:.53):q.hair===0?-.26+.31*Math.sin(j*3.51):(u<.56?-.51:.52)
   ball(hparts,j%3===2?shine:hair,x*(q.hair===1?.85:.965),v-.031*side,.12-.055*side**2,.039,.084,.036,.18,-x*1.7,a)
  }
 }
 if(q.hair===3||q.hair===6){
  const d=q.hair===6?.25:.070
  for(let s of [-1,1]){
   ball(hparts,hair,s*.141,.012-d*.54,-.042,.047,d+.049,.103,.04,0,s*.043)
   ball(hparts,shine,s*.143,-d*.42,.048,.026,d,.028,-.17,0,s*.08)
   ball(hparts,shine,s*.115,-d*.49,-.093,.052,d+.058,.077)
  }
  ball(hparts,hair,0,-d*.41,-.12,.153,d+.05,.082)
 }
 if(q.hair===4){
  ball(hparts,hair,.004,.141,-.184,.072,.085,.092,-.34)
  ball(hparts,'#c54b46',0,.111,-.153,.069,.044,.05)
  curve(hparts,hair,.056,[[0,.128,-.21],[.056,.057,-.249],[.065,-.099,-.237],[.104,-.198,-.221]])
  ball(hparts,shine,.092,-.159,-.221,.049,.1,.054,.19,0,.25)
 }
 if(q.hair===5){ball(hparts,hair,0,.181,-.09,.092,.084,.089);ball(hparts,shine,.012,.199,-.091,.089,.063,.085)}
 if(q.glasses){
  let c=q.glasses===4?'#ac8969':q.glasses===2?'#4a4340':'#292b31'
  for(let s of [-1,1]){
   let center=s*.063,coords=[]
   const rec=[1,3].includes(q.glasses)
   let u=q.glasses===2?.043:.048,v=rec?.033:q.glasses===2?.042:.036
   for(let k=0;k<33;k++){
    let t=k/32*TAU,cs=Math.cos(t),sn=Math.sin(t)
    let x=rec?Math.sign(cs)*Math.abs(cs)**.52:cs,y=rec?Math.sign(sn)*Math.abs(sn)**.52:sn
    coords.push([center+u*x,-.025+v*y,.159-x*s*.006])
   }
   curve(hparts,c,q.glasses===1?.0046:.0029,q.glasses===3?coords.slice(0,17):coords,32)
   if(q.glasses===3)curve(hparts,'#8f999e',.0014,coords.slice(16),16)
   curve(hparts,c,.0036,[[s*(.063+u),-.02,.153],[s*.142,-.014,.066],[s*.155,-.001,.007]])
  }
  curve(hparts,c,.0035,[[-.018,-.02,.163],[0,-.014,.17],[.018,-.02,.163]])
 }
 const clothes=group(chest)
 clothes.scale.set(tw,1,1+broad*.145)
 const wide=(1+broad*.114)*.184
 // 脖子在下颌内收口，衣领与翻领沿领座的同一条曲线缝合。
 H(clothes,skin,[[.49,.086,.083],[.537,.078,.074],[.563,.073,.071],[.603,.072,.068],[.645,.083,.077],[.65,.002,.002]],32)
 H(clothes,color,[[-.018,wide*1.08,.144],[.018,wide*1.07,.143],[.054,wide*1.08,.141],[.105,wide*1.04,.133],[.18,wide,.134],[.28,.162*factor,.121],[.397,.184,.139],[.453,.208,.127],[.502,.206,.101],[.529,.161,.092],[.546,.103,.078],[.55,.077,.066]],28)
 H(clothes,color,[[-.017,wide*1.094,.146],[.004,wide*1.09,.146]])
 // 短袖翻领。领座包围颈部，每侧领片顺着肩缝下垂，前门襟按胸廓收缩。
 H(clothes,collar,[[.51,.112,.094],[.54,.103,.087],[.562,.089,.08],[.566,.071,.067]],40)
 for(let s of [-1,1]){
  const t=(x,y,z)=>[s*x,y,z]
  const p=t(.002,.523,.103),q0=t(.058,.563,.067),r=t(.112,.526,.087),d=t(.089,.469,.121),e=t(.041,.486,.12)
  const edge=t(.087,.562,.004),back=t(.09,.532,-.084),n=t(.048,.563,-.069)
  const mid=t(.049,.521,.108),crease=t(.067,.546,.092)
  for(const pair of [[p,q0,crease],[p,crease,mid],[mid,crease,r],[q0,r,crease],[p,mid,e],[mid,r,d],[mid,d,e]])face(clothes,collar,pair)
  face(clothes,collar,[q0,edge,r])
  face(clothes,collar,[edge,n,back,r])
  face(clothes,collar,[n,t(0,.563,-.079),t(0,.526,-.103),back])
  for(let [l,h]of [[r,d],[d,e],[e,p]])line(clothes,old?'#20365b':'#577d89',.0018,l,h)
  if(!old){
   curve(clothes,'#edf7ee',.0032,[t(.083,.558,.006),t(.104,.527,.093),t(.096,.504,.106),t(.084,.474,.122)],14)
   for(let f of [-1,1]){
    const a=[t(.092,.542,.041*f),t(.122,.532,.064*f),t(.152,.516,.082*f),t(.175,.483,.077*f),t(.187,.458,.065*f),t(.187,.405,.045*f)]
    const b=[t(.108,.54,.009*f),t(.15,.532,.037*f),t(.184,.516,.057*f),t(.208,.485,.054*f),t(.205,.462,.053*f),t(.189,.405,.044*f)]
    for(let i=1;i<a.length;i++)face(clothes,slate,[a[i-1],b[i-1],b[i],a[i]])
   }
  }
 }
 let placket=old?navy:'#6bb6b3'
 const strip=[ [.524,.098],[.502,.104],[.468,.122],[.453,.13],[.397,.142],[.346,.134],[.325,.131] ]
 for(let j=1;j<strip.length;j++){
  const [y,z]=strip[j-1],[u,v]=strip[j],w=old?.0145:.0155
  face(clothes,placket,[[-w,y,z],[w,y,z],[w,u,v],[-w,u,v]])
 }
 if(!old)curve(clothes,'#5aa8a7',.0019,strip.map(([y,z])=>[-.0155,y,z+.001]))
 for(let [y,z]of [[.487,.112],[.382,.14]]){
  ball(clothes,old?'#d5e1ea':'#8ccac7',0,y,z+.002,.007,.007,.0027,0,0,0,12)
  for(let s of [-1,1])ball(clothes,old?'#6f8098':'#71b1b1',s*.002,y,z+.0043,.0011,.0012,.0009,0,0,0,6)
 }
 if(q.bag===1){
  ball(clothes,'#344354',0,.279,-.185,.184,.235,.095)
  ball(clothes,'#445669',0,.23,-.246,.139,.15,.073)
  for(let s of [-1,1])curve(clothes,'#374554',.023,[[s*.146,.31,-.204],[s*.146,.513,-.074],[s*.149,.511,.092],[s*.165,.242,.103],[s*.153,.134,-.136]])
 }else if(q.bag===2){
  curve(clothes,'#604c3a',.021,[[-.126,.513,-.093],[-.139,.527,.072],[-.074,.405,.147],[.112,.185,.14],[.194,.076,.06]])
  ball(clothes,'#af7950',.171,.073,-.018,.105,.114,.086)
 }
 const legs=[]
 for(let s of [-1,1]){
  const hip=animatedLegs?group(base,.094*s*tw,.80,s*.021):null
  const knee=hip&&group(hip,0,-.37,.018)
  const leg=knee?group(knee,0,-.43,-.018):group(base,.094*s*tw,0,s*.021)
  const ankle=hip&&group(leg,0,.09,0)
  const shoe=ankle?group(ankle,0,-.09,0):leg
  if(hip)legs.push({hip,knee,ankle,s})
  leg.rotation.z=-s*.03;leg.rotation.y=s*.085
  const seam=[[.087,.055,.056],[.107,.066,.063],[.15,.072,.068],[.174,.063,.064],[.376,.072,.079,.012],[.443,.079,.074,.032],[.511,.076,.089,.014],[.68,.085*factor,.095],[.79,.097*tw,.113],[.81,.072*tw,.09]]
  if(hip){
   const thigh=group(hip,0,-.8,0)
   H(thigh,pants,seam.slice(4));H(leg,pants,seam.slice(0,6))
   ball(knee,pants,0,.006,.007,.078,.083,.078)
   for(let i of [-1,1]){
    curve(leg,trim,.0046,[[s*.067,.137,.012*i],[s*.072,.30,.012*i],[s*.077,.438,.028+.012*i]])
    curve(thigh,trim,.0046,[[s*.077,.438,.028+.012*i],[s*.081,.58,.015+.012*i],[s*.094*factor,.784,.012*i]])
   }
  }else{
   H(leg,pants,seam)
   for(let i of [-1,1])curve(leg,trim,.0046,[[s*.067,.137,.012*i],[s*.077,.438,.028+.012*i],[s*.094*factor,.784,.012*i]])
  }
  H(shoe,'#eeeae0',[[.012,.066,.136,.052],[.04,.073,.141,.052],[.064,.073,.135,.052],[.09,.06,.082,.009],[.129,.057,.071,.002]])
  H(shoe,'#9ea59f',[[0,.063,.135,.052],[.02,.075,.144,.052],[.031,.075,.14,.052]])
  for(let i=0;i<3;i++)line(shoe,blue,.0043,[-.043,.093-i*.008,.052+.019*i],[.043,.093-i*.008,.053+.019*i])
 }
 H(base,pants,[[.724,.091*tw,.09],[.75,.152*tw,.111],[.78,.178*tw,.127],[.814,.181*tw,.121],[.849,.16*tw,.099]])
 const arms=[]
 for(let s of [-1,1]){
  const upper=group(chest),fore=group(chest),hand=group(chest)
  const w=.064*(1+broad*.29)
  H(upper,color,[[0,w*.65,.049],[.046,w*1.16,.074],[.12,w*1.15,.073],[.19,w*1.15,.074],[.202,w*1.15,.073]],24)
  ball(upper,color,0,.029,0,w*1.12,.071,.071)
  H(upper,old?color:slate,[[.183,w*1.164,.075],[.204,w*1.17,.075],[.206,w*.83,.054]],24)
  if(!old)H(upper,'#d9ebe5',[[.187,w*1.176,.0758],[.191,w*1.176,.0758]],24)
  H(upper,skin,[[.189,w*.87,.055],[.24,w*.81,.052],[.295,w*.73,.048]],20)
  ball(fore,skin,0,0,0,w*.76,.051,.049)
  H(fore,skin,[[0,w*.75,.048],[.065,w*.79,.049],[.136,w*.68,.043],[.218,w*.54,.034],[.258,w*.50,.032]],18)
  // 局部 +Y 指向指尖，+Z 为掌心，拇指与食指同侧。指尖向掌心微弯。
  ball(hand,skin,0,.039,.001,.044,.058,.028,0,0,0,18)
  ball(hand,skin,-s*.02,.041,.014,.024,.036,.019,0,0,-s*.24)
  for(let j=0;j<4;j++){
   const x=s*(j-1.5)*.0213,y=[.135,.145,.139,.126][j],w=[.012,.0125,.012,.011][j]
   ball(hand,skin,x,.089,.003,w,.027,.013,.12,0,s*(1.5-j)*.042,12)
   ball(hand,skin,x*1.048,(y+.096)*.5,.012,w*.89,(y-.09)*.51,.011,.39,0,s*(1.5-j)*.031,12)
  }
  ball(hand,skin,-s*.04,.044,.02,.016,.036,.016,.25,0,s*.495,14)
  ball(hand,skin,-s*.052,.069,.03,.0125,.023,.013,.47,0,s*.22,14)
  arms.push({s,upper,fore,hand})
 }
 const book=group(chest,0,.30,.342)
 for(let s of [-1,1]){
  const side=group(book,s*.078,0,0);side.rotation.y=-s*.25
  rect(side,'#26594e',0,0,0,.162,.204,.016)
  rect(side,'#f2e7cd',0,.002,-.014,.15,.192,.017)
  for(let j=0;j<7;j++)rect(side,'#aa9c84',0,.064-.016*j,-.024,.11,.003,.002)
  if(s<0){rect(side,'#dbcc8f',0,.015,.009,.106,.044,.003);rect(side,'#34594c',0,.014,.013,.062,.01,.003)}
 }
 book.rotation.x=-.42
 const basketball=group(base,.355,1,.25)
 ball(basketball,'#d77831',0,0,0,.119,.119,.119,0,0,0,23)
 for(let i=0;i<3;i++)place(basketball,new T.TorusGeometry(.119,.0028,5,34),'#482c23',0,0,0,i===1?pi/2:0,i===2?pi/2:0)
 for(let p of [base,...segments])if(p!==base||segments[0]!==base)consolidate(p,mat)
 consolidate(base,mat)
 root.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false}})
 const up=new V(0,1,0)
 function bone(g,a,b){g.position.copy(a);g.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())}
 function solve({s,upper,fore,hand},wrist,pole,rot){
  const sh=new V(s*.211*tw,.465,0)
  const d=wrist.clone().sub(sh),l=T.MathUtils.clamp(d.length(),.068,.547)
  d.normalize()
  const p=pole.clone().addScaledVector(d,-d.dot(pole)).normalize(),u=.295,v=.255,t=(l*l+u*u-v*v)/(2*l)
  const elbow=sh.clone().addScaledVector(d,t).addScaledVector(p,Math.sqrt(Math.max(0,u*u-t*t)))
  wrist=sh.clone().addScaledVector(d,l)
  bone(upper,sh,elbow);bone(fore,elbow,wrist)
  hand.position.copy(wrist);hand.rotation.set(...rot,'YXZ')
 }
 function pose(t=0,act=0,snap=false){
  let slow=snap?0:Math.sin(t*1.89),bounce=Math.abs(Math.sin(t*3.3))
  let reading=act===1,playing=act===2,wave=act===3||act===5
  head.rotation.set(reading?.41:act===4?.10-.21*Math.cos(t*3.74):slow*.017,reading?.014*Math.cos(1.2*t):slow*.066,wave?.062:slow*.017)
  chest.position.y=.835+(playing?-.025*bounce:slow*.004)
  chest.rotation.x=playing?.094:reading?.033:0
  chest.rotation.z=slow*.012
  for(let e of eyes)e.scale.y=snap?1:Math.max(.08,Math.min(1,Math.abs((t+.85)%3.4-.14)*16))
  book.visible=reading;basketball.visible=playing
  const ballY=.122+bounce*.86
  basketball.position.set(.411*tw,ballY,.219);basketball.rotation.x=t*1.39
  for(let arm of arms){
   const {s}=arm
   let pos=new V(s*(.253+.029*broad),-.067,.082+slow*.011),pole=new V(.114*s,.04,-.75),rot=[pi-.087,s*1.405,s*.105]
   if(reading){pos.set(s*.155,.275,.365);pole.set(.21*s,-.88,-.1);rot=[.14,-s*2.39,-s*.11]}
   else if(wave&&s===-1){
    const w=Math.sin(t*5.92)
    pos.set(act===3?-.371+.045*w:-.286,.622+.026*slow,.198+(act===5?.063*w:0))
    pole.set(-.61,-1,-.19)
    rot=[act===3?.046:.24+.37*w,act===3?.07:pi-.28,act===3?.44*w+.08:.09]
   }else if(playing&&s===1){
    pos.set(.409*tw,.112+bounce*.21,.176);pole.set(.64,-.49,-.53)
    rot=[1.38+.14*bounce,.09,-.09]
   }
   solve(arm,pos,pole,rot)
  }
 }
 pose(0,0,true)
 // 玩家和跑向栏杆的同学使用活动髋膝，常驻同学保留合批模型。
 const frame=animatedLegs?new Float32Array(31):null
 function locomotion(t,state){
  sampleMotion(frame,t,state)
  const {flight,bend}=state
  const air=Math.sin(pi*flight)
  book.visible=basketball.visible=false
  for(const e of eyes)e.scale.y=Math.max(.08,Math.min(1,Math.abs((t+.85)%3.4-.14)*16))
  chest.rotation.set((frame[1]-.12)*.76,frame[2]*.72,frame[3]*.55,'YXZ')
  head.rotation.set(-.67*chest.rotation.x,-.75*chest.rotation.y,-.7*chest.rotation.z)
  const inverse=chest.quaternion.clone().invert()
  const direction=i=>new V().fromArray(frame,i).normalize()
  let support=0
  for(const {s,hip,knee,ankle} of legs){
   const i=s<0?4:17
   const thigh=direction(i),calf=direction(i+3)
   const h=Math.atan2(-thigh.z,-thigh.y),k=Math.atan2(-calf.z,-calf.y)
   hip.rotation.set(h,0,Math.asin(thigh.x)*.72,'XZY')
   const shin=new T.Quaternion().setFromEuler(new T.Euler(k,0,Math.asin(calf.x)*.72,'XZY'))
   knee.quaternion.copy(hip.quaternion).invert().multiply(shin)
   const toe=Math.max(-.32,Math.min(1.35,frame[i+6]-.43))
   ankle.rotation.x=toe-k
   const reach=new V(0,-.37,.018).applyQuaternion(hip.quaternion)
    .add(new V(0,-.34,-.018).applyQuaternion(shin))
   support=Math.max(support,-reach.y+.09*Math.cos(toe)+Math.max(.18*Math.sin(toe),-.08*Math.sin(toe)))
  }
  // 保留跑步双脚腾空的阶段，支撑时按校服角色腿长校正脚底。
  const clearance=Math.max(0,frame[30]-.1-support)*state.weight*state.run
  base.position.set(frame[0]*.8,(support-.8+clearance)*(1-air)+bend,0)
  for(const {s,upper,fore,hand} of arms){
   const i=s<0?11:24
   // 原骨架跳跃时双臂近乎平展，缩小横向伸展以适应校服肩宽。
   const arm=direction(i),lower=direction(i+3)
   const spread=Math.max(0,Math.abs(arm.x)-.34)
   arm.x*=.78
   arm.y-=spread*.97
   lower.x*=.75
   lower.y-=spread*.62
   arm.normalize().applyQuaternion(inverse)
   lower.normalize().applyQuaternion(inverse)
   const shoulder=new V(s*.211*tw,.465,0)
   const elbow=shoulder.clone().addScaledVector(arm,.295)
   const wrist=elbow.clone().addScaledVector(lower,.255)
   bone(upper,shoulder,elbow);bone(fore,elbow,wrist)
   hand.position.copy(wrist)
   hand.quaternion.setFromUnitVectors(new V(0,-1,0),lower)
    .multiply(new T.Quaternion().setFromEuler(new T.Euler(pi,s*1.405,0,'YXZ')))
  }
 }
 function run(t,strength,look,phase,cheer){
  pose(t,cheer&&look>.79?3:0)
  const a=Math.sin(phase),b=Math.cos(phase)
  base.position.y=strength*(.045*a*a-.014)
  chest.rotation.x=.17*strength
  chest.rotation.y=.12*a*strength
  head.rotation.x=-.43*look-.084*strength
  head.rotation.y=.18*look+.073*Math.cos(t*1.7)
  for(const {s,hip,knee} of legs){
   hip.rotation.x=(-.51*s*a-.22)*strength
   knee.rotation.x=(.14+.97*Math.max(0,s*b))*strength
  }
  if(strength>.001)for(const arm of arms){
   const x=arm.s,drive=-a*x
   solve(arm,new V(x*.237*tw,-.045+strength*(.231+.139*drive),.05+strength*(.16+.192*drive)),new V(.098*x,-.26,-.69),[2.31,x*1.45,x*.21])
  }
 }
 return {root,pose,run,locomotion,head,dispose(){root.traverse(o=>o.geometry?.dispose());mat.dispose();for(let c of Object.values(variants))c.dispose()}}
}

import {sampleMotion} from './motion.js'
import * as T from 'three'
const pi=Math.PI,TAU=pi*2,V=T.Vector3
import {appearance,colors} from './profile.js'
import {features} from './features.js'
import {hairCut} from './hair.js'
import {poloCollar,navy,collarColors} from './polo.js'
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
 if(parts.length<2&&!parts[0]?.geometry.attributes.color)return
 for(let part of parts){
  part.updateMatrix()
  const g=part.geometry
  g.applyMatrix4(part.matrix)
  const p=g.attributes.position,n=g.attributes.normal,c=part.material.color,ramp=g.attributes.color
  let off=data.length/3
  for(let j=0;j<p.count;j++){
   data.push(p.getX(j),p.getY(j),p.getZ(j));norm.push(n.getX(j),n.getY(j),n.getZ(j));if(ramp)rgb.push(ramp.getX(j),ramp.getY(j),ramp.getZ(j));else rgb.push(c.r,c.g,c.b)
  }
  if(g.index)for(let a of g.index.array)index.push(a+off)
  else for(let j=0;j<p.count;j++)index.push(j+off)
  g.dispose();pivot.remove(part)
 }
 let geom=new T.BufferGeometry()
 for(let [k,v]of [['position',data],['normal',norm],['color',rgb]])geom.setAttribute(k,new T.Float32BufferAttribute(v,3))
 geom.setIndex(index);pivot.add(new T.Mesh(geom,mat))
}
// 常驻同学可以单独雕刻头部，仍沿用校服、手臂和眨眼动作，不改校牌与联机的外形编号。
export function figure(input={},animatedLegs=false,portrait=null){
 let q=appearance(input)
 const root=new T.Group(),skin=colors.skin[q.skin]
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:0}),variants={},segments=[]
 const blue='#265983',trim='#f9fbf5'
 const old=q.kit===1,raglan=q.kit===2,slate='#698996'
 const color=raglan?'#f7f5ed':old?'#e4eaf3':'#77bfbc', pants='#27384d'
 const sleeve=raglan?collarColors[q.kit]:color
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
 const chest=group(base,0,.835,0),head=group(chest,0,.755,.009)
 const tw=(feminine?.94:1)*(1+broad*.124),faceWidth=(feminine?.974:1)*(1+broad*.061+(q.width-50)*.0024)
 const hparts=group(head)
 head.scale.setScalar(.96)
 hparts.scale.set(faceWidth,1,1+broad*.036)
 const H=(p,c,rows,n)=>place(p,loft(rows,n),c)
 const tool={mesh:place,ball,curve,joint:group}
 const eyes=(portrait?.draw??features)(tool,hparts,q)
 if(!portrait?.draw)hairCut(tool,hparts,q)
 const clothes=group(chest)
 clothes.scale.set(tw,1,1+broad*.145)
 const wide=(1+broad*.114)*.184
 // 行走时的衣摆比腰身松，给前迈的大腿留出余量。
 const ease=animatedLegs?.018-.006*broad:0
 // 脖子在下颌内收口，衣领与翻领沿领座的同一条曲线缝合。
 H(clothes,skin,portrait?.neck??[[.49,.086,.083],[.537,.078,.074],[.563,.073,.071],[.603,.072,.068],[.645,.083,.077],[.65,.002,.002]],32)
 // 前领窝在两片领尖之间收成 V 形，避免领座横穿脖子。
 function neckline(g){
  const v=g.attributes.position
  for(let j=0;j<v.count;j++){
   if(v.getZ(j)<=0)continue
   const limit=.522+.54*Math.abs(v.getX(j))
   if(v.getY(j)>limit)v.setY(j,limit+(v.getY(j)-limit)*.08)
  }
  g.computeVertexNormals()
  return g
 }
 if(raglan){
  // 以同一条插肩缝分裁衣身和袖片，前后各一根细红滚边。
  const hem=.211+.016*broad
  const lower=[[-.035,hem,.155+ease],[.018,hem-.005,.15+ease*.5],[.043,hem-.003,.152],[.061,hem-.01,.145],[.11,hem-.007,.143],[.18,wide*1.04,.138],[.28,.18*factor,.132]]
  H(clothes,'#edece5',[[-.036,hem+.0015,.156+ease],[-.027,hem+.0015,.156+ease]])
  const rows=[[.35,.184,.137,pi/2],[.397,.191,.139,1.11],[.453,.208,.127,.81],[.502,.206,.101,.60],
   [.529,.161,.092,.565],[.546,.103,.078,.715],[.55,.077,.066,.78]]
  const point=([y,w,d],a)=>[w*Math.sin(a),y,d*Math.cos(a)]
  for(let half=0;half<4;half++){
   const side=half%2,offset=half*pi/2,steps=side?8:14
   const xyz=[],idx=[]
   for(const [row,ring] of (side?rows:lower.concat(rows)).entries()){
    const angle=ring[3]??pi/2,span=side?pi/2-angle:angle
    for(let k=0;k<=steps;k++){
     xyz.push(...point(ring,offset+span*(2*k/steps-1)))
     if(!row||!k)continue
     const j=row*(steps+1)+k
     idx.push(j-steps-2,j-steps-1,j,j-steps-2,j,j-1)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx)
   place(clothes,neckline(g),side?sleeve:color)
  }
  for(const s of [-1,1])for(const f of [-1,1]){
   const seam=rows.map(r=>point(r,f===1?s*r[3]:pi-s*r[3]))
   for(let j=1;j<seam.length;j++)line(clothes,'#bd3444',.0023,seam[j-1],seam[j])
  }
 }else{
  place(clothes,neckline(loft([[-.038,wide*1.15,.153+ease],[-.013,wide*1.12,.152+ease*.86],[.018,wide*1.095,.143+ease*.5],[.04,wide*1.114,.15],[.069,wide*1.06,.138],[.111,wide*1.064,.137],[.18,wide,.134],[.28,.162*factor,.121],[.397,.184,.139],[.453,.208,.127],[.502,.206,.101],[.529,.161,.092],[.546,.103,.078],[.55,.077,.066]],28)),color)
  H(clothes,color,[[-.04,wide*1.154,.154+ease],[-.018,wide*1.13,.1535+ease*.9]])
  if(!old)for(let s of [-1,1]){
   const t=(x,y,z)=>[s*x,y,z]
   for(let f of [-1,1]){
    const a=[t(.092,.542,.041*f),t(.122,.532,.064*f),t(.152,.516,.082*f),t(.175,.483,.077*f),t(.187,.458,.065*f),t(.187,.405,.045*f)]
    const b=[t(.108,.54,.009*f),t(.15,.532,.037*f),t(.184,.516,.057*f),t(.208,.485,.054*f),t(.205,.462,.053*f),t(.189,.405,.044*f)]
    for(let i=1;i<a.length;i++)face(clothes,slate,[a[i-1],b[i-1],b[i],a[i]])
   }
  }
 }
 // 三款均为 Polo 翻领，领座藏在翻折线内，纽扣沿胸廓落在半开襟上。
 place(clothes,neckline(loft([[.519,.089,.082],[.54,.089,.081],[.564,.079,.074],[.566,.071,.067]],40)),collarColors[q.kit])
 poloCollar(clothes,place,q.kit)
 const placket=raglan?'#edece6':old?navy:'#6bb6b3'
 const strip=raglan?[[.526,.098],[.502,.104],[.453,.13],[.397,.142],[.35,.14],[.325,.138]]:
  [[.524,.098],[.502,.104],[.468,.122],[.453,.13],[.397,.142],[.346,.134],[.325,.131]]
 for(let j=1;j<strip.length;j++){
  const [y,z]=strip[j-1],[u,v]=strip[j],w=old?.0145:.0155
  face(clothes,placket,[[-w,y,z],[w,y,z],[w,u,v],[-w,u,v]])
 }
 if(!old)curve(clothes,raglan?'#dbd9d1':'#5aa8a7',raglan?.0012:.0019,strip.map(([y,z])=>[-.0155,y,z+.001]))
 for(let [y,z]of raglan?[[.504,.104],[.435,.134],[.366,.141]]:[[.504,.104],[.435,.134],[.366,.137]]){
  ball(clothes,raglan?'#fffefa':old?'#d5e1ea':'#8ccac7',0,y,z+.002,.007,.007,.0027,0,0,0,12)
  for(let s of [-1,1])ball(clothes,raglan?'#bfbeb6':old?'#6f8098':'#71b1b1',s*.002,y,z+.0043,.0011,.0012,.0009,0,0,0,6)
 }
 if(raglan){
  // 插肩款左胸的圆校徽，沿胸前布料的弧面稍稍朝外。
  const badge=group(clothes,-.094,.362,.126)
  badge.rotation.y=-.364
  ball(badge,'#2473a3',0,0,0,.031,.031,.004,0,0,0,18)
  place(badge,new T.TorusGeometry(.027,.00097,4,26),'#8dcbe2',0,0,.0033)
  for(let j=0;j<5;j++){
   const a=j*TAU/5
   ball(badge,'#d0e8ed',.011*Math.sin(a),.011*Math.cos(a),.005,.0043,.008,.0017,0,0,-a,9)
  }
 }
 if(q.bag===1){
  H(clothes,'#324259',[[.055,.072,.044,-.205],[.067,.155,.089,-.196],[.108,.187,.113,-.183],
   [.268,.186,.123,-.175],[.401,.171,.101,-.185],[.479,.124,.058,-.17],[.49,.021,.032,-.17]],28)
  H(clothes,'#475c70',[[.093,.081,.032,-.266],[.135,.145,.078,-.245],[.255,.144,.079,-.245],[.299,.119,.06,-.251],[.304,.09,.034,-.261]])
  curve(clothes,'#263547',.005,[[-.136,.238,-.271],[-.094,.257,-.31],[0,.263,-.326],[.094,.257,-.31],[.136,.238,-.271]])
  curve(clothes,'#405366',.012,[[-.054,.466,-.156],[-.042,.528,-.144],[.04,.528,-.144],[.054,.466,-.156]])
  rect(clothes,'#d9b37c',.084,.24,-.318,.011,.039,.006,0,0,-.12)
  rect(clothes,'#c2ad8e',0,.181,-.325,.06,.023,.004)
  for(let s of [-1,1])curve(clothes,'#374554',.023,[[s*.146,.31,-.204],[s*.146,.513,-.074],[s*.149,.511,.092],[s*.165,.242,.103],[s*.153,.134,-.136]])
 }else if(q.bag===2){
  curve(clothes,'#604c3a',.021,[[-.126,.513,-.093],[-.139,.527,.072],[-.074,.405,.147],[.112,.185,.14],[.194,.076,.06]])
  ball(clothes,'#af7950',.18,.077,-.018,.101,.118,.094)
  ball(clothes,'#87553b',.196,.105,.014,.09,.081,.071)
  rect(clothes,'#e1ac66',.245,.076,.07,.024,.015,.009,0,.74)
 }
 const legs=[],hipWidth=.091*tw
 for(let s of [-1,1]){
  const hip=animatedLegs?group(base,hipWidth*s,.80,0):null
  const knee=hip&&group(hip,0,-.37,.018)
  const leg=knee?group(knee,0,-.43,-.018):group(base,(hipWidth*s),0,s*.021)
  const ankle=hip&&group(leg,0,.09,0)
  const shoe=ankle?group(ankle,0,-.09,0):leg
  if(hip)legs.push({hip,knee,leg,ankle,s})
  leg.rotation.z=-s*.01;leg.rotation.y=s*.108
  const seam=[[.087,.055,.056],[.107,.066,.063],[.15,.072,.068],[.174,.063,.064],[.376,.072,.079,.012],[.443,.079,.074,.032],[.511,.076,.089,.014],[.68,.085*factor,.095],[.79,.097*tw,.113],[.81,.072*tw,.09]]
  if(raglan&&!hip)seam.splice(-2,2,[.755,.09*tw,.102],[.79,.069*tw,.078],[.81,.06*tw,.068])
  if(hip){
   const thigh=group(hip,0,-.8,0)
   // 活动的裤腿在髋关节处收进裤腰，抬腿时不穿出校服下摆。
   const fit=1+Math.min(0,broad)*.15
   seam.splice(-2,2,[.714,.085*tw,.091*fit],[.752,.077*tw,.079*fit],[.779,.06*tw,.063*fit],[.799,.028*tw,.03])
   H(thigh,pants,[[.346,.006,.009,.021],[.359,.049,.051,.018],[.385,.071,.077,.016],...seam.slice(5)])
   H(leg,pants,seam.slice(0,6))
   ball(knee,pants,0,.006,.007,.078,.083,.078)
   for(let i of [-1,1]){
    curve(leg,trim,.0046,[[s*.067,.137,.012*i],[s*.072,.30,.012*i],[s*.077,.438,.028+.012*i]])
    curve(thigh,trim,.0046,[[s*.077,.438,.028+.012*i],[s*.081,.58,.015+.012*i],[s*.085*tw,.714,.012*i],[s*.077*tw,.752,.012*i],[s*.06*tw,.779,.012*i]])
   }
  }else{
   H(leg,pants,seam)
   for(let i of [-1,1])curve(leg,trim,.0046,[[s*.067,.137,.012*i],[s*.077,.438,.028+.012*i],[s*.094*factor,.784,.012*i]])
  }
  H(shoe,'#eeeae0',[[.012,.066,.136,.052],[.04,.073,.141,.052],[.064,.073,.135,.052],[.09,.06,.082,.009],[.129,.057,.071,.002]])
  H(shoe,'#9ea59f',[[0,.063,.135,.052],[.02,.075,.144,.052],[.031,.075,.14,.052]])
  H(shoe,'#dfe2dc',[[.03,.075,.14,.052],[.038,.074,.141,.052]])
  curve(shoe,blue,.006,[[s*.049,.079,-.021],[s*.071,.06,.043],[s*.066,.063,.101]],8)
  ball(shoe,'#faf8ef',0,.098,.051,.047,.017,.063,.46,0,0,13)
  for(let i=0;i<4;i++){
   const z=.049+.0175*i,y=.121-i*.0085
   line(shoe,'#bac4c7',.0036,[-.034,y,z],[.034,y-.007,z+.016])
   line(shoe,'#fffefa',.0034,[-.034,y-.005,z+.016],[.034,y+.001,z])
  }
 }
 H(base,pants,[[.724,.091*tw,.09],[.75,.152*tw,.111],[.78,.178*tw,.127],[.814,.181*tw,.121],[.849,.16*tw,.099],[.87,0,0]])
 const seatedShirt=animatedLegs&&group(base)
 if(seatedShirt){
  seatedShirt.visible=false
  // 前襟自然堆在腿上，向上收进视野下沿。坐下时不画颈口、头部和背包。
  const folds=loft([[.836,.176,.109],[.888,.19,.137],[.901,.195,.149],[.906,.194,.15],
   [.915,.19,.137],[.926,.194,.144],[.937,.194,.146],[.954,.19,.132],[.979,.184,.127],
   [1,.184,.128],[1.035,.184,.129],[1.13,.191,.128,-.02],[1.24,.194,.105,-.049],
   [1.286,.21,.094,-.059],[1.307,.18,.086,-.058],[1.326,.131,.075,-.057],[1.344,.053,.035,-.06],[1.347,0,0,-.06]],48)
  const vs=folds.attributes.position
  for(let i=0;i<vs.count;i++){
   const x=vs.getX(i),y=vs.getY(i),z=vs.getZ(i)
   vs.setXYZ(i,x*tw,y+.006*Math.cos(28*x)+.018*x,
    z+.005*Math.sin(50*x+5*y)+.003*Math.sin(93*x-12*y))
  }
  folds.computeVertexNormals()
  place(seatedShirt,folds,color)
 }
 const arms=[]
 for(let s of [-1,1]){
  const upper=group(chest),fore=group(chest),hand=group(chest)
  const w=(feminine?.062:.064)*(1+broad*.23)
  H(upper,sleeve,[[-.05,0,0],[-.049,.013,.011],[-.045,w*.64,.033],[-.027,w*.942,.061],[.012,w*1.092,.071],[.049,w*1.13,.074],
   [.106,w*1.115,.07],[.147,w*1.16,.075],[.163,w*1.137,.074],[.19,w*1.17,.076],[.202,w*1.17,.074]],26)
  H(upper,raglan?trim:old?color:slate,[[.18,w*1.17,.077],[.203,w*1.19,.077],[.207,w*1.175,.076],[.204,w*.83,.054]],24)
  if(q.kit===0)H(upper,'#d9ebe5',[[.187,w*1.19,.078],[.191,w*1.192,.078]],24)
  H(upper,skin,[[.189,w*.87,.055],[.24,w*.81,.052],[.295,w*.73,.048]],20)
  ball(fore,skin,0,0,0,w*.76,.051,.049)
  H(fore,skin,[[0,w*.75,.048],[.065,w*.79,.049],[.136,w*.68,.043],[.218,w*.54,.034],[.258,w*.50,.032]],18)
  // 局部 +Y 指向指尖，+Z 为掌心，拇指与食指同侧。指尖向掌心微弯。
  if(animatedLegs){
   H(hand,skin,[[-.012,.029,.027],[0,.033,.029],[.021,.038,.027],[.062,.044,.022],[.083,.042,.016],[.092,.034,.012,.004]],22)
   ball(hand,skin,0,0,0,.032,.03,.029)
  }else ball(hand,skin,0,.039,.001,.044,.058,.028,0,0,0,18)
  ball(hand,skin,-s*.02,.041,.014,.024,.036,.019,0,0,-s*.24)
  for(let j=0;j<4;j++){
   const x=s*(j-1.5)*.0213,y=[.135,.145,.139,.126][j],w=[.012,.0125,.012,.011][j]*(animatedLegs?.88:1)
   ball(hand,skin,x,.089,.003,w,.027,.013,.12,0,s*(1.5-j)*.042,12)
   ball(hand,skin,x*1.048,(y+.096)*.5,.012,w*.89,(y-.09)*.51,.011,.39,0,s*(1.5-j)*.031,12)
   if(animatedLegs)ball(hand,['#f9c9ac','#f4b795','#df9f78','#bb805e'][q.skin],x*1.048,y-.012,.004,.005,.007,.0015,.37,0,0,9)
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
 // 手背和指缝在室内散射光下也要能分清。
 if(animatedLegs)for(const {hand} of arms){
  const {normal,color}=hand.children[0].geometry.attributes
  for(let i=0;i<normal.count;i++){
   const shade=.77+.23*Math.max(0,-normal.getZ(i))
   color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade)
  }
 }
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
  if(act===6)head.rotation.set(-.311+.029*slow,.065+.079*slow,-.046)
  if(act===7)head.rotation.set(-.158-.065*slow,-.053*slow,-.072*slow)
  chest.position.y=.835+(playing?-.025*bounce:slow*.004)
  chest.rotation.x=playing?.094:reading?.033:0
  chest.rotation.z=slow*(act===7?.074:.012)
  chest.rotation.y=slow*.023+(reading?-.025:.02)
  for(let e of eyes)e.scale.y=snap?1:Math.max(.08,Math.min(1,Math.abs((t+.85)%3.4-.14)*16))
  book.visible=reading;basketball.visible=playing
  const ballY=.122+bounce*.86
  basketball.position.set(.411*tw,ballY,.219);basketball.rotation.x=t*1.39
  for(let arm of arms){
   const {s}=arm
   let pos=new V(s*(.24*tw+.008+.011*broad),-.055+.009*s+.004*slow,.098+s*.034+slow*.011),pole=new V(.238*s,.04,-.75),rot=[pi-.087,s*1.405,s*.105]
   if(reading){pos.set(s*.155,.275,.365);pole.set(.21*s,-.88,-.1);rot=[.14,-s*2.39,-s*.11]}
   else if(wave&&s===-1){
    const w=Math.sin(t*5.92)
    pos.set(act===3?-.371+.045*w:-.286,.622+.026*slow,.198+(act===5?.063*w:0))
    pole.set(-.61,-1,-.19)
    rot=[act===3?.046:.24+.37*w,act===3?.07:pi-.28,act===3?.44*w+.08:.09]
   }else if(act===7){
    pos.set(s*(.182+.037*slow),.935+.026*slow,.09);pole.set(s*.9,.06,-.42);rot=[.11,s*.47,s*.47]
   }else if(act===6){
    pos.set(s*.055,.033+s*.014,-.19+s*.024);pole.set(.54*s,-.78,-.59);rot=[pi-.047,s*.035,s*1.129]
   }else if(playing&&s===1){
    pos.set(.409*tw,.112+bounce*.21,.176);pole.set(.64,-.49,-.53)
    rot=[1.38+.14*bounce,.09,-.09]
   }
   solve(arm,pos,pole,rot)
  }
 }
 // 双臂从画板两侧绕到正面，手腕自然交叠，掌心贴住夹板。
 function cradle(){
  for(const a of arms){
   const {s,upper,fore,hand}=a
   const shoulder=new V(.211*tw*s,.465,0)
   const elbow=new V(.226*s,.242+.027*s,.212+.009*s).sub(shoulder).setLength(.295).add(shoulder)
   const wrist=new V(.01*s,.248+.084*s,.233-.016*s).sub(elbow).setLength(.255).add(elbow)
   bone(upper,shoulder,elbow);bone(fore,elbow,wrist)
   hand.position.copy(wrist)
   hand.rotation.set(.006,pi,-s*1.45,'YXZ')
  }
 }
 pose(0,0,true)
 // 玩家和跑向栏杆的同学使用活动髋膝，常驻同学保留合批模型。
 const frame=animatedLegs?new Float32Array(31):null
 // 身体正面是局部 +Z，座位朝向已是世界角。本人、同伴和相机共用这一次定位。
 function sit(x,floor,z,direction,bench,external=false){
  root.rotation.y=direction
  root.position.set(x,floor,z)
  root.translateZ(bench?-.082:-.063)
  if(!external&&seatedShirt.visible&&seatedShirt.userData.bench===bench)return
  head.visible=clothes.visible=external
  book.visible=basketball.visible=false
  chest.position.y=.835;chest.rotation.set(0,0,0)
  seatedShirt.visible=!external
  seatedShirt.userData.bench=bench
  seatedShirt.position.z=bench?0:-.032
  // 长椅面高 63.75 cm，双脚向前伸。教室座面较低，收膝避开课桌横档，鞋底落地。
  const hipY=(bench?.6375:.472)/root.scale.y+.101
  base.position.set(0,hipY-.8,0)
  for(const {s,hip,knee,leg,ankle} of legs){
   const k=bench?-.69+s*.048:.23+s*.04
   const kneeY=bench?hipY-.028:.34*Math.cos(k)-.018*Math.sin(k)+.09
   const h=Math.atan2(.018,.37)-Math.acos((hipY-kneeY)/Math.hypot(.37,.018))
   hip.rotation.set(h,bench?s*.133:0,0,'YXZ')
   knee.rotation.set(k-h,0,0)
   leg.rotation.set(0,0,0)
   ankle.rotation.set((bench?-.26:0)-k,s*.085,0)
  }
  for(const arm of arms){
   const s=arm.s
   // 书本的位置随课桌改变，双手沿桌沿朝内放，给书堆留出空间。
   const wrist=bench?new V(s*(.109*tw+.044),.083,.174+s*.012):
    new V(s*.177,.82/root.scale.y-hipY-.035,.168+s*.004)
   const elbow=bench?new V(s*.47,-.38,-.86):new V(s*.87,-.18,-.55)
   solve(arm,wrist,elbow,[bench?1.66:1.55,-s*(bench?.165:1.32),s*.05])
  }
 }
 function locomotion(t,state){
  head.visible=clothes.visible=!state.firstPerson
  seatedShirt.visible=!!state.firstPerson
  sampleMotion(frame,t,state)
  const {flight,bend}=state
  const air=Math.sin(pi*flight)
  book.visible=basketball.visible=false
  for(const e of eyes)e.scale.y=Math.max(.08,Math.min(1,Math.abs((t+.85)%3.4-.14)*16))
  const rest=state.quiet?0:(1-state.weight)*(1-air)
  const breath=rest*Math.sin(t*1.87),lean=state.lean||0
  chest.position.y=.835+.0036*breath
  chest.rotation.set((frame[1]-.12)*.76+.008*breath,frame[2]*.72+.021*rest*Math.sin(t*.84),frame[3]*.55-lean,'YXZ')
  if(state.carrying)chest.rotation.y*=.2
  head.rotation.set(-.67*chest.rotation.x+.014*breath,-.75*chest.rotation.y+.063*rest*Math.sin(t*.7)+lean*1.3,-.7*chest.rotation.z)
  const inverse=chest.quaternion.clone().invert()
  const direction=i=>new V().fromArray(frame,i).normalize()
  let support=0
  for(const {s,hip,knee,leg,ankle} of legs){
   leg.rotation.set(0,s*.102,-s*.008)
   ankle.rotation.y=0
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
   arm.x=arm.x*.78+s*.011*breath;arm.z+=.022*rest*Math.sin(t*1.38+.4*s)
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
 function hangingWrist(side,out){
  const arm=arms.find(a=>a.s===side)
  root.parent.worldToLocal(arm.upper.getWorldPosition(out))
  out.y-=.546*root.scale.y
 }
 function carry(side,target){
  const arm=arms.find(a=>a.s===side)
  const wrist=chest.worldToLocal(root.parent.localToWorld(target))
  // 提环上另有握紧的手，普通摊开的手掌不能叠在上面。
  if(arm.hand.visible){
   arm.upper.name='提桶上臂';arm.fore.name='提桶小臂';arm.hand.name='提桶手腕'
   arm.hand.visible=false
  }
  solve(arm,wrist,new V(-.09*side,-.28,-.57),[0,0,0])
 }
 return {root,pose,run,sit,locomotion,head,chest,cradle,base,legs,arms,clothes,solve,shoulderOffset:.211*tw*root.scale.x,hangingWrist,carry,dispose(){root.traverse(o=>o.geometry?.dispose());mat.dispose();for(let c of Object.values(variants))c.dispose()}}
}

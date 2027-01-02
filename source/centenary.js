import * as T from 'three'
import {paper} from './materials.js'
import {welcomeInk} from './art/homeInk.js'
import {PI,TAU,flagCourt,flagTrees,eastTablet} from './data.js'

const v=p=>new T.Vector3(...p),up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1)
const kai='"STXingkai","KaiTi","STKaiti","Kaiti SC","Noto Serif SC",serif'
const song='"Songti SC","SimSun","Noto Serif SC",serif'
function word(c,str,x,y,size,w,colour,style=kai,align='center'){
 c.save();c.font='bold '+size+'px '+style;c.textBaseline='middle'
 c.textAlign=align;c.fillStyle=colour;c.fillText(str,x,y,w);c.restore()
}
function crest(ctx,x,y,r){
 ctx.save();ctx.translate(x,y)
 ctx.fillStyle='#f6d484'
 for(let u=0;u<5;u++){ctx.rotate(TAU/5);ctx.beginPath();ctx.ellipse(0,-r*.475,r*.246,r*.436,0,0,TAU);ctx.fill()}
 ctx.restore()
}
function silhouette(ctx,x,y,s,c='#f9d681'){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 ctx.strokeStyle=c;ctx.lineWidth=2.1
 for(let i of [-1,1]){
  ctx.save();ctx.scale(i,1)
  ctx.strokeRect(66,0,31,112);ctx.strokeRect(71,3,5,107);ctx.strokeRect(82,3,5,107)
  ctx.beginPath();ctx.moveTo(97,27);ctx.lineTo(181,60);ctx.lineTo(181,112);ctx.lineTo(0,112)
  ctx.moveTo(66,13);ctx.lineTo(0,23)
  ctx.moveTo(125,111);ctx.lineTo(169,141);ctx.lineTo(0,141);ctx.stroke()
  ctx.restore()
 }
 ctx.beginPath();ctx.arc(0,93,34,PI,TAU);ctx.lineTo(34,112);ctx.lineTo(-34,112);ctx.lineTo(-34,93);ctx.stroke()
 ctx.restore()
}
function vermilion(c,w,h){
 const fill=c.createLinearGradient(0,0,w*.48,h)
 for(const [u,v] of [[0,'#f8552c'],[.45,'#cf2a17'],[.8,'#af190e'],[1,'#8a1007']])fill.addColorStop(u,v)
 c.fillStyle=fill;c.fillRect(0,0,w,h)
}
function ornaments(g,seed){
 // 合批悬灯、瓦片、灌木和灯带。坐标使用各景物自己的正面。
 const groups=new Map(),box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,9),bulb=new T.SphereGeometry(1,14,9)
 const clay=new T.MeshLambertMaterial({color:0xffffff,emissive:0x8c6539}),red=new T.MeshLambertMaterial({color:0xffffff,emissive:0xaf1e09})
 const brass=new T.MeshPhongMaterial({color:0xffffff,specular:0xffedcc,shininess:26,emissive:0xba7724})
 const silk=new T.MeshLambertMaterial({color:0xd3381f,emissive:0xf51203})
 const light=new T.MeshBasicMaterial({color:0xffffff}),emitted=[[clay,0,.259],[red,.11,.83],[silk,.08,.681],[brass,.13,.95]]
 let root=new T.Matrix4(),rotation=new T.Quaternion(),unit=new T.Quaternion()
 function at(x,z,a,fn,scale=1,height=0){
  const prior=root,R=rotation
  const local=new T.Quaternion().setFromAxisAngle(up,a)
  root=root.clone().multiply(new T.Matrix4().compose(v([x,height,z]),local,v([scale,scale,scale])))
  rotation=rotation.clone().multiply(local)
  fn()
  root=prior;rotation=R
 }
 const point=p=>v(p).applyMatrix4(root)
 function put(geo,material,col,p,scale,q=unit){
  const kind=geo.id+'|'+material.id
  if(!groups.has(kind))groups.set(kind,{geo,material,list:[]})
  groups.get(kind).list.push([new T.Matrix4().compose(v(p),q,v(scale)).premultiply(root),new T.Color(col)])
 }
 const block=(p,s,c,m=clay,q=unit)=>put(box,m,c,p,s,q)
 const ball=(p,s,c,m=clay)=>put(bulb,m,c,p,s)
 const column=(p,s,c,m=clay)=>put(cyl,m,c,p,s)
 function line(a,b,r=.014,col=0x815038,mat=clay){
   const u=v(a),b1=v(b),l=u.distanceTo(b1)
   if(l<1.e-5)return
   put(cyl,mat,col,u.clone().lerp(b1,.5).toArray(),[r,l,r],new T.Quaternion().setFromUnitVectors(up,b1.sub(u).normalize()))
 }
 const glowP=[],glowS=[],glowC=[]
 function halo(p,r,col){
   glowP.push(...point(p).toArray());glowS.push(r*root.getMaxScaleOnAxis());glowC.push(...new T.Color(col).toArray())
 }
 function tube(a,b,r=.029,c=0xffbb63){
   line(a,b,r,c,light)
   const u=v(a),q=v(b),n=Math.ceil(u.distanceTo(q)/.36)
   for(let k=0;k<n;k++)halo(u.clone().lerp(q,(k+.5)/n).toArray(),r*25,c)
 }
 function lantern(x,y,z,h=1.162,s=.445){
   column([x,y+h*.5,z],[.009,h,.009],0xa67a48)
   ball([x,y,z],[s,.874*s,s],0xffffff,silk)
   for(let k of [-1,1])column([x,y+k*.83*s,z],[s*.422,s*.162,s*.422],0xedaf31,brass)
   column([x,y-1.214*s,z],[s*.091,.64*s,s*.091],0xffffff,silk)
   column([x,y-1.082*s,z],[s*.103,.121*s,s*.103],0xfbc54d,brass)
   if(s>.34)for(let k=0;k<10;k++){
    const a=k*TAU/10
    const p=t=>[x+s*1.005*Math.cos(t)*Math.cos(a),y+s*.87*Math.sin(t),z+s*1.005*Math.cos(t)*Math.sin(a)]
    for(let j=0;j<6;j++)line(p(-1.14+j*.38),p(-.76+j*.38),.006,0xe78919,brass)
   }
   halo([x,y,z+s*.62],s*4.8,0xf42409)
 }
 // 长短不一的垂灯收在树冠下方，平日隐藏。
 function grove(x,y,z,w,d,count){
  for(let j=0;j<count;j++){
   let a=x+(seed()-.5)*w,b=z+(seed()-.5)*d,u=y+seed()*1.47,h=.32+seed()*.88
   if(j%4===1)lantern(a,u-h,b,h+1.15,.15+seed()*.148)
   else{
    line([a,u+1.48,b],[a,u,b],.005,0x553c2d)
    tube([a,u,b],[a,u-h,b],.0135,seed()>.5?0xfff9d6:0xffe99c)
   }
  }
 }
 function garden(x,z,w){
   block([x,.211,z],[w,.262,.7],0x45332a)
   for(let j=0;j<Math.ceil(w*3.8);j++){
     let a=x-w*.5+j*.267,b=z+(seed()-.5)*.26
     column([a,.236,b],[.142,.239,.142],0x3f2b23)
     ball([a,.366,b],[.214,.147,.18],j%2?0x687526:0x626e2d)
     for(let i=0;i<3;i++)ball([a+seed()*.21-.11,.471+seed()*.069,b+seed()*.19-.097],[.085,.089,.082],[0xfa9c26,0xbd2415,0xf27525][(i+j)%3],red)
   }
 }
 function cut(poly,z,depth,c,mat=red){
   let a=new T.Shape(poly.map(p=>new T.Vector2(...p)))
   let geo=new T.ExtrudeGeometry(a,{steps:1,depth,bevelEnabled:false})
   put(geo,mat,c,[0,0,z],[1,1,1])
 }
 function sign(x,y,z,w,h,W,H,fn,factor=.89){
   let map=paper(W,H,fn)
   const m=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.012,depthWrite:false})
   m.userData.free=true
   let node=new T.Mesh(new T.PlaneGeometry(w,h),m)
   node.position.copy(point([x,y,z]));node.quaternion.copy(rotation);node.scale.setScalar(root.getMaxScaleOnAxis())
   g.add(node);emitted.push([m,1,factor])
   return map
 }
 const tick={value:0},intensity={value:0}
 function points(pos,array,spec,fragmentShader,additive=true){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   for(let [k,[value,size]] of Object.entries(array))geo.setAttribute(k,new T.Float32BufferAttribute(value,size))
   const mat=new T.ShaderMaterial({
    uniforms:{tick,intensity},vertexShader:spec,fragmentShader,transparent:true,
    blending:additive?T.AdditiveBlending:T.NormalBlending,depthWrite:false
   })
   const o=new T.Points(geo,mat)
   o.frustumCulled=false;g.add(o)
 }
 function finish(){
   points(glowP,{size:[glowS,1],tint:[glowC,3]},
    'attribute float size;attribute vec3 tint;varying vec3 hue;void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(559.*size/max(-eye.z,.2),1.,158.);hue=tint;}',
    'varying vec3 hue;uniform float intensity;void main(){float t=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(hue*intensity,.41*t*t*t);}')
   for(let {geo,material,list} of groups.values()){
     const obj=new T.InstancedMesh(geo,material,list.length)
     list.forEach(([matrix,col],idx)=>{obj.setMatrixAt(idx,matrix);obj.setColorAt(idx,col)})
     obj.castShadow=material!==light;obj.receiveShadow=material===clay;g.add(obj)
   }
   g.userData.tick=t=>{tick.value=t%13044}
   g.userData.lighting=dark=>{
     intensity.value=dark
     for(let [mat,a,b] of emitted){
       if(mat.emissive)mat.emissiveIntensity=a+dark*(b-a)
       else mat.color.setScalar(a+dark*(b-a))
     }
   }
 }
 return {at,point,put,block,ball,column,line,halo,tube,lantern,grove,garden,cut,sign,brass,red,light,points,finish}
}

export function historyWall(){
 const g=new T.Group()
 g.name="东大门 · 百年校史墙"
 const {at,block,line,red,sign,tube,finish}=ornaments(g)
 at(190,-9,PI/2,()=>{
  // 门旁一段青瓦校史墙，横匾沿用照片从右向左的读法。
  at(eastTablet.x,eastTablet.z,0,()=>{
   const w=eastTablet.width
   block([0,1.383,0],[w,2.605,.491],0x807461)
   block([0,.353,.078],[w+.36,.476,.564],0xab9880)
   for(let i=0;i<86;i++){
    let x=-w*.5+(i+.5)*w/86
    line([x,2.88,-.469],[x,2.695,.518],.131,0x51534c)
    if(i%2)block([x,2.364,.261],[.21,.164,.04],0x272421)
   }
   for(let i of [-1,1])for(let h of [.71,2.2,2.551]){
    block([i*w*.249,h,.331],[w/2,.083,.172],0x938370)
   }
   block([0,1.45,.374],[15.48,1.423,.16],0x6c1d18,red)
   sign(0,1.45,.461,15.48,1.405,2048,192,(c,w,h)=>{
    const gold='#ffdc94'
    for(let [n,x] of [['华 芳 年 百',438],['香 书 雅 樟',1610]])word(c,n,x,108,142,803,gold)
    silhouette(c,1024,17,.811);word(c,'1923',918,91,26,68,gold,'serif')
    word(c,'2023',1130,91,26,68,gold,'serif')
    word(c,'江西省大余中学 建校100周年',1024,162,22,322,gold)
   })
   for(let i of [-1,1]){
    block([i*9.526,1.454,.311],[3.118,1.312,.103],0x43362b)
    sign(i*9.526,1.454,.38,3,1.28,416,192,(c,w,h)=>{
      word(c,i===1?'怀朴寻道':'守正出新',w/2,h/2,66,350,'#e6cf9b')
    },.59)
   }
   for(let y of [.202,2.726])tube([-w*.5,y,.615],[w*.5,y,.615],.021,0xffe8b6)
  })
 })
 finish()
 return g
}

export function fair(g,seed){
 const {at,point,put,block,ball,column,line,halo,tube,lantern,grove,garden,cut,sign,brass,red,light,points,finish}=ornaments(g,seed)
 // 从城上路面向东大门，临时门架包住门内通道，右侧是“欢迎校友回家”。
 at(190,-9,PI/2,()=>{
  for(let s of [-1,1]){
    cut([[s*5.392,.108],[s*3.872,.108],[s*2.382,4.656],[s*3.662,5.643]],1.829,.47,0xbd211a)
    lantern(s*1.646,3.49,2.101,.795,.367)
    for(let z of [1.17,-1.17]){
     tube([-6.38+s*1.126,2.829,z],[-6.38+s*1.126,13.75,z],.033)
     for(let y of [10.931,11.62,13.75])tube([-7.506,y,z],[-5.254,y,z],.026)
    }
    for(let y of [10.931,11.62,13.75])tube([-6.38+s*1.126,y,1.17],[-6.38+s*1.126,y,-1.17],.026)
   }
  cut([[-4.247,4.215],[4.247,4.215],[3.543,5.674],[-3.543,5.674]],1.823,.49,0xbc2219)
  let logo=sign(0,4.938,2.35,6.954,1.36,1536,300,(c,w,h)=>{
   c.shadowColor='#373135';c.shadowOffsetX=1;c.shadowOffsetY=6;c.shadowBlur=12
   word(c,'樟雅书香 百年芳华',878,158,148,1224,'#f4ffff')
   crest(c,140,146,98)
  },1.13)
  const badge=document.querySelector('#emblem')?.getAttribute('href')
  if(badge?.startsWith('data:')){
   let stamp=new Image()
   stamp.onload=()=>{const c=logo.image.getContext('2d');c.clearRect(0,0,257,299);c.drawImage(stamp,18,24,244,244);logo.needsUpdate=true}
   stamp.src=badge
  }
  for(let i=0;i<9;i++)halo([-3.161+i*.756,4.95,2.376],1.53,0x9bbcfc)
  tube([4.455,3.778,2.53],[11.763,3.778,2.53],.032)
  for(let x of [4.453,11.765])tube([x,3.774,2.53],[x,3.774,-4.32])
  tube([-15.34,2.85,1.275],[-6.32,2.85,1.275],.024,0xfff4ce)
  for(let x of [5.636,11.466])tube([x,.13,1.977],[x,3.325,1.977],.023)
  for(let i=0;i<3;i++)tube([4.744+i*2.082,3.26,1.09],[5.68+i*2.082,3.26,1.09],.049,0xd4f1ff)
  sign(10.906,1.013,1.872,.52,.356,320,224,(c,w,h)=>{
    c.fillStyle='#154275';c.fillRect(0,0,w,h);c.lineWidth=6;c.strokeStyle='#fcfaf0';c.strokeRect(11,11,w-22,h-22)
    word(c,'城 上 路',160,59,38,270,'#fff','sans-serif');word(c,'81',160,144,105,250,'#fff','serif')
  })
  const home=9.027
  block([home,1.931,3.2],[6.965,3.613,.124],0xbf2214,red)
  sign(home,1.934,3.288,6.96,3.6,1536,800,(c,w,h)=>{
   vermilion(c,w,h);silhouette(c,710,414,2.66,'#620c0961')
   crest(c,100,88,47)
   word(c,'江西省大余中学  建校100周年',174,73,45,700,'#fcebcf',kai,'left')
   word(c,'The 100th Anniversary of Jiangxi Dayu High School',174,115,23,731,'#f9dfb9','serif','left')
   word(c,'WELCOME HOME',510,299,45,546,'#fff9dd','sans-serif')
   word(c,'欢迎校友',510,400,109,563,'#fff2ca',song)
   welcomeInk(c,1106,362,514)
   word(c,'1923',165,704,92,213,'#f3c26e','serif')
   word(c,'2023',1362,704,92,213,'#f3c26e','serif')
  },.715)
  garden(home,3.708,6.84)
  grove(-13.616,5.032,2.43,6.311,3.4,47)
  grove(9.778,5.301,3.685,7.452,2.536,70)
  // 校史墙常设，只有树上的灯串随校庆布置。
  at(eastTablet.x,eastTablet.z,0,()=>grove(0,4.306,.05,21.84,3.677,128))
 })
 // 面对旗台，左侧金色五瓣花，中央展开的书页，右侧镂空年号。
 const size=flagCourt.width/11.84
 at(flagCourt.x,flagCourt.z,PI+flagCourt.angle,()=>{
  at(0,.35,0,book,size,.545-.25*size)
 })
 function book(){
  block([0,.516,.98],[11.77,.544,1.57],0x982119,red)
  for(let i of [-1,1]){
   for(let j=2;j>=0;j--){
    const edge=i*(2.824+j*.71)
    const h=5.016-j*.62
    cut([[0,.78],[edge,.78],[edge,h],[0,h-.811]],.773-j*.189,.13,j===0?0xde2f17:j===1?0xb22010:0x811609)
   }
  }
  sign(0,2.702,.93,5.588,2.797,1152,576,(c,w,h)=>{
   word(c,'江西省大余中学 建校100周年',w/2,105,72,981,'#ffecb6')
   word(c,'The 100th Anniversary of Jiangxi Dayu High School',w/2,174,38,978,'#fff0cd','serif')
   silhouette(c,w/2,243,2.18,'#870e0866')
  })
  const petal=new T.Shape()
  petal.moveTo(0,0);petal.bezierCurveTo(.17,.101,.582,.64,.274,1.004)
  petal.bezierCurveTo(.18,1.155,0,1.235,-.247,1.04)
  petal.bezierCurveTo(-.523,.77,-.374,.316,0,0)
  const petalG=new T.ExtrudeGeometry(petal,{depth:.073,bevelEnabled:true,bevelThickness:.022,bevelSize:.02,bevelSegments:2})
  for(let i=0;i<5;i++){
   let a=i*TAU/5
   put(petalG,brass,0xffc84d,[-4.311-.142*Math.sin(a),2.109+.142*Math.cos(a),1.112],[.862,1.082,1],new T.Quaternion().setFromAxisAngle(axis,a))
  }
  for(let x of [3.266,5.127])column([x,1.919,.906],[.041,2.284,.041],0xe19d47,brass)
  sign(4.243,2.062,1.074,2.988,2.32,768,590,(c,w,h)=>{
   c.shadowColor='#54222a';c.shadowOffsetY=6;c.shadowOffsetX=3
   word(c,'1923–2023',384,118,193,760,'#ffce49','serif')
   word(c,'怀朴寻道',384,335,154,738,'#ff653b',song)
   word(c,'守正出新',384,504,155,738,'#ffce49',song)
  },1.16)
  for(let i=0;i<6;i++){
   let x=-4.7+i*1.84
   ball([x,.837,1.572],[.119,.084,.129],0x221818)
   halo([x,.938,1.317],2.165,0xff8327)
   line([x,.88,1.587],[x,.94,1.484],.084,0xffea99,light)
  }
 }
 for(const [i,[x,z]] of flagTrees.entries())grove(x,4.76,z,3.91,3.98,i?42:33)
 // 环形水池的喷头按固定初速和重力算出抛物线。分段的水滴顺着弧线下落。
 let drops=[],flows=[],lengths=[]
 at(140,-10,PI/2,()=>{
  for(let i=0;i<32;i++){
    let a=TAU*i/32,r=5.88,low=.841,apex=[3.37,1.83,2.734,1.61][i%4]
    const target=i%2?4.929:3.229,end=i%2?.63:1.264
    let speed=Math.sqrt(19.62*(apex-low))
    let d=(speed+Math.sqrt(19.62*(apex-end)))/9.81
    let p=t=>[(r+(target-r)*t)*Math.cos(a),low+speed*d*t-4.905*(d*t)**2,(r+(target-r)*t)*Math.sin(a)]
    for(let j=0;j<29;j++){
      let t=j/29
      if(t<.49)line(p(t),p(t+.031),.013-t*.008,0xffe7a8,light)
    }
    for(let j=0;j<33;j++){
      let start=point(p(0)),u=point(p(1)).sub(start)
      drops.push(...start.toArray());flows.push(u.x+(seed()-.5)*.22,speed*d,u.z+(seed()-.5)*.22)
      lengths.push(d,(j+seed()*.99)/33,seed()*.085-.042)
    }
    let s=r+.163
    halo([Math.cos(a)*s,.867,Math.sin(a)*s],1.527,0xffce67)
    ball([Math.cos(a)*s,.761,Math.sin(a)*s],[.089,.098,.089],0xffda7a,light)
  }
  for(let j=0;j<4;j++){
    let r=4.52-.702*j
    const p=a=>[r*Math.cos(a),.789+j*.268,r*Math.sin(a)]
    for(let i=0;i<8;i++)tube(p(i*PI/4),p((i+1)*PI/4),.022,0xffdd89)
  }
 })
 points(drops,{speed:[flows,3],params:[lengths,3]},
  'attribute vec3 speed,params;uniform float tick;varying float bright;void main(){float t=fract(tick/params.x+params.y);vec3 p=position+speed*t;p.y-=4.905*pow(t*params.x,2.0);p.x+=params.z*t;p.y+=params.z*t;vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(20./(-eye.z),1.,6.);bright=.54+params.z*6.;}',
  'varying float bright;uniform float intensity;void main(){float mask=1.-smoothstep(.19,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(.83,.94,1.),vec3(1.,.848,.48),intensity),mask*bright);}',false)
 return {line,lantern,finish}
}

import * as T from 'three'
import {colors} from './profile.js'

const {lerp,clamp}=T.MathUtils,pi=Math.PI,tau=pi*2
const blend=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),f).getHex()

// 按面部曲率铺眼睑和唇形。改脸型、眼距或下巴时五官仍贴在皮肤表面。
export function surface(cols,rows,point,paint){
 const xyz=[],ix=[],rgb=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows
  xyz.push(...point(u,v))
  if(paint){const c=paint(u,v);rgb.push(c.r,c.g,c.b)}
  if(i&&j){
   const b=j*(cols+1)+i
   ix.push(b-cols-2,b-cols-1,b,b-cols-2,b,b-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 if(paint)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
export function features(tool,parent,q,asleep=false){
 const {mesh,ball,curve,joint}=tool
 const skin=colors.skin[q.skin],hair=colors.hair,iris=colors.iris
 const lash=blend(hair,'#150f1c',.72),brow=blend(hair,'#2f2127',.36)
 const lip=blend(skin,'#862f37',.74),rose=blend(skin,'#d64e48',.47),white='#fffaf0'
 const width=[1,1.044,1.03,.98,.968][q.shape],jaw=[1,1.096,1.146,.89,.985][q.shape]
 const chin=[1,.936,1,.993,1.096][q.shape]+(q.chin-50)*.00165
 const bridge=[.011,.019,.014][q.nose],tip=[.012,.013,.017][q.nose]
 const center=(q.spacing-50)*.00016+.057,cy=-.022,sz=1+(q.eyeSize-50)*.00355
 const xface=[[-.166,.005,.018,.045],[-.162,.036,.054,.034],[-.147,.067,.085,.026],
  [-.121,.096,.113,.016],[-.097,.122,.13,.009],[-.072,.139,.14,.004],
  [-.04,.148,.146,.001],[.012,.15,.148],[.061,.145,.142],[.101,.128,.126],
  [.14,.096,.099],[.166,.046,.054],[.17,.003,.005]]
  .map(([y,w,d,z=0])=>{
   const k=T.MathUtils.smoothstep(-y,.052,.168)
   return [y*(1+k*(chin-1)),w*lerp(width,jaw,k),d,z]
  })
 // 一条沿纵剖面的光滑曲线控制脸颊、下颌和鼻梁的起伏。
 const curveAt=(y,k)=>{
  let i=1
  while(i<xface.length-1&&y>xface[i][0])i++
  const a=xface[Math.max(0,i-2)],b=xface[i-1],c=xface[i],d=xface[Math.min(i+1,xface.length-1)]
  const r=c[0]-b[0],t=clamp((y-b[0])/r,0,1)
  const m=(c[k]-a[k])*r/(c[0]-a[0]),n=(d[k]-b[k])*r/(d[0]-b[0])
  return b[k]+t*(m+t*(3*(c[k]-b[k])-2*m-n+t*(m+n+2*(b[k]-c[k]))))
 }
 const bulge=(x,y)=>{
  const ridge=.56*bridge*Math.exp(-(x*x/.000119+(y+.035)**2/.00079))
  const nose=bridge*Math.exp(-(x*x/(tip*tip)+(y+.052)**2/.000117))
  const cheeks=.0048*Math.exp(-(((Math.abs(x)-.081)/.039)**2+((y+.062)/.029)**2))
  const lips=.0038*Math.exp(-(x*x/.0018+(y+.094)**2/.00048))
  const orbit=.0034*Math.exp(-(((Math.abs(x)-center)/.044)**2+((y-cy)/.021)**2))
  return ridge+nose+cheeks+lips-orbit
 }
 const depth=(x,y)=>curveAt(y,3)+curveAt(y,2)*Math.sqrt(Math.max(0,1-(x/curveAt(y,1))**2))+bulge(x,y)
 const p=(x,y,h=.0012)=>[x,y,depth(x,y)+h]
 const skinColor=new T.Color(skin),cheekColor=new T.Color(rose),shadow=new T.Color('#9c5d58')
 const chinY=xface[0][0],top=.17
 const head=surface(56,39,(u,v)=>{
  const a=tau*u,y=lerp(chinY,top,v),x=curveAt(y,1)*Math.sin(a),c=Math.cos(a)
  return [x,y,curveAt(y,3)+curveAt(y,2)*c+(c>0?bulge(x,y):0)]
 },(u,v)=>{
  const y=lerp(chinY,top,v),x=curveAt(y,1)*Math.sin(tau*u)
  const shade=.17*(1-T.MathUtils.smoothstep(y,-.164,-.11))+.13*T.MathUtils.smoothstep(y,.039,.1)
  const blush=Math.exp(-(((Math.abs(x)-.089)/.033)**2+((y+.059)/.021)**2))
  return skinColor.clone().lerp(cheekColor,Math.cos(tau*u)>.25?blush*(q.style?.79:.54):0).lerp(shadow,shade)
 })
 // 缝合正中一列法线，鼻梁在转头或侧光下也保持连续。
 const normals=head.attributes.normal
 for(let j=0;j<=39;j++){
  const a=j*57,b=a+56,n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize()
  for(const i of [a,b])normals.setXYZ(i,n.x,n.y,n.z)
 }
 mesh(parent,head,skin)
 const eyes=[]
 for(const s of [-1,1]){
  if(!asleep)ball(parent,skin,s*.148*width,-.022,0,.027,.04,.024,-.19,0,-s*.21)
  if(!asleep)ball(parent,blend(skin,rose,.51),s*.159*width,-.021,.013,.012,.024,.009,-.19,0,-s*.2,12)
  const cx=s*center,w=[.029,.028,.031,.03,.03][q.eyes]*sz
  const open=[.015,.019,.0104,.0138,.0144][q.eyes]*sz
  const incline=[.002,0,.002,.006,-.004][q.eyes]
  const e=joint(parent,cx,cy,0);eyes.push(e)
  const of=(u,y,h=0)=>{
   const v=asleep?-.0042+.007*u*u:y+incline*s*u
   return [w*u,v,depth(cx+w*u,cy+v)+.0018+h+.0045*(1-u*u)]
  }
  const arc=u=>Math.max(0,1-u*u)**.7
  const upper=u=>arc(u)*open,lower=u=>-arc(u)*open*.78
  if(!asleep){
   mesh(e,surface(18,4,(u,v)=>{u=u*2-1;return of(u,lerp(lower(u),upper(u),v),.0009*Math.sin(pi*v))}),white)
   const rw=open*(q.eyes===2?1.17:.885)
   const irisAt=(a,r)=>{
    const u=(Math.sin(a)*r*rw-.0006*s)/w
    return [u,clamp(Math.cos(a)*r*open*1.22+.002,lower(u)*.975,upper(u)*.982)]
   }
   const circle=(size,h,c,light)=>mesh(e,surface(22,4,(u,v)=>{
    const [x,y]=irisAt(tau*u,size*v)
    return of(x,y,h+.0011*(1-v*v))
   },(u,v)=>new T.Color(c).lerp(new T.Color(light),(.5-.5*Math.cos(tau*u))*v)),c)
   circle(1,.00142,lash,lash)
   circle(.876,.0028,blend(iris,'#1f1427',.46),blend(iris,'#edb655',.45))
   circle(.53,.0041,'#191421','#271623')
   const sparkle=(x,y,r)=>ball(e,white,...of(x,y,.0057),r,r,.0018,0,s*.36,0,9)
   sparkle(-.15,open*.43,.0037*sz);sparkle(.165,-open*.35,.00152*sz)
   curve(e,blend(skin,lash,.38),.00088,Array.from({length:8},(_,i)=>{const u=s*(.37+i*.086);return of(u,lower(u),.00055)}),8)
  }
  const edge=(i,k=0)=>of(i,upper(i)+k,.0025)
  curve(e,lash,q.style?.00225:.00187,Array.from({length:13},(_,i)=>edge(i/6-1)),18)
  if(q.style)for(let j=0;j<2;j++){
   const a=.71+.15*j,[x,y,z]=edge(s*a)
   curve(e,lash,.00155,[[x,y,z],[x+s*.004,y+.002,z],[x+s*.007,y+.005,z-.002]],4)
  }
  const line=([.0025,.0008,.006,.0034][q.brow]),tilt=[.0015,0,-.001,.006][q.brow]
  const browY=i=>cy+open+.021+.003*q.style+line*(1-i*i)+tilt*i
  mesh(parent,surface(16,3,(u,v)=>{
   const a=(u*2-1)*s
   const x=cx+(u*2-1)*.033,y=browY(a)+(v-.5)*(q.style?.008:.011)*Math.pow(1.05-u*2*s+s,.44)*Math.pow(Math.sin(pi*u),.32)
   return p(x,y,.0019)
  }),brow)
  const nx=s*tip*.64
  curve(parent,blend(skin,'#8f463e',.53),.00096,[p(nx*.61,-.059),p(nx,-.0595),p(nx*1.27,-.0585)],6)
 }
 const mouthY=-.091*lerp(1,chin,.37),span=[.029,.023,.033,.033,.021][q.mouth]
 const smile=[.007,.001,.009,.007,-.001][q.mouth]
 const lipY=u=>mouthY+u*u*smile-.0015*Math.cos(pi*u/2)
 if(q.mouth===3){
  for(const [base,h,c] of [[-.011,.015,lip],[-.004,.006,white]])mesh(parent,surface(18,2,(u,v)=>{
   const t=u*2-1
   return p(span*t,lipY(t)+(base+h*v)*(1-t*t),c===lip?.0014:.002)
  }),c)
 }else{
  mesh(parent,surface(16,2,(u,v)=>{
   const t=u*2-1
   return p(span*t,lipY(t)+(v-.5)*(.0036+.002*Math.sin(pi*u))*(1-t*t)**.34,.002)
  }),lip)
  curve(parent,blend(skin,rose,.69),.0014,[p(-.011,mouthY-.005),p(0,mouthY-.006),p(.011,mouthY-.005)],6)
 }
 if(!asleep&&q.glasses)frames(tool,parent,q,center,cy)
 return eyes
}
function frames({ball,curve},parent,q,center,y){
 const kind=q.glasses,half=kind===3,rectangle=kind===1||half
 const c=['','#252332','#524644','#48414a','#b28963','#b67a55'][kind]
 const w=rectangle?.0468:kind===4?.046:.0415,h=rectangle?.031:kind===4?.034:.039
 const x=Math.max(w+.009,center+.001),r=kind===1?.0045:kind===5?.00188:.00252
 const soften=v=>rectangle?Math.sign(v)*Math.abs(v)**.52:v
 for(const s of [-1,1]){
  const coords=Array.from({length:37},(_,i)=>{
   const a=tau*i/36
   return [s*(x+w*soften(Math.cos(a))),y+h*soften(Math.sin(a)),.175-.011*soften(Math.cos(a))]
  })
  curve(parent,c,r,half?coords.slice(0,19):coords,half?18:36)
  if(half)curve(parent,'#a6b7b9',.00135,coords.slice(18),18)
  curve(parent,c,r,[[s*(x+w),y,.164],[s*.136,y+.004,.132],[s*.156,-.001,.014],[s*.158,-.024,-.02]])
  ball(parent,'#f1cb90',s*(x+w),y,.165,r*1.5,r*1.5,r*1.5,0,0,0,9)
 }
 curve(parent,c,r,[[-(x-w),y,.186],[0,y+.006,.19],[x-w,y,.186]],9)
}

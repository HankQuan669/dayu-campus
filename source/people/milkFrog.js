import * as T from 'three'
import {sculpt,contact} from './sculpt.js'
import {poloCollar,navy} from './polo.js'
import {smooth} from '../data.js'

// 轮廓从足端往上量。肚子、肩和头连成一体，眼口随头部转向廊外。
const twist=.175
const uniform='#e4eaf3',pants='#27384d'
function body(){
 const profile=[
  [.429,.006,.01,.019],[.432,.132,.136,.021],[.452,.226,.212,.028],
  [.503,.295,.277,.032],[.603,.352,.327,.034],[.718,.384,.363,.042],
  [.846,.394,.367,.041],[.966,.374,.341,.029],[1.092,.339,.277,.011],
  [1.204,.285,.224,.004],[1.28,.227,.19,.017],[1.367,.19,.175,.035],
  [1.433,.179,.171,.054],[1.5,.172,.161,.055],[1.564,.162,.15,.046],
  [1.624,.13,.121,.037],[1.665,.077,.077,.036],[1.68,.003,.003,.032]
 ]
 const path=new T.CatmullRomCurve3(profile.map(([y,w,d])=>new T.Vector3(w,y,d)))
 const axis=new T.CatmullRomCurve3(profile.map(([y,,,z])=>new T.Vector3(0,y,z)))
 const g=new T.BufferGeometry(),v=[],colors=[],ix=[]
 const yellow=new T.Color('#ffda25'),gold=new T.Color('#ed8713'),apricot=new T.Color('#ed9954')
 const trousers=new T.Color(pants),shirt=new T.Color(uniform)
 const n=96,steps=110
 for(let j=0;j<=steps;j++){
  const {x:w,y,z:d}=path.getPoint(j/steps),center=axis.getPoint(j/steps).z
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,phi=a>Math.PI?a-2*Math.PI:a
   const tilt=smooth((y-1.14)/.305)*twist
   const x=w*Math.sin(a),z=d*Math.cos(a)+center
   v.push(x*Math.cos(tilt)+z*Math.sin(tilt),y,z*Math.cos(tilt)-x*Math.sin(tilt))
   const color=gold.clone().lerp(yellow,smooth((y-.48)/.7))
   if(y<.652)color.copy(trousers)
   else if(y<1.283-.074*Math.max(0,Math.cos(phi))**4)color.copy(shirt)
   color.lerp(apricot,.87*smooth(1-((y-1.467)/.083)**2-((Math.abs(phi)-.85)/.52)**2))
   colors.push(color.r,color.g,color.b)
   if(j<steps){
    const u=j*n+i,k=j*n+(i+1)%n
    ix.push(u,k,u+n,k,k+n,u+n)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ix);g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.83}))
 mesh.name='奶蛙 · 奶油肚皮'
 return mesh
}

export function milkFrog(){
 const {root,joint,mesh,shape,ball,curve,sweep,finish}=sculpt()
 const pear=joint(root),face=joint(pear),eyes=[]
 face.rotation.y=twist
 const hand='#695239',foot='#a36b3b',yellow='#ffc423'
 // 短袖顺着抱肚子的姿势裁，领尖和半开襟则贴合圆弧形的前胸。
 shape(pear,uniform,[[.629,.369,.348,.037],[.637,.376,.354,.037],[.673,.381,.365,.04],[.68,.376,.358,.04]],56)
 poloCollar(pear,mesh,1,[[.009,1.234,.239],[.102,1.262,.215],[.183,1.299,.154],[.221,1.319,.025],
  [.198,1.318,-.073],[.116,1.316,-.148],[0,1.314,-.175]],
  [[.117,1.131,.27],[.208,1.177,.215],[.276,1.213,.132],[.3,1.222,.007],
   [.262,1.217,-.123],[.151,1.209,-.204],[0,1.207,-.232]])
 shape(pear,navy,[[.969,.029,.01,.374],[1.03,.029,.011,.332],[1.093,.029,.011,.291],[1.155,.029,.011,.259],[1.236,.029,.011,.226]],24)
 for(const [y,z] of [[1.206,.254],[1.105,.3],[1.009,.361]])ball(pear,uniform,0,y,z,.012,.012,.007)
 for(const s of [-1,1]){
  // 从肩头自然搭到肚子上，双手相对。
  sweep(pear,yellow,[[s*.231,1.164,.003],[s*.334,1.071,.025],[s*.401,.951,.117],
   [s*.389,.879,.206],[s*.32,.866,.311],[s*.185,.861,.379]],
   [.08,.093,.086,.08,.072,.054],30,18)
  sweep(pear,uniform,[[s*.211,1.16,.003],[s*.309,1.106,.019],[s*.38,1.014,.071],[s*.403,.95,.12]],
   [.09,.11,.105,.101],20,24)
  sweep(pear,'#d8e0eb',[[s*.399,.963,.109],[s*.403,.948,.121],[s*.403,.944,.124]],
   [.103,.104,.08],6,24)
  ball(pear,hand,s*.172,.86,.39,.068,.056,.031,0,s*.49,0)
  for(let j=0;j<3;j++){
   const y=.902-.039*j,x=.089+Math.abs(j-1)*.012
   sweep(pear,hand,[[s*.164,y,.397],[s*.136,y+.003,.408],[s*x,y-.006,.417]],[.017,.018,.014],8,10)
   ball(pear,hand,s*x,y-.006,.417,.014,.014,.014)
  }
  ball(pear,hand,s*.186,.916,.371,.017,.04,.02,.04,s*.32,s*.46)
  const leg=[[s*.169,.538,.003],[s*.187,.421,-.003],[s*.208,.276,.013],[s*.234,.138,.005],[s*.243,.063,.015]]
  const widths=[.124,.119,.104,.081,.074]
  sweep(root,pants,leg,widths,24,28)
  const axis=new T.CatmullRomCurve3(leg.map(v=>new T.Vector3(...v)))
  for(const k of [-1,1]){
   const piping=widths.map((r,i)=>{
    const u=i/(widths.length-1),offset=new T.Vector3(s,0,k*.134).projectOnPlane(axis.getTangentAt(u)).normalize()
    return axis.getPointAt(u).addScaledVector(offset,r).toArray()
   })
   curve(root,'#f9fbf5',.0047,piping)
  }
  ball(root,foot,s*.25,.036,.038,.061,.036,.082,0,s*.49,0)
  for(let j=-1;j<=1;j++){
   const a=.637+j*.328
   ball(root,foot,s*(.25+.058*Math.sin(a)),.025,.055+.058*Math.cos(a),.031,.021,.092,0,s*a,0)
  }
  const eye=joint(face,s*.107,1.554,.145)
  eye.rotation.y=s*.68
  ball(eye,'#a9de68',0,0,0,.048,.049,.035)
  ball(eye,'#58b957',0,-.001,.011,.043,.044,.031)
  const pupil=joint(eye,.014,-.013,.033)
  ball(pupil,'#2a3326',0,0,0,.026,.031,.014)
  ball(pupil,'#fcffde',.006,.012,.013,.0048,.005,.002)
  eyes.push({eye,pupil})
 }
 curve(face,'#75411f',.004,[[-.084,1.471,.202],[-.049,1.465,.218],[0,1.463,.223],[.05,1.464,.217],[.084,1.471,.202]])
 finish();pear.add(body())
 contact(root,0,.003,.036,.946,.601,.48)
 for(const s of [-1,1])contact(root,s*.275,.005,.075,.26,.322,.7)
 return {root,tagY:1.839,frame(t,age,angle,still){
  const glance=still?0:smooth(age/.42)*(1-smooth((age-1.6)/.73))
  pear.scale.y=1+(still?0:Math.sin(t*2.36)*.0036)
  for(const {eye,pupil} of eyes){
   eye.scale.y=still?1:1-.94*Math.exp(-Math.pow(((t%5.1)-3.8)/.064,2))
   pupil.position.x=.014+glance*(Math.sin(angle-twist)*.014-.013)
   pupil.position.y=-.013+glance*.017
  }
 }}
}

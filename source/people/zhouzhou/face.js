import * as T from 'three'
import {surface} from '../features.js'
import {colors} from '../profile.js'
import {partedHair} from './hair.js'

const {lerp,clamp,smoothstep}=T.MathUtils,pi=Math.PI,tau=2*pi
const fall=(v,s)=>Math.exp(-((v/s)**2))
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()

// 洲洲的正脸从太阳穴到两颊相对平直，过了下颌角再收窄，颏尖偏平。
// 每一圈按高度、半宽、前后半径和深度偏移给出，正面沿 +Z。
const sections=[
 [-.177,.002,.004,.083],[-.174,.032,.031,.070],[-.164,.054,.051,.061],
 [-.143,.081,.076,.043],[-.118,.102,.102,.024],[-.092,.116,.118,.014],
 [-.055,.126,.129,.007],[-.021,.132,.135,.003],[.010,.131,.139,0],
 [.048,.131,.141,-.002],[.084,.129,.139,-.004],[.124,.115,.121,-.005],
 [.156,.084,.089,-.006],[.177,.048,.052,-.006],[.186,.002,.003,-.006]
]
function section(y,k){
 let i=1
 while(i<sections.length-1&&sections[i][0]<y)i++
 const a=sections[Math.max(0,i-2)],b=sections[i-1],c=sections[i],d=sections[Math.min(sections.length-1,i+1)]
 const h=c[0]-b[0],t=clamp((y-b[0])/h,0,1)
 const u=(c[k]-a[k])*h/(c[0]-a[0]),v=(d[k]-b[k])*h/(d[0]-b[0])
 return lerp(b[k],c[k],t*t*(3-2*t))+t*(1-t)*(u*(1-t)-v*t)
}

function relief(x,y){
 const ax=Math.abs(x)
 const bridge=.017*fall(x,.0135)*fall(y+.018,.051)
 const tip=.022*fall(x,.018)*fall(y+.050,.0165)
 const wing=.009*fall(ax-.017,.009)*fall(y+.056,.0105)
 const cheek=.008*fall(ax-.073,.036)*fall(y+.041,.036)
 const orbit=.0044*fall(ax-.051,.033)*fall(y-.004,.017)
 const brow=.0033*fall(ax-.055,.038)*fall(y-.034,.014)
 const philtrum=.0014*fall(ax-.006,.003)*fall(y+.080,.011)
 const mouth=.006*fall(x,.038)*fall(y+.099,.021)
 const chin=.007*fall(x,.042)*fall(y+.143,.019)
 return bridge+tip+wing+cheek-orbit+brow+philtrum+mouth+chin
}
const depth=(x,y)=>section(y,3)+section(y,2)*Math.sqrt(Math.max(0,1-(x/section(y,1))**2))+relief(x,y)
const point=(x,y,e=.0012)=>[x,y,depth(x,y)+e]
function cheeks({mesh,ball,curve},head,skin){
 const base=new T.Color(skin),warm=new T.Color('#d47868'),shade=new T.Color('#a96654')
 const rows=74,cols=104
 // 将较多的横向采样留给正面的鼻翼和眼窝。
 const longitude=u=>tau*u-.54*Math.sin(tau*u)
 const at=v=>lerp(-.177,.186,v)
 const g=surface(cols,rows,(u,v)=>{
  const a=longitude(u),y=at(v),x=section(y,1)*Math.sin(a),f=Math.cos(a)
  return [x,y,section(y,3)+section(y,2)*f+smoothstep(f,0,.36)*relief(x,y)]
 },(u,v)=>{
  const a=longitude(u),y=at(v),x=Math.abs(section(y,1)*Math.sin(a)),f=Math.max(0,Math.cos(a))
  const flush=.19*fall(x-.082,.035)*fall(y+.047,.028)+.14*fall(x,.021)*fall(y+.052,.017)
  const ao=.15*smoothstep(y,.06,.12)+.16*(1-smoothstep(y,-.173,-.138))
   +f*(.145*fall(x-.05,.037)*fall(y-.012,.019)+.105*fall(x,.023)*fall(y+.064,.007))
  return base.clone().lerp(warm,flush*f).lerp(shade,ao)
 })
 const normals=g.attributes.normal
 for(let j=0;j<=rows;j++){
  const i=(cols+1)*j,n=new T.Vector3().fromBufferAttribute(normals,i).add(new T.Vector3().fromBufferAttribute(normals,i+cols)).normalize()
  for(const k of [i,i+cols])normals.setXYZ(k,n.x,n.y,n.z)
 }
 mesh(head,g,skin)
 for(const s of [-1,1]){
  const rose=mix(skin,'#c86956',.42)
  ball(head,skin,s*.133,-.023,-.002,.024,.043,.022,-.23,0,-s*.19,22)
  ball(head,rose,s*.142,-.023,.012,.011,.028,.008,-.23,0,-s*.2)
  curve(head,skin,.0038,[[s*.132,-.044,.016],[s*.147,-.024,.018],[s*.148,-.011,.018],[s*.139,-.006,.019]],12)
  curve(head,'#ac685b',.00108,[point(s*.009,-.0617,.0006),point(s*.014,-.061,.0006),point(s*.0178,-.062,.0006)],8)
 }
}

// 唇角固定在颊面上。开口时下唇沿颏部曲面滑动，避免整片嘴唇平移。
function mouth({mesh,curve,joint},head,skin){
 const wide=.038,lip=t=>-.103+.0021*t*t+.0006*t-.0009*fall(t,.22)
 const edge=t=>Math.pow(Math.max(0,1-t*t),.72)
 const mid=Array.from({length:21},(_,i)=>{const t=i/10-1;return point(wide*t,lip(t),.0017+.0024*edge(t))})
 mesh(head,surface(32,5,(u,v)=>{
  const t=u*2-1,h=.0061+.0023*fall(Math.abs(t)-.24,.2)
  return point(wide*t,lip(t)+h*v*edge(t),.0012+.0024*edge(t)*Math.cos(pi*v/2))
 },(u,v)=>new T.Color(mix(skin,'#913d3d',.69)).multiplyScalar(.92+.12*Math.sin(v*pi))),'#b76c61')
 curve(head,'#693b39',.00092,mid,24)
 function shape(name,color,coords){
  const geo=a=>surface(32,5,(u,v)=>{
   const t=u*2-1,e=edge(t),gap=e*(.00045+.014*a*e)
   const [y,d]=coords(t,e,gap,v)
   return point(wide*t,lip(t)+y,d)
  })
  const closed=geo(0),open=geo(1)
  for(const k of ['position','normal'])closed.morphAttributes[k]=[open.attributes[k]]
  closed.morphAttributes.position[0].name='Speak'
  // 单独的节点保留口型变形，其他五官仍按头部合批。
  const part=mesh(joint(head),closed,color)
  part.name=name
 }
 shape('Mouth','#57262a',(t,e,g,v)=>[g*(v-1),.0016+.0021*e])
 shape('LowerLip',mix(skin,'#c9655d',.65),(t,e,g,v)=>[(v-1)*.0087*e-g,.00128+.0024*e*Math.sin(pi*v/2)])
}

function eye({mesh,ball,curve,joint},head,s,skin){
 const cx=s*.050,cy=.0015,w=.026
 const lid=joint(head,cx,cy,0)
 lid.name=s<0?'Eye_R':'Eye_L'
 const edge=t=>Math.max(0,1-t*t)**.8
 const upper=t=>.0099*edge(t)*(1-.13*s*t),lower=t=>-.0064*edge(t)
 const pos=(t,h,e)=>{
  const y=h+.0018*t*s
  return [w*t,y,depth(cx+w*t,cy+y)+e+.0045*edge(t)]
 }
 mesh(lid,surface(24,5,(u,v)=>{
  const t=u*2-1
  return pos(t,lerp(lower(t),upper(t),v),.00186+.00064*Math.sin(pi*v))
 }),'#fff9ed')
 // 虹膜裁在上下眼睑之间，眨眼时眼白、瞳孔、眼线和高光一起闭合。
 const disc=(r,h,fill,glow)=>mesh(lid,surface(28,5,(u,v)=>{
  const t=(-s*.0008+r*Math.sin(tau*u)*v)/w
  return pos(t,clamp(.0012+r*Math.cos(tau*u)*v,lower(t)*.97,upper(t)*.99),h+.00054*(1-v*v))
 },(u,v)=>new T.Color(fill).lerp(new T.Color(glow),(.5-.5*Math.cos(tau*u))*v)),fill)
 disc(.0109,.00272,'#352221','#2c2222')
 disc(.00955,.00354,'#201a1d','#895338')
 disc(.00562,.00428,'#131421','#211d25')
 ball(lid,'#fffefc',...pos(-.129,.0045,.0051),.00245,.00245,.001,0,s*.36,0,10)
 ball(lid,'#ddcdb3',...pos(.155,-.003,.00475),.00096,.00096,.00072,0,0,0,8)
 const arc=(k,h=0)=>Array.from({length:17},(_,i)=>{const t=i/8-1;return pos(t,k(t)+h,.00282)})
 curve(lid,'#332324',.00144,arc(upper),20)
 curve(lid,mix(skin,'#633b32',.53),.00089,arc(lower),20)
 curve(lid,mix(skin,'#904d41',.43),.00078,arc(upper,.0049).slice(2,15),14)
 // 眉头较平，眉峰落在镜框上缘的外侧。
 mesh(head,surface(22,4,(u,v)=>{
  const t=(u*2-1)*s,falloff=Math.pow(Math.sin(pi*u),.39)
  const x=cx+(u*2-1)*.036,y=.031+.0043*(1-t*t)-.0017*t-.0033*t**4
  return point(x,y+(v-.5)*(.0079-.0035*t)*falloff,.00166)
 },(u,v)=>new T.Color('#291e20').multiplyScalar(.96+.28*v)),'#342828')
 return lid
}

// 细钛色圆角方框。中央鼻桥高于瞳孔，铰链与镜脚从上缘沿颞部向后收。
function spectacles({curve,ball,mesh,joint},head){
 const graphite='#484145',edge='#807570',light='#c5bab0'
 const side=v=>Math.sign(v)*Math.abs(v)**.56
 const lens=(s,a,r=1)=>{
  const u=side(Math.cos(a)),v=side(Math.sin(a))
  return [s*(.056+r*u*(.046+.0017*v)),.001+.027*v*r+.0007*u*r,
   .1563-.0112*u*r+.0018*v*r-.0026*u*u*r*r]
 }
 for(const s of [-1,1]){
  const pane=mesh(joint(head),surface(56,5,(u,v)=>lens(s,u*tau,v)),'#bbe3ef')
  pane.name=s<0?'Lens_R':'Lens_L'
  Object.assign(pane.material,{roughness:.19,transparent:true,opacity:.055,depthWrite:false,side:T.DoubleSide})
  const pts=Array.from({length:57},(_,i)=>lens(s,i*tau/56))
  curve(head,graphite,.00173,pts.slice(0,29),32)
  curve(head,edge,.00132,pts.slice(28),32)
  curve(head,light,.00054,pts.slice(5,21).map(([x,y,z])=>[x,y+.00095,z+.0014]),17)
  const hinge=lens(s,.35)
  curve(head,graphite,.0024,[hinge,[s*.111,.015,.131],[s*.127,.015,.088],[s*.142,.014,.032],[s*.144,.009,-.001]],20)
  curve(head,'#26222b',.00324,[[s*.141,.014,.039],[s*.145,.014,.014],[s*.144,.008,-.006],[s*.141,-.017,-.027]],10)
  ball(head,edge,s*.106,.014,.139,.0042,.0031,.0035,0,s*.42,0,12)
  ball(head,light,s*.106,.015,.142,.0017,.0011,.0009,0,s*.52,0,9)
  curve(head,edge,.00127,[[s*.011,.0005,.164],[s*.013,-.008,.156],[s*.011,-.013,.152]],7)
  ball(head,'#e1b6a2',s*.012,-.014,.15,.0026,.0063,.003,0,.16,s*.28,12)
 }
 curve(head,graphite,.00208,[[-.0106,.010,.1658],[-.006,.013,.169],[0,.0139,.1698],[.006,.013,.169],[.0106,.010,.1658]],14)
}
export function portrait(tool,parent,q){
 const skin=colors.skin[q.skin]
 parent.name='Portrait'
 cheeks(tool,parent,skin)
 mouth(tool,parent,skin)
 const eyes=[-1,1].map(s=>eye(tool,parent,s,skin))
 spectacles(tool,parent)
 partedHair(tool,parent)
 return eyes
}

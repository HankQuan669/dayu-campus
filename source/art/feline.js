import * as T from 'three'
import {sculpt} from '../people/sculpt.js'
import {coat} from './catCoat.js'

const {sin,cos,PI,max,min}=Math
// 沿脊柱的截面可分别改变肩、腰和后腿。蜷睡时胸腔沿圆弧绕回，不压扁行走姿势。
function spine(rows,fur,bulk){
 const curve=new T.CatmullRomCurve3(rows.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'catmullrom',.46)
 const ring=32,n=56,data=[],indices=[],up=new T.Vector3(0,1,0),p=new T.Vector3()
 for(let i=0;i<=n;i++){
  const t=i/n,a=curve.getPoint(t),tangent=curve.getTangent(t)
  const right=new T.Vector3().crossVectors(up,tangent).normalize(),normal=up
  const u=t*(rows.length-1),i0=min(Math.floor(u),rows.length-2)
  const span=k=>T.MathUtils.lerp(rows[i0][k],rows[i0+1][k],u-i0)
  const w=span(3)*bulk,h=span(4)
  for(let j=0;j<ring;j++){
   const angle=j*2*PI/ring
   p.copy(a).addScaledVector(right,w*cos(angle)).addScaledVector(normal,h*sin(angle))
   data.push(p.x,p.y,p.z)
   if(i<n){
    const k=i*ring+j,m=i*ring+(j+1)%ring
    indices.push(k,m,k+ring,m,m+ring,k+ring)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex(indices);g.computeVertexNormals()
 fur.paint({geometry:g},(x,y,z,i)=>fur.body(Math.floor(i/ring)/n,cos(i*2*PI/ring),sin(i*2*PI/ring)))
 return g
}
const standing=[
 [0,.198,-.241,.001,.001],[0,.202,-.225,.053,.061],[0,.198,-.207,.072,.084],[0,.192,-.164,.087,.098],
 [0,.193,-.091,.078,.085],[0,.189,-.036,.076,.084],[0,.191,.044,.082,.093],[0,.2,.109,.08,.097],
 [0,.207,.151,.072,.088],[0,.225,.18,.06,.071],[0,.247,.2,.046,.053],[0,.258,.219,.004,.006]
]
const curled=[
 [-.121,.084,.138,.001,.001],[-.139,.089,.104,.064,.073],[-.157,.1,-.008,.09,.097],
 [-.096,.113,-.107,.104,.102],[-.02,.111,-.132,.104,.104],[.06,.109,-.125,.1,.105],
 [.121,.105,-.076,.099,.1],[.147,.1,-.012,.084,.093],[.146,.094,.04,.076,.08],
 [.096,.09,.071,.071,.078],[.053,.087,.086,.026,.046]
]
const seated=[
 [0,.109,-.169,.002,.001],[0,.105,-.147,.065,.078],[0,.107,-.102,.092,.103],
 [0,.124,-.054,.088,.109],[0,.177,-.01,.081,.111],[0,.229,.025,.073,.097],
 [0,.259,.057,.072,.088],[0,.275,.085,.065,.062],[0,.306,.108,.045,.045],[0,.326,.123,.004,.003]
]
export function feline(id='tabby',pose='walk'){
 const fur=coat(id),{base,cream,dark,iris}=fur
 const {root,joint,ball,mesh,shape,curve,sweep,finish}=sculpt()
 const curledUp=pose==='curl',loaf=pose==='loaf',stretch=pose==='stretch',side=pose==='side'
 const sleep=curledUp||loaf||stretch||side,sit=pose==='sit'
 const arch=pose==='arch',low=pose==='crouch',stare=arch||low,ginger=id==='orange'
 const furWidth=ginger?1.135:arch?1.078:1
 const back=joint(root)
 let forms=curledUp?curled:sit?seated:standing.map(([x,y,z,w,h],i)=>{
  const arching=max(0,1-((z+.022)/.237)**2)
  if(stretch||side)return [x,.093+(y-.19)*.72,z*1.04,w*1.13,h*.943]
  if(loaf)return [x,.099+(y-.19)*1.1,z*.876,w*1.13,h*.953]
  if(arch)return [x,y+.092*arching-.013,z*.925,w,h+arching*.024]
  if(low)return [x,y-.071-.092*z,z*1.016,w*1.16,h*.935]
  return [x,y,z,w,h]
 })
 mesh(back,spine(forms,fur,furWidth),base)
 const muzzle=joint(root,...(curledUp?[-.019,.112,.082]:sit?[0,.345,.128]:side?[.018,.123,.237]:stretch?[0,.112,.228]:loaf?[0,.166,.179]:low?[0,.171,.243]:arch?[0,.252,.204]:[0,.27,.231]))
 const face=shape(muzzle,base,[[-.062,.005,.009,.018],[-.054,.039,.046,.012],[-.036,.061,.059,.009],
 [-.026,.072,.06,.004],[-.014,.077,.064],[-.004,.079,.066],[.008,.078,.065],[.018,.075,.062],[.026,.071,.06],
 [.032,.067,.057],[.04,.063,.051],[.048,.056,.045],[.054,.047,.038],[.061,.032,.025],[.065,0,0]],46)
 fur.face(face)
 const nose=id==='black'?'#3d343b':fur.stripe&&!ginger?'#98584b':'#df8885'
 const mask=id==='black'?'#2f3034':cream,ink='#19191d'
 const ears=[],eyes=[]
 for(let s of [-1,1]){
  const ear=joint(muzzle,s*.048,.034,-.003)
  const skin=id==='calico'?(s<0?'#30282a':'#d48237'):id==='white'?base:dark
  shape(ear,skin,[[-.015,.034,.026],[.002,.032,.022],[.021,.024,.017,-.004,s*.006],[.057,.006,.005,-.013,s*.016],[.061,0,0,-.012,s*.016]],13)
  shape(ear,id==='black'?'#945c5d':'#d79285',[[.004,.018,.005,.018],[.017,.014,.004,.014,s*.004],[.044,.001,.002,-.001,s*.013]],11)
  ears.push(ear)
  const eye=joint(muzzle,s*.032,.002,.0575)
  eye.rotation.set(0,.39*s,.133*s,'YXZ')
  eyes.push(eye)
  if(!sleep){
   ball(eye,ink,0,0,0,.0185,.014,.006)
   ball(eye,iris,0,-.0008,.001,.016,.012,.007)
   ball(eye,'#151718',0,.0003,.006,stare?.0046:.0078,.011,.0035,0,0,0,14)
   ball(eye,'#fffff2',-.004,.005,.009,.0033,.0029,.0015,0,0,0,8)
   ball(eye,'#fffdda',.006,-.004,.008,.0013,.001,.001,0,0,0,6)
  }
  curve(muzzle,id==='black'?'#121116':ink,sleep?.0024:.00195,[
   [s*.016,sleep?.002:.008,.064],[s*.028,sleep?-.003:.014,.062],[s*.047,sleep?-.0004:.013,.052],[s*.056,.004,.041]
  ],8)
  if(fur.stripe){
   curve(muzzle,cream,.003,[[s*.018,.015,.061],[s*.031,.02,.055],[s*.052,.018,.043]],7)
   for(let j=0;j<2;j++)curve(muzzle,dark,.0029,[[s*(.052+j*.003),-.011-j*.012,.05],[s*.067,-.009-j*.011,.036],[s*.076,.001-j*.012,.016]],7)
  }
  ball(muzzle,mask,s*.015,-.027,.065,.023,.0185,.019,0,0,0,17)
  for(let k=0;k<3;k++){
   const d=(k-1)
   curve(muzzle,id==='white'?'#b3a99c':'#e9dfce',.00049,[[s*.027,-.026+d*.005,.076],[s*.057,-.024+d*.011,.084],[s*.093,-.031+d*.018,.087],[s*(.112-.008*k),-.041+d*.024,.08]],8)
   ball(muzzle,id==='black'?'#0f1016':'#826d63',s*(.019+k*.003),-.032+k*.0053,.082,.00125,.00125,.00125,0,0,0,5)
  }
  curve(muzzle,ink,.00124,[[0,-.033,.078],[s*.011,-.039,.078],[s*.024,-.038,.072]],6)
 }
 const jaw=stare?joint(muzzle,0,-.034,.051):muzzle
 if(stare){
  ball(jaw,mask,0,-.011,.006,.022,.012,.018,0,0,0,14)
  ball(jaw,'#482626',0,-.004,.012,.018,.006,.014,0,0,0,12)
  ball(jaw,'#dd827d',0,-.003,.021,.011,.004,.007,0,0,0,10)
 }else ball(jaw,mask,0,-.045,.057,.022,.012,.018,0,0,0,14)
 shape(muzzle,nose,[[-.027,.002,.002,.082],[-.018,.0115,.005,.082],[-.015,.009,.004,.082]],12)
 curve(muzzle,ink,.0014,[[0,-.024,.083],[0,-.031,.082],[0,-.034,.079]],5)
 const tailOrigin=curledUp?[-.154,.079,.029]:sit?[0,.065,-.114]:side||stretch?[0,.082,-.199]:loaf?[0,.102,-.16]:arch?[0,.212,-.167]:low?[0,.12,-.195]:[0,.217,-.199]
 const tail=joint(root,...tailOrigin)
 const tailPath=curledUp?
  [[0,0,0],[-.02,-.025,.069],[.036,-.032,.129],[.111,-.033,.151],[.213,-.037,.14],[.309,-.031,.103]]:
  sit?[[0,0,0],[-.086,-.031,-.058],[-.149,-.045,.036],[-.145,-.044,.178],[-.088,-.041,.254],[.011,-.04,.278]]:
  side||stretch?[[0,0,0],[-.062,-.048,-.105],[-.173,-.058,-.094],[-.204,-.059,.003],[-.199,-.056,.092],[-.174,-.054,.138]]:
  loaf?[[0,0,0],[-.089,-.034,-.057],[-.128,-.062,.008],[-.114,-.07,.126],[-.106,-.064,.219],[-.081,-.058,.275]]:
  arch?[[0,0,0],[0,-.02,-.103],[.01,-.068,-.178],[.009,-.128,-.24],[.055,-.154,-.291],[.111,-.13,-.307]]:
  low?[[0,0,0],[-.066,.007,-.082],[-.148,-.013,-.081],[-.177,-.062,-.003],[-.177,-.073,.077],[-.148,-.057,.12]]:
  [[0,0,0],[-.01,.057,-.093],[-.012,.159,-.139],[.02,.255,-.157],[.065,.307,-.141],[.088,.293,-.115]]
 const factor=arch?1.54:sleep?1.28:1
 const tube=sweep(tail,base,tailPath,[.021,.024,.024,.023,.019,.013].map(r=>factor*r),54,12)
 fur.tail(tube,54)
 ball(tail,fur.stripe||id==='calico'?dark:base,...tailPath.at(-1),.014*factor,.014*factor,.014*factor,0,0,0,12)
 const legs=[]
 function paw(p,x,y,z){
  const sole=joint(p,x,y,z)
  fur.leg(ball(sole,base,0,.016,0,.027,.018,.032,0,0,0,12),'paw')
  for(let j=-1;j<=1;j++)ball(sole,fur.foot,j*.014,.012,.018+.004*(1-Math.abs(j)),.011,.012,.015,0,0,0,9)
  return sole
 }
 for(let s of [-1,1]){
  if(curledUp){ball(root,cream,-.051,.035,.101,.085,.036,.045);paw(root,-.077,.025,.116);break}
  if(sit){
   // 后腿收在两侧，前腿直立，尾尖落在脚前。
   fur.leg(ball(root,base,s*.069,.088,-.052,.058,.088,.096,.35),'upper')
   fur.leg(ball(root,base,s*.082,.031,-.008,.033,.03,.092),'lower')
   paw(root,s*.083,.003,.057)
   const fore=joint(root,s*.037,0,.096)
   fur.leg(shape(fore,base,[[.017,.019,.022,.018],[.06,.02,.021,.014],[.137,.023,.026,0],[.192,.031,.03,-.011],[.225,.039,.04,-.018],[.25,.021,.024,-.016]],16),'upper')
   paw(root,s*.037,.002,.129)
   continue
  }
  if(stretch||side){
   const dx=side?.048+.037*s:s*.04,reach=side?.245+.031*s:.345+.022*s
   fur.leg(ball(root,base,s*.069,.057,-.15,.057,.057,.099,.22),'upper')
   paw(root,s*.096,.003,-.073)
   const from=[s*.051,.085,.111]
   fur.leg(sweep(root,base,[from,[s*.063+.014,.045,.16],[dx,.031,reach-.049],[dx,.024,reach]],[.039,.029,.02,.017]),'lower')
   paw(root,dx,.002,reach)
   continue
  }
  if(loaf){ball(root,cream,.038*s,.038,.136,.033,.036,.065);paw(root,.034*s,.004,.179);continue}
  for(let front of [false,true]){
   const height=low?.116:arch?.221:.197,z=front?(low?.17:.133):(low?-.146:arch?-.125:-.155)
   const top=joint(root,s*(front?.044:.047)*furWidth,height,z)
   const half=height*.45
   const knee=front?-.016:.021
   const w=front?.043:.054
   const upper=shape(top,base,[[-half-.021,.019,.02,knee],[-half,.028,.03,knee],
    [-half*.6,w*.82,w*1.03,knee*.48],[-.016,w,w*1.18],[.028,w*.9,w],[.049,w*.6,w*.65],[.057,w*.31,w*.33],[.059,0,0]],15)
   fur.leg(upper,'upper')
   const bottom=joint(top,0,-half,knee)
   const len=height-half-.024
   const ankle=front?(low?.091:.028):low?-.032:-.029
   const lower=shape(bottom,base,[[-len-.012,.017,.02,ankle],[-len,.02,.022,ankle],
    [-len*.8,.018,.02,ankle*.76-(front?0:.021)],[-len*.61,.019,.02,ankle*.53-(front?0:.032)],
    [-len*.42,.019,.021,ankle*.41-(front?0:.026)],[-len*.21,.022,.026,ankle*.22],
    [0,.025,.026],[.016,.02,.02],[.021,.008,.008]],14)
   fur.leg(lower,'lower')
   const sock=['socks','tuxedo','calico','orange'].includes(id)
   if(sock)ball(bottom,fur.foot,0,-len+.013,ankle*.87-(front?0:.012),.0203,.031,.021,-(front?-.25:.58),0,0,14)
   const pad=paw(bottom,0,-len-.024,ankle+.007)
   legs.push({top,bottom,pad,s,front,half,len,ankle,height,knee})
  }
 }
 finish()
 root.name=id+' · '+pose
 const initial=muzzle.position.clone()
 function frame(t,phase=0,stride=0,look=0,hiss=0,flinch=0,reach=0){
  const breath=sin(t*2.08),sway=sin(t*1.73)
  back.scale.y=1+.014*breath+(arch?.048:-.022)*flinch+.023*reach
  const nod=.007*cos(phase*2)*stride
  back.position.y=nod
  muzzle.position.copy(initial);muzzle.position.y+=.0024*breath+nod*.66
  if(side)muzzle.rotation.set(.18,-.36,.77+.014*sway,'YXZ')
  else if(stretch)muzzle.rotation.set(.47+.022*breath,-.071,-.1,'YXZ')
  else if(curledUp)muzzle.rotation.set(.32,-.793,-.37,'YXZ')
  else{
   muzzle.rotation.set((loaf?.39:sit?-.105:low?-.073:arch?-.04:.04)+.023*breath+.045*stride*cos(phase)-.105*hiss,look+.052*sin(t*.91),.033*sway,'YXZ')
   if(stare){
    jaw.rotation.x=.55*hiss
    jaw.position.y=-.034-.009*hiss
    muzzle.position.z+=.027*hiss-.032*flinch
    muzzle.position.y+=.018*flinch+.008*hiss+.013*Math.abs(look)
    muzzle.rotation.x+=.109*flinch-.222*Math.abs(look)
   }
  }
  for(let i=0;i<2;i++){
   const s=2*i-1
   ears[i].rotation.set(stare?-.41-.24*hiss-.24*flinch+.27*Math.abs(look):loaf?-.24:0,.2*s*sway,s*((stare?-.82:sleep?-.4:-.14)-.07*sin(3.3*t+i)*max(0,cos(t*.7+i))))
   eyes[i].scale.y=(stare?.71:1)*min(1,max(.046,Math.abs((t+1.49)%4.33-.16)*13))
  }
  if(!sleep&&!sit){
   tail.rotation.y=(arch?.32:low?.13:.44)*sin(2.9*t+phase*.16)
   if(stare)tail.rotation.y+=(arch?.47:-.36)*(flinch-hiss)
   tail.rotation.x=stare?.09*breath+.19*hiss:.08*stride*sin(phase)+.087*sway
  }
  for(const {top,bottom,pad,s,front,half,len,ankle,height,knee} of legs){
   if(stare){
    // 肩部只轻抬，探爪的主要位移来自肘腕。其余三足留在地上。
    if(front&&s===(arch?-1:1)){
     top.position.y=height+(low?.031:.018)*reach
     top.rotation.x=(low?1.12:.83)*reach
     bottom.rotation.x=(low?.33:.52)*reach-top.rotation.x
     pad.rotation.x=-bottom.rotation.x-top.rotation.x-.19*reach
    }
    continue
   }
   const tick=phase+(s<0?PI:0)+(front?0:PI*.77)
   const lift=.038*max(0,sin(tick))*stride
   const footZ=-.071*stride*cos(tick)
   top.rotation.x=-(-.36*cos(tick)+(front?.23:-.18)*max(0,sin(tick)))*stride
   bottom.rotation.x=-(footZ+Math.sin(top.rotation.x)*(len+half))/len
   pad.rotation.x=-bottom.rotation.x-top.rotation.x
   const r=bottom.rotation.x+top.rotation.x
   top.position.y=lift+half*cos(top.rotation.x)+knee*sin(top.rotation.x)+(len+.024)*cos(r)+(ankle+.007)*sin(r)
  }
 }
 frame(0)
 return {root,frame}
}

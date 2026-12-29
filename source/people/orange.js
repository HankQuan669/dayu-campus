import * as T from 'three'
import {sculpt,contact} from './sculpt.js'
import {loft} from './figure.js'

// 圆脸和口鼻连成一条轮廓，鼻尖的颜色沿脸颊向外过渡。
function snout(head){
 const g=loft([
  [-.294,.003,.003,.099],[-.286,.105,.107,.105],[-.253,.201,.2,.105],
  [-.212,.268,.271,.095],[-.162,.322,.315,.081],[-.091,.366,.35,.067],
  [-.023,.378,.344,.043],[.038,.363,.329,.023],[.103,.338,.31,.007],
  [.17,.3,.278,.003],[.235,.239,.224],[.28,.166,.159],[.305,.092,.093],[.312,.002,.002]
 ],64)
 const p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const r=Math.hypot(x/.36,(y+.122)/.178)
  const blend=T.MathUtils.smoothstep(z,.065,.24)*(1-T.MathUtils.smoothstep(r,.79,1.15))
  const sun=new T.Color('#ffd45a').lerp(new T.Color('#ff9527'),blend)
  colors.push(sun.r,sun.g,sun.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const node=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,emissive:'#240f00'}))
 head.add(node)
}

export function orange(){
 const {root,joint,ball,curve,sweep,shape,finish}=sculpt()
 const gold='#ffd45a',warm='#f9b642',orange='#f17a22',dark='#401d1d',white='#fffaf1'
 const belly=joint(root,0,.302),head=joint(belly,0,.506,.018),fruit=joint(head,0,.29,-.01)
 const arms=[],eyes=[]
 // 从裤脚到脸颊下缘共用圆弧轮廓，头直接枕在肩上。
 shape(root,orange,[[.097,.117,.109],[.108,.17,.147],[.13,.21,.186,.003],[.161,.242,.217,.006],
  [.199,.267,.243,.008],[.244,.284,.261,.011],[.283,.291,.269,.013],[.306,.291,.269,.014]],48)
 shape(root,'#fa912b',[[.283,.291,.269,.013],[.292,.296,.274,.014],[.307,.297,.275,.014],[.316,.292,.27,.015]],48)
 shape(belly,gold,[[-.021,.285,.267,.014],[.018,.291,.27,.015],[.058,.292,.271,.015],
  [.099,.287,.266,.014],[.138,.278,.257,.013],[.174,.263,.244,.012],[.21,.244,.225,.011],
  [.24,.221,.2,.01],[.272,.19,.178,.008],[.309,.137,.134,.005],[.35,.055,.05]],48)
 for(const s of [-1,1]){
  ball(root,warm,s*.143,.075,.027,.106,.077,.132)
  ball(root,orange,s*.138,.166,.002,.122,.088,.176)
  ball(root,'#ff8b2d',s*.139,.112,.001,.107,.027,.156)
  const arm=joint(belly,s*.21,.206,.027);arms.push(arm)
  sweep(arm,gold,[[0,0,0],[s*.059,-.04,.025],[s*.084,-.109,.052],[s*.092,-.173,.082]],[.057,.071,.068,.056])
  ball(arm,gold,s*.092,-.173,.082,.063,.066,.06)
  ball(arm,warm,s*.062,-.161,.124,.028,.038,.027)
  for(const j of [-1,0,1])ball(arm,gold,s*(.093+j*.025),-.211+.004*Math.abs(j),.103,.019,.026,.022)
  ball(head,gold,s*.289,.194,-.011,.07,.094,.05,0,-s*.43,-s*.71)
  ball(head,'#f3a03a',s*.299,.201,.02,.043,.059,.024,0,-s*.43,-s*.71)
  const eye=joint(head,s*.135,.104,.291);eyes.push(eye)
  eye.rotation.y=s*.417;eye.rotation.x=-.215
  ball(eye,white,0,0,0,.052,.056,.022,0,0,0,28)
  ball(eye,'#43282c',-s*.004,0,.013,.043,.048,.02)
  ball(eye,'#241d24',-s*.004,.005,.02,.038,.04,.018)
  ball(eye,'#fffaf1',-.015,.022,.037,.012,.012,.005)
  ball(eye,'#fff7d9',.016,-.012,.037,.005,.005,.003)
  ball(head,'#ed8222',s*.234,-.075,.325,.041,.017,.009,.13,s*.693,.08)
 }
 // 微笑和露出的一点门牙。
 const smile=joint(head,0,-.147,.397)
 smile.rotation.x=.29
 ball(smile,dark,0,-.009,0,.073,.037,.014)
 curve(smile,dark,.006,[[-.077,.015,-.011],[-.054,.01,.003],[0,.013,.009],[.054,.01,.003],[.077,.015,-.011]])
 ball(smile,'#e57263',0,-.031,.01,.033,.011,.005)
 ball(smile,white,0,.011,.013,.027,.015,.006)
 shape(fruit,'#ff8718',[[0,.046,.041],[.009,.073,.069],[.033,.097,.091],[.078,.114,.107],[.124,.109,.103],[.157,.088,.082],[.18,.051,.05],[.177,.023,.02],[.171,.002,.002]])
 curve(fruit,'#624423',.009,[[0,.168,0],[.006,.201,-.006],[.001,.22,-.017]])
 ball(fruit,'#4f953b',.062,.214,.006,.074,.018,.033,-.29,-.17,.334,22)
 curve(fruit,'#94bb4a',.003,[[.009,.196,0],[.066,.219,.029],[.119,.233,.022]])
 ball(fruit,'#9ac547',-.022,.188,.006,.036,.011,.016,.07,.33,-.23)
 finish()
 snout(head)
 contact(root,0,.006,0,.98,.745,.55)
 for(const s of [-1,1])contact(root,s*.13,.007,.039,.282,.345,.67)
 let smoothDir=0,then=0
 return {root,tagY:1.485,frame(t,age,angle,still){
  const time=still?1:t
  const greet=!still&&age>=0&&age<2.6?Math.sin(age/2.6*Math.PI):0
  const dt=Math.min(.115,Math.max(0,t-then));then=t
  const turn=T.MathUtils.clamp(angle,-1.15,1.15)
  smoothDir=still?0:T.MathUtils.lerp(smoothDir,turn,1-Math.exp(-dt*6))
  belly.position.y=.302+Math.sin(2.67*time)*.004
  belly.rotation.y=smoothDir*.36
  head.rotation.set(-.14-.09*greet+.037*Math.sin(time*1.9),smoothDir*.64,.051*Math.sin(1.49*time)-.067*greet)
  fruit.rotation.z=.041*Math.cos(time*2.71)+greet*.09*Math.sin(t*8)
  const blink=1-.948*Math.pow(Math.max(0,Math.cos(1.641*time+.4)),186)
  for(const eye of eyes)eye.scale.y=blink
  smile.scale.y=1+greet*(.56+.28*Math.cos(t*16))
  arms[0].rotation.z=-.105-greet*(1.55+.23*Math.sin(time*10))
  arms[0].rotation.x=-greet*.35
  arms[1].rotation.z=.06+.085*Math.sin(2.67*time)
 }}
}

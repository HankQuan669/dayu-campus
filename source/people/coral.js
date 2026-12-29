import * as T from 'three'
import {sculpt,contact} from './sculpt.js'
import {roseSkirt} from './roseSkirt.js'

const hair='#292433',lock='#393244',ink='#241e2a',skin='#f8c6a4',cheek='#f09b89'
const silk='#fff1d8',trim='#e0c6a4',wine='#a0293b',gold='#cf9342',pearl='#fff9ef'

// 眼镜靠镜框下沿和两条收拢的镜腿支在桌上。两侧铰链一前一后折叠。
function foldedGlasses({root,joint,curve,ball}){
 const black='#15151c',rim=joint(root,-.222,.7915,.216)
 rim.name='折好的黑框眼镜'
 rim.rotation.y=-.102
 const front=joint(rim,0,.0029,0)
 front.rotation.x=-.69
 const lenses=[]
 const edges=[[.009,.033],[.018,.04],[.052,.041],[.068,.038],[.069,.023],[.062,.004],[.041,0],[.02,.003],[.012,.014]]
 for(const s of [-1,1]){
  const path=edges.map(([x,y])=>[s*x,y,0])
  curve(front,black,.00285,[...path,path[0],path[1]],42)
  const lens=new T.Shape(path.map(([x,y])=>new T.Vector2(x,y)))
  lenses.push(lens)
  curve(front,'#dee7ea',.0009,[[s*.024,.032,.001],[s*.03,.035,.001],[s*.04,.035,.001]],6)
  ball(front,black,s*.07,.035,0,.007,.005,.004,0,0,0,12)
  ball(front,'#c7beb2',s*.071,.035,.0038,.002,.0014,.001,0,0,0,10)
  const dz=s*.004
  curve(rim,black,.0026,[[s*.071,.03,-.023],[s*.072,.028,-.034+dz],[s*.051,.022,-.034+dz],
   [-s*.027,.012,-.031+dz],[-s*.042,.006,-.032+dz],[-s*.055,.0029,-.036+dz]],22)
  ball(rim,black,-s*.054,.003,-.036+dz,.005,.0028,.003,0,0,0,10)
 }
 curve(front,black,.0026,[[-.01,.025,0],[0,.029,.003],[.01,.025,0]],9)
 return ()=>{
  const glass=new T.MeshBasicMaterial({color:'#bbe3f8',transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
  front.add(new T.Mesh(new T.ShapeGeometry(lenses),glass))
  contact(rim,0,.0004,-.018,.209,.084,.55)
 }
}

export function coral(){
 const parts=sculpt()
 const {root,joint,ball,shape,curve,sweep,finish}=parts
 const back=joint(root,0,.587,-.357),head=joint(root,0,1.044,.052)
 function flower(g,x,y,z,size){
  for(let k=0;k<5;k++){
   const a=k*2*Math.PI/5
   ball(g,k%2?'#912139':'#bb4352',x,y+size*.57*Math.cos(a),z+size*.57*Math.sin(a),size*.18,size*.55,size*.39,a,0,0,10)
  }
  ball(g,gold,x-size*.15,y,z,size*.18,size*.25,size*.25,0,0,0,10)
 }
 // 以桌面中心为原点，面向黑板为前。坐板高 47.2 cm，台面高 79.1 cm。
 for(const s of [-1,1]){
  const x=s*.103
  ball(root,'#252334',x,.056,.128,.067,.052,.13)
  ball(root,'#453542',x,.071,.179,.065,.038,.078)
  ball(root,'#e7d7c3',x,.018,.141,.069,.016,.128)
  ball(root,'#f5e9d5',x,.101,.087,.047,.068,.055)
 }
 shape(root,'#251d2a',[[.557,.152,.126,-.35],[.627,.145,.106,-.351]])
 shape(back,silk,[[-.014,.144,.114],[.043,.146,.112],[.126,.129,.108,.008],[.196,.143,.124,.023],
  [.284,.152,.138,.077],[.348,.162,.143,.131],[.415,.167,.134,.16],[.461,.121,.103,.176],[.479,.054,.061,.188]])
 shape(back,'#382332',[[-.019,.147,.119],[.008,.15,.119],[.02,.147,.116]])
 // 立领上的金线、红花和珍珠扣。
 const collar=joint(back,0,.413,.193)
 collar.rotation.x=1.042
 shape(collar,silk,[[-.044,.119,.11],[.023,.104,.092],[.085,.094,.083],[.095,.087,.077]])
 shape(collar,trim,[[.081,.095,.084],[.087,.096,.084]])
 ball(collar,skin,0,.109,0,.076,.094,.068)
 curve(collar,gold,.0021,[[-.102,.034,.003],[-.102,.047,.027],[-.088,.058,.046],[-.068,.041,.071]])
 for(const [x,y,z,r] of [[-.104,.044,.007,.016],[-.096,.058,.032,.012],[-.081,.045,.056,.016]])flower(collar,x,y,z,r)
 // 袖子从肩头垂到肘部，左右小臂交叠。前臂底缘贴住桌面。
 for(const s of [-1,1]){
  const h=s===-1?.872:.852,z=s===-1?.034:-.025
  const arm=joint(root)
  sweep(arm,silk,[[s*.11,.991,-.205],[s*.165,.987,-.194],[s*.207,.93,-.103],[s*.223,h,z]],[.058,.084,.079,.072,.069])
  ball(arm,silk,s*.164,.986,-.177,.085,.081,.087)
  ball(arm,silk,s*.221,h,z,.079,.075,.083)
  sweep(arm,silk,[[s*.23,h,z],[s*.182,h-.004,z+.058],[s*.052,h,z+.077],[-s*.058,h,z+.072]],[.067,.072,.071,.061,.048])
  ball(arm,silk,-s*.082,h,z+.072,.055,.049,.05)
  for(const w of [.061,.102])ball(arm,trim,-s*w,h,z+.072,.005,.049,.05)
  for(let k=0;k<2;k++)ball(arm,pearl,-s*(.071+.02*k),h+.043,z+.096,.006,.006,.006)
  ball(arm,skin,-s*.134,h,z+.081,.062,.03,.044,0,.036,-s*.092)
  for(let j=0;j<4;j++)ball(arm,skin,-s*(.17+.012*Math.sin(j)),h-.006,z+.05+j*.019,.046,.015,.011,.06,0,s*.064,12)
  ball(arm,skin,-s*.141,h+.012,z+.114,.035,.016,.017)
  if(s===-1){
   curve(arm,trim,.0025,[[-.249,.94,-.104],[-.29,.886,.003],[-.281,.845,.054]])
   flower(arm,-.297,.878,.031,.016)
  }
 }
 // 左颊枕在袖子上，脸朝过道，发顶朝向黑板。
 const up=new T.Vector3(.05,.54,.84).normalize(),forward=new T.Vector3(-.82,-.48,.34).normalize()
 const right=new T.Vector3().crossVectors(up,forward).normalize()
 up.crossVectors(forward,right).normalize()
 head.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward))
 const base=head.quaternion.clone()
 shape(head,skin,[[-.154,.014,.032,.036],[-.145,.058,.076,.03],[-.118,.098,.099,.027],[-.079,.131,.134,.01],
  [-.029,.147,.147,.002],[.039,.146,.145],[.101,.123,.115],[.146,.076,.081],[.157,.004,.003]],48)
 for(const s of [-1,1]){
  ball(head,skin,s*.144,-.011,.004,.021,.039,.023)
  ball(head,cheek,s*.149,-.011,.018,.013,.022,.01)
  const eye=joint(head,s*.058,-.037,.135);eye.rotation.y=s*.405
  curve(eye,ink,.0037,[[-.027,.004,0],[-.016,-.002,.005],[0,-.006,.006],[.017,-.003,.003],[.029,.004,0]])
  curve(eye,ink,.0026,[[s*.019,-.001,.004],[s*.033,.004,0],[s*.036,.009,0]],6)
  curve(eye,lock,.0032,[[-.023,.032,.001],[0,.042,.008],[.023,.037,0]])
  ball(eye,cheek,s*.011,-.023,-.002,.023,.008,.003)
 }
 ball(head,skin,0,-.058,.139,.012,.013,.012)
 curve(head,'#a64749',.0023,[[-.016,-.091,.134],[-.004,-.092,.136],[.011,-.09,.134]])
 // 后脑与前额分开塑形，几束碎发顺着脸侧垂到袖口。
 ball(head,hair,0,.024,-.052,.162,.172,.143,0,0,0,36)
 ball(head,hair,0,.102,.006,.158,.096,.149,0,0,0,36)
 for(let i=-4;i<=4;i++){
  const x=i*.029,side=Math.abs(i)/4
  sweep(head,i%3?hair:lock,[[x*.54,.158,.042],[x,.122,.096-side*.026],[x*.99-.013,.087,.126-side*.034],
   [x*1.07-.022,.038-.029*side,.153-side*side*.062],[x*1.12-.023,.023-.029*side,.154-side*side*.06]],[.029,.035,.029,.017,.001],16,11)
 }
 for(let s of [-1,1]){
  sweep(head,hair,[[s*.108,.134,.011],[s*.144,.075,.049],[s*.146,.006,.071],[s*.139,-.052,.063],[s*.118,-.115,.071]],[.044,.037,.022,.01,.001])
  sweep(head,lock,[[s*.1,.128,.056],[s*.135,.026,.077],[s*.133,-.059,.089],[s*.111,-.112,.09]],[.019,.014,.007,.001])
 }
 // 扎带贴着后脑，发束沿着领口、肩胛和后背自然垂落。
 const pony=joint(root,0,1.193,.086)
 ball(pony,hair,.014,-.007,0,.066,.061,.077,.12,.06,0,26)
 ball(pony,wine,-.005,.004,-.048,.057,.051,.028,-.26)
 ball(pony,gold,-.06,.003,-.049,.009,.009,.007)
 const tail=[[-.006,.003,-.046],[-.018,-.014,-.116],[-.04,-.067,-.178],
  [-.062,-.109,-.248],[-.072,-.15,-.341],[-.084,-.208,-.427],
  [-.087,-.297,-.5],[-.069,-.392,-.537],[-.049,-.478,-.557]]
 const widths=[.04,.052,.054,.057,.059,.054,.043,.026,.001]
 sweep(pony,hair,tail,widths,40,22)
 for(let k=0;k<5;k++){
  const q=tail.map(([x,y,z],i)=>{
   const a=.54*k-.62+i*.044,r=widths[i]*.82
   return [x-r*Math.cos(a)+(k-2)*.019*(i/8)**3,y+r*Math.sin(a)*(1-i/8)+.026*Math.sin(k*2)*(i/8)**3,z-r*Math.sin(a)*i/8-.014*(i/8)**4]
  })
  sweep(pony,k%2?lock:'#302a39',q,[.009,.011,.013,.014,.013,.013,.012,.01,.001],35,9)
 }
 curve(pony,wine,.004,[[-.058,.003,-.049],[-.083,-.044,-.066],[-.102,-.094,-.126]])
 const addLenses=foldedGlasses(parts)
 finish()
 addLenses()
 roseSkirt(root)
 contact(root,0,.793,-.02,.667,.557,.51)
 contact(root,0,.009,.064,.486,.561,.45)
 return {root,tagY:1.424,frame(t,age,angle,still){
  const breath=still?0:Math.sin(t*1.58)
  head.position.y=1.044+.0024*breath
  head.quaternion.copy(base);head.rotateZ(breath*.01)
  back.scale.y=1+.013*breath
  pony.position.y=1.193+.0024*breath;pony.rotation.x=.006*breath
 }}
}

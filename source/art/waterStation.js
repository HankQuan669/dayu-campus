import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function waterLayout({count=2,gap=.024}={}){
 if(count!==1&&count!==2)throw RangeError('饮水机可单台或双台并排')
 if(!Number.isFinite(gap)||gap<0)throw RangeError('间距须为非负米数')
 const w=1.08,width=w*count+gap*(count-1)
 return {unit:'m',front:'+Z',up:'+Y',pivot:'floor-center',count,gap:count===1?0:gap,
  width,height:1.204,depth:.458,drainHeight:.862,
  footprint:{minX:-width/2,maxX:width/2,minZ:-.229,maxZ:.229},
  units:Array.from({length:count},(_,i)=>{
   const x=(i-(count-1)/2)*(w+gap)
   return {x,taps:[-.353,0,.353].map(a=>({x:x+a,y:1.055,z:-.021}))}
  })}
}

function display(){
 if(typeof document==='undefined')return null
 const el=document.createElement('canvas')
 el.width=512;el.height=256
 const c=el.getContext('2d')
 c.fillStyle='#171d25';c.fillRect(0,0,512,256)
 c.fillStyle='#33404a';c.fillRect(54,42,407,177)
 c.fillStyle='#101924';c.fillRect(58,46,399,169)
 c.textAlign='center'
 function print(t,x,y,n,color){c.font='600 '+n+'px sans-serif';c.fillStyle=color;c.fillText(t,x,y)}
 print('智能温控饮水设备',256,30,19,'#f8fbf8')
 const segment=(x,y,w,h)=>{
  c.fillStyle='#affbff';c.beginPath()
  c.moveTo(x+4,y);c.lineTo(x+w,y);c.lineTo(x+w-4,y+h);c.lineTo(x,y+h);c.closePath();c.fill()
 }
 for(let k=0;k<3;k++){
  const x=116+k*60
  for(let j=0;j<2;j++){
   segment(x+41,65+j*42,13,39)
   if(k)segment(x,65+j*42,13,39)
  }
  if(k){segment(x+6,58,45,9);segment(x+4,145,45,9)}
 }
 print('°C',324,88,22,'#adf5f4')
 print('水温',89,93,17,'#aedcdb');print('保温',89,128,17,'#9edbc9')
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const x=366+i*52,y=83+j*56
  c.strokeStyle='#81c1bb';c.lineWidth=2;c.beginPath();c.arc(x,y,21,0,Math.PI*2);c.stroke()
  print(['＋','－','时','设'][j*2+i],x,y+7,20,'#acf2eb')
 }
 c.fillStyle='#d33337';c.beginPath();c.arc(28,118,17,0,Math.PI*2);c.fill()
 c.fillStyle='#e4ac74';c.fillRect(79,180,14,8)
 print('加热　　 水位　　定时　　 08:00',255,192,18,'#dde8e5')
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}

// 按材质合并静态几何，保留每只水嘴的独立原点。相同机柜共享网格、数字屏与材质。
export function waterStation(options={}){
 const plan=waterLayout(options),root=new T.Group()
 root.name='直饮水机';root.userData.layout=plan
 const shell=new T.Group(),spout=new T.Group()
 const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.38})
 const chrome=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.22})
 const dark='#202932',edge='#86929c'
 const finish=(list,name,m)=>{
  const g=mergeGeometries(list,false),piece=new T.Mesh(g,m)
  for(const a of list)a.dispose()
  piece.name=name;piece.castShadow=true;piece.receiveShadow=true;return piece
 }
 const parts=[],faucet=[]
 function lay(geo,x,y,z,c,rx=0,shiny=false,batch=parts){
  const g=geo.index?geo.toNonIndexed():geo
  if(g!==geo)geo.dispose()
  g.rotateX(rx);g.translate(x,y,z)
  g.deleteAttribute('uv')
  const pos=g.attributes.position,rgb=[],paint=new T.Color(c)
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),v=pos.getY(i)
   let a=1
   if(shiny){
    const t=u*(batch===faucet?142:6.7)-.31*v
    a=.91-.134*Math.sin(t+.9)-.099*Math.cos(2*t-.38)+.054*Math.sin(t*3.65)
    if(batch===faucet)a*=.9+.32*Math.sin(1.32*t-.16)
   }
   rgb.push(Math.min(1,paint.r*a),Math.min(1,paint.g*a),Math.min(1,paint.b*a))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));batch.push(g)
 }
 function box(x,y,z,w,h,d,color,r=0,shine=false){
  lay(!r&&shine&&w>.8?new T.BoxGeometry(w,h,d,36,1,1):r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,color,0,shine)
 }
 function cyl(x,y,z,a,b,h,color,rx=0,n=16,batch=parts){
  lay(new T.CylinderGeometry(a,b,h,n),x,y,z,color,rx,true,batch)
 }
 const silver='#e4e8eb',pale='#fafafa',panel='#dfe2e5'
 // 下柜、可开启饰板的阴缝、踢脚和带橡胶垫的调平脚。
 box(0,.45,-.006,1.056,.812,.43,panel,.01,true)
 box(0,.106,.211,1.006,.117,.008,'#aab5bf',.003,true)
 box(0,.453,.211,.956,.611,.013,'#697783',.004)
 box(0,.453,.218,.952,.607,.005,silver,0,true)
 box(0,.797,.21,.967,.077,.011,silver,.002,true)
 for(const s of [-1,1]){
  box(.503*s,.452,.212,.048,.802,.019,silver,.006,true)
  box(.519*s,.452,.221,.006,.792,.0016,pale)
  for(const t of [-1,1]){
   cyl(s*.478,.026,t*.16,.022,.022,.049,'#b1bcc4')
   cyl(s*.478,.0045,t*.16,.028,.028,.009,'#464949')
  }
  // 百叶散热缝。
  for(let i=0;i<9;i++)box(.528*s,.204+i*.015,-.055,.002,.0044,.206,'#6a7782')
 }
 for(const [r,z,d,c] of [[.014,.221,.007,edge],[.011,.225,.005,pale],[.007,.228,.002,'#65737c']])cyl(.404,.456,z,r,r,d,c,Math.PI/2)
 box(.404,.456,.2288,.002,.009,.0004,dark)
 // 拉丝挡水板和收边。
 box(0,1.031,-.205,1.019,.346,.048,silver,.006,true)
 box(0,1.03,-.181,.95,.322,.001,silver,0,true)
 box(0,1.198,-.202,1.025,.012,.054,pale,.004,true)
 for(let s of [-1,1]){
  box(s*.492,1.03,-.174,.035,.339,.023,silver,.005,true)
  box(s*.48,1.03,-.1615,.006,.334,.003,edge)
 }
 // 接水盘上沿略高于冲孔格栅，水嘴正下方各有一组排水孔。
 box(0,.849,0,1.08,.027,.458,'#b1bac3',.006,true)
 box(0,.862,.012,1.043,.002,.39,'#828f99',.001)
 box(0,.864,.011,1.036,.003,.382,'#c8d0d4',0,true)
 for(const s of [-1,1]){
  box(.531*s,.862,.011,.017,.02,.435,pale,.004,true)
  box(0,.861,.218*s,1.079,.021,.019,silver,.004,true)
 }
 for(const x of [-.353,0,.353])for(let i=-6;i<=6;i++)for(const z of [-.087,.049,.152]){
  box(x+i*.021,.8657,z,.007,.0004,z===.152?.063:.101,'#4f5b62')
 }
 box(0,.846,.227,1.063,.004,.003,'#72818c')
 // 控制面板和读数。
 box(-.306,.666,.222,.276,.14,.012,dark,.005)
 const map=display()
 if(map){
  const displayMesh=new T.Mesh(new T.PlaneGeometry(.264,.132),new T.MeshBasicMaterial({map}))
  displayMesh.name='温控显示窗';displayMesh.position.set(-.306,.666,.2282);shell.add(displayMesh)
 }
 shell.add(finish(parts,'不锈钢机柜与接水盘',steel))
 // 镀铬水嘴。局部原点即出水点，接水交互可直接绑定。
 const metal=(y,z,r,R,h,c=silver,a=0,n=16)=>cyl(0,y,z,r,R,h,c,a,n,faucet)
 metal(.07,-.153,.036,.036,.014,edge,Math.PI/2)
 metal(.07,-.139,.03,.028,.018,pale,Math.PI/2)
 metal(.07,-.067,.014,.013,.14,silver,Math.PI/2)
 metal(.057,0,.023,.016,.059,silver)
 metal(.023,0,.014,.011,.035,silver)
 metal(.005,0,.013,.013,.01,edge)
 metal(.0005,0,.009,.009,.001,dark)
 metal(.092,0,.015,.021,.015,edge)
 metal(.11,0,.024,.016,.03,silver,0,12)
 metal(.129,0,.031,.024,.014,pale,0,12)
 metal(.136,0,.029,.031,.008,silver,0,12)
 for(let j=0;j<12;j++){
  const a=Math.PI/6*j
  cyl(.023*Math.sin(a),.119,.023*Math.cos(a),.003,.001,.025,j%3===0?edge:'#adb6bd',0,6,faucet)
 }
 spout.add(finish(faucet,'镀铬阀',chrome))
 for(const [i,u] of plan.units.entries()){
  const piece=shell.clone()
  piece.name='饮水机 '+(i+1);piece.position.x=u.x
  for(const [j,tap] of u.taps.entries()){
   const part=spout.clone();part.name='出水口 '+(i+1)+'-'+(j+1)
   part.position.set(tap.x-u.x,tap.y,tap.z);part.userData.outlet=true;piece.add(part)
  }
  root.add(piece)
 }
 return root
}

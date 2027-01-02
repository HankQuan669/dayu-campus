import * as T from 'three'
import {sculpt,contact} from './sculpt.js'

const tau=2*Math.PI,ink='#2b1920',honey='#ffcf79',red='#cb3943'

// 以正面为纹样中心，接缝留在背后。帽徽、围巾和表情贴合各自的曲面。
function fabric(parent,name,rows,width,height,paint){
 const cv=document.createElement('canvas')
 cv.width=width;cv.height=height
 const c=cv.getContext('2d')
 c.translate(width/2,0)
 paint(c)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:.94})
 mat.userData.free=true
 const n=72,pos=[],uv=[],indices=[],low=rows[0][0],h=rows[rows.length-1][0]-low
 for(const [j,[y,w,d,z=0]] of rows.entries()){
  for(let i=0;i<=n;i++){
   const a=(i/n-.5)*tau,k=j*(n+1)+i
   pos.push(w*Math.sin(a),y,z+d*Math.cos(a))
   uv.push(i/n,(y-low)/h)
   if(j&&i)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const surface=new T.Mesh(geo,mat)
 surface.name=name;parent.add(surface)
}

function capBand(c){
 const cloth=c.createLinearGradient(0,0,0,192)
 for(const [at,color] of [[0,'#961e2c'],[.22,'#cb2e39'],[.69,'#ed494b'],[.96,'#ca2534'],[1,'#951928']])cloth.addColorStop(at,color)
 c.fillStyle=cloth;c.fillRect(-768,0,1536,192)
 c.strokeStyle='#ff7972';c.lineWidth=1.6;c.setLineDash([5,3])
 c.beginPath();c.moveTo(-768,185);c.lineTo(768,185);c.stroke();c.setLineDash([])
 // 星徽下的三条弧线向左展开，和黑色帽字分开。
 c.fillStyle='#fffdf4'
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(25+i*4,53)
  c.quadraticCurveTo(-18+i*12,62,-47+i*25,94)
  c.lineTo(-28+i*24,94);c.quadraticCurveTo(-9+i*13,68,25+i*4,53);c.fill()
 }
 c.beginPath()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-.18,r=i%2?10:24
  c.lineTo(34+Math.sin(a)*r,45-Math.cos(a)*r)
 }
 c.fill()
 c.font='900 86px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=2.7
 c.strokeStyle=c.fillStyle='#210f1a'
 c.strokeText('学不通',0,141);c.fillText('学不通',0,141)
}

function face(c){
 const cloth=c.createLinearGradient(0,0,0,640)
 cloth.addColorStop(0,'#ffe19c');cloth.addColorStop(.47,'#ffd382');cloth.addColorStop(1,'#f6b459')
 c.fillStyle=cloth;c.fillRect(-768,0,1536,640)
 // 两侧腮红沿弧面加宽，让正面看起来仍是圆形。
 for(const s of [-1,1]){
  c.fillStyle='#f18a5c';c.beginPath();c.ellipse(182*s,182,67,51,0,0,tau);c.fill()
  c.strokeStyle='#ffb17b';c.lineWidth=6;c.lineCap='round'
  for(const i of [-1,1]){
   c.beginPath();c.moveTo(182*s+i*11-5,189);c.lineTo(182*s+i*11+5,175);c.stroke()
  }
 }
 c.strokeStyle=ink;c.lineWidth=10
 c.beginPath();c.moveTo(0,157);c.lineTo(0,196);c.stroke()
 c.beginPath();c.moveTo(-46,194);c.quadraticCurveTo(-48,237,0,237)
 c.quadraticCurveTo(48,237,46,194);c.quadraticCurveTo(0,199,-46,194)
 c.fillStyle='#fffdf4';c.fill();c.stroke()
}

export function bearBug(){
 const {root,joint,ball,mesh,curve,shape,finish}=sculpt()
 const body=joint(root),hat=joint(body,-.04,1.117,-.014),arms=[],eyes=[]
 for(const s of [-1,1]){
  ball(root,'#f8bb60',s*.204,.098,.035,.126,.101,.147,0,s*.18,0,28)
  ball(body,honey,s*.328,1.121,-.008,.124,.135,.088,0,s*.24,-s*.53,32)
  ball(body,'#ee9751',s*.332,1.118,.045,.083,.094,.044,0,s*.23,-s*.53,26)
  const eye=joint(body,s*.124,.996,.355)
  eye.rotation.set(-.285,s*.255,0)
  const dot=joint(eye),happy=joint(eye)
  ball(dot,ink,0,0,0,.032,.033,.015)
  ball(dot,'#fff2cb',-.008,.012,.014,.005,.005,.002)
  curve(happy,ink,.0125,[[-.034,-.006,0],[-.021,.008,0],[0,.014,.003],[.021,.008,0],[.034,-.006,0]])
  for(const a of [-1,1])ball(happy,ink,a*.034,-.006,0,.0125,.0125,.0125)
  eyes.push({dot,happy})
  const arm=joint(body,s*.401,.605,.118)
  arms.push(arm)
  ball(arm,honey,s*.037,-.025,.09,.104,.105,.182,.13,s*.29,0,28)
  ball(body,honey,s*.367,.366,.177,.101,.097,.154,-.34,s*.29,0,24)
 }
 // 上沿宽圆、下尖略收，鼻尖下单独留一段人中。
 shape(body,ink,[
  [.946,.001,.002,.392],[.95,.015,.011,.392],[.96,.033,.02,.388],
  [.974,.05,.025,.382],[.986,.054,.025,.376],[.997,.049,.021,.37],
  [1.003,.035,.014,.366],[1.006,.001,.002,.363]
 ],32)

 // 方形学士帽下露出两只耳朵。穗子从帽顶中央沿左边角垂下。
 hat.rotation.set(-.026,-.055,.097)
 const top=joint(hat,0,.237,-.043)
 top.rotation.y=.77
 mesh(top,new T.BoxGeometry(.741,.036,.741),'#961626')
 mesh(top,new T.BoxGeometry(.747,.021,.747),'#ce303b',0,.012)
 ball(hat,'#821120',0,.266,-.043,.033,.013,.033)
 curve(hat,'#641e27',.008,[[0,.268,-.043],[-.268,.271,-.03],[-.511,.265,-.031],[-.534,.245,-.031]])
 const tassel=joint(hat,-.534,.245,-.031)
 curve(tassel,'#641e27',.008,[[0,0,0],[-.008,-.061,.002],[0,-.145,.004]])
 ball(tassel,'#ffb536',0,-.149,.004,.025,.032,.025)
 shape(tassel,'#bc1d33',[[-.287,.004,.004],[-.282,.035,.035],[-.227,.029,.029],[-.172,.014,.014]])
 for(const i of [-1,0,1])curve(tassel,'#f95a46',.003,[[.006*i,-.17,.013],[.013*i,-.218,.023],[.018*i,-.278,.03]])
 // 围巾在一侧打结，短尾搭在前爪上。
 const tail=joint(body,-.249,.732,.385)
 tail.rotation.z=-.5
 ball(tail,red,0,0,.007,.083,.075,.068)
 for(const [y,h,color] of [[-.083,.112,red],[-.163,.051,'#fff8ec'],[-.237,.102,red],[-.306,.041,'#fff8ec']]){
  mesh(tail,new T.BoxGeometry(.133,h+.001,.045),color,0,y,.008)
 }
 for(let i=-3;i<=3;i++)ball(tail,red,i*.019,-.339,.008,.009,.026,.016)
 finish()

 fabric(body,'小熊虫',[
  [.1,.001,.001],[.116,.18,.155],[.153,.287,.24],[.216,.368,.31],
  [.31,.432,.367],[.43,.468,.401],[.553,.464,.411],[.683,.44,.393],
  [.757,.437,.392],[.819,.462,.406],[.892,.469,.403],[.964,.452,.383],
  [1.043,.411,.337],[1.114,.353,.291],[1.179,.255,.226],[1.224,.149,.122],[1.25,.001,.001]
 ],1536,640,face)
 fabric(hat,'学不通',[[0,.341,.31],[.012,.353,.324],[.034,.352,.323],[.2,.301,.274],[.23,.296,.27]],1536,192,capBand)
 fabric(body,'红白围巾',[
  [.646,.431,.388],[.652,.468,.417],[.671,.481,.433],[.716,.484,.434],
  [.765,.487,.438],[.789,.477,.424],[.796,.439,.391]
 ],1024,64,c=>{
  c.fillStyle=red;c.fillRect(-512,0,1024,64)
  c.fillStyle='#fff9ee'
  for(let i=-4;i<4;i++)c.fillRect(i*128+47,-1,27,66)
 })
 contact(root,0,.004,0,1.24,.86,.53)
 for(const s of [-1,1])contact(root,s*.204,.006,.041,.36,.395,.76)
 let turn=0,last=0
 return {root,tagY:1.62,frame(t,age,angle,still){
  const dt=T.MathUtils.clamp(t-last,0,.12);last=t
  const wave=!still&&age>=0&&age<2.5?Math.sin(age*Math.PI/2.5):0
  const blink=still?1:1-.93*Math.exp(-Math.pow(((t%4.1)-3.6)/.06,2))
  turn=still?0:T.MathUtils.damp(turn,T.MathUtils.clamp(angle,-.92,.92),6,dt)
  body.rotation.set(-.081-.017*wave,.76*turn,.032+.046*wave)
  body.scale.y=1+(still?0:.005*Math.sin(2.5*t))
  for(const {dot,happy} of eyes){
   dot.visible=wave<.46;dot.scale.y=blink;happy.visible=!dot.visible
  }
  arms[1].rotation.set(-wave*1.23,0,-wave*(.37+.36*Math.sin(t*10)),'ZXY')
  arms[0].rotation.x=still?0:.065*Math.sin(2.5*t)
  tassel.rotation.z=still?0:.073*Math.sin(2.8*t)+.145*wave*Math.sin(t*7)
 }}
}

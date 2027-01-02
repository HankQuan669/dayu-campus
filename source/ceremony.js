import * as T from 'three'
import {paper} from './materials.js'
import {PI,TAU,fieldBank} from './data.js'
import {fieldZ as Z,stageX,archX,ceremonySeats,ceremonyTitle} from './ceremonyPlan.js'

// 运动会横幅和成人礼布置只显示一种。离线建筑模型保留平日的看台。
const normal=PI/2
function picture(group,x,y,z,w,h,angle,pw,ph,paint){
 const map=paper(pw,ph,(g,n,m)=>{
  g.textAlign='center';g.textBaseline='middle';paint(g,n,m)
 })
 const mat=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.21})
 mat.userData.free=true
 const q=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 q.position.set(x,y,z);q.rotation.y=angle;group.add(q)
 return q
}
function factory(group){
 let boxes=[],paints=new Map()
 const solid=c=>{
  if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}))
  return paints.get(c)
 }
 function shape(geo,x,y,z,c){
  const node=new T.Mesh(geo,solid(c))
  node.position.set(x,y,z);node.receiveShadow=node.castShadow=true;group.add(node);return node
 }
 const ball=(x,y,z,a,b,d,c)=>shape(new T.SphereGeometry(1,10,8),x,y,z,c).scale.set(a,b,d)
 const rod=(x,y,z,r,h,c)=>shape(new T.CylinderGeometry(r,r,h,7),x,y,z,c)
 const box=(...args)=>boxes.push(args)
 function flush(){
  if(!boxes.length)return
  const cube=new T.InstancedMesh(new T.BoxGeometry(),solid(0xffffff),boxes.length)
  const m=new T.Matrix4(),c=new T.Color()
  boxes.forEach(([x,y,z,w,h,d,col],i)=>{
   cube.setColorAt(i,c.set(col));cube.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
  })
  cube.computeBoundingSphere();cube.castShadow=cube.receiveShadow=true;group.add(cube)
  boxes=[]
 }
 return {box,ball,rod,shape,flush}
}
export function sportsMeet(){
 const g=new T.Group();g.name='第六十二届田径运动会'
 const {rod,shape,box,flush}=factory(g)
 box(-250.838,6.796,Z,.07,1.425,30.751,'#c53125')
 picture(g,-250.78,6.8,Z,30.73,1.42,normal,1920,90,(p,w,h)=>{
  p.fillStyle='#ffc957';p.font='bold 62px "Microsoft YaHei",sans-serif'
  const text='江西省大余中学第六十二届田径运动会'
  Array.from(text).forEach((c,i)=>p.fillText(c,74+i*(w-148)/(text.length-1),h*.525))
 })
 for(let s of [-1,1])for(let i=0;i<6;i++){
   const z=Z-s*(22.553+5.236*i)
   rod(-241.6,4.282,z,.03,2.811,'#c3c8bd')
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.18,-.592,-1.992,.125,-.759,-.556,0,0,0,.125,-.759,-.556,0,-.63,0],3))
   geo.computeVertexNormals();shape(geo,-241.6,5.633,z,['#e1cc35','#dc5637','#53a096','#ca588a','#d98541','#658eca'][i])
 }
 flush()
 g.position.y=-fieldBank.drop
 return g
}

function backdrop(p,w,h,title){
 const wash=p.createLinearGradient(0,0,w*.12,h)
 wash.addColorStop(0,'#bd2023');wash.addColorStop(.63,'#e43825');wash.addColorStop(1,'#9e1217')
 p.fillStyle=wash;p.fillRect(0,0,w,h)
 for(let i=0;i<=26;i++){
  const a=i/26
  p.beginPath();p.moveTo(-18,h*(.34+a*.4))
  p.bezierCurveTo(w*.32,h*(.36+a*.19),w*.41,h*(1.36-a*.43),w*1.06,h*(.27+a*.27))
  p.lineWidth=i<10?5:2;p.strokeStyle=i===0?'#ffecac':'rgba(255,195,98,'+(.41-.012*i)+')';p.stroke()
 }
 p.textAlign='center'
 p.fillStyle='#ffde83';p.shadowBlur=4;p.shadowColor='#791b19';p.shadowOffsetY=4
 p.font='bold 83px "STXingkai","KaiTi","STKaiti",serif'
 for(const [i,t] of ['十八而志勇担当','青春逐梦启华章'].entries()){
  for(let j=0;j<t.length;j++)p.fillText(t[j],w*(.117+i*.449+.054*j),h*.227+j%2*3)
 }
 p.fillStyle='#fff2d7';p.font='bold 59px "KaiTi",serif'
 p.fillText('江西省大余中学 '+title,w*.5,h*.46,w*.76)
 p.fillStyle='#ffde83';p.font='bold 34px "Microsoft YaHei",sans-serif'
 p.fillText('大余中学团委　　高三年级组',w*.5,h*.632)
 p.shadowBlur=0;p.shadowOffsetY=0
 p.fillStyle='#f8d38a'
 p.beginPath();p.moveTo(w*.5,h*.107);p.lineTo(w*.538,h*.157);p.lineTo(w*.5,h*.211);p.lineTo(w*.462,h*.157);p.fill()
 p.fillRect(w*.48,h*.202,w*.04,h*.027);p.fillRect(w*.53,h*.155,3,h*.068)
 const badge=document.getElementById('seal')||document.getElementById('emblem')
 if(badge instanceof HTMLImageElement&&badge.naturalWidth)p.drawImage(badge,28,24,78,78)
 else{
  const circle=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,TAU);p.fill()}
  circle(68,68,41,'#f5ecc1');circle(68,68,36,'#66a898')
  for(let i=0;i<5;i++)circle(68+Math.sin(i*TAU/5)*16,68-Math.cos(i*TAU/5)*16,8,'white')
 }
}
function arch({shape,ball,box}){
 const vermilion='#f6201d',gold='#ffc645'
 function curve(points,r,c,segments=24){
  const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(archX+x,y,Z+z)))
  shape(new T.TubeGeometry(line,segments,r,10,false),0,0,0,c)
 }
 let p=[]
 for(let i=0;i<=52;i++){
  const a=(i/52-.5)*PI*.86
  p.push([0,7.29*Math.cos(a)-1.466,9.37*Math.sin(a)])
 }
 curve(p,.642,vermilion,56)
 ball(archX,6.962,Z,.435,.483,.435,gold)
 for(let s of [-1,1]){
  box(archX,.23,Z+s*9.091,1.624,.32,1.88,'#d62b22')
  // 两条金龙沿拱顶向中间探头，保留鬃毛、眼、角和流苏轮廓。
  const spine=[]
  for(let i=0;i<=24;i++){
   const u=7.314-i*.247
   const y=Math.sqrt(1-(u/9.37)**2)*7.29-1.466+.776+.142*Math.sin(i*.687)
   spine.push([-.104,y,s*u])
   if(i>1&&i<21&&i%2===0)ball(archX-.12,y+.195,Z+s*u,.122,.168,.102,'#da661d')
  }
  curve(spine,.187,gold)
  const h=7.18
  ball(archX-.11,h,Z+2.02*s,.291,.374,.517,'#ec4321')
  ball(archX-.174,h-.081,Z+1.647*s,.258,.156,.313,gold)
  ball(archX-.376,h+.075,Z+1.836*s,.074,.103,.093,'#fff8c1')
  ball(archX-.431,h+.088,Z+1.817*s,.035,.059,.05,'#42211d')
  for(let x of [-.252,.079])curve([[x,h+.17,2.082*s],[x,h+.486,2.37*s],[x,h+.612,2.655*s]],.06,gold)
  curve([[-.325,h,1.655*s],[-.349,h-.235,1.348*s],[-.357,h-.211,1.01*s]],.032,'#ffcf56')
 }
}
function seating({box,flush}){
 const blue='#355ba3',edge='#d3d3c7',timber='#e6c48e'
 // 成排复用相同的木芯、蓝边与钢管件，每组按可见范围裁剪。
 for(const row of ceremonySeats){
  const {x,z,cols,rows,pitch,step,desk}=row
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=x+i*step,b=z+j*pitch,h=.115
   if(desk){
    box(a,h+.744,b,.454,.038,.631,blue);box(a,h+.764,b,.429,.012,.599,timber)
    box(a,h+.662,b,.391,.138,.564,'#9c998f')
   }else{
    box(a,h+.451,b,.344,.04,.442,blue);box(a,h+.472,b,.323,.017,.42,timber)
    box(a+.168,h+.784,b,.043,.226,.45,blue);box(a+.169,h+.784,b,.051,.195,.419,timber)
   }
   box(a,h+.273,b,.047,.029,desk?.529:.371,edge)
   for(const side of [-1,1]){
    const u=b+side*(desk?.266:.188)
    box(a,h+.049,u,.383,.039,.044,edge)
    box(a,h+(desk?.356:.236),u,.056,desk?.627:.406,.038,edge)
    for(const s of [-1,1])box(a+s*.19,h+.038,u,.032,.065,.046,blue)
    if(!desk)box(a+.161,h+.57,u,.034,.257,.029,edge)
   }
  }
  if(row.x< -217.2||desk)flush()
 }
 flush()
}
export function ceremony(title=ceremonyTitle()){
 const group=new T.Group();group.name=title
 const props=factory(group),{rod,box,shape,flush}=props
 seating(props);arch(props)
 box(stageX+1.35,.248,Z,3.2,.34,16.57,'#ad171d')
 box(stageX,3.233,Z,.201,5.77,16.39,'#c12924')
 const screen=picture(group,stageX+.117,3.233,Z,16.39,5.77,normal,1800,636,(p,w,h)=>backdrop(p,w,h,title))
 group.userData.retitle=next=>{
  if(!next||next===group.name)return
  const {map}=screen.material,cv=map.image
  backdrop(cv.getContext('2d'),cv.width,cv.height,next)
  map.needsUpdate=true
  group.name=next
 }
 box(stageX+1.6,.971,Z+6.14,.588,1.17,.862,'#632125')
 box(stageX+1.6,1.548,Z+6.14,.65,.066,1.011,'#822326')
 for(const s of [-1,1]){
  const title=s<0?'牢记习近平总书记嘱托':'青春为中国式现代化挺膺担当'
  const step=19.7/title.length
  for(let i=0;i<title.length;i++){
   const z=Z+s*21.05+(i-(title.length-1)/2)*step
   box(-147.11,.966,z,.096,1.687,step-.075,'#f7f2e9')
   box(-146.84,.584,z,.061,1.096,.07,'#968370')
   box(-147.01,.135,z,.683,.121,.162,'#897968')
  }
  picture(group,-147.18,.96,Z+s*21.05,19.7,1.671,-normal,1800,154,(g,w,h)=>{
   g.fillStyle='#962329';g.font='bold 125px "Microsoft YaHei",sans-serif'
   for(let i=0;i<title.length;i++)g.fillText(title[i],(i+.5)*w/title.length,h*.517,w/title.length*.875)
  })
  for(let j=0;j<9;j++){
   const z=Z+s*(10.45+4.2*j)
   rod(-230.6,1.828,z,.034,3.54,'#c4b7a7')
   box(-230.6,.186,z,.35,.167,.35,'#775044')
   const cloth=[]
   for(let i=0;i<10;i++){
    const a=i/10,b=a+.1,pt=(v,y)=>[.183*Math.sin(9*v+y*1.56),y-v*(y===3.51?1.34:.22),v*(y===3.51?.632:1.107)]
    cloth.push(...pt(a,3.51),...pt(a,.32),...pt(b,.32),...pt(a,3.51),...pt(b,.32),...pt(b,3.51))
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(cloth,3));geo.computeVertexNormals()
   shape(geo,-230.6,0,z,'#df211f')
  }
 }
 flush()
 group.position.y=-fieldBank.drop
 return group
}

import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// 仅在第一次找到对应物品时渲染。物品栏和手中展示共用同一件模型。
export const findNames={roe:'乌鱼子酱',heart:'欧洲之心',tear:'沙漠之泪'}
const tau=Math.PI*2
const mat=(color,props)=>new T.MeshStandardMaterial({color,roughness:.68,...props})
function mesh(group,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material)
 m.position.set(x,y,z);group.add(m);return m
}
function painted(n,draw){
 const c=document.createElement('canvas')
 c.width=c.height=n
 draw(c.getContext('2d'),n)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function tin(){
 const tin=new T.Group()
 const gold=mat(0xc68538,{roughness:.35}),pale=mat(0xf1c880,{roughness:.28})
 const label=painted(256,g=>{
  g.translate(128,128)
  g.fillStyle='#0f2331';g.fillRect(-128,-128,256,256)
  g.strokeStyle=g.fillStyle='#ecc480'
  for(let r of [87,110,115,125]){
   g.lineWidth=r===110?3:1.5
   g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
  }
  for(let i=0;i<72;i++){
   g.rotate(tau/72);g.fillRect(-.8,92,1.6,i%6===0?11:6)
  }
  g.textAlign='center'
  g.font='bold 37px Georgia';g.fillText('CAVIAR',0,10)
  g.font='bold 19px serif';g.fillText('乌 鱼 子 酱',0,42)
  g.beginPath();g.moveTo(-48,-26);g.quadraticCurveTo(9,-58,46,-33)
  g.quadraticCurveTo(18,-16,-36,-31);g.lineTo(-50,-43);g.closePath();g.fill()
 })
 for(const [y,r,h,m] of [[-.018,.738,.62,gold],[-.31,.747,.04,pale],[.187,.776,.042,pale],[.232,.78,.038,mat(0x5e3215)],[.305,.795,.118,gold],[.36,.791,.023,pale]]){
  mesh(tin,new T.CylinderGeometry(r,r*.993,h,64),m,0,y)
 }
 for(let r of [.76,.7,.586,.535])mesh(tin,new T.TorusGeometry(r,.018,8,64),pale,0,.37).rotation.x=-Math.PI/2
 mesh(tin,new T.CircleGeometry(.52,56),mat(0xffffff,{map:label}),0,.379).rotation.x=-Math.PI/2
 const ridge=new T.BoxGeometry(.017,.081,.014).translate(0,.301,.789)
 mesh(tin,mergeGeometries(Array.from({length:80},(_,i)=>ridge.clone().rotateY(i*tau/80))),pale)
 tin.rotation.set(.68,-.08,-.075)
 return tin
}
function brilliant(){
 // 梨形冠部和亭部透出的明暗三角，顶面有两道不规则白色反光。
 const g=new T.BufferGeometry(),v=[],rgb=[]
 const palette=[0xe1ebf8,0x646375,0xf7f9ff,0xb3bed0,0xa29fab,0xffffff,0x464654,0x777990,0xebf2fa,0x3c3c41,0x807d8b]
 const facet=(a,b,c,i)=>{
  v.push(...a,...b,...c)
  const col=new T.Color(palette[i%palette.length])
  for(let j=0;j<3;j++)rgb.push(...col.toArray())
 }
 const ring=(r,z,shift)=>Array.from({length:24},(_,i)=>{
  const a=tau*i/24+shift
  return [.69*r*Math.sin(a)*(1+.38*Math.cos(a)),r*(.84*Math.cos(a)-.05),z]
 })
 const rows=[ring(1,0,0),ring(.84,.2,tau/48),ring(.54,.32,0),ring(.31,.34,-tau/96),ring(.16,.35,0)]
 // 细小切面随冠部曲面错开，避免切线集中成放射纹。
 for(const [j,row] of rows.entries())if(j>0)row.forEach((point,i)=>{
  point[0]+=.052*Math.sin(23*i+7*j)
  point[1]-=.103+.042*Math.cos(i*27+j)
 })
 for(let i=0;i<24;i++){
  const j=(i+1)%24
  for(let k=0;k<4;k++){
   const a=rows[k],b=rows[k+1]
   facet(a[i],b[i],a[j],(i*7+k*5+3*i*k)%11)
   facet(a[j],b[i],b[j],(i*i+k*3+i*k)%11)
  }
  facet(rows[4][i],[.026,-.132,.365],rows[4][j],i*4+2)
  facet(rows[0][i],rows[0][j],[0,0,-.51],i+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 const stone=new T.Group()
 mesh(stone,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const edges=new T.LineSegments(new T.EdgesGeometry(g,1),new T.LineBasicMaterial({color:0xeffaff,transparent:true,opacity:.31}))
 stone.add(edges)
 stone.rotation.set(-.14,.05,-.55);stone.scale.setScalar(1.04)
 return stone
}
function pearl(){
 // 黑珍珠的薄层干涉色和天光反射，纹理按球面经纬绘制。
 const pearl=new T.Group()
 const map=painted(512,(ctx,n)=>{
  const img=ctx.createImageData(n,n),d=img.data
  const glint=(t,s)=>Math.exp(-t*t/s)
  let seed=10
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
   const a=(i/n-.25)*tau,b=j*Math.PI/n,x=Math.sin(a)*Math.sin(b),y=Math.cos(b),z=Math.cos(a)*Math.sin(b)
   const fleck=((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5)*9
   const h=y+.14*x+.32*(1-z)
   const t=glint(h-.52,.025)*glint(x,.46),sky=glint(h-.41,.085)*glint(x+.2,.48),violet=glint(h+.37,.032),rim=glint(z-.16,.038)
   const gold=glint(h+.08,.12)*glint(x+.32,.13)
   const dot=glint(x-.25,.006)*glint(h-.5,.003)*195+glint(x+.33,.03)*glint(h-.57,.005)*92
   const gleam=dot+rim*39+fleck*(1+gold*2)
   d[k]=11+gleam+32*t+20*violet+gold*19
   d[k+1]=10+gleam+89*t+sky*68+gold*49+21*rim
   d[k+2]=24+gleam+t*61+sky*104+violet*36+rim*30
   d[k+3]=255
  }
  ctx.putImageData(img,0,0)
 })
 mesh(pearl,new T.SphereGeometry(.743,64,40),new T.MeshBasicMaterial({map}))
 return pearl
}
export function collectible(id){
 const o=({heart:brilliant,tear:pearl,roe:tin})[id]()
 o.name=findNames[id]
 return o
}

// 左手以指腹接触物件。手套各段共用沿中心线的椭圆截面，护垫和包边贴着同一表面走。
function glove(id){
 const position=[],color=[],tri=[]
 const leather=0x3c4649,cloth=0x50595a,shade=0x282f33,edge=0x191f22,teal=0x28615e
 function tube(rows,tone){
  const line=new T.CatmullRomCurve3(rows.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'catmullrom',.4)
  const last=rows.length-1
  function layer(t0,t1,ink,lift=0,a0=0,a1=tau,round=0){
   const c=new T.Color(ink),m=Math.ceil((a1-a0)*3.8),n=Math.max(4,Math.ceil((t1-t0)*last*5))
   for(let i=0;i<=n;i++){
    const t=t0+(t1-t0)*i/n,p=line.getPoint(t),axis=line.getTangent(t)
    const u=new T.Vector3(-axis.y,axis.x,0).normalize(),v=new T.Vector3().crossVectors(axis,u)
    const j=Math.min(last-1,Math.floor(t*last)),l=t*last-j
    const radius=k=>rows[j][k]*(1-l)+rows[j+1][k]*l+lift
    const w=radius(3),d=radius(4),trim=round*(1-Math.sqrt(4*i*(n-i))/n)
    const base=position.length/3
    for(let h=0;h<=m;h++){
     const a=a0+trim+(a1-a0-2*trim)*h/m
     const q=p.clone().addScaledVector(u,w*Math.cos(a)).addScaledVector(v,d*Math.sin(a))
     position.push(q.x,q.y,q.z);color.push(c.r,c.g,c.b)
     const o=base+h
     if(i<n&&h<m)tri.push(o,o+1,o+m+1,o+1,o+m+2,o+m+1)
    }
   }
  }
  layer(0,1,tone)
  return layer
 }
 // 腕口、织带和贴合手背的加固皮面。
 const sleeve=tube([[-3.7,-2.84,-.06,.62,.47],[-2.82,-1.97,-.02,.51,.41],[-2.41,-1.44,0,.458,.352],[-2.03,-1.025,0,.422,.326],[-1.81,-.798,0,.39,.313]],teal)
 sleeve(.38,.415,0x245654,.012)
 sleeve(.46,.665,edge,.027)
 sleeve(.473,.636,shade,.044)
 sleeve(.484,.493,leather,.049)
 sleeve(.625,.632,leather,.049)
 sleeve(.49,.62,leather,.067,.81,2.47,.23)
 const palm=tube([[-2.34,-1.35,0,.391,.317],[-2.118,-1.085,0,.441,.323],[-1.874,-.739,-.022,.573,.394],[-1.604,-.418,-.044,.644,.417],[-1.38,-.115,-.089,.602,.385],[-1.211,.109,-.1,.471,.309],[-1.12,.26,-.113,.294,.209],[-1.06,.365,-.144,.01,.01]],cloth)
 palm(.137,.674,shade,.019,.493,2.464,.34)
 palm(.15,.652,leather,.026,.539,2.43,.3)
 palm(.207,.614,shade,.037,.839,2.097,.35)
 palm(.242,.59,0x333c40,.049,.905,2.036,.29)
 for(const a of [.71,2.308])palm(.232,.6,0x65716e,.043,a,a+.022)
 // 中指、无名指和小指向掌心弯，在物品的背后承托。
 for(let i=0;i<3;i++){
  const x=-1.04-.091*i,y=.24-.335*i,z=-.201-.023*i
  const finger=tube([[x-.576,y-.312,z+.08,.235,.214],[x-.26,y-.04,z,.216,.218],[x+.034,y+.09,z-.11,.185,.188],
   [x+.283,y+.152,z-.31,.164,.168],[x+.456,y+.114,z-.477,.151,.17],[x+.52,y-.059,z-.552,.128,.14],[x+.479,y-.19,z-.546,.006,.01]],shade)
  finger(.19,.51,leather,.009,.143,2.57,.265)
 }
 // 食指在上沿回弯。罐盖向后倾，宝石冠面向右偏，黑珠在两指之间。
 const tin=id==='roe',gem=id==='heart',shift=tin?-.071:gem?.035:0,reach=gem?.129:0
 const fore=tube([[-1.53,-.065,-.025,.345,.284],[-1.239,.226,-.015,.273,.252],[-1.01,.516,.016,.217,.221],
  [-.773,.763+shift*.6,.037,.211,.197],[-.581,.906+shift,.041,.212,.197],
  [-.377+reach*.46,.932+shift,.06,.187,.174],[-.168+reach,.886+shift,.092,.166,.16],
  [.017+reach,.84+shift,.132,.168,.161],[.113+reach,.79+shift,.16,.121,.136],[.166+reach,.755+shift,.172,.01,.01]],leather)
 fore(.08,.366,cloth,.011,.021,2.118,.274)
 fore(.448,.682,cloth,.011,.142,2.49,.256)
 fore(.401,.415,shade,.012,.533,2.393)
 fore(.708,.719,shade,.008,.622,2.232)
 fore(.14,.693,0x62706f,.015,1.476,1.522)
 fore(.727,.986,0x333c40,.009,2.057,4.52,.41)
 // 拇指从掌根前方斜向上托住下缘，拇指和食指都不越过物品中心。
 const ty=tin?-.644:gem?-.569:-.602,tz=tin?.518:gem?.404:.557,tx=gem?-.116:.052
 const thumb=tube([[-1.78,-.754,.012,.376,.293],[-1.478,-.673,.089,.351,.316],[-1.179,-.671,.183,.327,.296],
  [-.942,-.741,.246,.275,.261],[-.714,-.803,.303,.229,.218],[-.492,-.807,.363,.214,.209],
  [tx-.247,ty-.137,tz-.099,.196,.196],[tx-.086,ty-.038,tz-.03,.183,.19],[tx,ty,tz,.135,.138],
  [tx+.045,ty+.016,tz+.017,.092,.091],[tx+.062,ty+.02,tz+.023,.01,.01]],cloth)
 thumb(.094,.367,leather,.013,1.535,3.526,.313)
 thumb(.235,.53,0x687274,.015,1.461,1.511)
 thumb(.417,.57,shade,.017)
 thumb(.433,.557,teal,.026)
 thumb(.444,.451,0x4a8583,.031)
 thumb(.574,.588,shade,.008,.155,2.27)
 thumb(.658,.972,leather,.01,.008,2.68,.291)
 thumb(.737,.934,0x343c40,.013,1.86,3.208,.172)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.setIndex(tri);geo.computeVertexNormals()
 return new T.Mesh(geo,mat(0xffffff,{vertexColors:true,roughness:.84}))
}

function snapshot(renderer,scene,camera,canvas,n){
 const rt=new T.WebGLRenderTarget(n,n,{samples:2})
 rt.texture.colorSpace=T.SRGBColorSpace
 const target=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 const rgba=new Uint8Array(n*n*4)
 try{
  renderer.setRenderTarget(rt)
  renderer.setClearColor(0,0);renderer.render(scene,camera)
  renderer.readRenderTargetPixels(rt,0,0,n,n,rgba)
 }finally{
  renderer.setRenderTarget(target);renderer.setClearColor(clear,alpha);rt.dispose()
 }
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(n,n)
 for(let i=0;i<n;i++)img.data.set(rgba.subarray(i*n*4,(i+1)*n*4),(n-1-i)*n*4)
 ctx.putImageData(img,0,0)
}
export function displayFind(renderer,id,icon,held){
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xfff2d4,2.35),rim=new T.DirectionalLight(0xdeefff,2.2)
 sun.position.set(-2,4,4);rim.position.set(3,4,-2)
 const prize=collectible(id)
 scene.add(sun,rim,new T.HemisphereLight(0xf1f7ff,0xcac3bb,1.57),prize)
 function render(canvas,x,y,half,n){
  const cam=new T.OrthographicCamera(x-half,x+half,y+half,y-half,.01,20)
  cam.position.z=6
  snapshot(renderer,scene,cam,canvas,n)
 }
 try{
  render(icon,0,0,.91,180)
  scene.add(glove(id))
  render(held,-.83,-.72,2.04,640)
 }finally{
  const free=new Set()
  scene.traverse(o=>{if(o.geometry){free.add(o.geometry);free.add(o.material);if(o.material.map)free.add(o.material.map)}})
  for(const a of free)a.dispose()
 }
}

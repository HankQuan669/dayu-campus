import {stallDoors} from './stallDoors.js'
import {petals} from './art/petals.js'
import {classCard,clockFace,examBoard,gradeBoard,offScreen} from './art/newClass.js'
import {nationalFlag,display} from './art/teaching.js'
import {regions} from './regions.js'
import {ceremony,sportsMeet} from './ceremony.js'
import {birthday} from './festival.js'
import {football} from './football.js'
import {paperScene} from './paperScene.js'
import {neighbors} from './people/neighbors.js'
import {figure} from './people/figure.js'
import {shoeFloor} from './people/footing.js'
import * as T from 'three'
import {makeMat,paper,tile} from './materials.js'
import {lightfield} from './light.js'
import {PI,TAU,clamp,mix,rng} from './data.js'
const V=T.Vector3, Q=T.Quaternion, M=T.Matrix4, C=T.Color, Y=new V(0,1,0), color=c=>new C(c)
const neutral=new C(0xffffff)
const rngr=rng(52917)
// 道闸绕读卡机的横轴抬升。按离闸杆的距离取角度，直达、倒走和慢帧都能先让开通道。
function gateBoom(origin,group,material,geometry){
 if(!origin)return
 const L=6.92,arm=new T.InstancedMesh(geometry,material,8)
 arm.name='东门 · 黄黑道闸'
 arm.position.fromArray(origin)
 const m=new M()
 for(let i=0;i<8;i++){
  m.makeScale(i?.084:.077,i?.113:.108,i?.34:L)
  m.setPosition(0,0,i?.61-i*1.021:-L/2)
  arm.setMatrixAt(i,m);arm.setColorAt(i,color(i?'#332f2a':'#f2b23c'))
 }
 group.add(arm)
 return view=>{
  const dx=view.x-arm.position.x,dz=view.z-arm.position.z
  const distance=Math.hypot(dx,dz-clamp(dz,-L,0))
  arm.rotation.x=view.ground?(1-T.MathUtils.smoothstep(distance,2.8,6.8))*1.547:0
 }
}
function geom(tag) {
 if(['glossLeaf','camellia','magnolia','osmanthus'].includes(tag))return petals(tag)
 let b
 if(tag==='box')b=new T.BoxGeometry()
 if(tag==='softDesk'){
  const t=new T.Shape(),s=.425
  t.moveTo(-s,-.5);t.lineTo(s,-.5);t.quadraticCurveTo(.5,-.5,.5,-s)
  t.lineTo(.5,s);t.quadraticCurveTo(.5,.5,s,.5)
  t.lineTo(-s,.5);t.quadraticCurveTo(-.5,.5,-.5,s)
  t.lineTo(-.5,-s);t.quadraticCurveTo(-.5,-.5,-s,-.5)
  b=new T.ExtrudeGeometry(t,{steps:1,depth:1,bevelEnabled:false,curveSegments:2})
  b.translate(0,0,-.5).rotateX(-PI/2)
 }
 if(tag==='ball')b=new T.SphereGeometry(1,16,12)
 if(tag==='globe')b=new T.SphereGeometry(1,32,24)
 if(tag==='tiny')b=new T.IcosahedronGeometry(1,0)
 if(tag==='grove'){
  b=new T.SphereGeometry(1,7,4)
  let p=b.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   let l=1+Math.cos(x*11+y*1.5+z*4.7)*.091+.082*Math.sin(4*y)
   p.setXYZ(i,x*l,y*l,z*l)
  }
  b.computeVertexNormals()
 }
 if(tag==='bush')b=new T.DodecahedronGeometry(1,0)
 if(tag.startsWith('cyl')){let [n,r]=tag.slice(3).split('_').map(Number);b=new T.CylinderGeometry(r,1,1,n,1)}
 if(tag==='plane')b=new T.PlaneGeometry(1,1)
 if(tag==='leaves'){
  b=new T.PlaneGeometry(2,2,1,1)
  let g=[]
  for(let i=0;i<3;i++){
   let p=b.clone().rotateX(i===2?-PI/2:.26).rotateY(i*PI/2).attributes.position
   for(let j of [0,2,1,2,3,1])g.push(p.getX(j),p.getY(j),p.getZ(j))
  }
  b=new T.BufferGeometry()
  b.setAttribute('position',new T.Float32BufferAttribute(g,3))
  b.setAttribute('uv',new T.Float32BufferAttribute(Array(3).fill([0,1,0,0,1,1,0,0,1,0,1,1]).flat(),2))
  b.computeVertexNormals()
 }
 if(/^crown|^rock/.test(tag)){
  let tree=tag.startsWith('crown')
  b=new T.IcosahedronGeometry(1,tree?1:2)
  let p=b.attributes.position,j=Number(tag.at(-1))+1
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=(tree?.132:.09)*Math.sin(6*x+2*y+4*z+j)*Math.sin(8*y-3*z+j*.8)+1
   p.setXYZ(i,x*d,y*d,z*d)
  }
  b.computeVertexNormals()
 }
 if(!b)throw Error('未知模型 '+tag)
 let p=b.attributes.position, n=b.attributes.normal,cv=[],broad=/^crown|^rock|bush|tiny|grove/.test(tag)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)
  let v=broad?(.83+.18*y+.095*n.getY(i)):(tag==='box'?(.94+y*.12):1)
  if(tag==='leaves')v=.96+.12*y
  cv.push(v,v,v)
 }
 b.setAttribute('color',new T.Float32BufferAttribute(cv,3))
 return b
}
const staticMat=['veil','ground','line','paving','asphalt','sport','paint','floor','terrazzo','grass','water','trim','canopy']
export function surface(w,group) {
 // 离线模型一次性展开全部物件。
 const build=layers(w,group)
 for(;;){let step=build.next();if(step.done)return step.value}
}
function* layers(w,group) {
 let materials={},geos={},store={},field=lightfield(w),zones=regions(group)
 let split=performance.now()
 const pause=()=>{if(performance.now()-split<21)return false;split=performance.now();return true}
 yield 0
 performance.mark('shadowfield')
 function mat(key,f=false){
   let k=key+(f?'#':'')
   if(!materials[k]){let m=makeMat(key,f);field.shade(m);materials[k]=m}
   return materials[k]
 }
 function add(mesh,cast=true,receive=true){
  mesh.castShadow=cast;mesh.receiveShadow=receive;group.add(mesh)
  return mesh
 }
 let v=new V,q=new Q,s=new V,m=new M
 function pack(g,type,batch){
   const mesh=new T.InstancedMesh(g,mat(type),batch.length)
   if(w.collect||batch[0][5])mesh.name=batch[0][5]||'场地'
   for(let i=0;i<batch.length;i++){
    let [p,scale,c,a,dir]=batch[i]
    if(dir)q.setFromUnitVectors(Y,v.fromArray(dir))
    else q.setFromAxisAngle(Y,a)
    mesh.setMatrixAt(i,m.compose(v.fromArray(p),q,s.fromArray(scale)))
    mesh.setColorAt(i,store[c]??=(typeof c==='number'?new C(c):color(c)))
   }
   mesh.computeBoundingSphere()
   return mesh
 }
 for(let [key,all] of Object.entries(w.batches)){
  let [tag,type]=key.split(':'),g=geos[tag]??=geom(tag)
  let chunks={},near={},dim=all.length>2500?150:all.length>650?250:1e4
  const small=!w.collect&&all.length>325&&!['leaves','canopy','bark','glass','lampglass','veil','paving','ground','grass','line','paint'].includes(type)
  for(let o of all){
   let [p,size]=o
   if(small&&!o[5]&&Math.max(size[0],size[1],size[2])<(tag==='box'?1.07:.54)){
    let cell=Math.floor(p[0]/48)*4096+Math.floor(p[2]/48)
    ;(near[cell]??=[]).push(o)
    continue
   }
   const k=w.collect||o[5]?o[5]:dim>500?0:Math.floor((p[0]+40)/dim)*500+Math.floor((p[2]+85)/dim)
   ;(chunks[k]??=[]).push(o)
  }
  for(let batch of Object.values(near)){
   const p=batch[0][0];mat(type)
   zones.detail(p[0],p[2],()=>{
     const node=pack(g,type,batch);node.receiveShadow=true
     return node
   })
  }
  for(let batch of Object.values(chunks)){
   let mesh=pack(g,type,batch)
   if(!w.collect&&mesh.name.startsWith('@'))zones.interior(mesh.name,w.repeats[mesh.name],mesh)
   else add(mesh,!staticMat.includes(type)&&type!=='leaves'&&type!=='light',type!=='leaves')
  }
  if(pause())yield .3
 }
 performance.mark('objects')
 for(let [raw,parts] of Object.entries(w.faces)){
  let [key,section]=raw.split('|')
  if(!parts.p.length)continue
  let b=new T.BufferGeometry(),coa=[]
  b.setAttribute('position',new T.Float32BufferAttribute(parts.p,3))
  for(let c of parts.co){let co=store[c]??=new C(c);coa.push(co.r,co.g,co.b)}
  b.setAttribute('color',new T.Float32BufferAttribute(coa,3))
  b.setAttribute('uv',new T.Float32BufferAttribute(parts.u,2))
  b.setIndex(parts.i);b.computeVertexNormals()
  let f=add(new T.Mesh(b,mat(key,true)),!staticMat.includes(key))
  if(w.collect)f.name=section||'场地'
 }
 if(w.shades.length){
  let b=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  let mesh=new T.InstancedMesh(b,new T.MeshBasicMaterial({map:tile('radial'),color:0x152a26,transparent:true,opacity:.54,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.4,polygonOffsetUnits:-1}),w.shades.length)
  for(let i=0;i<w.shades.length;i++){
   let [p,dx,dz,a,power]=w.shades[i]
   mesh.setMatrixAt(i,m.compose(v.fromArray(p),q.setFromAxisAngle(Y,a),s.set(dx,1,dz)))
   mesh.setColorAt(i,new C(1-power*.56,1-power*.55,1-power*.52))
  }
  add(mesh,false,false)
 }
 // 校名和楼牌统一排进图集，远处用多级纹理过滤。
 performance.mark('surfaces')
 let labels=[],startX=3,startY=3,line=0,pages=[]
 const grouped=new Map()
 for(let l of w.signs){
  let key=[l.t,l.w,l.h,l.col,l.bg,l.font,l.vertical,l.room].join('|')
  if(!grouped.has(key))grouped.set(key,[])
  grouped.get(key).push(l)
 }
 for(let copies of [...grouped.values()].sort((a,b)=>b[0].h-a[0].h)){
  let entry=copies[0]
  let {t,p,w,h,col,bg,a,font,vertical}=entry
  let scale=Math.min(210,Math.max(65,62*(vertical?t.length/h:t.length/w),65/Math.min(w,h)),1160/w,1190/h)
  if(font==='classCard'||font==='dial'||font==='lectern')scale=420
  if(font==='examBoard')scale=305
  if(font==='gradeBoard')scale=268
  if(font==='avenue')scale=655
  if(font==='plaque')scale=152
  let pw=Math.max(28,Math.round(w*scale)),ph=Math.max(28,Math.round(h*scale))
  if(startX+pw+4>2048){startY+=line+6;startX=3;line=0}
  if(startY+ph+4>2048){pages.push(labels);labels=[];startX=3;startY=3;line=0}
  copies.forEach((e,i)=>labels.push({...e,skip:i>0,sx:startX,sy:startY,pw,ph}))
  line=Math.max(line,ph);startX+=pw+7
 }
 if(labels.length)pages.push(labels)
 const crests=[],cards=[]
 let logo
 const namePlates=names=>{
  for(const card of cards){
   const {atlas,sx,sy,pw,ph,room}=card
   const title=names.get(room)||room.slice(-3)
   if(card.title===title)continue
   const g=atlas.image.getContext('2d')
   g.save();g.translate(sx,sy)
   classCard(g,pw,ph,title)
   if(logo)g.drawImage(logo,pw*.173,ph*.07,pw*.225,pw*.225)
   g.restore();atlas.needsUpdate=true;card.title=title
  }
 }
 for(let entries of pages){
  if(pause())yield .7
  let data=[],uv=[],ix=[]
  let stamps=[]
  let atlas=paper(2048,2048,(g,N)=>{
   g.textAlign='center';g.textBaseline='middle'
   for(let l of entries){
    let {t,p,w,h,col,bg,a,font,vertical,sx,sy,pw,ph}=l
    if(!l.skip){g.save();g.translate(sx,sy)
    if(font==='flag')nationalFlag(g,pw,ph)
    else if(font==='lcd')display(g,pw,ph)
    else if(font==='darkLcd')offScreen(g,pw,ph)
    else if(font==='dial')clockFace(g,pw,ph)
    else if(font==='examBoard')examBoard(g,pw,ph)
    else if(font==='gradeBoard')gradeBoard(g,pw,ph)
    else if(font==='lectern')stamps.push([sx,sy,pw,ph])
    else if(font==='classCard'){
     classCard(g,pw,ph,t)
     stamps.push([sx+pw*.173,sy+ph*.07,pw*.225,pw*.225])
    }
    else{
    if(bg){g.fillStyle=bg;g.fillRect(0,0,pw,ph)}
    const script=font==='kai'||font==='plaque'
    let fontsz=Math.floor(Math.min(vertical?pw:pw/t.length,vertical?ph/t.length:ph)*(script?.945:.874))
    let face=script?'"STXingkai","华文行楷","KaiTi","STKaiti",serif':font==='song'?'"Noto Serif SC","SimSun",serif':'"Microsoft YaHei","PingFang SC",sans-serif'
    g.font=(font==='plaque'?'normal ':'bold ')+fontsz+'px '+face
    if(!bg&&!l.horizontal&&font!=='avenue'){g.shadowBlur=2;g.shadowColor='#382b25';g.shadowOffsetY=2;g.shadowOffsetX=1}
    g.fillStyle=col
    for(let i=0;i<t.length;i++)g.fillText(t[i],vertical?pw/2:pw*(i+.5)/t.length,vertical?ph*(i+.53)/t.length:ph*.54)
    }
    g.restore()}
    let u=data.length/3
    for(let [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     let x=w*dx*.5,y=h*dy*.5,cs=Math.cos(a),sn=Math.sin(a)
     if(l.horizontal)data.push(p[0]+x*cs-y*sn,p[1],p[2]-x*sn-y*cs)
     else data.push(p[0]+x*cs,p[1]+y,p[2]-x*sn)
     uv.push((sx+pw*(dx+1)/2)/N,1-(sy+ph*(1-dy)/2)/N)
    }
    ix.push(u,u+1,u+2,u,u+2,u+3)
   }
  })
  for(const item of entries)if(!item.skip&&item.room)cards.push({...item,atlas,title:item.t})
  if(stamps.length)crests.push({atlas,stamps})
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals()
  let mt=new T.MeshBasicMaterial({map:atlas,transparent:true,alphaTest:.06,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1})
  mt.userData.free=true
  let mesh=add(new T.Mesh(geo,mt),false,false);mesh.renderOrder=3
  if(w.collect)mesh.userData.sections=entries.map(l=>l.part)
 }
 performance.mark('signs')
 let flags=[],assetsReady=Promise.resolve()
 if(w.flags.length||w.badges.length){
  const texture=paper(576,384,nationalFlag)
  // 面向升旗台，左白底青纹，右青底白纹。校徽只取文字、圆线和梅花的笔画。
  const cloth=['#ffffff','#45bfbe']
  const school=cloth.map(c=>paper(576,384,(g,w,h)=>{
   g.fillStyle=c;g.fillRect(0,0,w,h)
  }))
  const medallions=new Map()
  for(let {p,diameter,a,gilt,part} of w.badges){
   if(!medallions.has(gilt))medallions.set(gilt,paper(384,384,(g,x,y)=>{
    g.fillStyle=gilt?'#5b8368':'#42bfbb';g.fillRect(0,0,x,y)
   }))
   const mt=new T.MeshLambertMaterial({map:medallions.get(gilt)})
   mt.userData={free:true,key:'crest'}
   const disc=add(new T.Mesh(new T.CircleGeometry(diameter/2,64),mt),false,true)
   disc.name=part;disc.position.fromArray(p);disc.rotation.y=a
  }
  const crest=document.querySelector('#emblem')?.getAttribute('href')
  if(crest?.startsWith('data:'))assetsReady=new Promise(resolve=>{
   const stamp=new Image()
   stamp.onerror=()=>resolve(false)
   stamp.onload=()=>{
    logo=stamp
    for(const {atlas,stamps} of crests){
     const brush=atlas.image.getContext('2d')
     for(const pos of stamps)brush.drawImage(stamp,...pos)
     atlas.needsUpdate=true
    }
    // 从图案的红色通道剥离青底，保留花瓣层次，避免把整块圆底印到旗上。
    const swatch=document.createElement('canvas')
    swatch.width=swatch.height=266
    const work=swatch.getContext('2d')
    work.drawImage(stamp,0,0,266,266)
    const mask=work.getImageData(0,0,266,266),data=mask.data
    for(let i=0;i<data.length;i+=4){
     data[i+3]*=clamp((data[i]-92)/143,0,1)
     data[i]=data[i+1]=data[i+2]=255
    }
    school.forEach((map,index)=>{
     work.putImageData(mask,0,0)
     work.globalCompositeOperation='source-in'
     work.fillStyle=cloth[1-index]
     work.fillRect(0,0,266,266)
     map.image.getContext('2d').drawImage(swatch,155,59)
     map.needsUpdate=true
    })
    for(const [gilt,map] of medallions){
     const g=map.image.getContext('2d')
     g.drawImage(stamp,0,0,384,384)
     if(gilt){
      const pattern=g.getImageData(0,0,384,384),pixels=pattern.data
      for(let i=0;i<pixels.length;i+=4){
       const v=Math.min(1,Math.max(0,(pixels[i]-85)/155))
       pixels[i]=66+v*182;pixels[i+1]=112+v*100;pixels[i+2]=89+v*51
      }
      g.putImageData(pattern,0,0)
     }
     map.needsUpdate=true
    }
    resolve(true)
   }
   stamp.src=crest
  })
  const flagData=w.flags
  for(let [p,w,h,yaw,kind,teal] of flagData){
   let geo=new T.PlaneGeometry(w,h,18,6).translate(w/2,0,0)
   if(kind==='school'){
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
   }
   let mt=new T.MeshLambertMaterial({map:kind==='school'?school[teal?1:0]:texture,side:T.DoubleSide})
   mt.userData.free=true
   let f=add(new T.Mesh(geo,mt),true,true)
   f.position.fromArray(p);f.rotation.y=yaw
   flags.push({f,w,h,b:geo.attributes.position.array.slice()})
  }
 }
 let glowMat=new T.SpriteMaterial({map:tile('halo'),transparent:true,opacity:0,color:0xffdb91,depthWrite:false,blending:T.AdditiveBlending})
 for(let [p,sz] of w.flares){
  let sp=new T.Sprite(glowMat);sp.scale.setScalar(sz);sp.position.fromArray(p);group.add(sp)
 }
 const doors=stallDoors(w.cubicles,group,mat('flat'),geos.box)
 const boom=gateBoom(w.eastBoom,group,mat('flat'),geos.box)
 return {materials,flags,glowMat,field,zones,geos,assetsReady,namePlates,doors,boom}
}
const skyV='varying vec3 vSky;void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}'
const skyF=`
varying vec3 vSky;
uniform vec3 topC;uniform vec3 horiz;uniform vec3 sunny;uniform vec3 sunDir;uniform float cloud;
float hs(vec2 p){p=fract(p*vec2(345.11,543.33));p+=dot(p,p+34.5);return fract(p.x*p.y);}
float ns(vec2 p){vec2 a=floor(p);vec2 f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(hs(a),hs(a+vec2(1.,0.)),f.x),mix(hs(a+vec2(0.,1.)),hs(a+vec2(1.)),f.x),f.y);}
void main(){
 vec3 d=normalize(vSky);
 float v=max(d.y,0.0);
 vec3 col=mix(horiz,topC,pow(min(1.,v*1.24),.55));
 vec2 p=d.xz/max(.04,v+.08)*2.4;
 float n=.5*ns(p)+.26*ns(p*2.23)+.14*ns(p*4.61)+.07*ns(p*9.79)+.03*ns(p*19.4);
 col=mix(col,mix(horiz,vec3(1.),.87)*cloud,smoothstep(.53,.74,n)*smoothstep(.015,.16,v)*.68);
 float f=max(0.,dot(sunDir,d));
 col+=sunny*(.5*pow(f,8.)+.4*pow(f,75.)+1.9*pow(f,2400.));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
export const times=[
 {name:'晴日',sky:0x519ace,fog:0xd5e6ed,far:1250,hemi:0xe1edfc,base:0xf1e9dc,amb:1.795,light:0xfff5e1,key:2.27,sun:[.64,1.1,.47],halo:0xffe2ac,cloud:1,day:1},
 {name:'黄昏',sky:0x5885b8,fog:0xffcc98,far:1000,hemi:0xa4bded,base:0xefbb99,amb:1.76,light:0xffbb6a,key:2.82,sun:[-.9,.41,.53],halo:0xffca83,cloud:.89,day:.62},
 {name:'入夜',sky:0x0b1c43,fog:0x425477,far:1030,hemi:0x8ab4f1,base:0x727b94,amb:.69,light:0xc2d7ff,key:.41,sun:[-.3,.85,.5],halo:0x283851,cloud:.057,day:.06}
]
export class Viewer{
 constructor(canvas){
  this.canvas=canvas;this.lite=innerWidth<800||navigator.hardwareConcurrency<6
  const renderer=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance',stencil:false})
  const gl=renderer.getContext()
  const gpu=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=gpu&&/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL))
  if(this.software)this.lite=true
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.outputColorSpace=T.SRGBColorSpace
  this.scene=new T.Scene()
  this.cam=new T.PerspectiveCamera(46,1,.24,2450)
  this.cam.rotation.order='YXZ'
  this.sky=new T.Mesh(new T.SphereGeometry(1600,36,25),new T.ShaderMaterial({
   vertexShader:skyV,fragmentShader:skyF,depthWrite:false,side:T.BackSide,uniforms:{
    topC:{value:new C()},horiz:{value:new C()},sunny:{value:new C()},sunDir:{value:new V()},cloud:{value:1}
   }}))
  this.sky.frustumCulled=false;this.sky.renderOrder=150
  this.scene.add(this.sky)
  this.fill=new T.HemisphereLight(0xffffff,0xffffff,1)
  this.sun=new T.DirectionalLight(0xffffff,2)
  this.sun.castShadow=true
  this.sun.shadow.bias=-.000095;this.sun.shadow.normalBias=.107;this.sun.shadow.radius=2
  this.scene.add(this.fill,this.sun,this.sun.target)
  this.scene.fog=new T.Fog(0xd0e1e6,40,1150)
  this.ray=new T.Raycaster()
  this.resize()
 }
 resize(){
  this.r.setPixelRatio(this.ratio||Math.min(devicePixelRatio||1,this.software?1:this.lite?1.45:1.8,Math.sqrt(3550000/(innerWidth*innerHeight))))
  this.r.setSize(innerWidth,innerHeight,false)
  this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix()
 }
 async load(w,t,background=false){
  this.neighbors?.dispose()
  this.neighbors=null
  this.w=w
  this.shoeFloor=shoeFloor(w)
  if(this.model){
   this.context.zones.release()
   this.scene.remove(this.model)
   this.context.field.map.dispose();this.context.field.rooms.texture.dispose()
   let seen=new Set()
   this.model.traverse(o=>{
    if(o.geometry&&!o.isSprite&&!seen.has(o.geometry)){o.geometry.dispose();seen.add(o.geometry)}
    if(o.material&&!seen.has(o.material)){
     if(o.material.userData.free)o.material.map?.dispose()
     o.material.dispose();seen.add(o.material)
    }
    if(o.isInstancedMesh)o.dispose()
   })
   for(let resource of [...Object.values(this.context.geos),...Object.values(this.context.materials)])if(!seen.has(resource))resource.dispose()
  }
  this.model=new T.Group()
  const build=layers(w,this.model)
  for(;;){
   const step=build.next()
   if(step.done){this.context=step.value;break}
   if(background)await new Promise(res=>requestAnimationFrame(res))
   else if(globalThis.scheduler?.yield)await scheduler.yield()
   else if(step.value!==.3)await new Promise(res=>setTimeout(res,0))
  }
  await this.context.assetsReady
  this.scene.add(this.model)
  this.neighbors=neighbors(w,this.model)
  this.football=w.data.id==='old'?football(this.model):null
  this.paper=w.data.id==='old'?paperScene(this.model,w):null
  this.festival=null
  this.meet=w.data.id==='new'?sportsMeet():null
  if(this.meet)this.model.add(this.meet)
  this.zones=w.zones.map(o=>{let ob=new T.Box3(new V(-o.w/2,-o.h/2,-o.d/2),new V(o.w/2,o.h/2,o.d/2))
   let inv=new M().makeRotationY(o.a).setPosition(...o.p).invert();return {ob,inv,id:o.id}})
  this.sun.shadow.mapSize.setScalar(Math.min(this.r.capabilities.maxTextureSize,this.lite?2048:4096))
  this.setTime(t)
 }
 async warm(p){
  this.context.zones.update(p)
  if(this.r.compileAsync&&this.r.extensions.has('KHR_parallel_shader_compile')){
    // 制卡时交给浏览器异步编译。没有并行支持的设备走常规首帧。
    try{await this.r.compileAsync(this.scene,this.cam)}catch{}
  }
 }
 celebrate(yes,title){
  if(this.meet)this.meet.visible=!yes
  if(!this.festival&&yes){
    this.festival=this.meet?ceremony(title):birthday()
    this.model.add(this.festival)
  }
  if(this.festival){
    if(yes&&this.meet)this.festival.userData.retitle(title)
    this.festival.visible=!!yes
    if(this.w.celebration!==!!yes)this.w.nav=null
    this.w.celebration=!!yes
    this.partyLight()
    this.r.shadowMap.needsUpdate=true
  }
 }
 partyLight(){
  const amount=this.festival?.visible?1-times[this.time].day:0
  this.context.field.party.value=amount
  this.festival?.userData.lighting?.(amount)
 }
 setTime(t){
  let a=times[t],{sun,sky,fill,w}=this
  this.time=t
  this.scene.fog.color.set(a.fog);this.scene.fog.near=42;this.scene.fog.far=a.far
  let U=sky.material.uniforms;U.topC.value.set(a.sky);U.horiz.value.set(a.fog);U.sunny.value.set(a.halo);U.sunDir.value.fromArray(a.sun).normalize();U.cloud.value=a.cloud
  fill.color.set(a.hemi);fill.groundColor.set(a.base);fill.intensity=a.amb
  sun.color.set(a.light);sun.intensity=a.key
  let old=w.data.id==='old',center=new V(old?0:-37,0,old?-90:-240)
  sun.position.copy(U.sunDir.value).multiplyScalar(700).add(center)
  sun.target.position.copy(center)
  let cam=sun.shadow.camera,d=old?268:397
  Object.assign(cam,{left:-d,right:d,top:d,bottom:-d,near:130,far:1320})
  cam.updateProjectionMatrix()
  this.r.shadowMap.needsUpdate=true
  for(let mat of Object.values(this.context.materials)){
   let k=mat.userData.key
   if(mat.emissive){
    mat.emissive.set(k==='towerStone'?0xc6e8ff:k==='towerGold'?0xffa036:k==='towerWall'?0xffba63:0xffcc7f)
    mat.emissiveIntensity=(k==='towerGold'?2.14:k==='towerWall'?1.06:k==='towerStone'?1.8:k==='light'?1.25:k==='lampglass'?.52:k==='glass'?.027:k==='brass'?.17:k==='line'?.036:0)*(1-a.day)
   }
  }
  this.context.field.dark.value=(1-a.day)**1.7
  this.context.glowMat.opacity=1-a.day
  this.context.glowMat.visible=t!==0
  this.partyLight()
 }
 frame(view,t,steady=false){
  let {cam}=this
  let spin=this.context.materials.blade?.userData.spin
  if(spin)spin.value=this.stillFans?0:(t*1.587)%TAU
  this.scene.fog.near=42+Math.max(view.y-20,0)*1.28
  this.scene.fog.far=times[this.time].far+Math.max(view.y-20,0)*.48
  const follow=view.follow,position=follow||view
  const contact=this.context.field.walker.value
  contact.w=0
  if(this.avatar)this.avatar.root.visible=!!follow?.show
  if(follow?.show){
   if(!this.avatar||this.avatarLook!==follow.look){
    this.avatar?.root.removeFromParent()
    this.avatar?.dispose()
    this.avatarLook=follow.look
    this.avatar=figure(follow.look,true)
    this.scene.add(this.avatar.root)
   }
   const {root,locomotion}=this.avatar
   const base=view.jump?.base||0
   const floor=base?view.level+base:this.shoeFloor(view.x,view.z,view.level)
   const height=Math.max(0,(view.jump?.height||0)-base)
   root.position.set(view.x,follow.feet+(floor-view.level-base)*clamp(1-height*2,0,1),view.z)
   contact.set(view.x,floor,view.z,.56/(1+height*2.8))
   root.rotation.y=view.yaw+Math.PI+follow.turn
   locomotion(t,follow)
  }
  cam.position.set(position.x,position.y,position.z)
  cam.rotation.set(position.pitch,position.yaw,0,'YXZ')
  let near=view.ground?.076:clamp(view.y*.011,.32,2.9)
  if(cam.fov!==view.fov||cam.near!==near){cam.fov=view.fov;cam.near=near;cam.updateProjectionMatrix()}
  this.sky.position.copy(cam.position)
  for(let {f,w,h,b} of this.context.flags) {
   let pos=f.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    let x=b[i*3],u=x/w,y=b[i*3+1]
    pos.setXYZ(i,x*.96,y-.14*u+.065*u*Math.cos(6*u-3.5*t),u*(.26*Math.sin(8*u-4*t)+.16*Math.sin(14*u-2*t+y)))
   }
   pos.needsUpdate=true;f.geometry.computeVertexNormals()
  }
  this.context.zones.update(view)
  this.context.doors?.(view,t,steady)
  this.context.boom?.(view)
  if(this.festival?.visible)this.festival.userData.tick?.(steady?0:t)
  this.friends?.frame(view,t,!this.pass?.visible&&!this.inStory)
  this.neighbors?.frame(view,t,!this.pass?.visible&&!this.inStory,steady||this.stillFans)
  this.paper?.frame(cam)
  this.r.render(this.scene,cam)
  this.pass?.draw(this.r,t,this.time,steady)
 }
 project(p){
  let v=new V(...p).project(this.cam)
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z>=1||v.z< -1]
 }
 pick(x,y){
  this.ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},this.cam)
  let ray=this.ray.ray,dd=Infinity,id=null
  for(let {inv,ob,id:key} of this.zones) {
   let r=ray.clone().applyMatrix4(inv),pt=r.intersectBox(ob,new V())
   if(pt&&pt.distanceTo(r.origin)<dd){id=key;dd=pt.distanceTo(r.origin)}
  }
  // 先沿视线寻找第一次穿过地表的位置，再二分细化。校前广场低于校内零点。
  let pos=null
  const O=ray.origin,U=ray.direction
  if(U.y<0||O.y<15){
   const gap=t=>O.y+U.y*t-this.w.height(O.x+U.x*t,O.z+U.z*t)-.13
   let from=U.y<-.01&&O.y>15?(O.y-15)/(-U.y):0
   for(let to=from+.16;to<2220;to+=clamp(to*.045,.18,2.75)){
    if(gap(to)<=0){
     for(let k=0;k<13;k++){let mid=(from+to)/2;if(gap(mid)>0)from=mid;else to=mid}
     pos=[O.x+U.x*to,O.z+U.z*to]
     if(to+.14<dd)id=null
     break
    }
    if(U.y>=0&&O.y+U.y*to>15)break
    from=to
   }
  }
  return {id,pos}
 }
}

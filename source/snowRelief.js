import * as T from 'three'
import {rng} from './data.js'

// 冬季独有的几何体。树上小雪团和车顶雪层复用网格，不参与导航、碰撞和俯视遮挡图。
const up=new T.Vector3(0,1,0)
function roundedSnow(car,lite=false){
 const g=new T.SphereGeometry(1,car?28:lite?7:10,car?14:lite?5:6)
 const p=g.attributes.position,colors=[]
 const rounded=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v)<1e-6?0:Math.abs(v),k)
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const ridge=.5*Math.sin(x*7+z*3)+.32*Math.sin(z*11-x*4)+.18*Math.cos(x*15+z*8)
  if(car){
   x=rounded(x,.145);z=rounded(z,.145)
   y=rounded(y,.43)*(1.+.13*ridge)
  }else{
   const bulge=1+.32*ridge+.13*Math.sin(9*x-5*z)
   x*=bulge;z*=bulge
   y=rounded(y,.68)*(.88+.27*ridge)-.89*(x*x+z*z)+.17*ridge
  }
  p.setXYZ(i,x,y,z)
  const shade=car?.65+.33*T.MathUtils.smoothstep(y,-.42,.87):.35+.45*T.MathUtils.smoothstep(y,-1.35,.82)
  colors.push(shade*.88,shade*.95,Math.min(1,shade+.045))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}
function settledMaterial(uniforms,depth,car,lite=false){
 const m=new T.MeshLambertMaterial({vertexColors:true})
 m.customProgramCacheKey=()=>car?'car-snow':lite?'branch-snow-lite':'branch-snow'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='uniform float snow;\n'+depth+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 centre=instanceMatrix[3].xyz;
   float covered=topAt(centre.xz)-centre.y;
   float show=1.-smoothstep(${car?'.10,.32':'.37,1.82'},covered);
   ${car?'':lite?'show*=1.-smoothstep(24.,35.,length(cameraPosition-centre));':'show*=1.-smoothstep(42.,61.,length(cameraPosition-centre));'}
   transformed*=show*sqrt(snow);
  `)
 }
 return m
}

// 直接在各树冠的朝上三角面取样，让雪团底部嵌入叶簇。只加载相机附近的树。
function branches(viewer,group,depth){
 const {geos,weather}=viewer.context,random=rng(67229)
 const tiles=new Map(),side=viewer.lite?18:30
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone(),point=a.clone(),scale=a.clone()
 const transform=new T.Matrix4(),transformCopy=new T.Matrix4(),spin=new T.Quaternion(),rotation=spin.clone()
 for(const tag of ['crown0','crown1','crown2']){
  const attr=geos[tag]?.attributes.position
  if(!attr)continue
  for(const [pos,size,,yaw] of viewer.w.batches[tag+':canopy']){
   const i=Math.floor(pos[0]/side),j=Math.floor(pos[2]/side),key=i+4096*j
   let tile=tiles.get(key)
   if(!tile)tiles.set(key,tile={x:(i+.5)*side,z:(j+.5)*side,matrices:[]})
   transform.makeRotationY(yaw).scale(scale.fromArray(size).multiplyScalar(viewer.illumination.season===3?.928:1)).setPosition(...pos)
   for(let k=0;k<attr.count;k+=3){
    if(attr.getY(k)+attr.getY(k+1)+attr.getY(k+2)<.18||random()>.18)continue
    a.fromBufferAttribute(attr,k).applyMatrix4(transform)
    b.fromBufferAttribute(attr,k+1).applyMatrix4(transform).sub(a)
    c.fromBufferAttribute(attr,k+2).applyMatrix4(transform).sub(a)
    normal.crossVectors(b,c).normalize()
    if(normal.y<.19)continue
    point.copy(a).addScaledVector(b,.18+.28*random()).addScaledVector(c,.18+.28*random())
    const r=Math.min(.56,Math.sqrt(size[0]*size[2])*(.13+.132*random()))
    const h=.012+r*(.045+.049*random())
    point.addScaledVector(normal,.13*h)
    rotation.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,random()*Math.PI*2))
    transformCopy.compose(point,rotation,scale.set(r,h,r*(.33+.47*random()))).toArray(tile.matrices,tile.matrices.length)
   }
  }
 }
 const geometry=roundedSnow(false,viewer.lite),mat=settledMaterial(weather.uniforms,depth,false,viewer.lite)
 for(const t of tiles.values()){
  const node=t.node=new T.InstancedMesh(geometry,mat,t.matrices.length/16)
  node.instanceMatrix.array.set(t.matrices);t.matrices=null
  node.name='枝梢积雪';node.receiveShadow=true
  group.add(node)
 }
 const limit=((viewer.lite?35:61)+side/Math.SQRT2+7)**2
 return p=>{
  for(const t of tiles.values())t.node.visible=(p.x-t.x)**2+(p.z-t.z)**2<limit
 }
}

function vehicles(viewer,group,depth){
 const caps=[]
 for(const [pos,size,,angle] of viewer.w.batches['box:flat']||[]){
  if(size[0]!==1.67||size[1]!==.11||size[2]!==2.63)continue
  // 车身局部原点在车顶前方 25 厘米，前后盖分别落在车身顶面。
  const base=new T.Matrix4().makeRotationY(angle).setPosition(...pos)
  for(const [z,y,w,d,h] of [[0,.057,1.47,2.28,.035],[1.865,-.49,1.59,1.06,.032],[-1.615,-.49,1.51,.58,.027]]){
   caps.push(base.clone().multiply(new T.Matrix4().makeScale(w/2,h,d/2).setPosition(0,y,z)))
  }
 }
 if(!caps.length)return
 const mesh=new T.InstancedMesh(roundedSnow(true),settledMaterial(viewer.context.weather.uniforms,depth,true),caps.length)
 caps.forEach((m,i)=>mesh.setMatrixAt(i,m))
 mesh.name='车顶与前后盖积雪';mesh.receiveShadow=true;group.add(mesh)
}

// 近景雪面固定在世界网格上。跨越屋檐、墙脚和台阶的三角形在断面处收回到底色。
function blanket(viewer,group,depth){
 const steps=viewer.lite?144:208
 const geo=new T.PlaneGeometry(steps,steps,steps,steps).rotateX(-Math.PI/2)
 const mat=new T.MeshLambertMaterial({color:0xe1ecf8,transparent:true,opacity:.45,depthWrite:false})
 const {weather,field}=viewer.context
 mat.userData.key='paving'
 mat.customProgramCacheKey=()=>'snow-ground'
 field.shade(mat)
 const before=mat.onBeforeCompile
 mat.onBeforeCompile=function(s,r){
  before.call(this,s,r)
  Object.assign(s.uniforms,weather.uniforms)
  const vary='varying float validSnow; varying float drift;\n'
  s.vertexShader=depth+vary+`
   uniform float snow;
   // 插值噪声及两个偏导，沿同一雪面计算高度与光照法线。
   vec3 driftAt(vec2 x,float scale){
    vec2 p=x*scale,cell=floor(p),f=fract(p);
    vec2 u=f*f*(3.-2.*f),du=6.*f*(1.-f)*scale;
    vec4 a=fract(dot(cell,vec2(.1031,.3717))+vec4(0.,.1031,.3717,.4748));
    a=2.*fract(a*(a+33.33)*47.17)-1.;
    vec2 lines=mix(a.xz,a.yw,u.x);
    return vec3(mix(lines.x,lines.y,u.y),du.x*mix(a.y-a.x,a.w-a.z,u.y),du.y*(lines.y-lines.x));
   }
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   float cell=extent.z/float(textureSize(snowDepth,0).x);
   vec2 q=(floor((cameraPosition.xz-extent.xy)/cell)+position.xz+.5)*cell+extent.xy;
   vec2 uvSnow=mapAt(q);
   float base=structureAt(uvSnow);
   vec2 dx=vec2(cell,0.),dz=dx.yx;
   vec4 around=vec4(structureAt(mapAt(q+dx)),structureAt(mapAt(q-dx)),structureAt(mapAt(q+dz)),structureAt(mapAt(q-dz)));
   vec4 slope=abs(around-base);
   float stepHeight=max(max(slope.x,slope.y),max(slope.z,slope.w));
   validSnow=step(0.5,texture2D(snowMask,uvSnow).r)*(1.-step(.115,stepHeight));
   validSnow*=1.-step(.5,max(abs(uvSnow.x-.5),abs(uvSnow.y-.5)));
   float bank=smoothstep(.016,.11,stepHeight);
   float shade=smoothstep(.6,3.5,topAt(q)-base);
   float fade=(1.-smoothstep(.27,.49,length(position.xz)/${steps}.))*(1.-smoothstep(34.,54.,cameraPosition.y));
   vec3 noiseDrift=driftAt(q,.53)*.65+driftAt(q,1.38)*.28+driftAt(q,2.14)*.07;
   drift=noiseDrift.x;
   float heightSnow=(.005+.026*drift+.012*bank)*snow*fade*(1.-.86*shade);
   objectNormal=normalize(vec3(-.038*noiseDrift.y,1.,-.038*noiseDrift.z));
  `).replace('#include <begin_vertex>',`
   vec3 transformed=vec3(q.x,base+heightSnow-.012,q.y);
  `)
  s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(validSnow<.999)discard;
   diffuseColor.rgb*=.92+.105*drift;
   diffuseColor.a*=smoothstep(.23,.89,drift);
  `)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.renderOrder=-2;mesh.name='露天起伏雪面';mesh.receiveShadow=true;mesh.frustumCulled=false
 group.add(mesh)
 return mesh
}

export function snowRelief(viewer,top,range){
 const depth=`
  uniform sampler2D snowDepth,snowMask;
  uniform vec3 extent;
  vec2 mapAt(vec2 p){return (p-extent.xy)*vec2(1.,-1.)/extent.z+.5;}
  float structureAt(vec2 uv){
   return ${top}.0-dot(texture2D(snowMask,uv).gb,vec2(256.,1.)/257.)*${range}.0;
  }
  float topAt(vec2 p){return ${top}.0-texture2D(snowDepth,mapAt(p)).r*${range}.0;}
 `
 const group=new T.Group()
 group.name='冬季积雪'
 const near=branches(viewer,group,depth),surface=blanket(viewer,group,depth)
 vehicles(viewer,group,depth)
 viewer.model.add(group)
 return {group,update(p){
  group.visible=!!viewer.context.weather.uniforms.snow.value
  if(!group.visible)return
  surface.visible=p.y<55
  near(p)
 }}
}

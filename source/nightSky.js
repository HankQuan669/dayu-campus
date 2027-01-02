import * as T from 'three'
import {Observer,Rotation_EQJ_HOR,Equator,Body} from 'astronomy-engine'
import {unzlibSync} from 'fflate'
import {catalog} from './skyCatalog.js'
import {band} from './galacticBand.js'

// 以校园地图的参考点为观测地点，时钟显示的时分视为当地民用时（UTC+8）。
// 旧校区和新校区相隔数公里，沿用各自的指南针方向，不请求设备定位。
const observer=new Observer(25.391701,114.357568,150)
const rad=Math.PI/180
export function direction(ra,dec){
 const a=ra*rad,d=dec*rad
 return new T.Vector3(Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d))
}
export function localSky(year,day,minute,angle){
 const date=new Date(Date.UTC(year,0,day,0,minute-480))
 // Astronomy Engine 的水平系为北、西、上。模型中的南向为 +Z。
 const axes=Rotation_EQJ_HOR(date,observer).rot
 const c=Math.cos(angle),s=Math.sin(angle)
 const matrix=new T.Matrix3().fromArray(axes.flatMap(([n,w,u])=>[s*n-c*w,u,-c*n-s*w]))
 const planet=body=>{
  const {vec}=Equator(body,date,observer,false,true)
  return new T.Vector3(vec.x,vec.y,vec.z).normalize().applyMatrix3(matrix)
 }
 const moon=planet(Body.Moon),sun=planet(Body.Sun)
 return {date,matrix,moon,sun,lit:(1-moon.dot(sun))*.5}
}

// 线段端点为 HIP 编号。连线只在开启星图时显示，不改变亮星的实际位置。
const strokes=[
 [67301,65378,62956,59774,58001,53910,54061,59774], // 北斗
 [8886,6686,4427,3179,746], // 仙后座
 [27989,25336,25930,26311,26727,27989],[25930,24436,27366,26727], // 猎户
 [91262,102098,97649,91262], // 夏季大三角
 [32349,37279,27989,32349], // 冬季大三角
 [102098,100453,95947],[97165,100453,104732],
 [11767,85822,82080,77055,79822,75097,72607,77055],
 [80763,81266,82396,82514,85927,86670,87073,86228,85696]
]
const names={11767:'北极星',54061:'天枢',67301:'摇光',91262:'织女星',97649:'牛郎星',102098:'天津四',
 27989:'参宿四',24436:'参宿七',32349:'天狼星',37279:'南河三',80763:'心宿二',69673:'大角星',65474:'角宿一',
 24608:'五车二',21421:'毕宿五',37826:'北河三',113368:'北落师门',30438:'老人星',3179:'王良四'}
const starVertex=`
uniform mat3 toWorld;
uniform float density, darkness, wash, localLight;
uniform vec3 moon;
attribute float magnitude;
attribute vec3 tint;
varying vec3 glow;
void main(){
 vec3 d=toWorld*position;
 float air=smoothstep(.025,.42,d.y);
 float dim=wash*(.28+.72*pow(max(dot(d,moon),0.),8.));
 float mag=magnitude+2.93*localLight+dim*1.35+(1.-air)*1.75;
 float light=(1.-localLight*.34)*(1.-smoothstep(5.0,6.08,mag))*darkness*smoothstep(0.,.14,d.y);
 float bright=clamp((5.95-mag)/6.6,0.,1.);
 glow=tint*(.155+1.32*pow(bright,1.55))*light;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);
 gl_Position.z=gl_Position.w*.99999;
 gl_PointSize=(3.8+6.5*bright*bright)*density;
 if(light<.008 || dot(d,moon)>.999983)gl_Position=vec4(3.,3.,3.,1.);
}`
const starFragment=`
varying vec3 glow;
void main(){
 vec2 d=gl_PointCoord-.5;
 float k=dot(d,d);
 gl_FragColor=vec4(glow*(exp(-38.*k)+.112*exp(-12.*k)),1.);
}`

export const nightUniforms=`
uniform sampler2D milkyWay;
uniform mat3 toEquator;
uniform vec3 moon,solar;
uniform float wash,overcast,localLight,starLayer;`
export const nightShader=`
 if(stars>.001 && v>0.){
  vec3 e=toEquator*d;
  vec2 uv=vec2(.5+atan(e.y,e.x)/6.2831853,.5-asin(clamp(e.z,-1.,1.))/3.14159265);
  float band=texture2D(milkyWay,uv).r;
  float dust=.72+.37*ns(e.xy*28.+e.z*11.)+.21*ns(e.yz*84.);
  float m=clamp(dot(moon,d),-1.,1.);
  float visibility=starLayer*(1.-.985*localLight)*smoothstep(.035,.49,v)*(1.-.82*wash)*(1.-.85*overcast);
  col+=stars*visibility*(.016+.049*band)*band*dust*vec3(.88,.91,1.);
  col+=stars*vec3(.027,.032,.043)*wash*pow(max(0.,m),80.);
  // 月面位置与明暗方向用地心赤道系转出的站心方向，圆盘稍放大便于小屏辨认。
  vec3 t=(d-moon*m)/.0058;
  float r=dot(t,t);
  if(m>.99 && r<1.5){
   vec3 normal=t-moon*sqrt(max(0.,1.-r));
   float lightSide=smoothstep(-.09,.11,dot(normal,solar));
   col=mix(col,vec3(.011,.016,.032)+vec3(1.,.953,.82)*lightSide,stars*(1.-smoothstep(.79,1.21,r)));
  }
 }`

export function nightSky(sky){
 const u=sky.material.uniforms
 const map=new T.DataTexture(unzlibSync(Uint8Array.from(atob(band),x=>x.charCodeAt(0))),1024,512,T.RedFormat)
 map.wrapS=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 Object.assign(u,{milkyWay:{value:map},toEquator:{value:new T.Matrix3()},moon:{value:new T.Vector3()},solar:{value:new T.Vector3()},wash:{value:0},overcast:{value:0},localLight:{value:0},starLayer:{value:1}})
 const stars=new Map(),positions=[],colors=[],mag=[]
 for(const [id,ra,dec,m,bv] of catalog){
  const p=direction(ra,dec)
  stars.set(id,p)
  positions.push(...p.toArray());mag.push(m)
  const k=T.MathUtils.clamp((bv+.17)/1.9,0,1)
  colors.push(Math.min(1,.75+k*.65),.9-.15*k,1-.49*k)
 }
 const g=new T.BufferGeometry()
 for(const [name,list,size] of [['position',positions,3],['tint',colors,3],['magnitude',mag,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
 const uniforms={toWorld:{value:new T.Matrix3()},moon:u.moon,darkness:{value:0},density:{value:1},wash:u.wash,localLight:u.localLight}
 const points=new T.Points(g,new T.ShaderMaterial({uniforms,vertexShader:starVertex,fragmentShader:starFragment,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 points.frustumCulled=false;points.renderOrder=-80
 sky.add(points)
 const chart=new T.Group(),segments=[]
 for(const line of strokes)for(let i=1;i<line.length;i++)segments.push(stars.get(line[i-1]),stars.get(line[i]))
 const links=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying float h;void main(){h=(modelMatrix*vec4(position,0.)).y;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}`,
  fragmentShader:`varying float h;void main(){gl_FragColor=vec4(.49,.77,.98,.35*smoothstep(.045,.23,h));}`}))
 links.frustumCulled=false;links.renderOrder=-79;chart.add(links);sky.add(chart)
 const labels=[]
 function makeLabels(){
  for(const [id,name] of Object.entries(names)){
   const canvas=document.createElement('canvas');canvas.width=192;canvas.height=60
   const ctx=canvas.getContext('2d')
   ctx.font='500 36px "Microsoft YaHei", sans-serif';ctx.lineJoin='round';ctx.strokeStyle='#101b33';ctx.lineWidth=5
   ctx.strokeText(name,4,42);ctx.fillStyle='#e0eeff';ctx.fillText(name,4,42)
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
   const s=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true,sizeAttenuation:false,fog:false}))
   s.position.copy(stars.get(+id)).multiplyScalar(1500);s.center.set(-.08,.85)
   s.renderOrder=-78;labels.push(s);chart.add(s)
  }
 }
 return {
  points,chart,
  target(season){
   const sky=uniforms.toWorld.value
   const summer=[direction(286,-5),stars.get(97649),stars.get(102098)]
   const winter=[stars.get(26311),stars.get(32349),stars.get(24608)]
   const list=season===1||season===2?[...summer,...winter]:[...winter,...summer]
   const targets=list.map(v=>v.clone().applyMatrix3(sky))
   return targets.find(v=>v.y>.48)||targets.sort((a,b)=>b.y-a.y)[0]
  },
  set(a,angle){
   const dark=a.stars
   u.starLayer.value=a.showStars===false?0:1
   points.visible=dark>.001&&!!u.starLayer.value
   chart.visible=points.visible&&!!a.chart&&dark>.05
   u.overcast.value=a.overcast??(a.snow?.68:0)
   if(dark<=.001)return
   const {matrix,moon,sun,lit}=localSky(a.year||2026,a.dayOfYear,a.minute,angle)
   uniforms.toWorld.value.copy(matrix);u.toEquator.value.copy(matrix).transpose()
   u.moon.value.copy(moon);u.solar.value.copy(sun)
   u.wash.value=lit*T.MathUtils.smoothstep(moon.y,-.01,.5)
   uniforms.darkness.value=dark*(1-.44*(a.snowDepth??0))
   if(chart.visible){
    if(!labels.length)makeLabels()
    chart.setRotationFromMatrix(new T.Matrix4().setFromMatrix3(matrix))
    for(const s of labels)s.visible=s.position.clone().applyMatrix3(matrix).y>100
   }
  },
  frame(camera,renderer){
   if(!points.visible)return
   const ratio=renderer.getPixelRatio()
   uniforms.density.value=Math.min(2.4,ratio*Math.max(.9,Math.min(1.4,68/camera.fov)))
   if(chart.visible){
    const h=2*Math.tan(camera.fov*rad/2)*21*ratio/renderer.domElement.height
    for(const s of labels)s.scale.set(h*3.2,h,1)
   }
  }
 }
}

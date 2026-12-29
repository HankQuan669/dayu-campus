import * as T from 'three'
import {rng,clamp,TAU,smooth,mix} from './data.js'

// 东门南侧、后排附房屋顶。所有升空轨迹从同一个世界坐标出发。
export const roof=[160.45,4.025,38.00]
const white=[1,.91,.68],honey=[1,.62,.185],ruby=[1,.071,.126],rose=[1,.211,.45],
 aqua=[.11,.81,1],jade=[.155,1,.51],violet=[.63,.32,1],silver=[.75,.886,1]
const garden=[ruby,honey,jade,aqua,rose,violet]
const bill=[
 // 起飞时刻、横向散开量、爆点海拔、半径、弹型、外焰、内焰
 [11.13,0,49,20,'mum',ruby,honey],
 [12.28,-15,43,14,'ring',aqua,violet],
 [12.82,19,55,19,'palm',honey,white],
 [13.54,-4,65,21,'split',violet,rose],
 [14.55,25,40,13,'ring',jade,honey],
 [14.68,-21,41,14,'ring',rose,honey],
 [15.03,4,49,20,'rain',honey,white],
 [16.94,0,69,23,'mum',aqua,jade],
 [17.33,-19,50,15,'split',rose,ruby],
 [17.51,21,52,16,'split',rose,violet],
 [18.60,-8,40,14,'palm',jade,honey],
 [18.83,8,48,15,'palm',aqua,white],
 [19.65,-3,64,24,'ring',ruby,honey],
 [20.04,17,50,16,'rain',honey,honey],
 [20.06,-21,46,15,'rain',honey,white],
 [21.75,-16,56,17,'mum',violet,aqua],
 [22.17,15,44,18,'mum',jade,rose],
 [22.84,1,68,24,'split',ruby,silver],
 [23.46,-21,43,14,'palm',honey,ruby],
 [23.51,24,42,14,'palm',honey,rose],
 [23.95,-11,57,20,'ring',aqua,rose],
 [24.36,13,61,21,'mum',rose,honey],
 [24.92,-4,68,23,'rain',honey,white],
 [25.01,-20,46,16,'rain',honey,ruby],
 [25.13,22,49,17,'rain',honey,jade],
 [25.53,0,48,19,'stars',ruby,honey]
]
const vertex=`
 attribute vec3 radiance;
 varying vec3 tint;
 #ifdef SPARK
 attribute float diameter;
 uniform float focal;
 #endif
 void main(){
   vec4 eye=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*eye;
   tint=radiance;
   #ifdef SPARK
   gl_PointSize=clamp(focal*diameter/(-eye.z),2.6,480.);
   #endif
 }`
const fragment=`
 varying vec3 tint;
 void main(){
   #ifdef SPARK
   vec2 pos=2.*gl_PointCoord-1.;
   float d=dot(pos,pos);
   float a=(exp(-d*74.)+.27*exp(-d*14.)+.13*exp(-d*3.6))*(1.-d);
   gl_FragColor=vec4(tint,max(0.,a));
   #else
   gl_FragColor=vec4(tint,1.);
   #endif
 }`
function stream(group,capacity,dots){
 const geo=new T.BufferGeometry(),focal={value:500}
 function field(name,n){
  const a=new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a)
  return a.array
 }
 const xyz=field('position',3),rgb=field('radiance',3),sizes=dots&&field('diameter',1)
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{focal},
  defines:dots?{SPARK:1}:{},transparent:true,blending:T.AdditiveBlending,toneMapped:false,depthWrite:false})
 const obj=dots?new T.Points(geo,mat):new T.LineSegments(geo,mat)
 obj.renderOrder=dots?7:6;obj.frustumCulled=false;group.add(obj)
 let k=0
 return {
  add(x,y,z,c,light,size){
   if(k>=capacity)return
   const i=3*k
   xyz[i]=x;xyz[i+1]=y;xyz[i+2]=z
   rgb[i]=c[0]*light;rgb[i+1]=c[1]*light;rgb[i+2]=c[2]*light
   if(dots)sizes[k]=size
   k++
  },
  finish(px){
   focal.value=px
   geo.setDrawRange(0,k)
   if(k)for(const a of Object.values(geo.attributes)){
    a.clearUpdateRanges();a.addUpdateRange(0,k*a.itemSize);a.needsUpdate=true
   }
   k=0
  },
  dispose(){geo.dispose();mat.dispose()}
 }
}

function design([start,dx,y,r,pattern,outer,inner],random){
 const flight=.58+Math.sqrt(y)*.11,end=start+flight,x=roof[0]+dx*.474,z=roof[2]-dx*.881
 const rain=pattern==='rain',palm=pattern==='palm',ring=pattern==='ring'
 const sparks=[],n=palm?22:ring?116:rain?163:220
 const offset=TAU*random()
 for(let i=0;i<n+56;i++){
  const middle=i>=n,hoop=ring&&!middle
  let a=offset+(hoop?i*TAU/n:i*2.39996323)
  let u=middle?random()*2-1:1-2*(i+random())/n
  if(palm&&!middle)u=.24+.69*random()
  const b=Math.sqrt(1-u*u)
  let vx=b*Math.sin(a),vy=u,vz=b*Math.cos(a)
  if(hoop){
   const side=Math.cos(a),tilt=.21*Math.sin(a)
   vx=.474*side+.881*tilt;vy=.978*Math.sin(a);vz=-.881*side+.474*tilt
  }
  const speed=r*(hoop?1.77+random()*.035:1.46+random()*.61)*(middle?.27+.29*random():1)
  const col=middle?inner:pattern==='stars'?garden[i%6]:pattern==='split'&&vx<0?inner:outer
  const wind=.4+.61*random()
  sparks.push({vx:speed*vx,vy:speed*vy+3.9,vz:speed*vz,wind,col,
   life:(.72+.42*random())*(middle?1.05:rain?3.68:palm?2.92:hoop?2.05:2.39),
   phase:TAU*random(),tail:(.16+.25*random())*(rain||palm?2.8:1),
   fall:rain?3.44:2.48,girth:(palm?2.64:1.83)*(.81+random()*.41),hot:random()>.82})
 }
 return {start,flight,end,x,y,z,r,sparks,rain,palm,ring,dx,outer,inner}
}

// 球形发散，线性阻力使火星减速，长尾受重力与侧风影响。用时间求位置，低帧率下也保持同一节奏。
export function pyrotechnics(viewer,group,sounds){
 const random=rng(12312359),shells=bill.map(row=>design(row,random))
 const points=stream(group,17600,true),lines=stream(group,29800,false)
 const draw=points.add,line=lines.add
 const lamp=viewer.fill,horizon=viewer.sky.material.uniforms.horiz.value
 const ambient=lamp.color.clone(),floor=lamp.groundColor.clone(),haze=horizon.clone()
 const light=new T.Color(),tint=new T.Color(),resolution=new T.Vector2()
 let last=0
 function frame(t,view){
  let red=0,green=0,blue=0
  for(const e of shells){
   const {start,end,x,y,z,flight,r,outer,dx,rain,palm}=e
   const p=t-start,age=t-end,pan=clamp(dx/48,-.55,.55),size=r/23
   if(p<0||age>4.55)continue
   if(last<end+.29&&age>=.29)sounds?.burst(r>=19,.45+.44*size,pan,rain||palm)
   // 带着火星和尾迹升空，先快后慢。
   if(age<.9){
    let a0,b0,c0
    for(let j=0;j<58;j++){
     const s=Math.min(p,flight)-j*.015
     if(s<0)break
     const u=s/flight,v=p-s,fade=Math.exp(-5.3*v)
     const a=mix(roof[0],x,u)+.09*Math.sin(21*u)+v*.69,b=mix(roof[1],y,u)+11*u*(1-u)-4.7*v*v,c=mix(roof[2],z,u)+.075*Math.cos(21*u)*u
     if(!j&&age<0){
      draw(a,b,c,white,2.5,3.7);draw(a,b,c,honey,.39,17)
     }
     if(j){
      line(a0,b0,c0,white,fade*1.51);line(a,b,c,honey,fade*1.34)
      const w=Math.sin(713*s)*Math.cos(51*s)
      draw(a+v*w,b+v*Math.cos(337*s),c+v*.81*w,honey,(1.28+w)*fade*1.3,1.45)
     }
     a0=a;b0=b;c0=c
    }
   }
   if(age<0)continue
   const peak=Math.exp(-age*8),spill=(.69*peak+.39*Math.exp(-age*1.66))*size
   red+=(outer[0]+.2)*spill;green+=(outer[1]+.19)*spill;blue+=(outer[2]+.2)*spill
   draw(x,y,z,white,peak*2.6,16+age*27)
   draw(x,y,z,outer,.53*Math.exp(-age*1.77),r*4)
   const drag=s=>(1-Math.exp(-s*1.58))/1.58
   const track=drag(age),sag=age*age
   for(const f of e.sparks){
    if(age>f.life)continue
    const stage=age/f.life,fade=1-smooth((stage-.61)/.39)
    const blink=.78+.21*Math.sin(f.phase+39*age)
    const glint=(rain||f.hot)&&stage>.22&&Math.sin(f.phase*7+69*age)>.81
    const power=fade*(glint?2.17:blink)*(1.31-.43*stage)
    const col=glint?white:f.col
    const a=x+f.vx*track+f.wind*sag*.31,b=y+f.vy*track-f.fall*sag,c=z+f.vz*track
    draw(a,b,c,col,power*1.78,f.girth*(glint?1.54:1))
    if(glint||f.hot)draw(a,b,c,f.col,power*.26,7.35)
    const pieces=rain||palm?5:2
    let ax=a,by=b,cz=c
    for(let j=1;j<=pieces;j++){
     const prev=Math.max(0,age-j*f.tail/pieces),dt=drag(prev),sq=prev*prev
     const a1=x+f.vx*dt+f.wind*sq*.31,b1=y+f.vy*dt-f.fall*sq,c1=z+f.vz*dt
     const mag=power*(palm?.86:rain?.55:.63)
     line(ax,by,cz,f.col,mag*(1-(j-1)/pieces));line(a1,b1,c1,f.col,mag*(1-j/pieces))
     if((rain||palm)&&Math.cos(95*prev+f.phase)>.31)
      draw(a1+.063*Math.sin(f.phase),b1-.035*j*j,c1,honey,mag*2.64,1.07)
     if(prev<=0)break
     ax=a1;by=b1;cz=c1
    }
   }
  }
  last=t
  viewer.r.getDrawingBufferSize(resolution)
  const px=resolution.y/(2*Math.tan(view.fov*Math.PI/360))
  points.finish(px);lines.finish(px)
  light.setRGB(Math.min(1.2,red),Math.min(1.2,green),Math.min(1.2,blue))
  lamp.color.copy(ambient).add(tint.copy(light).multiplyScalar(.42))
  lamp.groundColor.copy(floor).add(tint.copy(light).multiplyScalar(.155))
  horizon.copy(haze).add(tint.copy(light).multiplyScalar(.105))
 }
 return {frame,dispose(){lines.dispose();points.dispose()}}
}

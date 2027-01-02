import * as T from 'three'
import {rng} from './data.js'

// 每根雨丝用相同的世界坐标生成首尾，镜头转动时落点不跟着屏幕转。
// 共用雪景的俯视深度图，树冠容许少量雨水穿过，屋面和廊顶完全挡雨。
export function rainStreaks(lite,top,range){
 const random=rng(218),count=lite?3100:5800
 const seeds=new Float32Array(count*8),tips=new Float32Array(count*6)
 for(let i=0;i<count;i++){
  for(let j=0;j<4;j++)seeds[8*i+j]=seeds[8*i+j+4]=random()
  tips[6*i+3]=1
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(tips,3))
 geo.setAttribute('drop',new T.BufferAttribute(seeds,4))
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{elapsed:{value:0},amount:{value:0},light:{value:1},snowDepth:{value:null},snowMask:{value:null},extent:{value:new T.Vector3()}},
  vertexShader:`
   attribute vec4 drop;
   varying float opacity;
   uniform float elapsed,amount,light;
   uniform vec3 extent;
   uniform sampler2D snowDepth,snowMask;
   void main(){
    vec3 size=vec3(29.,20.,29.);
    float k=drop.w;
    vec3 velocity=vec3(1.55+.55*k,-10.-6.*k,.62);
    vec3 delta=mod(drop.xyz*size+elapsed*velocity-cameraPosition+size*.5,size)-size*.5;
    vec3 p=cameraPosition+delta+velocity*(position.x-.5)*(.013+.012*k);
    vec2 uv=(p.xz-extent.xy)*vec2(1.,-1.)/extent.z+.5;
    float h=${top}.0-texture2D(snowDepth,uv).r*${range}.0;
    float solid=${top}.0-dot(texture2D(snowMask,uv).gb,vec2(256.,1.)/257.)*${range}.0;
    float distanceToEye=length(delta);
    float pass=mix(.15,1.,smoothstep(.03,.38,p.y-h))*smoothstep(.01,.12,p.y-solid);
    opacity=pass*(.18+.23*k)*(.26+.74*position.x)*light*amount*
     smoothstep(.6,1.9,distanceToEye)*(1.-smoothstep(7.,14.,distanceToEye))*(1.-smoothstep(7.,10.,abs(delta.y)));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){gl_FragColor=vec4(.78,.89,.97,opacity);}
  `
 })
 const obj=new T.LineSegments(geo,m)
 obj.frustumCulled=false;obj.renderOrder=8;obj.visible=false
 return obj
}

// 只为露天、朝上的路面着色。水光以视线掠过路面时最明显，近处才算细小的涟漪。
export const wetSurface=`
 if(wet>.001 && up>.64){
  vec2 p=snowWorld.xz;
  vec2 at=(p-extent.xy)*vec2(1.,-1.)/extent.z+.5;
  float roof=128.-dot(texture2D(snowMask,at).gb,vec2(256.,1.)/257.)*154.;
  float amount=wet*(1.-smoothstep(.08,.36,roof-snowWorld.y));
  vec3 ray=cameraPosition-snowWorld;
  float dist=max(.12,length(ray));
  float gloss=pow(1.-clamp(abs(ray.y)/dist,0.,1.),3.);
  float pool=smoothstep(.42,.69,.62*fleck(p*.79)+.38*fleck(p*2.7));
  float ripple=0.;
  if(dist<13.&&pool>.01&&amount>.01){
   vec2 q=p*3.;
   vec2 cell=floor(q);
   float phase=fract(wetTime*1.7+fleck(cell*7.));
   float r=length(fract(q)-.5+.29*vec2(fleck(cell)-.5,fleck(cell+5.)-.5));
   ripple=(1.-smoothstep(.008,.042,abs(r-.33*phase)))*(1.-phase)*pool*(1.-smoothstep(5.,13.,dist));
  }
  diffuseColor.rgb*=1.-amount*(.32+.19*pool);
  diffuseColor.rgb+=wetSky*amount*(gloss*(.12+.42*pool)+.34*ripple);
 }`

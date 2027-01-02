import * as T from 'three'
import {nightShader,nightUniforms} from './nightSky.js'

// 一张 64 KiB 循环噪声图供所有时段使用。云沿水平面投影，转身时保持方位。
export function skyUniforms(){
 const pixels=new Uint8Array(256*256)
 let seed=513471
 for(let i=0;i<pixels.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  pixels[i]=seed>>>24
 }
 const tile=new T.DataTexture(pixels,256,256,T.RedFormat)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter
 tile.generateMipmaps=true;tile.needsUpdate=true
 return {cloudMap:{value:tile},cloudShape:{value:new T.Vector4()},cloudLit:{value:new T.Color()},breeze:{value:0},rainfall:{value:0}}
}
export function setClouds(u,a){
 u.cloudShape.value.set(a.cloudStretch??1.3,a.cloudDensity??.31,a.cloudSeed??.16,a.glow??0)
 u.cloudLit.value.set(a.cloudTint??a.halo)
 u.rainfall.value=a.rain??0
}
export const skyF=`
${nightUniforms}
varying vec3 vSky;
uniform vec3 topC,horiz,sunny,sunDir,cloudLit;
uniform float cloud,stars,breeze,rainfall;
uniform vec4 cloudShape;
uniform sampler2D cloudMap;

float ns(vec2 p){return texture2D(cloudMap,(p+.5)/256.).r;}
float curls(vec2 p){
 mat2 rot=mat2(1.726,1.213,-1.213,1.726);
 float a=.47*ns(p);
 p=rot*p+5.4;a+=.265*ns(p);
 p=rot*p-12.;a+=.15*ns(p);
 p=rot*p+36.;a+=.078*ns(p);
 p=rot*p;a+=.037*ns(p);
 return a;
}
void main(){
 vec3 d=normalize(vSky);
 float v=max(d.y,0.);
 float sun=clamp(dot(sunDir,d),-1.,1.);
 float f=max(0.,sun);
 float glow=cloudShape.w;
 float facing=smoothstep(-.6,1.,sun);
 float light=smoothstep(-.21,.025,sunDir.y);
 float daylight=smoothstep(.06,.92,cloud);
 float direct=light*(1.-smoothstep(.1,.94,overcast));
 // 太阳附近的亮带低而窄，背阳面较冷。暮色从天顶先降下来。
 float h=pow(min(1.,v*1.19),mix(.62,.80,glow));
 vec3 rim=mix(horiz,mix(topC,horiz,.43+.48*facing),glow);
 vec3 col=mix(rim,topC,h);
 col+=sunny*direct*(.24*pow(f,6.)+.48*pow(f,52.)+.86*pow(f,1000.));
 float radius=mix(.011,.017,glow);
 float disk=1.-smoothstep(radius-.0018,radius+.0018,length(d-sunDir));
 col+=vec3(2.2,1.86,1.48)*direct*disk;
 ${nightShader}
 // 近处积云下缘和高层云丝采用不同尺度与速度，地平线处消隐。
 vec2 q=d.xz/(v+.105);
 mat2 skew=mat2(.87,.49,-.49,.87);
 vec2 wind=vec2(breeze,-.38*breeze);
 vec2 p=skew*q*vec2(2.9/cloudShape.x,2.7);
 float drift=cloudShape.z*6.2831853;
 vec2 seed=40.74*vec2(sin(drift),cos(drift));
 p+=vec2(74.2,118.)+wind+seed;
 float n=curls(p+vec2(.54*ns(p*.75),.46*ns(p*.85+2.8)));
 vec2 silk=skew*q*vec2(1.5,6.9)+.6*wind+seed+vec2(-67.,37.);
 float w=ns(silk)*.55+ns(silk*2.2+31.)*.3+ns(silk*4.7)*.15;
 float cover=cloudShape.y+.53*overcast;
 float edge=.628-cover*.32;
 float thickness=smoothstep(edge-.055,edge+.095,n);
 float fade=smoothstep(.006,.103,v);
 float veil=thickness*fade*(1.-.78*stars);
 vec3 thin=mix(mix(horiz,vec3(.98),.76)*cloud,cloudLit*1.16,glow*.91);
 float lace=smoothstep(.44,.75,w)*(.19+glow*.46)*fade*(1.-stars)*(1.-overcast);
 col=mix(col,thin,lace);
 float silver=1.-smoothstep(.018,.11,abs(n-edge));
 float billow=smoothstep(.35,.77,n);
 vec3 shade=mix(topC*.44,mix(horiz,vec3(1.),.74),cloud*.65)*(.42+.58*cloud);
 vec3 fluff=mix(shade,mix(horiz,vec3(1.),.81)*cloud,.29+.63*billow);
 vec3 lit=mix(topC*.52,cloudLit*(.77+.26*facing),clamp(.29+.47*facing+.39*silver-.24*billow+.31*(1.-v),0.,1.));
 fluff=mix(fluff,lit,glow);
 fluff+=direct*pow(f,9.)*(.18+.48*silver)*sunny;
 vec3 grey=mix(topC*.74,horiz*(.62+.38*daylight),clamp(.31+.47*(1.-v)+.57*(n-.5)-.14*rainfall,0.,1.));
 fluff=mix(fluff,grey,overcast);
 col=mix(col,fluff,veil*(.83+.13*overcast));
 col=mix(col,grey,overcast*(.51+.27*n)*fade);
 // 灯下的天空更亮，暗弱的银河和星点随之隐去。
 col+=vec3(.039,.033,.027)*localLight*(1.-daylight)*(.94-.71*v);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`

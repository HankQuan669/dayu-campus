import * as T from 'three'
import {fStops,limit} from './negative.cjs'

// 场景只画一次。用同一帧的深度取景，保留镂空树叶、栏杆和人物原先的遮挡关系。
const vert=`
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const shared=`
 varying vec2 st;
 uniform sampler2D zTex;
 uniform vec2 planes;
 float metres(vec2 p){
  float z=textureLod(zTex,p,0.).x;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
 }`
const sampleDistance=shared+`
 uniform vec2 spot;
 uniform vec2 stepUV;
 void main(){
  // 对焦框中心和十字四邻域取中位，避免一根发丝或单个远景像素让整个画面失焦。
  float a[5];a[0]=metres(spot);
  a[1]=metres(spot+vec2(stepUV.x,0.));a[2]=metres(spot-vec2(stepUV.x,0.));
  a[3]=metres(spot+vec2(0.,stepUV.y));a[4]=metres(spot-vec2(0.,stepUV.y));
  for(int i=0;i<3;i++)for(int j=i+1;j<5;j++){float t=min(a[i],a[j]);a[j]=max(a[i],a[j]);a[i]=t;}
  float cm=floor(clamp(a[2],.2,2000.)*100.+.5);
  gl_FragColor=vec4(mod(cm,256.),mod(floor(cm/256.),256.),floor(cm/65536.),255.)/255.;
 }`
const fragment=shared+`
 uniform sampler2D picture;
 uniform vec2 stepUV;
 uniform float strength,dioptre,radius,grainStep;
 uniform int kind;
 uniform vec4 sliders;
 uniform vec3 travel;
 uniform vec2 pan,scale;
 float coc(float z){return min(radius,strength*abs(dioptre-1./z));}
 vec3 shot(vec2 point){return sRGBTransferEOTF(textureLod(picture,point,0.)).rgb;}
 float hash(vec2 p){
  vec3 x=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.11369,.13787));
  x+=dot(x,x.yzx+19.19);
  return fract((x.x+x.y)*x.z);
 }
 vec3 lens(){
  vec3 src=shot(st);
  // 短曝光内的屏幕位移。平移随深度衰减，向前走从画心向外拖开；转动则整幅平移。
  if(kind==1 && (dot(travel,travel)+dot(pan,pan))>1.e-9){
   vec2 shift=pan+((st-.5)*travel.z-travel.xy*scale)/max(.45,metres(st));
   float span=length(shift/stepUV);
   if(span>.65){
    shift*=min(1.,16./span);
    vec3 trail=vec3(0.);
    for(int i=0;i<8;i++)trail+=shot(st+(float(i)-3.5)*shift/8.);
    src=mix(src,trail*.125,smoothstep(.65,1.8,span));
   }
  }
  if(strength<.00001)return src;
  float z=metres(st),r=coc(z);
  if(r<.64)return src;
  // 在光圈圆盘上按黄金角取样。远景不能把近处物体的边缘染成前景色。
  vec2 axis=vec2(.95,.31225);
  vec3 sum=src;
  float weight=1.;
  for(int k=0;k<SAMPLES;k++){
   float d=sqrt((float(k)+.5)/float(SAMPLES))*r;
   vec2 at=st+axis*d*stepUV;
   float g=metres(at);
   float visible=smoothstep(z*.94,z*.996,g);
   float w=mix(visible,smoothstep(d-.7,d+.4,coc(g)),.12*step(z,g));
   vec3 rgb=shot(at);
   w*=1.+max(0.,dot(rgb,vec3(.25,.63,.12))-.73)*1.8;
   sum+=rgb*w;weight+=w;
   axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
  }
  return mix(src,sum/weight,smoothstep(.64,1.64,r));
 }
 void main(){
  vec3 c=lens();
  float v=dot(st-.5,st-.5);
  vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
  vec3 corner=.25*(shot(st+dx)+shot(st-dx)+shot(st+dy)+shot(st-dy));
  float ev=exp2(sliders.x);
  c*=ev*vec3(1.+.25*sliders.y,1.+.023*sliders.y,1.-.25*sliders.y);
  // 先在线性空间调曝光和白平衡，再在照片色域做曲线和颗粒。
  if(kind==0){
   if(strength<.001)c+=.135*(shot(st)-corner)*ev;
   c=pow(max(c,vec3(0.)),vec3(.954));
  }else if(kind==1){
   if(strength<.001)c=mix(c,corner*ev,.16);
   c*=vec3(1.067,1.008,.919)*(1.025-.55*v);
  }else{
   c*=vec3(1.024,1.002,.989)*(1.02-.13*v);
   c=mix(c,1.-.22*exp(-max(c-.78,0.)/.22),smoothstep(vec3(.78),vec3(1.),c));
  }
  c=sRGBTransferOETF(vec4(max(c,vec3(0.)),1.)).rgb;
  float y=dot(c,vec3(.2126,.7152,.0722));
  float sat=kind==0?1.063:(kind==1?.925:1.028);
  c=mix(vec3(y),c,sat*(1.+sliders.w));
  if(kind==1){
   c=c*vec3(.957,.938,.883)+vec3(.030,.052,.092)*(1.-.35*y);
   float g=hash(floor(st/stepUV)+grainStep);
   c+=(g-.5)*(.053-.026*y);
  }
  float film=kind==2?1.064:kind==0?1.015:1.056;
  c=(c-.46)*film*(1.+sliders.z*.62)+.46;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
 }`
const V=T.Vector2
const val=value=>({value})
export function glass(viewer){
 const renderer=viewer.r,cam=viewer.cam,ctx=renderer.getContext()
 const soft=viewer.software,small=viewer.lite
 const maxSide=Math.min(renderer.capabilities.maxTextureSize,ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE))
 const plane=new T.PlaneGeometry(2,2)
 const orth=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={stepUV:val(new V()),spot:val(new V()),zTex:val(null),planes:val(new V()),
  strength:val(0),radius:val(0),dioptre:val(1),picture:val(null),kind:val(0),
  travel:val(new T.Vector3()),pan:val(new V()),scale:val(new V()),
  sliders:val(new T.Vector4()),grainStep:val(0)}
 function quad(shader){
  const mat=new T.ShaderMaterial({uniforms:u,defines:{SAMPLES:soft?14:small?20:32},
   vertexShader:vert,fragmentShader:shader,depthTest:false,depthWrite:false,toneMapped:false})
  const q=new T.Mesh(plane,mat)
  q.frustumCulled=false
  return q
 }
 const lens=quad(fragment),meter=quad(sampleDistance)
 const point=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const pixel=new Uint8Array(4)
 let target,phase='',screen=null,pending=null,large=false,broken=false
 const dims=new V(),viewport=new T.Vector4()
 function size(aspect,max){
  const longest=Math.min(max,maxSide)
  return [Math.min(1,aspect),Math.min(1,1/aspect)].map(x=>Math.max(2,2*Math.round(longest*x/2)))
 }
 function prepare(w,h){
  const name=w+'x'+h
  if(name===phase)return
  if(target)target.dispose()
  phase=name
  const depth=new T.DepthTexture(w,h,T.UnsignedIntType)
  target=new T.WebGLRenderTarget(w,h,{depthTexture:depth,colorSpace:T.SRGBColorSpace,depthBuffer:true,
    samples:soft||small?0:Math.min(2,renderer.capabilities.maxSamples)})
  // three r180 仅对屏幕和显示用的离屏目标保留输出色域。普通纹理目标会把整个校园
  // 改编译成另一套线性着色器，鸟瞰时尤其慢。这里沿用显示目标的色域路径，不启用 XR 会话。
  // RGBA8 存储与屏幕相同的 sRGB 值，在 shot() 取样时还原为线性光。升级 three 时用鸟瞰测试复核。
  target.isXRRenderTarget=true
  target.texture.internalFormat='RGBA8'
  u.picture.value=target.texture;u.zTex.value=depth
  u.stepUV.value.set(1/w,1/h)
 }
 function focus(x,y,callback){
  pending={x,y,callback}
 }
 function read(){
  if(!pending)return
  const {x,y,callback}=pending;pending=null
  u.spot.value.set(limit(x,.001,.999),1-limit(y,.001,.999))
  renderer.setRenderTarget(point)
  renderer.render(meter,orth)
  renderer.readRenderTargetPixels(point,0,0,1,1,pixel)
  const z=(pixel[0]+pixel[1]*256+pixel[2]*65536)/100
  if(z>0&&z<=2000)callback(z)
 }
 function draw(scene,s,edit){
  if(broken){renderer.render(scene,cam);return}
  const old=renderer.getRenderTarget()
  renderer.getViewport(viewport)
  const dpr=renderer.getPixelRatio()
  const {x:width,y:height}=renderer.getDrawingBufferSize(dims)
  const a=s.aspect
  const rectW=Math.max(2,Math.round(Math.min(width,height*a))),rectH=Math.max(2,Math.round(Math.min(height,width/a)))
  const dx=Math.floor((width-rectW)/2),dy=Math.floor((height-rectH)/2)
  const top=Math.max(rectW,rectH)
  const max=s.model==='ccd'?1152:large?maxSide:soft?1120:small?1460:2160
  const [w,h]=size(a,Math.min(max,top))
  const prev=renderer.autoClear
  try{
   prepare(w,h)
   renderer.setRenderTarget(target)
   renderer.render(scene,cam)
   u.planes.value.set(cam.near,cam.far)
   read()
   const f=fStops[edit.stop]
   u.dioptre.value=1/edit.focus
   const span=Math.min(w,h)*.023
   u.radius.value=span
   u.strength.value=f?span*1.4/f*limit(3.6*52/cam.fov,2.5,10):0
   u.kind.value=s.model==='phone'?0:s.model==='ccd'?1:2
   const motion=s.model==='ccd'&&!s.fixed?s.shutter:null
   if(motion){
    const fade=limit((92-(performance.now()-motion.at))/65,0,1)
    const k=.5/Math.tan(cam.fov*Math.PI/360)
    u.scale.value.set(k/a,k)
    u.travel.value.set(motion.right,motion.up,motion.depth).multiplyScalar(fade)
    u.pan.value.set(motion.turn,-motion.rise).multiply(u.scale.value).multiplyScalar(fade)
   }else{
    u.travel.value.set(0,0,0);u.pan.value.set(0,0)
   }
   u.sliders.value.set(edit.exposure/10,edit.warmth/50,edit.contrast/50,edit.color/50)
   u.grainStep.value=s.motion?Math.floor(performance.now()*.012)%96:0
   renderer.setRenderTarget(old)
   renderer.autoClear=false
   if(dx||dy)renderer.clear()
   renderer.setViewport(dx/dpr,dy/dpr,rectW/dpr,rectH/dpr)
   renderer.render(lens,orth)
   screen={x:dx,y:height-rectH-dy,w:rectW,h:rectH}
  }catch(e){
   broken=true
   renderer.setRenderTarget(old)
   renderer.setViewport(viewport)
   renderer.autoClear=prev
   renderer.render(scene,cam)
   screen=null
   throw e
  }finally{
   renderer.setRenderTarget(old);renderer.setViewport(viewport);renderer.autoClear=prev
  }
 }
 function still(s,paint){
  const max=({phone:soft?1700:small?1920:2448,ccd:1152,slr:soft?2304:small?2688:3600})[s.model]
  const [w,h]=size(s.aspect,max)
  const prior=renderer.getSize(new V()),dpr=renderer.getPixelRatio()
  large=true
  try{
   renderer.setDrawingBufferSize(w,h,1)
   paint(w,h)
  }finally{
   large=false
   renderer.setDrawingBufferSize(prior.x,prior.y,dpr)
   s.dirty()
  }
 }
 function dispose(){
  pending=null
  plane.dispose();lens.material.dispose();meter.material.dispose()
  point.dispose();target?.dispose()
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 return {focus,draw,still,dispose,get screen(){return screen},get broken(){return broken}}
}

import * as T from 'three'

// 背毛、条纹、下颌、足尖、虹膜。色块直接烘入顶点，远处不必加载毛发贴图。
export const coats={
 tabby:['#92775e','#312729','#eedac2','#918170','#c0b253'],
 grey:['#959799','#444751','#e3e3df','#929397','#b7ce8b'],
 socks:['#896e5d','#372b2c','#fcf2db','#fff8eb','#bfbc69'],
 tuxedo:['#222329','#191a1e','#fff8eb','#fffaf4','#cab450'],
 calico:['#fff5e8','#312c2e','#fff9ef','#fffaf4','#be9c52'],
 black:['#26272a','#1a1b1d','#323237','#232428','#bed16d'],
 white:['#f4efe6','#dfdad3','#fffaf4','#fffaf4','#94b5bc'],
 honey:['#efc279','#c08141','#fff5d8','#fff3e0','#a5cb92'],
 silver:['#c6c9d4','#68737d','#fffdf9','#e7eeed','#85aa72'],
 cocoa:['#915d47','#593629','#fff1dc','#fff5df','#d0ac68'],
 smoke:['#69727d','#363e47','#eae6dd','#eef1e9','#d6a551'],
 apricot:['#f2b676','#b75d22','#fff5e1','#fff2da','#9cbd68'],
 orange:['#df9245','#b75d22','#ffedcb','#ffeaca','#a9b75e']
}
const {sin,cos,abs,max,min}=Math
const sat=n=>min(1,max(0,n))
export function coat(id){
 const [base,dark,cream,foot,iris]=coats[id],black='#292529',ginger='#d98036'
 const stripe=['tabby','grey','socks','orange','silver','honey'].includes(id),tux=['tuxedo','smoke','apricot','cocoa'].includes(id),calico=id==='calico'
 const swatches=new Map([base,dark,cream,foot,black,ginger].map(k=>[k,new T.Color(k)]))
 const slab=new T.Color()
 function paint(o,fn){
  const g=o.geometry,p=g.attributes.position,arr=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   let [ink,v=1,b=ink,k=0]=fn(x,y,z,i)
   const grain=.988+.033*sin(1363*x+533*y-2161*z)
   slab.copy(swatches.get(ink)).lerp(swatches.get(b),sat(k)).multiplyScalar(grain*v)
   arr[3*i]=sat(slab.r);arr[3*i+1]=sat(slab.g);arr[3*i+2]=sat(slab.b)
  }
  g.setAttribute('color',new T.BufferAttribute(arr,3))
  return o
 }
 function body(u,s,h){
  const v=.75+(h+1)*.14,a=abs(s),j=.03*sin(u*76+6*s)
  if(tux)return [u>.63&&h<-.22+1.7*(u-.63)+j?cream:base,v]
  if(calico){
   const blotch=sin(15*u+2.57*s+.43*h)+.57*sin(29*u-3*h)+.31*cos(7*s+2*h)
   return [h<-.46+j||blotch<-.62?cream:sin(20*u+s*2.07-h)>.18?ginger:black,v]
  }
  if(stripe){
   const wave=sin(52*u+3.5*s-.35+h*1.12+2*sin(8*u+h*2.8))
   const stripes=max(sat((wave-.38)*2.3)*sat((h+.38+j+.22*cos(21*u))*3.7),sat((.19-a)*10)*sat(h*5))
   if(h<-.41+j||u>.83&&h<.09)return [base,v,cream,sat((-h-.2+j)*2.2+max(0,u-.79)*6)]
   return [base,v,dark,.86*stripes]
  }
  return [base,v]
 }
 function face(o){
  return paint(o,(x,y,z)=>{
   const a=abs(x),v=.92+1.8*y+(z>.035?.06:0)
   if(tux)return [y<-.006-a*.46||a<.022-y*.5&&z>.03?cream:base,v]
   if(calico)return [a<.016-.46*y&&z>.01||y<-.019-a*.26?cream:x<0?black:ginger,v]
   if(!stripe)return [base,v]
   const line=cos(a*303-y*17+1.4*cos(41*y+a*22))
   const fringe=y>.008+max(0,.012-a*.41)&&line>.08
   const cheek=a>.041&&y<.021&&cos(y*283+z*92+3.3)>.29
   if(z>0&&y<-.019-max(0,a-.023)*.48)return [cream,v]
   return [base,v,dark,fringe||cheek?.8:0]
  })
 }
 function leg(o,part){
  return paint(o,(x,y,z)=>{
   if(part==='paw')return [foot,.96]
   if(part==='lower'&&y<-.043&&['tuxedo','calico','socks','orange'].includes(id))return [foot]
   if(calico)return [y<.009?cream:ginger]
   return [base,.95,dark,stripe?sat((sin(y*157-23*z)-.39)*2.1)*.78:0]
  })
 }
 function tail(o,n){
  return paint(o,(x,y,z,i)=>{
   const f=Math.floor(i/12)/n
   if(calico)return [f>.79||f<.35?black:ginger]
   if(stripe)return [base,.99,dark,f>.92?.95:.89*sat((cos(41*f)-.12)*2)]
   return [base]
  })
 }
 return {base,cream,foot,dark,iris,paint,body,face,leg,tail,stripe}
}

import {W,at,box,cyl,ell,beam,shadow,pad,block,pos,loc,item,zone,mark} from './world.js'
import {ground,PI,TAU,rng,mix} from './data.js'

const greens=['#385b32','#416333','#43713b','#385834','#285836','#49753b']
const reds=['#e7323c','#f95144','#ffa39a','#df2836','#ffe1bf','#ee3d39','#ff897f']
function flower(tag,x,y,z,size,c,lean,a){
 const v=Math.hypot(1,lean)
 item(tag,'petal',c,loc(x,y,z),[size,size,size],0,[Math.cos(a)*lean/v,1/v,Math.sin(a)*lean/v])
}
function leaf(x,y,z,a,r,c){
 item('glossLeaf','petal',c,loc(x,y,z),[r,r,.62*r],a)
}
// 根据第一实验楼前的圈注，树干落点约在两段树池之间，花朵从开叉向树冠外缘生长。
export const tallMagnolia=[80.94,9.82]
export function magnolia(x,z){
 const rand=rng(80982),bark='#837368'
 W.trees.push([...pos(x,z),4.329])
 at(x,z,0,()=>{
  const trunk=[[0,.09,0],[.095,3.19,.01],[.28,6.3,-.095],[-.15,10.75,0],[.363,14.64,-.6],[.28,17.68,-.273]]
  for(let i=1;i<trunk.length;i++)beam(trunk[i-1],trunk[i],.486-.078*i,bark,'bark',12,.436-.079*i)
  cyl(0,.914,0,.445,1.586,'#e1ded4','bark',.402)
  block(0,0,.842,.83,6)
  shadow(0,0,9.4,8.3,.58,.214)
  for(let i=0;i<25;i++){
   let a=i*2.399+.33,dx=Math.cos(a),dz=Math.sin(a),r=(3.25+rand()*.683)*(1-(i/27)**2*.78)
   let h=7.29+i*.436+rand()*.3,y=h-3.57
   const j=trunk.findIndex(p=>p[1]>y),p1=trunk[j-1],p2=trunk[j],k=(y-p1[1])/(p2[1]-p1[1])
   const base=p1.map((v,t)=>v+(p2[t]-v)*k)
   const joint=[r*dx*.459,y+1.206,r*dz*.569],outer=[r*dx*.84,h-.6,r*dz*.87]
   beam(base,joint,.149-i*.0034,bark,'bark',7,.092-i*.0021)
   beam(joint,outer,.106-i*.002,bark,'bark',7,.039)
   // 白玉兰先花后叶。分叉处发短枝，每根短枝顶端托一盏花，不用常绿树冠填满空隙。
   for(let t=0;t<11;t++){
    const b=a+t*2.398+rand()*.35,scale=(.41+rand()*.92)*(1-.28*(i/25)**3)
    const fork=[outer[0]+.17*dx+scale*Math.sin(b),h-.84+rand()*1.637,outer[2]+.25*dz+Math.cos(b)*scale*.82]
    beam(outer,fork,.037,bark,'bark',6,.018)
    for(let j=0;j<5;j++){
     const dir=b+j*2.4+rand()*.32,span=j?.27+rand()*.361:.095
     const tip=[fork[0]+Math.cos(dir)*span,fork[1]+(j?.155+rand()*.474:.725),fork[2]+Math.sin(dir)*span]
     const joint=[mix(fork[0],tip[0],.82),mix(fork[1],tip[1],.6),mix(fork[2],tip[2],.82)]
     beam(fork,joint,.021,bark,'bark',5,.012)
     beam(joint,tip,.013,'#857561','bark',5,.008)
     if(j===1&&rand()<.52)leaf(...joint,dir,.19,'#829c4f')
     const bloom=rand()
     const r=bloom<.12?.078+rand()*.056:.132+rand()*.087
     const tint=['#fffdf4','#fff6eb','#fffefb','#ffefef','#fffcf7'][Math.floor(rand()*5)]
     flower('magnolia',...tip,r,tint,.03+rand()*.485,dir)
    }
   }
  }
  zone('magnolia',0,0,6.7,6.7,18.97)
 })
}
export function osmanthus(x,z,h){
 const rand=rng(264+Math.floor(x*17)),bark='#766253'
 W.trees.push([...pos(x,z),2.48])
 at(x,z,0,()=>{
  cyl(0,2.062,0,.181,4.04,bark,'bark',.122,9)
  block(0,0,.366,.367,4.74)
  shadow(0,0,5.66,5.68,.626,.134)
  for(let i=0;i<11;i++){
   const a=2.4*i,r=i<8?1.44:.52
   let u=r*Math.sin(a),v=r*Math.cos(a),y=i<8?h-2.625+.69*rand():h-1.526
   beam([0,3.441+rand()*.624,0],[u,y,v],.093,bark,'bark',7,.044)
   ell(u,y,v,1.58,1.563,1.638,greens[i%6],'canopy','crown0',a)
   item('leaves','leaves','#497534',loc(u,y+.135,v),[1.827,1.754,1.662],a)
   // 花序跟随外缘短枝，朝上的桂花从教学楼窗口、棚顶上方都能看到。
   for(let j=0;j<10;j++){
    const t=a+2.399*j,up=-.634+1.566*(j+.47)/10
    const side=Math.sqrt(1-up*up),dx=Math.sin(t)*side,dz=Math.cos(t)*side
    const px=u+1.555*dx,py=y+1.596*up,pz=v+1.598*dz
    if(Math.hypot(px,pz)<2.245&&py<h-.785)continue
    beam([u+1.038*dx,y+1.065*up,v+1.069*dz],[px,py,pz],.022,bark,'bark',4,.013)
    for(let s of [-1,1])leaf(px,py,pz,t-PI*.5+s*.74,.18,'#56833a')
    for(let k=0;k<5;k++){
     let c=t+k*2.33,g=.058*Math.sqrt(k)
     flower('osmanthus',px+g*Math.cos(c),py+.052+rand()*.064,pz+g*Math.sin(c),.054,k%2?'#ffdb6f':'#fff1b8',k===0?.15:1.196,c)
    }
   }
  }
 })
}
function bush(x,y,z,i,sz=1){
 const rand=rng(354927+i)
 const ht=(.52+rand()*.24)*sz
 beam([x,y-.028,z],[x,y+ht,z],.042,'#70533b','bark',5,.023)
 ell(x,y+ht-.16*sz,z, .395*sz,.309*sz,.378*sz,'#4e733b','canopy','crown'+(i%3),i*.789)
 for(let k=0;k<17;k++){
  const a=k*2.4+i*.371,r=(.33+.069*Math.cos(4.4*k))*sz
  const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r,h=y+ht-(.387-k*.031)*sz
  for(let s of [-1,1])leaf(u,h,v,a-PI*.5+s*.81,.191*sz,greens[(k+i+2+s)%6])
 }
 for(let j=0;j<8;j++){
  const a=j*2.399+rand()*.682,d=(j===0?.054:.441+rand()*.061)*sz
  const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d,h=y+ht+(.292+rand()*.061-(d/sz)*.604)*sz
  beam([x,y+ht-.24*sz,z],[u,h-.043*sz,v],.015*sz,'#785c41','bark',4,.01*sz)
  for(let k=0;k<4;k++)leaf(u,h-.077*sz,v,a+PI*k*.5,.213*sz,greens[(j+i+k)%6])
  if(j===6)ell(u,h-.036,v,.038,.063,.038,'#ed7665','flat','tiny')
  else if(j!==7)flower('camellia',u,h-.049*sz,v,(.086+rand()*.045)*sz,reds[(j*2+i)%7],j?1.16:.35,a)
 }
}
export function avenueFlowers(){
 W.part='第一实验楼前 · 茶花'
 for(const [a,b] of [[53.4,59.215],[60.28,67.52],[69.27,78.56],[79.83,87.27],[91.13,98.44],[100.315,106.704]]){
  const x=(a+b)*.5,z=9.679
  pad(x,z,b-a,1.254,.206,'#845f46','stone',.229)
  mark(x,z,b-a,1.254,'#59924d',3.1,.247)
  block(x,z,b-a,1.094,.713)
  for(let s of [-1,1]){
   const p=z+s*.562
   box(x,.587,p,b-a,.048,.049,'#b59465','wood')
   const n=Math.ceil((b-a)/1.782)
   for(let j=0;j<=n;j++)cyl(a+j*(b-a)/n,.481,p,.031,.681,'#ad8a5c','wood',.027,6)
  }
  for(let u=a+.338;u<b-.25;u+=.735){
   if([53,63,72,tallMagnolia[0],92,103].some(v=>Math.abs(u-v)<.529))continue
   bush(u,.209,z+.127*Math.sin(23*u),Math.floor(u*10))
  }
 }
}
export function academyFlowers(){
 W.part='道源书院 · 茶花夹道'
 for(const s of [-1,1]){
  for(const [x,start,end] of [[5.481,158,173.68],[15.512,177.52,191.87],[7.096,195.54,202.769]]){
   const u=-53+x*s
   for(let i=0;i<=Math.floor((end-start)/.772);i++){
    const v=-start-.772*i,h=ground(u,v,'new')
    bush(u,h+.072,v,Math.floor(v*22+5400)+17*s,1.1)
    if(i%2===0)cyl(u-s*.434,h+.429,v,.028,.737,'#b89864','wood',.028,6)
   }
   beam([u-s*.434,ground(u,-start,'new')+.642,-start],[u-s*.434,ground(u,-end,'new')+.642,-end],.025,'#b89864','wood',7)
   block(u,-(start+end)/2,1.011,end-start,ground(u,-end,'new')+.83)
  }
 }
}

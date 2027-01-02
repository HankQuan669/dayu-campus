import * as T from 'three'
import {lock} from '../hair.js'
const pi=Math.PI,tau=pi*2
const {lerp,smoothstep}=T.MathUtils
const bell=x=>Math.exp(-x*x)

// 由右侧发旋向额角分开。顶区略蓬，后脑和耳后渐短，发梢收回头皮。
export function partedHair(tool,parent){
 const root=tool.joint(parent)
 root.name='SidePart'
 const base=new T.Color('#1b1b23'),hi=new T.Color('#353744')
 const cols=104,rows=32,xyz=[],rgb=[],indices=[]
 function scalp(a,v){
  const cs=Math.cos(a),sn=Math.sin(a),front=smoothstep(cs,.21,.965)
  const rear=Math.max(-cs,0)
  const edge=.01+.098*front-.118*rear-.022*bell((cs-.37)/.24)+.008*front*Math.sin(4*a+.43)
  const t=Math.acos((edge-.014)/.193)*(1-v)
  const factor=Math.sin(t)**.932,x=(.1515-.008*(1-v)**6)*factor*sn-.003*v
  const part=.028-.016*v
  const groove=bell((x-part)/.008)*smoothstep(cs,-.14,.32)
  const ridge=.00047*Math.sin(35*a+3*v)*factor+.00041*Math.cos(57*a-2*v)*factor
  const lift=(1-v)*smoothstep(cs,-.4,.45)*(.008*bell((x+.055)/.045)+.007*bell((x-.071)/.039))
  const y=.014+.193*Math.cos(t)+lift-groove*.007*(1-v)+ridge
  const z=-.005+(.164+ridge-.005*groove)*factor*cs+.041*rear**1.48*(1-v)**5
  const line=.5+.5*Math.cos(a*52+4*v+1.9*Math.sin(a*4+v*3))
  const sheen=.27*bell((v-.39+.06*sn)/.17)*(.41+.59*line)
  const col=base.clone().lerp(hi,.18*line*(1-v)+sheen).multiplyScalar(1-.21*groove-.23*(1-v)**4)
  return [x,y,z,col]
 }
 for(let j=-1;j<=rows;j++)for(let i=0;i<cols;i++){
  const [x,y,z,c]=scalp(i*tau/cols,Math.max(0,j/rows))
  if(j<0)xyz.push(x*.77,y+.017,z*.72)
  else xyz.push(x,y,z)
  rgb.push(c.r,c.g,c.b)
  if(j<rows){
   const k=(j+1)*cols+i,b=(j+1)*cols+(i+1)%cols
   indices.push(k,b,k+cols,b,b+cols,k+cols)
  }
 }
 const cap=new T.BufferGeometry()
 cap.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 cap.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 cap.setIndex(indices);cap.computeVertexNormals()
 tool.mesh(root,cap,'#211f27')
 const strands=['#1b1b23','#232229','#202028','#23232b','#1d1d23']
 for(const s of [-1,1]){
  const left=s===-1
  // 前面几束的弧度比两鬓大。两边分缝不对称，额头中部留空。
  const front=left?
   [[.033,.152,.098],[-.011,.159,.123],[-.069,.133,.127],[-.106,.097,.102],[-.124,.050,.083]]:
   [[.026,.152,.096],[.063,.152,.118],[.096,.124,.112],[.12,.088,.087],[.129,.047,.073]]
  const back=left?
   [[.011,.19,-.047],[-.054,.186,-.057],[-.116,.145,-.057],[-.147,.088,-.046],[-.141,.009,-.031]]:
   [[.016,.19,-.047],[.067,.182,-.056],[.12,.143,-.057],[.145,.081,-.046],[.14,.008,-.032]]
  for(let i=0;i<8;i++){
   const f=[0,.104,.192,.34,.52,.655,.78,1][i],h=Math.sin(pi*f)
   const pts=front.map(([x,y,z],j)=>[
    lerp(x,back[j][0],f)+[.001,.015,.017,.015,.011][j]*s*h+(j===4?-.012*s:0)+.012*h*(1-j/4),
    lerp(y,back[j][1],f)+[.024,.023,.012,.007,-.016][j]*h+(j===4?.009*Math.sin(i*5.23):0)+.004*Math.sin(i*1.4)*Math.sin(pi*j/4),
    lerp(z,back[j][2],f)+.009*h])
   const axis=[s*.26,.52,-1]
   lock(tool,root,strands[(i+(left?1:0))%5],pts,[.003,.024,.025,.016,.0008],axis,.38,18,10)
   if(i<5){
    const wisp=pts.map(([x,y,z],j)=>[x+s*.004*h,y+(j===4?-.006:.002),z+.009])
    lock(tool,root,strands[(i+2)%5],wisp,[.001,.003,.003,.002,.0003],axis,.45,16,7)
   }
  }
  const fringe=left?
   [[.025,.147,.109],[-.011,.132,.134],[-.062,.113,.132],[-.1,.083,.107],[-.116,.038,.079]]:
   [[.033,.151,.106],[.062,.129,.13],[.081,.106,.129],[.097,.081,.114],[.109,.059,.088]]
  lock(tool,root,'#21212b',fringe,[.003,.014,.014,.01,.00024],[s*.26,.7,-1],.46,21,9)
  for(let i=1;i<=3;i++){
   const p=fringe.map(([x,y,z],j)=>[x-(s*i*.0022),y-.0044*i*Math.sin(pi*j/4),z+.003])
   lock(tool,root,strands[i],p,[.001,.005,.005,.002,.00012],[s*.27,.55,-1],.39,20,7)
  }
  lock(tool,root,'#201d24',[[s*.116,.113,.049],[s*.14,.067,.054],[s*.131,.014,.052],[s*.119,-.025,.042]],
   [.019,.024,.018,.002],[0,0,1],.55,14)
  for(let i=0;i<5;i++){
   let a=s*(1.58+i*.29)
   const p=[.65,.5,.32,.15,.023].map(v=>{
    const [x,y,z]=scalp(a-.16*s*v,v)
    return [x*(.995-.17*(1-v)**7),y+.003*(1-v)**5,z*(1.002-.18*(1-v)**7)]
   })
   lock(tool,root,strands[(i+1)%5],p,[.003,.013,.016,.009,.00035],[Math.cos(a),0,-Math.sin(a)],.29,12,8)
  }
 }
}

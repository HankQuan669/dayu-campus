import * as T from 'three'
import {paper} from '../materials.js'
import {rng} from '../data.js'

// 深墨色马面裙。把花枝画在展开的裙面上，随坐姿、侧褶和裙摆一起弯曲。
function brocade(c,w,h){
 const rand=rng(931),bg=c.createLinearGradient(0,0,0,h)
 bg.addColorStop(0,'#211c2a');bg.addColorStop(.42,'#271e2e')
 bg.addColorStop(.72,'#521b28');bg.addColorStop(.98,'#371c28')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 function ellipse(x,y,a,b,r,color){
  c.beginPath();c.ellipse(x,y,a,b,r,0,2*Math.PI);c.fillStyle=color;c.fill()
 }
 function rose(x,y,r){
  c.save();c.translate(x,y);c.rotate(rand()*4)
  ellipse(0,0,r,r,0,'#57222a')
  for(let j=0;j<12;j++){
   c.rotate(2.41)
   const size=r*(1-j/15)
   c.beginPath();c.ellipse(0,-size*.535,size*.6,size*.43,0,0,2*Math.PI)
   c.fillStyle=['#812337','#b03744','#6c1b33','#b34b49'][j%4];c.fill()
   c.strokeStyle='#f0bc82';c.lineWidth=.65+r*.031;c.stroke()
  }
  ellipse(0,0,r*.144,r*.144,0,'#f2ca79');c.restore()
 }
 for(let i=0;i<1160;i++){
  const x=w*rand(),y=h*(1-rand()**1.97),a=.4+rand()*1.4
  ellipse(x,y,a,a,0,'#f2d697')
 }
 for(let j=0;j<24;j++){
  const x=w*(j+.5)/24,top=(j%2?.32:.56)*h+rand()*51
  c.strokeStyle='#dba360';c.lineWidth=1.7;c.beginPath()
  c.moveTo(x,h);c.bezierCurveTo(x+24,h*.78,x-27,top+24,x,top);c.stroke()
  for(let i=0;i<7;i++){
   const s=i%2?1:-1,y=top+(h-top)*(i+.58)/9
   ellipse(x+s*9,y,3.2,11,s*.92,'#deb774')
   ellipse(x+s*14,y+7,2.5,6,s*1.23,'#edd6a1')
  }
  rose(x,top+8,7+rand()*6)
  rose(x+7,h*.683+rand()*29,11+rand()*7)
  rose(x-13,h*.86+rand()*18,17+rand()*9)
 }
 for(const y of [h-8,h-17,h-47]){c.fillStyle='#dba65f';c.fillRect(0,y,w,3)}
 for(let i=0;i<46;i++)rose((i+.5)*w/46,h-32,8+rand()*7)
}

export function roseSkirt(root){
 const map=paper(1536,512,brocade)
 const mat=new T.MeshStandardMaterial({map,roughness:.825,side:T.DoubleSide})
 mat.userData.free=true
 // 后摆压在座板上，前摆从膝头垂下，不穿过椅背或桌兜。
 const pos=[],uv=[],index=[],n=112
 for(let i=0;i<9;i++)for(let j=0;j<=n;j++){
  const t=j/n,a=t*2*Math.PI,x=Math.sin(a),z=Math.cos(a)
  const end=T.MathUtils.smoothstep(-z,-.07,.83)
  const pleat=(.008*Math.sin(22*a)+.004*Math.cos(44*a))*Math.min(1,i*.43)*Math.min(1,Math.abs(x)*2.37)
  const hem=.094+end*.385+.008*Math.cos(13*a)
  const layer=[
   [.147,.618,-.36,.107],[.153,.562,-.331,.146],[.171,.539,-.213,.257],
   [.178,.529,-.169,.314],[.185,.504,-.161,.33],[.193,.467+end*.024,-.151,.326],
   [.202,.325+end*.157,-.152,.344],[.207,hem+.028-end*.025,-.148,.362],[.211,hem,-.147,.365]
  ][i]
  // 坐板范围内的布面先落在椅子上，离开座板后再垂到鞋面。
  let [w,y,m,d]=layer
  if(i>=5&&m+z*d<-.18)y=Math.max(y,.48)
  pos.push(x*(w+pleat),y,m+(d+pleat)*z)
  uv.push(t,[1,.943,.846,.747,.651,.553,.351,.082,0][i])
  if(i<8&&j<n){
   const b=i*(n+1)+j
   index.push(b,b+n+1,b+1,b+1,b+n+1,b+n+2)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals();root.add(new T.Mesh(g,mat))
}

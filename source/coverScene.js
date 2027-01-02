import * as T from 'three'
import {covers} from './coverSites.js'

// 铸铁圈、暗口和盖板分开。暗口贴在路面上，不改变走路的地面标高。
function iron(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')
 g.translate(256,256)
 const grad=g.createLinearGradient(0,-243,0,230)
 grad.addColorStop(0,'#787674');grad.addColorStop(1,'#4e4d4a')
 g.fillStyle=grad;g.fillRect(-256,-256,512,512)
 let seed=91
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<24000;i++){
  g.fillStyle=next()>.5?'#221c1630':'#fff9e91a'
  g.fillRect(next()*512-256,next()*512-256,1+next()*3,2)
 }
 const groove=(r,y,w,color)=>{
  g.lineWidth=w;g.strokeStyle=color
  g.beginPath();g.arc(0,y,r,0,Math.PI*2);g.stroke()
 }
 for(let r of [249,239,199,191,81,73]){
  groove(r,2,4,'#212223');groove(r,-2,3,'#a19d92')
 }
 g.lineCap='round'
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
  const x=i*26,y=j*26,d=Math.hypot(x,y)
  if(d<95||d>178)continue
  const sign=(i+j)%2?-1:1
  for(let d of [3,-2]){
   g.strokeStyle=d===3?'#393833':'#938f87';g.lineWidth=5;g.beginPath()
   g.moveTo(x-6,y-6*sign+d);g.lineTo(x+6,y+6*sign+d);g.stroke()
  }
 }
 for(let s of [-1,1]){
  g.fillStyle='#aca79a';g.fillRect(-26,218*s-6,52,16)
  g.fillStyle='#211f1d';g.fillRect(-26,218*s-8,52,15)
 }
 g.font='bold 48px serif';g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='#262525';g.fillText('雨水',1,5);g.fillStyle='#9e9992';g.fillText('雨水',-1,1)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function drainCovers(parent,site){
 const ironMat=new T.MeshStandardMaterial({color:0x474644,roughness:.76,metalness:.1})
 const pitch=new T.MeshBasicMaterial({color:0x090b0c})
 const lidMat=new T.MeshStandardMaterial({map:iron(),roughness:.78,metalness:.1})
 lidMat.userData.free=true
 const frame=new T.RingGeometry(.342,.39,48).rotateX(-Math.PI/2)
 const depth=new T.CircleGeometry(.347,48).rotateX(-Math.PI/2)
 const disk=new T.CylinderGeometry(.352,.352,.029,48,1,true)
 const face=new T.CircleGeometry(.352,48).rotateX(-Math.PI/2)
 const group=new T.Group()
 group.name='路面井盖';parent.add(group)
 return covers[site].map(([name,x,z,y],index)=>{
  const root=new T.Group(),lid=new T.Group()
  root.position.set(x,y+.004,z);root.name=name+'·雨水井';group.add(root)
  function add(to,g,m,h){
   const mesh=new T.Mesh(g,m)
   mesh.position.y=h;mesh.receiveShadow=true;to.add(mesh)
  }
  add(root,frame,ironMat,.004);add(root,depth,pitch,0)
  lid.name='铸铁盖板';root.add(lid)
  add(lid,disk,ironMat,-.0145);add(lid,face,lidMat,0)
  lid.position.y=.012
  return {index,x,z,y,lid}
 })
}

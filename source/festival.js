import * as T from 'three'
import {guangTrees} from './guangFront.js'
import {PI,TAU,rng} from './data.js'
import {oldBlocks} from './decks.js'
import {paper} from './materials.js'
import {fair} from './centenary.js'
// 沿长廊悬挂的条幅及其织物下垂，校名顺序按校友提供的日间照片。
export function birthday(){
 const g=new T.Group();g.name='百年校庆';g.visible=false
 const seed=rng(19232023)
 const schools=['信丰中学','瑞金一中','全南中学','龙南中学','会昌中学','赣县三中','安远县实验中学','安远一中','唐江中学','南康中学']
 const lines=schools.map(n=>n+'热烈祝贺大余中学100周年校庆取得圆满成功')
 const map=paper(128*lines.length,2048,(c,size)=>{
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<lines.length;i++){
   let x=i*128,t=lines[i].replace("100","〇"),grad=c.createLinearGradient(x,0,x+128,0)
   for(let [k,v] of [[0,'#ab2020'],[.13,'#c62522'],[.33,'#df332d'],[.63,'#ce2620'],[.91,'#dc3024'],[1,'#ae251c']])grad.addColorStop(k,v)
   c.fillStyle=grad;c.fillRect(x,0,128,2048)
   c.strokeStyle='#e8b257';c.lineWidth=3;c.strokeRect(x+7,16,114,2015)
   c.font='bold 78px "Microsoft YaHei","PingFang SC",sans-serif'
   c.fillStyle='#ffdf85'
   for(let j=0;j<t.length;j++)c.fillText(t[j]==='〇'?'100':t[j],x+64,198+(1825-198)*j/(t.length-1),106)
   c.save();c.translate(x+64,87);c.strokeStyle='#f5bc65';c.beginPath();c.arc(0,0,44,0,TAU);c.stroke()
   for(let u=0;u<5;u++){c.rotate(TAU/5);c.beginPath();c.ellipse(0,-17,8.7,15.5,0,0,TAU);c.fill()}c.restore()
   c.fillStyle='#ffd798';c.font='bold 18px sans-serif';c.fillText('1923 · 2023',x+64,1954)
   for(let j=0;j<8500;j++){
    c.fillStyle=seed()>.5?'#ffe2c508':'#4f282508'
    c.fillRect(x+seed()*123,seed()*2048,5,2)
   }
  }
 })
 let p=[],uv=[],indices=[],index=0
 function ribbon(x,upper,bottom,z,w,rise=.46){
  let first=p.length/3,k=index++%lines.length
  for(let j=0;j<=16;j++){
   let t=j/16
   for(let i=0;i<=3;i++){
    let u=i/3,a=x+w*(u-.5)+.046*Math.sin(t*PI*2+x)
    p.push(a,upper+(bottom-upper)*t+.037*Math.sin(6*u+x)*t,z+rise*t+.083*Math.sin(PI*2*u+t*6)+.092*Math.sin(t*4+x))
    uv.push((k+.012+.976*u)/lines.length,1-t)
    if(i&&j){let k=first+j*4+i;indices.push(k-5,k-1,k,k-5,k,k-4)}
   }
  }
 }
 // 光华楼挂幅主要密集在右侧题字两旁，丽泽楼中间圆窗和萤竹楼楼名留空。
 const [guang,li,ying,mei]=oldBlocks
 for(let i=0;i<26;i++)ribbon(guang.left+1.49+i*1.672,guang.y(3)+1.04,4.613,guang.F+.371,1.078,.216)
 for(let i=0;i<6;i++)ribbon(guang.stairs[1].x+2.863+1.748*i,guang.y(3)+1.04,4.613,guang.F+.371,1.087,.213)
 for(let s of [-1,1]){
  for(let i=0;i<6;i++)ribbon(li.x+s*(12.45+i*2.58),li.y(3),3.759,li.F+.268,1.283)
  for(let i=0;i<7;i++)ribbon(ying.x+s*(8.442+i*3.917),ying.y(4)+.57,4.283,ying.F+.923,1.29,.619)
 }
 for(let i=0;i<18;i++)ribbon(mei.left+2.28+i*2.52,mei.y(4)+.21,4.205,mei.F+.285,1.348,1.223)
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 let material=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissive:0x5a0903,emissiveIntensity:.22})
 material.userData.free=true
 let fabric=new T.Mesh(geo,material)
 fabric.receiveShadow=true;fabric.castShadow=true;g.add(fabric)
 const art=fair(g,seed)
 const {lantern,line}=art
 for(const [x,z,h] of guangTrees)for(let i=0;i<6;i++){
  const a=i*TAU/6,tip=4.46+Math.sin(2*a+x)*.641
  lantern(x+1.58*Math.cos(a),tip,z+1.278*Math.sin(a),h*.588-tip,.283+i%3*.053)
 }
 let points=[]
 for(let x of [-135,-126,-113,-95,-86,-66,-56,-28,-16,5,20,38,54,71,87,102,119]){
  let y=6.637+seed()*.511,z=8.177+seed()*.253
  for(let k of [-1,1]){
   let h=k<0?1.733:1.414,p=x+k*1.147
   lantern(p,y-h,z,h,.453)
   points.push([p,y,z])
  }
 }
 for(let j=1;j<points.length;j++)line(points[j-1],points[j])
 for(let p of [points[0],points.at(-1)])line(p,[p[0],8.98,10])
 for(let x of [li.x-2.733,li.x+2.733])lantern(x,3.062,li.lobby.porch.front+.288,.832,.216)
 for(let s of [-1,1]){
  for(let i=0;i<5;i++)lantern(-42+s*6.374,4.487,41.726+i*8.742,1.415,.426)
  line([-42+s*6.374,5.899,40.24],[-42+s*6.374,5.899,79.09])
  for(let z of [40.24,79.09])line([-42+s*6.374,5.899,z],[-42+s*10,6.299,z+1.63])
 }
 art.finish()
 return g
}

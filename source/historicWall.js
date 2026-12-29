import {W,at,box,ell,face,seg,wall,sign,block,shadow,lineMark} from './world.js'
import {oldCourt,oldWalls,rng,len} from './data.js'

// 烽火台往东，经过宿舍后沿，再转向食堂后面的河坝。尾点与河边墙线共用同一顶点。
export const fortLine=[[-79.8,-147.13],[-64,-142.67],[-53,-136.73],[-39.8,-128.6],[-31.62,-124.46],[-19.24,-117.96],[-6.48,-110.23],[5.34,-106.8],[17,-105.72],[28.9,-107.54],oldWalls.river.at(-1)]
export const bankLine=[[-79.2,-337.78],...oldWalls.river,...oldWalls.bank.slice(1,-1)]
export const parapet=3-oldCourt.drop+.44
// 每一折点两面墙都以相邻法线的角平分线收口，墙顶和墙脚在转弯处连续。
export function edgeOf(points){
 const outward=points.slice(1).map(([x,z],i)=>{
  const dx=x-points[i][0],dz=z-points[i][1],d=Math.hypot(dx,dz)
  return [dz/d,-dx/d]
 })
 return (i,d)=>{
  const [x,z]=points[i],a=outward[i-1]||outward[i],b=outward[i]||a
  const k=d/(1+a[0]*b[0]+a[1]*b[1])
  return [x+k*(a[0]+b[0]),z+k*(a[1]+b[1])]
 }
}
// 砌体、鸟瞰描线和检查都取自同一组墙顶坐标。
function crest(points,peak,offset=0){
 const edge=edgeOf(points),lengths=[0]
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+len(points[i-1],points[i]))
 return lengths.map((l,i)=>{
  const [x,z]=edge(i,offset)
  return [x,parapet+(peak-parapet)*(1-l/lengths.at(-1))**1.31,z]
 })
}
export const fortCrest=crest(fortLine,5.83),bankCrest=crest(bankLine,parapet,-.225)
function masonry(points,width,heights,offset=0){
 const edge=edgeOf(points),moss=rng(3397),river=points===bankLine
 const a=offset-width/2,b=offset+width/2
 let l=0
 for(let i=1;i<points.length;i++){
  const L=len(points[i-1],points[i]),p=heights[i-1][1],q=heights[i][1]
  const v=(j,d,h)=>{const [x,z]=edge(j,d);return [x,h,z]}
  for(const [s,t] of [[a,a-.046],[b,b+.046]]){
   // 以世界高度为贴图坐标，斜坡处的砖依旧逐皮砌平。
   face([v(i-1,s,-1.21),v(i-1,s,p-.094),v(i,s,q-.094),v(i,s,-1.21)],'#ecedea','agedBrick',[[l,-1.21],[l,p-.094],[l+L,q-.094],[l+L,-1.21]])
   face([v(i-1,t,p-.116),v(i-1,t,p),v(i,t,q),v(i,t,q-.116)],'#908f85','stone',[[l,0],[l,.116],[l+L,.116],[l+L,0]])
  }
  face([v(i-1,a-.046,p),v(i-1,b+.046,p),v(i,b+.046,q),v(i,a-.046,q)],'#909183','stone')
  seg(points[i-1],points[i],span=>{
   block(0,-offset,span+.18,width+.06,p,-1.22)
   if(!river)shadow(0,0,span+3,width+3,.67,.137)
   if(!river&&i===3)at(0,2.09,0,()=>{
    wall(0,0,1.62,.38,1.94,'#93918a','greyBrick')
    box(0,1.29,.201,1.29,.84,.042,'#464541','stone')
    sign('大余县文物保护单位',0,1.53,.231,1.04,.089,'#d1ba88')
    sign('水城古城墙',0,1.258,.231,1.13,.232,'#e3c387')
    sign('大余县人民政府',0,1.023,.231,.68,.068,'#d1ba88')
   })
   const count=Math.ceil(span/(river?3.08:1.46))
   for(let j=0;j<count;j++){
    const r=(j+.18+.64*moss())/count,x=(r-.5)*span,y=p+r*(q-p),z=-a
    const scale=.17+.56*moss(),col=moss()<.49?'#687f44':'#536843'
    ell(x,y-.034,z-.067,scale,.052+.102*moss(),.192+.118*moss(),col,'hedge','bush')
    // 青苔随砖面延伸，只在少数破口垂下细藤。
    if(moss()<(river?.71:.46))continue
    const h=.23+moss()*(river?.5:1.1),lean=moss()-.5,leaves=5+Math.ceil(h*5)
    for(let k=0;k<leaves;k++){
     const t=k/leaves,rx=x+.158*lean*Math.sin(9*t)+lean*t*.62
     const dy=y-h*t-.031
     ell(rx,dy,z+.022,(1.32-t)*(.089+.13*moss()),.079+.081*moss(),.039+moss()*.028,moss()<.55?col:'#748541','hedge','bush')
     if(k%3===1)ell(rx+.143,dy+.17,z+.018,.065,.086,.029,'#546c3f','hedge','bush')
    }
    if(!river){
     ell(x,y+.016,-.53+.99*moss(),.43+scale,.14+moss()*.32,.52,col,'hedge','bush')
     ell(x,y-.251,-b,.27,.27+.39*moss(),.109,col,'hedge','bush')
    }
   }
  })
  l+=L
 }
 lineMark(points.map((p,i)=>edge(i,offset)),width,'#707668',3.8)
}
export function fortressWall(){
 W.part='水城古城墙 · 烽火台至河坝'
 masonry(fortLine,3.24,fortCrest)
}
export function riversideWall(){
 W.part='水城古城墙 · 章水沿岸'
 masonry(bankLine,.76,bankCrest,-.225)
}

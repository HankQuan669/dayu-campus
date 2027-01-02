import {at,box,face,wall,shadow,mark} from '../world.js'
import {rng} from '../data.js'
import {ShapeUtils,Vector2} from 'three'
import {meiInk} from './meiInk.js'

// 按残漆轮廓开浅槽，槽底与石面沿用同一片石纹。斜视可见槽口。
function carve(front,stone){
 const top=front[0][2],bottom=top-.006
 const lettering=meiInk.map(loops=>loops.map(r=>r.map(([x,y])=>new Vector2(x/1000,y/1000))))
 function fill(rings,z,draw){
  const triangles=ShapeUtils.triangulateShape(rings[0],rings.slice(1))
  const points=rings.flat().map(p=>[p.x,p.y,z])
  for(const [a,b,c]of triangles)draw(points[a],points[b],points[c])
 }
 const panel=front.map(([x,y])=>new Vector2(x,y))
 fill([panel,...lettering.map(g=>g[0])],top,stone)
 for(const rings of lettering){
  fill(rings,bottom,(a,b,c)=>stone(a,b,c,'#bd2323'))
  for(const [i,r]of rings.entries()){
   if(i)fill([r],top,stone)
   for(let j=0;j<r.length;j++){
    const p=r[j],q=r[(j+1)%r.length]
    face([[p.x,p.y,top],[q.x,q.y,top],[q.x,q.y,bottom],[p.x,p.y,bottom]],'#771814','flat')
   }
  }
 }
}
export function meiStone(){
 const rand=rng(7291)
 // 正面朝向金球东侧来路。低平左肩嵌在灌丛里，右端上挑后收脚。
 at(129.47,-22.72,1.335,()=>{
  const w=4.27
  wall(0,0,w,1.86,.825,'#b78062','stone')
  box(0,.814,0,w+.066,.09,1.92,'#ca9875','stone')
  box(.13,.455,.95,1.06,.376,.065,'#41494a','metal')
  for(let j=-1;j<=1;j++)box(j*1.103,.446,.932,.012,.72,.012,'#895c47','stone')
  shadow(0,0,6.31,3.17,.78,.141)
  mark(0,0,w,1.94,'#9e816d',3.7)
  const outline=[[-1.98,0],[-2.14,.57],[-2.14,1.31],[-1.92,2.21],[-1.32,2.49],[-.58,2.786],[.4,2.88],[1.297,3.23],[1.694,3.128],[1.817,2.581],[2.085,1.81],[2.136,1.193],[1.742,.845],[1.337,.196],[1.085,0]]
  const ring=(a,b,z)=>outline.map(([x,y])=>[x*a,.833+y*b,z+rand()*.17])
  const front=outline.map(([x,y])=>[x*.794,.878+y*.83,.733])
  const sides=[front,ring(1,1,.279),ring(.98,.96,-.39),ring(.78,.84,-.828)]
  const tri=(a,b,c,col)=>face([a,b,c],col,'crag',[a,b,c].map(([x,y,z])=>[x-.23*y+.4*z,y+.14*z]))
  carve(front,(a,b,c,tone='#aca798')=>tri(a,b,c,tone))
  for(let i=0;i<outline.length;i++){
   const j=(i+1)%outline.length
   for(let n=0;n<3;n++){
    const a=sides[n],b=sides[n+1]
    tri(a[i],a[j],b[j],i>=7&&i<12?'#bc9d78':'#8d8374')
    tri(a[i],b[j],b[i],['#847669','#9b8d76','#6f6459'][Math.floor(rand()*3)])
   }
   tri([0,2,-.78],sides[3][i],sides[3][j],'#94836e')
  }
 })
}

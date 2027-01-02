import {at,box,face,zone,shadow} from './world.js'
import {barrier} from './storey.js'
import {bearSpot} from './decks.js'
import {PI} from './data.js'

const steel='#a3a59d',tile='#e5ded0',wall='#f0efea'
function guard(x,z,w,y,a){
 at(x,z,a,()=>{
  const n=Math.ceil(w/1.26)
  box(0,.068,0,w,.136,.182,tile,'cream')
  for(const j of [.164,.921,1.098])box(0,j,0,w+.05,j>1?.072:.049,.066,steel,'metal')
  for(let i=0;i<=n;i++)box(w*(i/n-.5),.618,0,.048,.981,.064,steel,'metal')
  for(let i=0;i<n;i++){
   const l=w*(i/n-.5)+.027,r=w*((i+1)/n-.5)-.027
   face([[l,.198,0],[r,.198,0],[r,.888,0],[l,.888,0]],'#abc2c1','clearPane')
  }
 },y)
}

export function westTerrace(b,f){
 const t=b.terrace,{left:l,right:r,front,back}=t
 const w=r-l,d=front-back,x=(l+r)*.5,z=(front+back)*.5,y=b.y(f)
 if(f===0){
  shadow(x,z,w+.7,d+1.5,.58,.137)
  zone(b.id,x,z,w,d,b.y(t.last+1))
  return
 }
 if(f<t.first||f>t.last+1)return
 box(x,y-.17,z,w+.08,.318,d,'#e3ddd1','stone')
 box(x,y-.014,z,w,.028,d,'#dfddd1','floor')
 box(x,y-.263,front,w+.09,.36,.172,wall)
 for(const u of [l,r])box(u,y-.246,z,.16,.409,d,wall)
 if(f>t.last)return
 if(f===t.viewFloor)barrier(b,f,bearSpot.x,bearSpot.z,.82,.89)
 box(x,y+.512,front,w,1.028,.185,tile,'cream')
 box(x,y+1.038,front,w+.043,.055,.234,'#d3c9b7','stone')
 barrier(b,f,x,front,w,.206)
 for(const s of [-1,1]){
  const u=s<0?l:r
  guard(u,z,d,y,s*PI/2)
  barrier(b,f,u,z,.184,d)
 }
 // 两根端柱之间与走廊齐平，整跨敞开。
 box(r,y+b.H/2,back,.251,b.H,.293,wall)
 barrier(b,f,r,back,.251,.293)
}

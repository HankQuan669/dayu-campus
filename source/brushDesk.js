import {W,at,box,block,beam,sign,pad,shadow,mark} from './world.js'
import {PI} from './data.js'
import {southCourt} from './dimensions.js'

// 光华楼一侧的图书馆西墙。练字台沿墙横贯首层两端墙垛之间。
const {x,z,width}=southCourt
export const desk={x:x-width/2,z,w:11.42,d:.764,top:.954}
export function brushDesk(){
 const {x,z,w,d,top}=desk
 at(x,z,-PI/2,()=>{
  W.part='图书馆西墙 · 练字台'
  const wood='#684533',trim='#896e50',stone='#a19988'
  pad(0,1.22,w+.65,2.51,.092,'#d5d2c7','paving')
  box(0,1.895,.042,w,1.73,.093,wood,'wood')
  box(0,1.895,.094,w-.094,1.638,.037,'#ece7d8')
  for(const k of [-1,1]){
   box(0,1.895+k*.767,.116,w-.199,.014,.01,trim)
   box(k*(w/2-.106),1.895,.116,.014,1.536,.01,trim)
  }
  for(let i=0;i<5;i++){
   const u=(i-2)*2.12
   sign(['博学','审问','慎思','明辨','笃行'][i],u,1.913,.139,1.47,.782,'#694729','',0,'kai')
   if(i<4)box(u+1.06,1.91,.12,.013,.633,.01,'#c8b89f')
  }
  // 水磨石长台保留伸腿空间，前缘做圆边，台板之间只留细缝。
  const span=w/6
  for(let j=0;j<6;j++){
   const u=(j-2.5)*span
   box(u,top-.067,d*.5,span-.006,.118,d,'#a69b8d','stone')
   box(u,top-.012,d*.5,span-.004,.024,d,'#d4cec4','stone')
   beam([u-span*.5,top-.028,d],[u+span*.5,top-.028,d],.025,'#c9c1b5','stone',8)
  }
  for(let j=0;j<=6;j++){
   const u=(j-3)*(w-.26)/6
   box(u,.446,.302,.135,.74,.554,stone,'stone')
   box(u,.785,.373,.176,.089,.698,'#b9b2a4','stone')
   box(u,.144,.308,.21,.117,.628,'#85817a','stone')
   beam([u,.465,.476],[u,.795,.649],.081,'#b3ac9f','stone',4)
  }
  shadow(0,d*.45,w+.51,d*2.76,.87,.11)
  block(0,d/2,w,d+.04,top)
  mark(0,d/2,w,d,'#8c795e',4)
 })
}

import {at,block,box,beam,sign} from '../world.js'

// 牌面、碰撞和点击区域共用一个锚点。新校门内侧留出车道与大台阶。
export const stands={
 old:{x:179.78,z:-12.47,y:.13,a:0},
 new:{x:-8.45,z:-3.46,y:.09,a:.45}
}
export function noticeStand(site){
 const {x,z,a,y}=stands[site]
 at(x,z,a,()=>{
  for(const dx of [-1.11,1.11])for(const s of [-1,1]){
   beam([dx,0,s*.39],[dx,1.63,0],.029,'#777976','metal')
   box(dx,.028,s*.39,.095,.056,.125,'#363b39')
  }
  box(0,.921,0,2.49,1.32,.068,'#9b332b','metal')
  for(const face of [0,Math.PI])at(0,0,face,()=>{
   box(0,.916,.043,2.375,1.173,.03,'#efdcb9')
   sign('校 园 公 告 栏',0,1.335,.07,1.22,.215,'#982f24','',0,'song')
   for(const s of [-1,1]){
    box(s*.82,1.335,.069,.29,.013,.012,'#af5040')
    box(s*.524,.826,.066,.958,.694,.016,s===1?'#fff2d3':'#fffaea')
    box(s*.524,1.14,.082,.056,.043,.026,'#b93c2b')
    sign(s===1?'一起共建':'校园新鲜事',s*.524,1.019,.083,.65,.112,'#923f2f','',0,'song')
    for(let i=0;i<4;i++)box(s*.524-(i===3?.137:0),.88-i*.098,.079,i===3?.49:.765,i?.024:.035,.01,'#98896f')
   }
  })
  block(0,0,2.49,.79,1.63)
 },y)
}

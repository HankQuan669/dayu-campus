// 展开时两块玻璃围绕同一根轴转动。每半边的四个侧面和圆角都从玻璃一直延伸到背板。
// 竖屏使用整机外壳。动画结束后只保留屏幕外露的倒角，避免给漫游常驻几十个合成层。
export function chassis(part){
 const whole=part==='phone'
 const hingeLeft=part==='right',hingeRight=part==='left'
 const rail=(pos,details='')=>'<i class="pcRail pc'+pos+'">'+details+'</i>'
 const keys='<i class="pcRocker"></i><i class="pcLock"></i>'
 const sound='<i class="pcPort"></i><i class="pcSound"></i>'
 const corner=(left,bottom,hinge)=>{
  const count=hinge?3:7
  const theta=(left?(bottom?90:180):(bottom?0:270))
  const arc=2*Math.tan(Math.PI/(4*count))
  const x=left?'var(--r)':'calc(100% - var(--r))'
  const y=bottom?'calc(100% - var(--r))':'var(--r)'
  let faces=''
  for(let j=0;j<count;j++){
   const a=theta+90*(j+.5)/count
   // 圆角同侧轨一起受光，明暗沿圆周连续变化。
   const value=Math.round(144+57*Math.cos((a+56)*Math.PI/180)+31*Math.cos((a-8)*Math.PI/45))
   const color='rgb('+Math.round(value*.85)+','+value+','+Math.round(value*1.03)+')'
   faces+='<i class="pcRail pcArc" style="--tone:'+color+';--ang:'+a+'deg"></i>'
  }
  return '<div class="pcCorner" style="--r:var(--'+(hinge?'joint':'rad')+');--arc:'+arc.toFixed(4)+';left:'+x+';top:'+y+'">'+faces+'</div>'
 }
 let metal='<div class="pcCase pc'+part+'" aria-hidden="true">'
 if(!hingeRight)metal+='<div class="pcRear"></div>'
 metal+=rail('Top','<i class="pcMic"></i>')+rail('Bottom',hingeRight?'<i class="pcSound"></i>':sound)
 metal+=rail('Left',hingeLeft?'<i class="pcCoupling"></i>':'')+rail('Right',hingeRight?'<i class="pcCoupling"></i>':keys)
 for(const bottom of [true,false]){
  metal+=corner(true,bottom,hingeLeft)+corner(false,bottom,hingeRight)
 }
 return metal+(whole?'':'<div class="pcJoint"></div>')+'</div>'
}

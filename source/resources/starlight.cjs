'use strict'
// 从与漫游同源的灯光栅格提取等值线。地图只写出矢量路径，不嵌入屏幕截图。
const bands=['#182851','#26588c','#4c989b','#eba450']
const labels=['暗夜区 · 适合观星','光线较暗 · 群星可见','灯光适中 · 可辨星座','灯火明亮 · 亮星为主']
function contours(data,glow){
 const [l,n,e,s]=data.bounds
 const step=4,cols=Math.ceil((e-l)/step)+3,rows=Math.ceil((s-n)/step)+3
 const grid=Array.from({length:rows},(_,j)=>Array.from({length:cols},(_,i)=>{
  const x=l+(i-1)*step,z=n+(j-1)*step
  const k=i&&j&&i<cols-1&&j<rows-1?glow(data.site,x,z):0
  return {x,z,k}
 }))
 function line(level){
  const next=new Map()
  const cut=(a,b)=>{
   const t=(level-a.k)/(b.k-a.k)
   return +(a.x+(b.x-a.x)*t).toFixed(2)+','+(a.z+(b.z-a.z)*t).toFixed(2)
  }
  function tri(a,b,c){
   const v=[a,b,c,a]
   let start,end
   for(let k=0;k<3;k++){
    const u=v[k],w=v[k+1]
    if(u.k<level&&w.k>=level)start=cut(u,w)
    if(u.k>=level&&w.k<level)end=cut(w,u)
   }
   if(start&&start!==end)next.set(start,end)
  }
  for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){
   const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i],d=grid[j][i-1]
   tri(a,b,c);tri(c,d,a)
  }
  let path=''
  for(const start of next.keys()){
   let p=start
   const points=[]
   while(next.has(p)){
    points.push(p)
    const q=next.get(p)
    next.delete(p);p=q
   }
   if(p!==start)throw Error('灯光等值线未闭合')
   if(points.length>2)path+='M'+points.join(' ')+'Z'
  }
  return path
 }
 return [.14,.35,.74].map((level,i)=>'<path d="'+line(level)+'" fill-rule="evenodd" fill="'+bands[i+1]+'" stroke="'+bands[i+1]+'" stroke-width=".2"/>').join('')
}
module.exports={bands,labels,contours}

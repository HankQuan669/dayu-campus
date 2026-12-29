import * as T from 'three'
import {TAU} from '../data.js'
// 直立的玉兰、重瓣茶花和细碎的桂花共用单位尺寸，批次中另给颜色和花朵朝向。
export function petals(tag){
 const verts=[],colors=[]
 const rose=tag==='camellia',leaf=tag==='glossLeaf',tall=tag==='magnolia',star=tag==='osmanthus'
 function tri(a,b,c,tint){
  for(const p of [a,b,c]){
   verts.push(...p)
   const v=tint*(.85+.15*p[1])
   colors.push(v,v,v)
  }
 }
 const rings=leaf?[[1,1,.438,.29]]:star?[[4,1,.705,.41]]:tall?[[5,.88,.552,1.17],[4,.495,.413,1.463]]:[[6,1,.55,.31],[5,.764,.526,.48],[5,.546,.348,.61],[4,.281,.241,.72]]
 for(const [layer,[n,r,width,H]] of rings.entries())for(let j=0;j<n;j++){
  const a=TAU*j/n+layer*.83,cos=Math.cos(a),sin=Math.sin(a)
  const p=(u,v,h)=>[cos*u*r-sin*v*width,h,sin*u*r+cos*v*width]
  const root=p(0,0,layer*.113),tip=p(1,.11,H)
  const left=p(.62,-1,H*.735),right=p(.62,1,H*.875)
  const t=1-layer*.074+.083*Math.sin(j*1.82)
  if(rose){
   // 重瓣茶花的花被从杯底向外翻，内圈逐渐收紧，浅色瓣缘盖在相邻花瓣上。
   const base=p(.17,0,H*.09),mid=p(.631,-.03,H*.53)
   const a=p(.546,-.83,H*.84),b=p(.587,.897,H*.96)
   const l=p(.918,-.693,H*1.075),m=p(1.016,.071,H*.938),u=p(.889,.752,H*1.12)
   tri(base,b,mid,t*.76);tri(base,mid,a,t*.704)
   tri(mid,b,u,t);tri(mid,u,m,t*1.21);tri(mid,m,l,t*1.27);tri(mid,l,a,t*.98)
  }else if(leaf){
   const f=p(.342,0,H*.91),g=p(.743,0,H*1.12)
   for(const s of [-1,1]){
    const a=p(.28,s*.683,H*.38),b=p(.599,s*.962,H*.59)
    const shade=s<0?1.16:1
    const panel=(a,b,c,k)=>s<0?tri(a,c,b,k):tri(a,b,c,k)
    panel(root,a,f,.965*shade);panel(f,a,b,1.10*shade)
    panel(f,b,g,1.18*shade);panel(g,b,tip,1.26*shade)
   }
  }else if(star){
   tri(root,right,tip,t);tri(root,tip,left,t)
  }else{
   const crease=p(.73,-.006,H*(.48))
   tri(root,right,crease,t*.87);tri(root,crease,left,t)
   tri(crease,tip,left,t*1.119);tri(crease,right,tip,t*1.045)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

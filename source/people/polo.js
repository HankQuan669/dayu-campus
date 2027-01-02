import * as T from 'three'

// 从前襟绕过肩膀到后颈。两条曲线分别控制翻折线和向下垂的领缘，
// 中间款的红白织带沿同一片领子走，换体型后领尖仍与门襟相接。
const fold=[[.004,.528,.101],[.043,.551,.085],[.071,.564,.053],[.084,.571,.012],
 [.077,.572,-.036],[.046,.572,-.069],[0,.572,-.082]]
const edge=[[.055,.478,.127],[.092,.507,.108],[.117,.528,.075],[.127,.545,.016],
 [.113,.54,-.048],[.065,.527,-.093],[0,.522,-.107]]
export const navy='#172d51'
export const collarColors=['#789ba2',navy,'#29385a']
export function poloCollar(parent,mesh,kit,inside=fold,outside=edge){
 const border=collarColors[kit]
 const bands=kit===2?[[.25,border],[.36,'#fffefa'],[.69,'#bf213c'],[.8,'#fffefa'],[1,border]]:
  kit===1?[[1,navy]]:[[.73,border],[.82,'#edf7ee'],[1,border]]
 const path=a=>new T.CatmullRomCurve3(a.map(p=>new T.Vector3(...p)))
 const a=path(inside),b=path(outside),steps=24
 for(const sign of [-1,1]){
  let start=0
  for(const [end,color] of bands){
   const xyz=[],ix=[]
   for(let i=0;i<=steps;i++){
    const u=i/steps,l=a.getPoint(u),r=b.getPoint(u)
    for(const t of [start,end]){
     const v=l.clone().lerp(r,t)
     xyz.push(sign*v.x,v.y,v.z)
    }
    if(i){
     const j=2*i
     if(sign>0)ix.push(j-2,j-1,j,j,j-1,j+1)
     else ix.push(j-2,j,j-1,j,j+1,j-1)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals()
   mesh(parent,g,color)
   start=end
  }
 }
}

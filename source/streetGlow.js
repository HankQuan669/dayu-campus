import * as T from 'three'
import {tile} from './materials.js'

// 共用一张光晕。每盏灯只占四个顶点，偏移在相机空间计算，加法混合无须逐片排序。
export function streetGlow(group,points){
 const mat=new T.MeshBasicMaterial({map:tile('halo'),transparent:true,opacity:0,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})
 if(!points.length)return mat
 const xyz=[],sizes=[],uv=[],color=[],idx=[]
 const c=new T.Color()
 for(const [p,w,tint=0xffdb91] of points){
  const j=sizes.length
  c.set(tint)
  for(let k=0;k<4;k++){
   xyz.push(...p);color.push(c.r,c.g,c.b)
   uv.push(k===1||k===2?1:0,k<2?0:1);sizes.push(w)
  }
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 const g=new T.BufferGeometry()
 for(const [k,v,n] of [['position',xyz,3],['uv',uv,2],['diameter',sizes,1],['color',color,3]])
  g.setAttribute(k,new T.Float32BufferAttribute(v,n))
 g.setIndex(idx)
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float diameter;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);
    mvPosition.xy+=(uv-0.5)*min(diameter,max(0.0,-mvPosition.z)*2.4);
    gl_Position=projectionMatrix*mvPosition;
  `)
 }
 const patch=new T.Mesh(g,mat)
 patch.name='校园灯晕'
 patch.frustumCulled=false
 group.add(patch)
 return mat
}

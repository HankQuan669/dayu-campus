import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// 大号班级桶。以米为单位，原点在落地环中心。桶高约半人，直径和提环比例按参考图估计。
export const binHeight=.85
export function classBin(){
 const root=new T.Group()
 root.name='班级垃圾桶 · 大号'
 const red=new T.MeshStandardMaterial({color:0xe20d1a,roughness:.32,metalness:0,side:T.DoubleSide})
 const inner=new T.MeshStandardMaterial({color:0xc60b14,roughness:.43,side:T.DoubleSide})
 function add(parent,name,g,m=red,x=0,y=0,z=0){
  const o=new T.Mesh(g,m)
  o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 // 桶底、收腰、两道加强圈和外翻卷边连成连续的注塑截面，桶口保留真实壁厚。
 function lathe(name,rows,material){
  const g=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),96)
  return add(root,name,g,material)
 }
 lathe('外壳与翻边',[
  [0,.012],[.218,.012],[.226,.011],[.23,.004],[.231,0],[.24,0],[.245,.003],[.246,.01],
  [.246,.016],[.248,.02],[.251,.027],[.252,.04],[.302,.658],[.303,.676],[.306,.686],
  [.312,.69],[.315,.694],[.316,.699],[.319,.756],[.32,.77],[.329,.781],[.334,.807],
  [.346,.807],[.346,.796],[.35,.791],[.356,.791],[.357,.799],[.355,.816],
  [.349,.821],[.347,.837],[.345,.844],[.34,.849],[.333,binHeight],[.324,binHeight],
  [.319,.847],[.316,.84],[.315,.818],[.309,.801],[.308,.78]
 ])
 lathe('内壁与桶底',[[.308,.78],[.303,.706],[.302,.704],[.296,.701],[.294,.696],[.238,.051],
  [.236,.041],[.228,.034],[.213,.032],[.122,.032],[.12,.033],[.115,.035],[0,.035]],inner)
 for(const s of [-1,1]){
  const lug=new T.Group()
  lug.name=s<0?'左提环':'右提环'
  root.add(lug)
  lug.position.set(.344*s,.786,0)
  const rounded=(x,y,z,w,h,d,r)=>add(lug,'提耳',new RoundedBoxGeometry(w,h,d,3,r),red,s*x,y,z)
  rounded(.003,.011,0,.053,.036,.169,.007)
  for(const side of [-1,1])rounded(.014,-.009,side*.075,.033,.046,.017,.005)
  const pin=add(lug,'转轴',new T.CylinderGeometry(.011,.011,.142,24),red,s*.014,-.018)
  pin.rotation.x=Math.PI/2
  const outer=new T.Shape(),hole=new T.Path()
  outer.moveTo(-.069,0);outer.lineTo(.069,0);outer.lineTo(.061,-.072)
  outer.quadraticCurveTo(.059,-.093,.039,-.094);outer.lineTo(-.039,-.094)
  outer.quadraticCurveTo(-.059,-.093,-.061,-.072);outer.closePath()
  hole.moveTo(-.05,-.016);hole.lineTo(-.044,-.064)
  hole.quadraticCurveTo(-.043,-.076,-.032,-.076);hole.lineTo(.032,-.076)
  hole.quadraticCurveTo(.043,-.076,.044,-.064);hole.lineTo(.05,-.016);hole.closePath()
  outer.holes.push(hole)
  const loop=add(lug,'折叠提环',new T.ExtrudeGeometry(outer,{depth:.008,bevelThickness:.003,bevelSize:.002,bevelSegments:3,curveSegments:6}),red,.011*s,-.016)
  loop.rotation.set(-.245,s*Math.PI/2,0,'YXZ')
 }
 return root
}

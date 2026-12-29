import {W,face,polyMark,box,pad,shadow} from './world.js'
import {inside} from './data.js'

// 边线按两张标注图对照楼角、支路和主路校准。交界处沿沥青路缘裁切，保留坡道和树穴。
const apron=[
 [[57.53,25.91],[57.53,56.63],[112.98,43.48],[110.96,25.91]],
 [[103.68,15.77],[103.68,25.91],[110.96,25.91],[109.77,15.77]]
]
const forecourt=[
 [[114.58,5.04],[114.58,13],[139.42,13],[139.42,12.31],[136.96,3.81],[126.01,2.36],[117.02,3.47]],
 [[114.58,13],[118.14,43.66],[139.42,37.12],[139.42,13]]
]
export function labAprons(){
 W.part='第一实验楼南侧 · 灰白条砖'
 for(const [sections,key,paint]of [[apron,'labStone','#d2cfc9'],[forecourt,'ringTile','#d39b83']]){
  if(key==='ringTile')W.part='升旗台旁 · 红白压花方砖'
  for(const polygon of sections){
   face(polygon.map(([x,z])=>[x,.118,z]),'#ffffff',key,
    polygon.map(([x,z])=>[x-82.19,25.91-z]))
   polyMark(polygon,paint,1.4)
  }
 }
}
// 从场地树木清单生成树池，树干如有调整，树池也跟随移动。
export function labTreeWells(){
 W.part='实验楼与升旗台 · 方树池'
 for(const [x,z]of W.trees){
  if(![...apron,...forecourt].some(p=>inside(p,x,z)))continue
  const w=x>135?1.51:1.86
  pad(x,z,w,w,.134,'#84694d','stone')
  for(let s of [-1,1]){
   box(x+s*w/2,.143,z,.112,.11,w+.103,'#c0b7aa','stone')
   box(x,.143,z+s*w/2,w-.113,.11,.107,'#c0b7aa','stone')
  }
  shadow(x,z,w*1.26,w*1.237,.54,.143)
 }
}

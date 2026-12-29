import {oldHalls} from '../dimensions.js'
import {librarySign} from '../libraryPlan.js'
// 图书馆门牌朝内廊；实验室和综合楼仍在外墙定位。
export function southPosition(id){
 const {general:g,lab2:e}=oldHalls
 const library=librarySign(id)
 if(library)return library
 const f={
  E302:[e.x-6.2,e.H*3-.44,e.z+e.depth/2+.41,-109.2,56.4],
  E303:[e.x+6.2,e.H*3-.44,e.z+e.depth/2+.41,-104,55.5],
  G103:[g.x,3.53,g.z+g.depth/2+.19,g.x,g.z+14.86]
 }
 if(!Object.hasOwn(f,id))return null
 const [xx,yy,zz,vx,vz]=f[id]
 return {xx,yy,zz,vx,vz}
}

// 同一轴上有重合时，在公共区间中点画垂线。错开时取最近的一对角点。
function nearest(u,w,v,h){
 const a=u-w/2,b=u+w/2,c=v-h/2,d=v+h/2
 if(b<c)return [b,c]
 if(d<a)return [a,d]
 const k=(Math.max(a,c)+Math.min(b,d))*.5
 return [k,k]
}
function distance(a,b){
 const X=nearest(a.x,a.width,b.x,b.width),Z=nearest(a.z,a.depth,b.z,b.depth)
 return {from:[X[0],Z[0]],to:[X[1],Z[1]],edge:Math.hypot(X[1]-X[0],Z[1]-Z[0])}
}
export function measure(a,b){
 let best=distance(a,b)
 for(const left of [a,a.porch])for(const right of [b,b.porch]){
  if(!left||!right||left===a&&right===b)continue
  const option=distance(left,right)
  if(option.edge<best.edge)best=option
 }
 return {...best,centre:Math.hypot(a.x-b.x,a.z-b.z)}
}
// 金球附近的地图对照点，供定位到校园街区。只在点开地图时传给高德。
export function locationOf(x,z,angle){
 const e=(x-140)*Math.cos(angle)+(z+10)*Math.sin(angle)
 const n=(x-140)*Math.sin(angle)-(z+10)*Math.cos(angle)
 return {lng:(114.357568+e/100594).toFixed(5),lat:(25.391701+n/110782).toFixed(5)}
}
export function pairTable(data){
 const rows=[['楼号一','第一栋','楼号二','第二栋','模型轮廓最近距离（米）','中心距（米）','包含推定楼栋']]
 for(let i=0;i<data.length;i++)for(let b of data.slice(i+1)){
  let a=data[i],m=measure(a,b)
  rows.push([a.key,a.name,b.key,b.name,m.edge.toFixed(1),m.centre.toFixed(1),a.uncertain||b.uncertain?'是':'否'])
 }
 return rows.map(r=>r.join(',')).join('\r\n')+'\r\n'
}

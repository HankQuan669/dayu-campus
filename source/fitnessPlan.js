// 生活区东侧以宿舍端墙和梅国楼北楼配准。边界来自鸟瞰圈注，尺寸和坡度为推算值。
export const yardLevel=10
export const yardFrame={x:66.4,z:-294,a:Math.PI/6}
const {x,z,a}=yardFrame,c=Math.cos(a),s=Math.sin(a)
export const yardXY=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
export const yardLocal=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]
// v 沿上层车道，u 从黄线指向坡下。照片未给标高，先按两端各 24 m 的坡道衔接。
export const lot={u0:4.6,u1:8.2,u2:24.4,u3:28.4,v0:-56,v1:-32,v2:20,v3:44,depth:3.6}
const {u0,u1,u2,u3,v0,v1,v2,v3,depth}=lot
export const yardCorners=[[-47.4,-4.75],[0,0],[0,55.2],[-44.9,34.35]]
const [west,north,east,south]=yardCorners.map(p=>yardXY(...p))
const westJoin=[west[0]+(-263-west[1])*(south[0]-west[0])/(south[1]-west[1]),-263]
export const yardRoads={
 ring:[west,north,east,south,west],
 west:[[-9,-263],westJoin],
 dorm:[[37,-366],yardXY(0,v0-4),north],
 cross:[[30,-323],[39.3,-315],yardXY(0,-23.2)],
 teaching:[[46,-139],[46,-151],[42,-163],[42,-224],south],
 east:[east,[112,-245],[119,-241],[126.95,-232],[132.35,-222],[135,-212]]
}
const clamp=u=>Math.min(1,Math.max(0,u))
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
const blend=(a,b,r)=>a+(b-a)*r

// 同一个弯道切面用于铺路和计算高度，内弯不会在两段路之间跳变。
export function roadAxes(pts){
 const normals=pts.slice(1).map(([x,z],i)=>{
  const [a,b]=pts[i],l=Math.hypot(x-a,z-b)
  return [(b-z)/l,(x-a)/l]
 })
 return pts.map((_,i)=>{
  const [a,b]=normals[i-1]||normals[0],[c,d]=normals[i]||normals.at(-1),k=1/(1+a*c+b*d)
  return [(a+c)*k,(b+d)*k]
 })
}
// 从操场东南角到教学区东侧，按弯道中心线的里程定高。两侧路肩等高，坡脚避开教学楼。
let eastLength=0
const eastAxes=roadAxes(yardRoads.east)
const eastSegments=yardRoads.east.slice(1).map(([x,z],i)=>{
 const [a,b]=yardRoads.east[i],dx=x-a,dz=z-b,l=Math.hypot(dx,dz),start=eastLength
 eastLength+=l
 return {a,b,dx,dz,l,start,inlet:eastAxes[i],outlet:eastAxes[i+1]}
})
function eastHeight(x,z,h){
 let distance=9,along=0
 for(const {a,b,dx,dz,l,start,inlet,outlet} of eastSegments){
  const u=x-a,v=z-b,t=clamp((u*dx+v*dz)/(l*l))
  distance=Math.min(distance,Math.hypot(u-t*dx,v-t*dz))
  const from=u*inlet[1]-v*inlet[0],to=(dx-u)*outlet[1]-(dz-v)*outlet[0]
  if(from>=0)along=start+(to>0?l*from/(from+to):l)
 }
 const level=yardLevel*clamp((eastLength-along)/(eastLength-4.3))
 const clear=smooth(Math.hypot(Math.max(0,x-124.7),Math.max(0,-z-226.2))/1.65)
 return blend(h,level,smooth((9-distance)/4.95)*clear)
}

// 切去原有平地中停车场的投影，四片斜面和底板在 fitness.js 中按相同折线补齐。
const rim=[yardXY(u0,v0),yardXY(u0,v3),yardXY(u3,v3),yardXY(u3,v0)]
const lo=[0,1].map(i=>Math.min(...rim.map(p=>p[i])))
const hi=[0,1].map(i=>Math.max(...rim.map(p=>p[i])))
export function outsideParking(poly){
 if([0,1].some(i=>poly.every(p=>p[i]<=lo[i])||poly.every(p=>p[i]>=hi[i])))return [poly]
 const pieces=[]
 for(let [i,bound,dir] of [[0,u0,1],[0,u3,-1],[1,v0,1],[1,v3,-1]]){
  if(poly.length<3)break
  const keep=[],rest=[],dist=p=>dir*(yardLocal(...p)[i]-bound)
  let a=poly.at(-1),da=dist(a)
  for(const b of poly){
   const db=dist(b)
   if((da<0&&db>0)||(da>0&&db<0)){
    const t=da/(da-db),cut=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
    keep.push(cut);rest.push(cut)
   }
   if(db>=0)keep.push(b)
   if(db<=0)rest.push(b)
   a=b;da=db
  }
  if(rest.length>=3)pieces.push(rest)
  poly=keep
 }
 return pieces
}
// 高地与宿舍同标高。南面在教学楼后收坡，保留三层环廊下的地面通道。
// 浏览器和独立模型在相同的坡折处细分网格。
export const yardBanks=[10,20,38,46,48.5,50.8,78,94,98,99,104,109,112,115,117,119,121,123,124.7,126,128,130,132,134,136,138,140,144]
export const yardKnots=[-300,-286,-271,-261,-257,-253,-250,-247,-245,-243,-241,-239,-238,-236,-234,-232,-230,-228,-226.2,-224,-222,-220,-216,-212,-209,-195,-161,-156,-147]
export function yardHeight(x,d,base){
 if(x>=lo[0]&&x<=hi[0]&&-d>=lo[1]&&-d<=hi[1]){
  const [u,v]=yardLocal(x,-d)
  const k=Math.min((u-u0)/(u1-u0),(u3-u)/(u3-u2),(v-v0)/(v1-v0),(v3-v)/(v3-v2),1)
  if(k>0)return yardLevel-depth*k
 }
 if(x<=10||x>=144||d<=135||d>=302)return base
 const ramp=yardLevel*clamp((d-161)/77)
 const bank=blend(base,yardLevel,smooth((d-226)/12))
 const approach=blend(bank,ramp,clamp((x-33)/5)*clamp((50.8-x)/4.8)*smooth((d-135)/11))
 const h=blend(base,approach,clamp((x-10)/10)*clamp((139-x)/24))
 return x>85&&d>203&&d<256?eastHeight(x,-d,h):h
}

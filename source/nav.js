import {crossZ,yardTurn} from './fitnessPlan.js'
import {foodTurn,westEnd} from './newPlan.js'
import {clamp,len,inside} from './data.js'
// 步行半径比导航略小，沿网格转角时仍给玩家保留一点余量。
// 模拟走窄过道时稍侧身。保留寻路余量，不改变人的眼高和台阶高度。
export const BODY=.218, GUARD=.253
const ROOT2=Math.SQRT2
class Heap{
 constructor(){this.a=[];this.v=[]}
 get size(){return this.a.length}
 push(k,c){
  let {a,v}=this,i=a.length
  while(i>0){
    let j=(i-1)>>1
    if(v[j]<=c)break
    a[i]=a[j];v[i]=v[j];i=j
  }
  a[i]=k;v[i]=c
 }
 pop(){
  let {a,v}=this,k=a[0],l=a.pop(),b=v.pop(),n=v.length,i=0
  if(n){
   while(2*i+1<n){
    let j=i*2+1
    if(j+1<n&&v[j+1]<v[j])j++
    if(v[j]>=b)break
    a[i]=a[j];v[i]=v[j];i=j
   }
   a[i]=l;v[i]=b
  }
  return k
 }
}
// 给道路、场地和广场设较小的代价。线路生成和模型碰撞共用同一套坐标。
export class Navigator{
 constructor(w,unit=.625){
  this.unit=unit;this.w=w
  let [x,z,m,n]=w.bounds
  this.x=x-1;this.z=z-1
  this.nx=Math.ceil((m-x+2)/unit);this.nz=Math.ceil((n-z+2)/unit)
  const size=this.nx*this.nz
  this.occ=new Uint8Array(size)
  this.cost=new Uint8Array(size);this.cost.fill(14)
  this.dist=new Float32Array(size)
  this.prev=new Int32Array(size)
  this.stamp=new Int32Array(size);this.id=1
  this.paint()
 }
 key(x,z){let unit=this.unit;return Math.round((x-this.x)/unit)+this.nx*Math.round((z-this.z)/unit)}
 pt(k){let unit=this.unit;return [this.x+k%this.nx*unit,this.z+Math.floor(k/this.nx)*unit]}
 paint(){
  let {unit,w,nx,nz,cost,x:x0,z:z0}=this
  const band=(x,z,width,depth,ca,sa,c)=>{
   let a=Math.abs(ca)*width/2+Math.abs(sa)*depth/2,b=Math.abs(ca)*depth/2+Math.abs(sa)*width/2
   let i0=Math.max(0,Math.floor((x-a-x0)/unit)),i1=Math.min(nx,Math.ceil((x+a-x0)/unit))
   let j0=Math.max(0,Math.floor((z-b-z0)/unit)),j1=Math.min(nz,Math.ceil((z+b-z0)/unit))
   for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    let u=x0+i*unit-x,v=z0+j*unit-z
    if(Math.abs(ca*u-sa*v)<=width/2&&Math.abs(sa*u+ca*v)<=depth/2)cost[j*nx+i]=c
   }
  }
  for(let p of w.plan.slice().sort((a,b)=>a.layer-b.layer)){
   if(p.x&&p.layer<=3.1)band(...p.x,p.w,p.d,Math.cos(p.r),Math.sin(p.r),p.paint==='#94af75'?39:p.layer>=3?13:11)
   if(!p.pts||!p.w)continue
   for(let i=1;i<p.pts.length;i++){
    let a=p.pts[i-1],b=p.pts[i],d=len(a,b)
    if(d>0)band((a[0]+b[0])/2,(a[1]+b[1])/2,d+p.w*.7,p.w*.86,(b[0]-a[0])/d,(a[1]-b[1])/d,10)
   }
  }
  if(w.data.id==='old'){
    band(-42,22,3,140,1,0,10)
    band(169,-9,63,6,1,0,10)
  }else if(w.data.id==='new'){
    band(0,23,14,56,1,0,10)
    band(0,-46,20,52,1,0,10)
  }
 }
 free(k){
  let unit=this.unit
  if(!this.occ[k]){
   let u=this.x+(k%this.nx)*unit,v=this.z+Math.floor(k/this.nx)*unit
   this.occ[k]=this.w.walk(u,v,GUARD)?1:2
  }
  return this.occ[k]===1
 }
 nearest(p){
  let k=this.key(...p),best=-1,ds=Infinity
  for(let r=0;r<=4;r++){
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    if(Math.abs(a)!==r&&Math.abs(b)!==r)continue
    let t=k+a+b*this.nx
    if(!this.free(t))continue
    let q=this.pt(t),d=len(p,q)
    if(d<ds&&this.w.clear(p,q,BODY)){ds=d;best=t}
   }
   if(best!==-1)break
  }
  return best
 }
 edge(a,b){
  let unit=this.unit,x=((a%this.nx)+(b%this.nx))*.5*unit+this.x,z=(Math.floor(a/this.nx)+Math.floor(b/this.nx))*.5*unit+this.z
  return this.w.walk(x,z,GUARD)
 }
 price(a,b){
  let l=len(a,b),n=Math.ceil(l/Math.min(this.unit*.48,.305))
  if(!n)return 0
  let s=0
  for(let i=1;i<=n;i++){
   let x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
   if(!this.w.walk(x,z,BODY+.041))return Infinity
   s+=this.cost[this.key(x,z)]
  }
  return l*(s/(10*n))
 }
 route(a,b){
  if(!b||!a||!this.w.walk(...a,BODY-.002)||!this.w.walk(...b,BODY-.002))return null
  if(len(a,b)<4&&this.w.clear(a,b,BODY))return [a,b]
  let start=this.nearest(a),end=this.nearest(b)
  if(start<0||end<0)return null
  let {nx,cost,dist,prev,stamp}=this,id=++this.id
  let queue=new Heap()
  const ex=end%nx,ez=Math.floor(end/nx),offsets=[1,-1,nx,-nx,nx+1,nx-1,-nx+1,-nx-1]
  let distance=k=>{
   let i=Math.abs(k%nx-ex),j=Math.abs(Math.floor(k/nx)-ez)
   return Math.max(i,j)+(ROOT2-1)*Math.min(i,j)
  }
  queue.push(start,distance(start));dist[start]=0;prev[start]=-1;stamp[start]=id
  while(queue.size){
   let u=queue.pop()
   if(stamp[u]===-id)continue
   if(u===end){
    let path=[b]
    for(let t=end;t>=0;t=prev[t])path.push(this.pt(t))
    path.push(a);path.reverse()
    return this.simplify(path)
   }
   stamp[u]=-id
   for(let i=0;i<8;i++){
    let k=u+offsets[i]
    if(stamp[k]===-id)continue
    let s=dist[u]+(i<4?1:ROOT2)*cost[k]*.1
    if(stamp[k]===id&&s>=dist[k]-.001)continue
    if(!this.free(k))continue
    if(i>=4&&(!this.free(u+(i%2?-1:1))||!this.free(u+(i>5?-nx:nx))))continue
    if(!this.edge(u,k))continue
    dist[k]=s;prev[k]=u;stamp[k]=id
    queue.push(k,s+1.136*distance(k))
   }
  }
  return null
 }
 simplify(path){
  let out=[path[0]],meter=[0]
  for(let i=1;i<path.length;i++)meter.push(meter[i-1]+len(path[i-1],path[i])*this.cost[this.key(...path[i])]/10)
  let j=0
  while(j<path.length-1){
   let k=path.length-1
   while(k>j+1){
    let p=this.price(path[j],path[k])
    if(isFinite(p)&&p<(meter[k]-meter[j])*1.07+.43&&this.w.clear(path[j],path[k],BODY+.008))break
    k-=k-j>90?8:k-j>42?4:k-j>16?2:1
   }
   if(len(path[k],out.at(-1))>.0001)out.push(path[k])
   j=k
  }
  return out.length===1?[out[0],path.at(-1)]:out
 }
}
// 对自动讲解路线保留有辨识度的穿行段，普通点选步行按当前位置规划。
const stops={
 old:{sculpt:[[184,-9]],mei:[[154,-1.4],[135,.6]],tree:[[-42,-24],[-41,-31]],south:[[-42,23],[-42,41],[-42,82]],li:[[-42,83],[-42,23]],dining:[[-42,-24],[-42,-41],[-5,-41]],court:[[-39,-41],[-79,-41]],track:[[-81,-122]]},
 new:{rock:[[0,10]],office:[[9,-25],[9,-66]],westclass:[[-44,-72]],sports:[[-136.34,-34],[-144,-34]],court:[[-136,-69],[-134,-92],[-132,-157]],academy:[[-132,-157],[-132,crossZ],[-53,crossZ]],
  food:[[-53,-193.75],[-30,-193.75],[-16,-200],[-10,-214],[-10,-225],[-17,-244],[-9,-254],[3,-248],[16,-258],yardTurn,[-17,-279],westEnd,foodTurn],
  res:[foodTurn,westEnd,[-17,-279],yardTurn]}
}
export function guidePath(w,a,p){
 let nav=w.nav??=new Navigator(w),nodes=stops[w.data.id][p.id]||[],path=[a]
 for(let dest of nodes){
  let m=w.safe(...dest,4,.425)
  if(!m)continue
  let part=nav.route(path.at(-1),m)
  if(part)path.push(...part.slice(1))
 }
 let rest=nav.route(path.at(-1),[p.vx,p.vz])
 if(!rest)return null
 return path.concat(rest.slice(1))
}

import {W,at,box,beam,face,block,rounded,sign,shadow} from './world.js'
import {bins,binWorld,binYaw,mouth,lidParts} from './binPlan.js'

// 梅国楼后，车棚对面的墙角。由左墙起沿右墙排两只勾臂箱和一只小桶。
export function riverBins(){
 const p=binWorld(0,0)
 at(p.x,p.z,binYaw,()=>{
  W.part='梅国楼后 · 临河垃圾箱'
  for(const b of bins)at(b.x,b.z,0,()=>{
   if(b.small)wheelieBin()
   else skipBin()
   // 独立导出的模型不执行漫游脚本，保留合盖外观。
   if(W.collect)closedLid(b)
  })
 })
}
function closedLid(b){
 const c=Math.cos(b.closed),s=Math.sin(b.closed)
 for(const [x,y,z,w,h,d,col] of lidParts(b)){
  const side=u=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
   const v=y+i*h/2,t=z+j*d/2
   return [x+u*w/2,b.hingeY+c*v-s*t,b.hingeZ+s*v+c*t]
  })
  const l=side(-1),r=side(1)
  face(l.slice().reverse(),col);face(r,col);band(l,r,col)
 }
}
function band(a,b,col){
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length
  face([a[i],a[j],b[j],b[i]],typeof col==='function'?col(i):col)
 }
}

// 袋口翻过压边，沿四边留出不等长的垂褶。里侧逐渐收进桶底，保留真实的空腔。
function liner(point,w,d,r,lip,depth){
 if(!W.render)return
 const outline=rounded(0,0,2*w,2*d,r,4),edge=[]
 outline.forEach(([x,z],i)=>{
  const [u,v]=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(u-x,v-z)/.052)
  for(let j=0;j<n;j++)edge.push([x+(u-x)*j/n,z+(v-z)*j/n])
 })
 const fold=i=>Math.sin(i*7.94)+.5*Math.cos(i*4.51)
 const ring=(delta,h,ruffle=0,ripple=0)=>edge.map(([x,z],i)=>{
  const v=fold(i),a=delta+v*ripple
  return point(x*(1+a/w),h+v*ruffle,z*(1+a/d))
 })
 const hem=ring(lip,-.06,.017,.004),roll=ring(lip,.002,.004,.003)
 const crease=ring(lip*.52,.012,.002,.002),inside=ring(0,.006,.003)
 const pleat=ring(-.009,-.099,.014,.008),bottom=ring(-.055,-depth,.018,.009)
 const sheen=['#191c21','#242831','#101217','#373c42','#1e2027','#12161b','#282d35']
 band(hem,roll,i=>sheen[i%7])
 band(roll,crease,i=>sheen[(i+3)%7])
 band(crease,inside,i=>i%3?'#282d33':'#41454c')
 band(inside,pleat,i=>sheen[(i+4)%7])
 band(pleat,bottom,i=>i%5?'#0e1014':'#191b22')
 face(bottom,'#0b0d11')
}

function wheel(x,z,r){
 const s=Math.sign(x)
 shadow(x,z,.31,.4,.95,.006)
 beam([x-.042,r,z],[x+.042,r,z],r,'#232b29','flat',12)
 beam([x+s*.042,r,z],[x+s*.05,r,z],r*.52,'#aab5a9','metal',10)
 beam([x+s*.05,r,z],[x+s*.056,r,z],r*.19,'#3e554c','metal',8)
}

function skipBin(){
 const paint='#079266',rim='#087350',lip='#21aa7e',dark='#064936'
 block(0,0,2.08,1.28,1.39)
 shadow(0,0,3.04,1.94,.88,.012)
 const profile=[[-.62,.22],[-.62,.93],[-.14,1.37],[.14,1.37],[.62,.93],[.62,.22]]
 const end=x=>profile.map(([z,y])=>[x,y,z]),a=end(-1.01),b=end(1.01)
 face(a.slice().reverse(),rim);face(b,rim)
 for(let i=0;i<a.length;i++){
  if(i===3)continue
  const j=(i+1)%a.length
  face([a[i],a[j],b[j],b[i]],paint)
 }
 for(const s of [-1,1]){
  for(const z of [-.465,.465]){
   wheel(s*.897,z,.099)
   box(s*.897,.21,z,.131,.104,.158,dark,'metal')
   box(s*.946,.147,z,.013,.117,.089,rim,'metal')
  }
  box(s*.997,.579,0,.083,.685,1.274,rim)
  box(s*.997,.603,0,.088,.488,.93,paint)
  box(s*.997,.69,0,.093,.069,1.214,rim)
  for(const z of [-.57,.57])box(s*.995,.59,z,.087,.696,.085,paint)
 }
 box(0,.258,0,2.08,.099,1.28,rim)
 for(const s of [-1,1]){
  box(0,.929,s*.615,2.08,.055,.05,lip)
  box(s*1.016,.929,0,.048,.055,1.19,lip)
 }
 for(const x of [-.997,.997])for(const y of [.254,.863])beam([x,y,.638],[x,y,.65],.016,'#85ad94','metal',6)
 box(0,1.374,0,2.053,.03,.29,rim)
 for(const y of [.409,.776])box(0,y,.625,1.829,.04,.029,rim)
 for(const s of [-1,1])box(.901*s,.594,.625,.038,.354,.029,rim)
 sign('大余中学欢迎您',0,.595,.63,1.485,.188,'#f3fff6','',0,'avenue')

 // 倾斜的投放口及压边、铰链和提手，按斜面的进深排布。
 const lid=(x,t,h=0)=>[x,.93+.44*t+.737*h,.62-.48*t+.676*h]
 const plate=(x,u,t,b)=>face([lid(x,t),lid(u,t),lid(u,b),lid(x,b)],paint)
 plate(-1.01,-.55,0,1);plate(.55,1.01,0,1)
 plate(-.55,.55,0,.13);plate(-.55,.55,.89,1)
 liner((x,h,z)=>lid(x,.51-z/.651,h),.55,.249,.034,.046,.43)
 for(const s of [-1,1]){
  beam(lid(s*.514,.947,.024),lid(s*.302,.947,.024),.023,rim,'metal')
  // 盖板两边的禁投火种标志。
  const point=(x,y)=>lid(.811*s+x,.52+y/.651,.006)
  const line=(x,y,u,v)=>beam(point(x,y),point(u,v),.007,'#eefff5','flat',5)
  for(let i=0;i<16;i++){
   const t=i*Math.PI/8,n=t+Math.PI/8
   line(.096*Math.cos(t),.096*Math.sin(t),.096*Math.cos(n),.096*Math.sin(n))
  }
  line(-.069,.069,.069,-.069)
  face([point(-.04,-.02),point(-.009,-.053),point(.037,-.024),point(-.014,.063)],'#eefff5')
  face([point(.004,-.043),point(.042,-.012),point(.048,.032)],'#eefff5')
 }
}

function wheelieBin(){
 const green='#479c39',rim='#316f2b',white='#fafcf1'
 block(0,0,.61,.74,1.048)
 shadow(0,0,.964,1.059,.79,.011)
 const ring=(y,w,d)=>rounded(0,0,w,d,.045,2).map(([x,z])=>[x,y,z])
 const base=ring(.002,.451,.503),top=ring(.941,.564,.65)
 band(base,top,green)
 for(const s of [-1,1]){
  wheel(s*.234,-.245,.098)
  box(s*.278,.89,0,.018,.095,.56,green)
 }
 const {w,d,outerW,outerD,r,y}=mouth
 const edge=ring(y,2*outerW,2*outerD)
 band(ring(y-.051,2*outerW,2*outerD),edge,rim)
 band(edge,ring(y,2*w,2*d),green)
 liner((x,h,z)=>[x,y+h,z],w,d,r,.057,.82)
 beam([-.278,.998,-.345],[.278,.998,-.345],.024,rim,'flat',10)
 const fish=(x,y,u,v)=>beam([x,y,.257+.078*y],[u,v,.257+.078*v],.008,white,'flat',5)
 fish(-.092,.688,.051,.688)
 face([[.062,.637,.307],[.114,.688,.311],[.062,.739,.315]],white)
 for(const s of [-1,1]){
  fish(-.046,.688,-.098,.688+s*.059)
  fish(-.098,.688+s*.059,-.098,.688)
  fish(.019,.688,-.014,.688+s*.049)
  fish(.069,.688,.036,.688+s*.049)
 }
 sign('厨余垃圾',0,.554,.306,.272,.059,white,'',0,'avenue')
}

import {roadSection} from './academyRoad.js'
import {schoolAxis,courtFront} from './dimensions.js'
export const PI=Math.PI, TAU=2*PI, D=PI/180, clamp=(a,x,y)=>Math.max(x,Math.min(y,a)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t))
export function rng(n){return ()=>{ n=(n+0x6D2B79F5)|0; let t=Math.imul(n^n>>>15,1|n);t=(t+Math.imul(t^t>>>7,61|t))^t;return ((t^t>>>14)>>>0)/4294967296 }}
export const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function inside(p,x,z) {let ok=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
 let [a,b]=p[i],[c,d]=p[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok
}return ok}
// 以校友圈注的校墙为界。沿街两座门分别留出门洞，门外取景带只参与步行检测。
export const oldWalls={
 river:[[-66.84,-307.43],[-45.18,-262.97],[-12.14,-196.85],[27.93,-129.37],[40.54,-111.81]],
 bank:[[40.54,-111.81],[51.91,-97.61],[71.96,-83.78],[85.08,-75.38],[94.34,-71.49],[108.24,-66.95],[109.2,-61.45],[112.3,-59.4],[128.7,-54.48],[133.92,-49.57],[155.68,-46.39],[170.23,-42.77],[191,-39.91],[191,-20]],
 south:[[190,5.4],[187.97,47.05],[179.74,47.19],[157.37,49.78],[150.64,54.84],[132.23,61.61],[116.9,61.85],[87.49,66.8],[58.8,73.09],[33.19,76.58],[17.44,81.91],[4.88,84.1],[-26.85,86.87],[-28.3,86]],
 west:[[-55.7,86],[-57.76,86.91],[-70.13,88.41],[-94.82,85.1],[-117.36,78.34],[-132.87,58.06],[-139.26,40.88],[-151.22,26.13],[-151.7,21.52],[-161.6,11.1],[-162.32,6.05],[-177.45,-9.29],[-179.6,-13.28],[-178.44,-23.36],[-171.41,-48.05],[-158.34,-92.9],[-155.34,-120.29],[-145.5,-134.47],[-137.07,-146.45],[-130.62,-160.53],[-128.84,-172.65],[-130.41,-183.55],[-134.34,-190.31],[-146.09,-202.02],[-165.77,-222.07],[-167.51,-227.43]],
 // 北弯屋檐向场内投影，墙脚沿跑道外缘收口。
 bend:[[-167.51,-227.43],[-159.79,-233.3],[-148.32,-238.05],[-137.8,-253.6],[-128.8,-264.5],[-115,-276.5],[-93.82,-289.46],[-83.71,-294.62],[-66.84,-307.43]]
}
// 橙线按金球和道路交叉口配准。东段绕开树下景石，再接东门环路。
export const diningRoad=[[-4,-57.2],[11,-56.59],[17.75,-56.28],[28,-56.58],[46,-56.42],[58,-56.48],[70,-56.91],[78,-56.8],[88,-54.1],[101,-49.7],[113,-44.91],[120,-42.55],[125,-39.65],[129,-35.8],[134.5,-30.7],[142,-26.92],[149,-22.96],[157,-17.8],[164,-9]]
export const oldEdge=[...oldWalls.river,...oldWalls.bank.slice(1),...oldWalls.south,...oldWalls.west,...oldWalls.bend.slice(1,-1)]
// 河堤在校墙外。游览范围沿墙顶至下坡口，再接东门外的城上路。
export const oldWalkEdge=[[-81,-337],[-74.7,-341],[-60.1,-310],[-38.5,-265.9],[-5.55,-200.4],[34.6,-133.1],[46.2,-116.4],[57.3,-102.5],[76.4,-89.9],[90,-81.1],[119,-72.1],[139,-61.7],[156,-56.5],[184,-50.9],[195,-49.6],[210.24,-48.9],[210.24,-21],[216,-21],[216,2],[210.24,2],[210.24,25],[195,25],[195,5.4],
 ...oldWalls.south,[-35,86],[-35,101],[-50,101],[-50,86],...oldWalls.west,...oldWalls.bend.slice(1,-1)]
export const newEdge=[[-271,38],[-269,-106],[-250,-151],[-241,-230],[-228,-286],[-207,-320],[-192,-372],[-151,-389],[-184,-527],[-167,-557],[-95,-569],[-49,-562],[162,-174],[173,-96],[168,55],[-265,55]]
// 校园局部坐标，以米为近似单位。正 x 轴沿主干道或校前大道，正 z 轴指向校园图的下方。
// 由旋转后的卫星影像弯道和直段拟合，保留搬迁前视频中的场内草地。
export const trackSite={x:-77.9,z:-216.7,angle:26.1*D,r:29.6,L:59.1}
// 田径场局部坐标，z 正向是靠城墙的南弯。球门、点球点和碰撞共用。
export const oldGoal={z:32,half:3.1,bar:2.48,brace:1.56,post:.055,spot:32-11}
// 校友在卫星图上标出的运动区。篮球场东缘四级，烽火台西侧弯道与场地高差同为一米。
export const oldCourt={west:-148,east:-86.55,corner:-93.35,north:-126.5,south:-32.4,run:1.932,drop:1,steps:4}
export function courtEast(z){
 const {north,south,east,corner}=oldCourt
 return mix(east,corner,clamp((z-north)/(south-north),0,1))
}
export const trackRoad=[[-79,-118],[-79.8,-126.6],[-82.45,-130.27],[-85.4,-130.5],[-90.85,-132.26],[-93.15,-134.35],[-93.78,-138.98],[-93.8,-146],[-92.4,-156],[-89.5,-163]]
const ramp=trackRoad.slice(2,7)
const trackCos=Math.cos(trackSite.angle),trackSin=Math.sin(trackSite.angle)
// 取弯道中心线最近的投影，按累计行程降坡，外侧渐接草坡，坡底接乒乓区。
const legs=ramp.slice(1).map(([x,z],i)=>{
 const [a,b]=ramp[i],dx=x-a,dz=z-b
 return {a,b,dx,dz,length:Math.hypot(dx,dz)}
})
const rampLength=legs.reduce((n,s)=>n+s.length,0)
function rampDepth(x,z,depth){
 let best=36,travel=0,along=0
 for(const {a,b,dx,dz,length} of legs){
  const u=x-a,v=z-b,t=clamp((u*dx+v*dz)/(length*length),0,1)
  const dist=(u-dx*t)**2+(v-dz*t)**2
  if(dist<best){best=dist;along=travel+t*length}
  travel+=length
 }
 return mix(depth,along/rampLength,1-smooth((Math.sqrt(best)-2.74)/3.26))
}
export function courtHeight(x,z){
 const {west,east,north,south,run,drop,steps}=oldCourt
 if(z>=south||x< -162||x>29||z< -300)return 0
 if(z>=north&&x< -60){
  const edge=courtEast(z)
  if(x<=west||x>=edge)return 0
  const side=clamp((x-west)/run,0,1)
  const tread=Math.floor(Math.min(edge-x,south-z)*steps/run)/steps
  return -drop*Math.min(side,tread)
 }
 // 跑道随河湾旋转。保留两条外伸的直道、西侧舞台和东南角草地，河堤和宿舍仍在上层。
 const X=x-trackSite.x,Z=z-trackSite.z,u=X*trackCos-Z*trackSin,v=X*trackSin+Z*trackCos
 const radius=Math.hypot(u,Math.max(0,Math.abs(v)-trackSite.L/2))
 const oval=Math.min((46-radius)/5,(v+73)/2.5)
 const straight=Math.min((45-Math.abs(u))/5,(v+65)/5,(76-v)/5,Math.max((53-v)/5,(u+5)/5))
 const stand=Math.min((u+60)/6,(-u-35)/4,(v+34)/10,(29-v)/9)
 const lawn=Math.min((x+54)/7,(26-x)/8,(z+185)/8,(.435*x-115-z)/6,(48-u)/6)
 const tables=Math.min((x+138)/6,(-x-88.9)/3.14,(z+195)/11,(-z-121.5)/5)
 let depth=clamp(Math.max(oval,straight,stand,lawn,tables),0,1)
 if(z>north-10&&x<east){
  const edge=clamp(Math.min(x-west,east-x)/run,0,1)
  depth=mix(edge,depth,smooth((north-z)/10))
 }
 if(x> -100&&x< -76&&z> -146&&z< -124)depth=rampDepth(x,z,depth)
 return -drop*depth
}
// 局部地形断面与台阶共用折点，走过两处平台时不越过中间斜墙。
const ridge=[[135.8,0],[145,.324],[158,1.087],[174,3.743],[177,3.743],[192,6.942],[195.5,6.942],[203,9.571],[211,9.571]]
export const terraceKnots=[-249,-247,-245,...ridge.map(p=>-p[0]).reverse()].concat(Array.from({length:76},(_,i)=>-134-i*2))
export const terraceBanks=[-86,-81,-77,-70,-53,-36,-29,-25,-20].concat(Array.from({length:76},(_,i)=>-144+i*2))
import {yardHeight} from './fitnessPlan.js'
export function ground(x,z,which) {
 if(which==='old')return courtHeight(x,z)
 const edge=smooth((-x-137.7)/13), center=1-smooth((Math.abs(x)-16)/14)
 const top=mix(2.4+10.6*center,34,edge),bottom=mix(10+20*center,51,edge)
 const entry=-3.6*clamp((z-top)/(bottom-top),0,1)
 const d=-z
 if(x<=-126||x>=30||d<=132||d>=265)return entry+yardHeight(x,d,0)
 // 书院是独立山包。中轴按台阶断面升到院基，北侧在食堂横路前收坡。
 let j=1
 while(j+1<ridge.length&&ridge[j][0]<d)j++
 const [a,u]=ridge[j-1],[b,v]=ridge[j]
 const crest=mix(u,v,clamp((d-a)/(b-a),0,1))
 const road=roadSection(x,z,1)
 const east=smooth((30-x)/59)
 const toe=265-6.5*smooth((x+32)/16)
 const core=crest*east*smooth((x+102)/25)*smooth((toe-d)/20)
 // 路肩以内接山顶，外侧直接落至平地，避免沿路挖出一道沟。
 const westBank=smooth((x+126)/19)
 const northBank=smooth((toe-d)/7)
 const eastBank=smooth((30-x)/35)
 const shoulder=road.h*westBank*northBank*eastBank
 // 北墙和环路间只有几米，山体在院基下收紧，不能让墙脚悬空。
 const foundation=Math.hypot(Math.max(0,Math.abs(x+53)-23.5),Math.max(0,d-245))
 const support=smooth((d-224)/16)*(1-smooth(foundation/5))
 const join=smooth((road.distance-5)/mix(12,1.4,support))*(1-.25*support*smooth((d-239)/6))
 const landing=1-smooth((x+60)/10)*(1-smooth((x+36)/2))*(1-smooth((d-205)/10))
 const hill=mix(core,shoulder,(1-join)*landing)
 // 东北弯外侧按弧形路肩向下收坡，避免在草地上再次隆起。
 const bend=Math.hypot(Math.max(0,x+38),Math.max(0,d-225))-28
 if(bend<=5)return hill
 const outside=shoulder*(1-smooth((bend-5)/28))
 return mix(hill,outside,smooth((x+38)/12)*smooth((d-225)/12))
}
function place(id,name,x,z,h,vx,vz,tx,tz,pitch,desc,rank=3) {
 return {id,name,x,z,h,vx,vz,tx,tz,pitch:pitch*D,desc,rank}
}
const p=place
// 由场内两座相邻篮球架、宿舍端墙和台阶反推。随球场东缘定位，独立于金球旁的三杆旗台。
export const sportsFlag={x:courtEast(-70.3)+2.23,z:-70.3,angle:-Math.atan((oldCourt.east-oldCourt.corner)/(oldCourt.south-oldCourt.north)),side:3.3}
// 由东大门向西看，三杆旗台沿主路与南侧支路交角斜放。正面朝路口。
export const flagCourt={x:134.56,z:7.51,angle:-.884,spacing:2.29,width:6.27,depth:3.46}
export function flagPoint(right,front){
 const {x,z,angle}=flagCourt,c=Math.cos(angle),s=Math.sin(angle)
 return [x-c*right-s*front,z+s*right-c*front]
}
export const flagTrees=[flagPoint(-5.5,-.3),flagPoint(6.56,-3.63)]
export const campuses={
 old:{
  id:'old',name:'老校区',short:'建桂街',loc:'南安镇 · 建桂街城上路',stamp:'搬迁前',angle:16.69*D,bounds:[-183,-342,213,101],edge:oldEdge,
  home:[14,-45,.43,.77,414],start:[211,-9,139,-10,6],
  points:[
   p('east','东大门',190,-9,12,211,-9,170,-10,8,'进门左手是红砖门柱，抬头能看见银色尖顶。沿路向西，金球雕塑就在前面。',0),
   p('sculpt','金球雕塑',140,-10,9,163,-5,140,-10,7,'银色曲面托起金球，脚下是圆形水池。绕过水池，抬头能看见梅国楼的外廊。',1),
   p('mei','梅国楼',104,-14,19,131,2,102,-13,16,'从东门进来，主干道北侧第一栋教学楼。沿东西两侧的楼梯都能上楼。西端的外廊通向萤竹楼。',1),
   p('ying','萤竹楼',43,-15,23,49,5,40,-15,20,'抬头可见顶层的竖向格栅。一层中央的两处门廊通往阅览区，二至五层每层有五间考场教室，东侧另设办公室。',1),
   p('flags','升旗台',flagCourt.x,flagCourt.z,15,...flagPoint(.48,15.7),flagCourt.x,flagCourt.z,19,'第一实验楼旁，旗台斜对着主路的分岔口。中间是国旗，左右各一面校旗，过马路就能看到金球雕塑。',2),
   p('tree','古香樟',-34.94,-27.9,14,-36.7,-35.83,-43.01,-24.55,9.74,'从丽泽楼的拱门往北走，老樟树向一侧斜伸，树荫落在卵石铺成的地面上。回头能看见蓝色凸窗和三道拱门。',1),
   p('pav','图书馆小亭',-24.15,49.6,5,-29.48,58.72,-23.95,49.47,7.2,'从南大门往里走，图书馆正面左手是水池，右手是红亭。穿过图书馆的拱门，隔着主干道就是丽泽楼。',3),
   p('bikes','自行车棚',-109,64,3,-87.4,65.8,-108,64,3,'第二实验楼南侧能看到并排的长棚，靠南墙还有一排稍短的棚。车位沿棚架的长边布置。',3),
   p('li','丽泽楼',schoolAxis,-15.15,19,schoolAxis,7.8,schoolAxis,-16,19,'三扇圆窗下是拱形穿堂。向北穿过楼体能到生活区，转身向南可以望见图书馆。穿堂两边是通往五层的楼梯。',0),
   p('guang','光华楼',-118,-14,19,-83,1,-118,-14,14,'主干道最西边的教学楼。二层连拱排成一列，四层外廊横向贯通。上楼后从后窗能看到篮球场。',2),
   p('class','光华楼教室',-107,-16,4,-102.958,-16.335,-112,-16.335,-3,'这间房在 2024 年考场图上标作备用考场。木色蓝边课桌、绿门和吊扇参照毕业影像制作。可以从后门出去，转向东梯。',4),
   p('lab1','第一实验楼',82.19,20.8,14.4,78.95,45.8,82.19,25.2,14,'从南面雨棚进来，左边上楼，右边能穿过梯下到楼后。西段三层，东段四层。',3),
   p('general','综合楼',26.48,30.1,19,13,57,26.48,30.1,14,'在图书馆东侧。长窗带横贯外墙，两道白色竖框之间是红色斜撑，屋顶中央有浅蓝色板面。',2),
   p('library','图书馆',schoolAxis,31.05,20,schoolAxis,71.26,schoolAxis,31.05,16,'从南门看，图书馆门前左边是水池，右边是六角亭。走进拱门，内廊往左是打印室和库房。两侧楼梯靠近丽泽楼，直走就能穿到怀朴大道。',0),
   p('reading','阅览室体验',-27,26.6,4,-26.63,27.86,-24.89,24.21,-4,'原木色书架、浅色桌面和蓝白座椅取自图书馆照片。室内尺度与出入口作了简化。',4),
   p('lab2','第二实验楼',-111.6,30.8,16.6,-111.63,53.9,-111.6,30.8,16.2,'位于图书馆西侧，隔着主干道与光华楼相望。两边楼梯塔上各有一列圆窗。',3),
   p('south','南大门',schoolAxis,86,9,schoolAxis,99.7,schoolAxis,85,11,'红瓦屋顶下，两根大圆柱夹着拱门，门上是校名。站在门口向里望，图书馆和丽泽楼的拱门前后相对。',1),
   p('court','篮球场',-117,-80,3,-102.47,-79.54,-118.6,-20.676,8.1,'篮球场比校道低一米。东侧台阶上有一座铺着棕色大砖的方形升旗台。四级台阶沿场边转弯，一直延伸到光华楼背后。北边是铺着红白砖的肋木、平梯和单双杠。再往前，过了乒乓球台就是田径场。',2),
   p('exercise','篮球场边的器械',-114.3,-135.2,3.6,-104.76,-144,-111.48,-133.8,-1.8,'站在乒乓球台边，面向篮球场。从左往右是矮高相接的肋木、平梯、单杠和高低单杠。再往球场走一步，树下还横着一副双杠。',3),
   p('track','田径场',-77.9,-216.7,3,-73,-159,-85,-214,1,'绕过烽火台，沿弯道下坡一米就是运动场。跑道顺着章水河湾转向，西侧是舞台。靠城墙的球门前有个足球。',0),
   p('fort','老城墙与烽火台',-82.85,-142.55,9,-77.044,-126.578,-82.34,-142.30,11.7,'烽火台上长着树，白墙旁的砖阶前立着「禁止攀登」。这段老城墙沿着宿舍后面缓缓伸向河坝。点「看墙线」可以从空中看清两段墙的走向。',0),
   p('river','章水河畔',-.8,-182,3,-1.01,-182.25,66,-198,-3,'从东门外沿河上坡，沿坝道走到田径场边。老城墙沿河延伸，墙顶同高，另一段从长树的烽火台缓缓接过来。',2),
   p('dining','食堂',24.5,-79.1,21,24.5,-54.26,24.5,-76.5,13,'从教学楼后穿过单车场，正对南面唯一的入口。西门通往宿舍院。东侧档口中间有条通道，穿过两边的玻璃窗就到院子了。西南角的楼梯通往楼上。',0),
   p('canteen','食堂一层',28.625,-77,4,28.625,-77,47,-77,3,'一层东侧是挂着彩色招牌的售卖窗口，银灰长桌旁连着蓝色圆凳。南窗外是车棚。',4),
   p('study','萤竹楼阅览室',36,-16,4,38.107,-16.335,29.108,-16.335,-4,'沿主路进萤竹楼，首层是一整片阅览区。走过相连的长桌，东边的楼梯可以上到六层。',4),
   p('dorm','学生宿舍',-50,-78,14,-16.64,-55.48,-17.4,-81,5.4,'从教学楼走到河岸，一排排宿舍的红色檐边和浅色遮阳板很醒目。沿河一排按卫星轮廓推定，楼高待核实。',3)
  ],
  tour:['east','sculpt','mei','ying','library','south','li','tree','dining','court','track','fort']
 },
 new:{
  id:'new',name:'新校区',short:'庾岭大道',loc:'庾岭大道中段',stamp:'2024 年启用',angle:31*D,bounds:[-284,-580,182,67],edge:newEdge,
  home:[-35,-95,.26,.672,402],start:[0,45,0,-20,11],
  points:[
   p('main','正大门',0,0,15,0,45,0,0,13,'沿庾岭大道一侧的宽台阶上行，从两座门塔之间穿过，正前方就是校训石和办公楼。',0),
   p('rock','校训石',0,-26,3,0,-12.7,0,-26,4,'“怀朴寻道，守正出新”。站在校训石前，左右两侧的连廊把前广场围合起来。',1),
   p('clock','钟楼',courtFront.east.x,courtFront.towerZ,28,27,-16,courtFront.east.x,courtFront.towerZ,20,'钟楼竖在东侧楼群的转角。红砖墙面上嵌着竖向长窗，白色钟室上覆灰色坡屋顶。',0),
   p('office','办公楼',0,-118,24,0,-74,0,-118,13,'芷宾楼一层东西侧门分别正对丽泽楼北楼和萤竹楼北楼的走廊。三层内廊连通两栋北楼。',0),
   p('west','光华楼',-94,-34,17,-66,-15,-94,-33,14,'从正门向左望，光华楼在广场西南侧，再往西就是田径场。',1),
   p('westclass','萤竹楼',-96,-94,21,-65,-62,-96,-82,12,'沿三层环廊走进北楼楼厅，北侧是办公室，向东通芷宾楼。',2),
   p('room','萤竹楼教室',-91,-79,4,-87.157,-79.505,-96,-79.505,-3,'按新校区建筑尺度布置的示意教室，可从南侧外廊进出。课桌和室内细节为推演。',4),
   p('eastwing','东风楼',95,-34,18,73,-13,95,-34,14,'东风楼与光华楼分列在入口广场两侧，靠广场的一端与钟楼相邻。',2),
   p('eclass','丽泽楼',94,-92,20,66,-61,91,-79,13,'三层环廊经过北楼办公室，向西通芷宾楼。去梅国楼要先下到地面。',1),
   p('emei','梅国楼',91,-189,20,63,-149,94,-172,13,'南北两栋梅国楼之间有独立的三层环廊。从这里往西看，可以望见坡上的道源书院。',2),
   p('academy','道源书院',-53,-222,13,-53,-193.6,-53,-220,11,'沿台阶走到白色斜墙前，从左、右任一侧上行。回到中间再上最后一段石阶，门廊后就是内庭。',0),
   p('sports','田径场',-199,-62,3,-194,-60,-252,-62,5,'田径场位于校区西侧，跑道内是条纹草坪。西侧看台中部有四个白色膜顶，两侧台阶可以走上去。',0),
   p('stand','西看台',-253,-62,9,-237,-31,-252,-59,10,'从砖红色主席台两侧的台阶登上平台，头顶是白色桁架和四个膜顶。',3),
   p('court','篮球场',-187,-207,3,-142,-181,-192,-215,0,'在田径场后方，红绿相间的球场沿山脚并排展开。',2),
   p('food','食堂',-116,-319,13,-82,-264,-101,-301,8,'食堂在书院后方偏西，沿弯道靠近就能看见圆弧形的外墙和连续的窗带。',2),
   p('res','生活区',-40,-398,23,54,-309,-28,-374,10,'宿舍沿山谷向北依次错开。沿东侧道路往南是健身操场，银色护栏外的坡下是停车场。',1),
   p('courtHall','书院内庭',-53,-231,5,-53,-213,-53,-233,13,'从道源书院门廊向内走，正厅的重檐在前方，两侧是木色立柱和白墙灰瓦的厢房。内庭陈设与绿化参考传统院落推演。',3)
  ],
  tour:['main','rock','clock','office','westclass','sports','court','academy','courtHall','food','res']
 }
}

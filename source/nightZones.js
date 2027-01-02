// 漫游观星用的相对灯光分区。按校门、建筑带、操场等场景手工设定，并非照度实测。
// 格式为区域名、东西和南北坐标、两向半径、亮度（0 最暗，1 最亮）。相邻区用柔边过渡。
export const lightZones={
 old:[
  ['教学楼与主干道',-8,-8,198,59,.91],['实验楼与图书馆',-16,33,165,45,.76],
  ['东大门',182,-9,62,51,1],['南大门',-44,87,64,36,.93],
  ['食堂',24,-78,74,54,.89],['宿舍',-50,-80,58,49,.62],['篮球场',-119,-85,57,60,.42],
  ['古城墙',-84,-142,80,36,.24],['车棚',-116,69,55,34,.32],
  ['田径场',-78,-217,55,75,.02],['章水河畔',0,-182,53,48,.06]
 ],
 new:[
  ['校门广场',0,-22,96,91,1],['办公楼',0,-117,75,101,.88],
  ['西侧教学楼',-97,-65,73,125,.9],['东侧教学楼',94,-85,73,136,.91],
  ['梅国楼',91,-189,68,64,.8],['道源书院',-53,-226,76,70,.72],
  ['篮球场',-190,-209,69,73,.48],['食堂',-132,-313,69,54,.9],
  ['宿舍',-8,-321,114,68,.6],['看台',-242.2,-62,33,95,.24],
  ['田径场',-191.2,-62,57,97,.01],['山坡',-38,-419,137,72,.04]
 ]
}
// 8 米一格，每个校区只算一次。移动时只读脚下的四个相邻值，不扫描楼、路灯或阴影。
const maps=new Map(),stride=97,cell=8,left=-384,north=-560
function raster(site){
 const map=new Uint8Array(stride*stride)
 for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
  let level=.05
  for(const [,x,z,w,h,k] of lightZones[site]){
   const r=((i*cell+left-x)/w)**2+((j*cell+north-z)/h)**2
   if(r>=1.44)continue
   const a=Math.min(1,(1.44-r)/1.15)
   const fade=a*a*(3-2*a)
   level=k<.1?level+(k-level)*fade:Math.max(level,k*fade)
  }
  map[j*stride+i]=Math.round(level*255)
 }
 maps.set(site,map)
 return map
}
export function skyGlow(site,x,z){
 const map=maps.get(site)||raster(site)
 const u=(x-left)/cell,v=(z-north)/cell
 if(u<0||u>=stride-1||v<0||v>=stride-1)return .05
 const i=Math.floor(u),j=Math.floor(v),k=j*stride+i,a=u-i,b=v-j
 return ((map[k]*(1-a)+map[k+1]*a)*(1-b)+(map[k+stride]*(1-a)+map[k+stride+1]*a)*b)/255
}
export function observingLevel(level){
 return level>.74?'灯火明亮 · 亮星为主':level>.35?'灯光适中 · 可辨星座':level>.14?'光线较暗 · 群星可见':'暗夜区 · 适合观星'
}

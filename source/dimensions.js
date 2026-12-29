// 老校区局部坐标，单位 m。数字是还原模型的取值，并非竣工测量。
// x 从光华楼指向东门，z 向实验楼。地面金球中心 (140, -10)。
// 光华楼楼长来自 18 级卫星影像，侧跨与梯间来自航拍和篮球场镜头的窗列透视拟合。
// 萤竹楼和梅国楼走廊口标高一致。机房、退台和顶层分间不能由工程总面积唯一确定。
// 建桂街校区纵轴以南门中线为准，依次穿过图书馆、丽泽楼、宿舍院门及各排穿堂。
export const schoolAxis=-42
// 书院东厢房南端，木柱与长椅之间。以地砖表面为脚底。
export const orangeSpot={x:-42.94,z:-211.56,y:9.662,dir:-2.107}
// 两个街角都能看到穿堂的侧窗。南墙伸出量按窗宽和一层层高估计，教学楼主体尺寸不变。
export const liPorch={depth:3.94,half:11.64,shoulder:7.72,opening:5.16,wall:.34,recess:1.86}
export const dimensions={
 guang:{x:-116.8,z:-15.5,width:61.2,depth:10.38,H:3.9,corridor:2.38,stair:3.9,outer:12.9,run:3.64,steps:13},
 li:{x:schoolAxis,z:-15.15,width:54,depth:10.05,H:3.62,corridor:2.39,stair:3.94,outer:9.72,centre:7.46,run:3.6,steps:12},
 ying:{x:40.09,z:-14.68,width:77,depth:11.48,H:3.78,corridor:2.48,stair:4.38,run:3.6,steps:12},
 mei:{x:103.46,z:-14.01,width:47.88,depth:10.14,H:3.78,corridor:2.48,stair:4.08,run:3.6,steps:12}
}
export const southBlock={depth:14.13,H:4.02,corridor:3.01,stair:4.38,run:3.86,steps:13}
// 新校区前排和两座转角塔楼，环廊在各自的北墙收口。
export const courtFront={
 z:-33.9,depth:19.75,towerZ:-34,officeWidth:74,
 east:{x:56.95,w:10.1,d:10.1,h:26.47},west:{x:-58.16,w:7.68,d:7.94,h:12.28}
}
// 从萤竹楼西端向西能同时看到丽泽楼东侧窗和图书馆。按遮挡关系推算三层取景位置。
const west=dimensions.ying.x-dimensions.ying.width/2
const street=dimensions.ying.z+dimensions.ying.depth/2
export const terrace={
 left:west,right:west+6.11,back:street,front:street+3.09,
 first:1,last:3,viewFloor:2,
 camera:[west+4.19,street+.92,1.96,-.067,49],
 portrait:[west+4.58,street+.724,1.96,-.132,61]
}

export const scienceII={x:-111.6,z:30.8,width:51,depth:14,H:4.025,floors:4}
export const southCourt={x:schoolAxis,z:31.05,width:47,depth:15.4,H:3.83,floors:4}
export const pavilion={x:-24.15,z:49.6,width:6.36,depth:6.36,height:5.31}
// 校友在卫星图上圈出的体育场南侧屋顶，长宽和角度为估算值。
export const brickHouse={x:-82.85,z:-142.55,width:10.4,depth:17.42,angle:-.115}
export const oldHalls={
 lab2:scienceII,library:southCourt,
 general:{x:26.48,z:30.1,width:50.4,depth:18.55,H:3.91,floors:5},
 lab1w:{x:69.45,z:20.8,width:30.8,depth:10.14,H:3.84,floors:3},
 lab1e:{x:94.25,z:20.8,width:18.8,depth:10.14,H:3.84,floors:4},
 dining:{x:24.5,z:-79.1,width:45,depth:34,H:4.08,floors:5},
 // 同一张卫星影像上的屋顶边线，南排至中排、中排至河侧排中心距约 21.3、15.7 米。
 dormK:{x:-51.75,z:-91.95,width:46,depth:10.55,H:3.25,floors:4},
 dormL:{x:-50.7,z:-70.65,width:43.7,depth:10.54,H:3.25,floors:4},
 dormN:{x:-13.7,z:-91.95,width:27.4,depth:10.48,H:3.25,floors:4},
 // 高德、Google 卫星图和考点图均见沿河第三座长楼，东段与 K 平齐。
 // 按 K、L、N 的屋面与地面偏移估计位置。M 的楼高和年代仍待确认。
 dormM:{x:-49.5,z:-107.65,width:45,depth:10.5,H:3.25,floors:4,uncertain:true}
}
// 食堂西门向南移一跨，门北一扇格窗、南侧四扇。门心和宿舍院铺装共用同一南北坐标。
export const diningWestBay=4.407
export const diningWestZ=oldHalls.dining.z-7.85+diningWestBay

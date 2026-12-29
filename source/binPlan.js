import {oldWalls} from './data.js'

// 场景、开盖转轴和纸团碰撞共用一个坐标系。小桶底心为原点，+x 沿河墙，+z 朝校园。
const [a,b]=oldWalls.bank.slice(5,7)
export const binYaw=-Math.atan2(b[1]-a[1],b[0]-a[0])
const c=Math.cos(binYaw),s=Math.sin(binYaw)
const x0=a[0]+5.13*c+1.02*s,z0=a[1]-5.13*s+1.02*c
export const binWorld=(x,z)=>({x:x0+x*c+z*s,z:z0-x*s+z*c})
export const binLocal=(x,z)=>({x:(x-x0)*c-(z-z0)*s,z:(x-x0)*s+(z-z0)*c})
export const throwDistance=4.1
export const mouth={y:.966,w:.257,d:.294,r:.046,outerW:.308,outerD:.348}
const skipAngle=Math.atan2(.44,.48)
const skip={x:0,z:.27,w:1.04,d:.64,hingeY:1.368,hingeZ:.178,
 width:1.244,length:.573,closed:skipAngle,open:-1.36}
export const bins=[{...skip,x:-3.65},{...skip,x:-1.46},
 {x:0,z:0,w:.305,d:.37,small:true,hingeY:.998,hingeZ:-.345,
 width:.613,length:.695,closed:0,open:-1.59}]

// 各部件坐标相对铰链，盖子向局部 +z 伸展。漫游和静态模型使用同样的盖板。
export function lidParts(bin){
 const {length:l,width:w}=bin
 if(bin.small)return [
  [0,0,l/2,w,.043,l,'#397f2e'],
  [0,.021,l/2,.591,.016,.67,'#489937'],
  [0,.032,l/2,.535,.02,.584,'#5caa40'],
  [0,-.014,l,.24,.034,.038,'#5caa40'],
  ...[-1,1].flatMap(s=>[
   [s*.218,-.029,l/2,.016,.017,.516,'#488f34'],
   [0,-.029,l/2+s*.252,.441,.017,.016,'#488f34']
  ]),
  ...[-1,1].map(s=>[s*.199,.01,.053,.069,.056,.137,'#316f2b'])
 ]
 return [
  [0,0,l/2,w,.031,l,'#075840'],
  [0,.016,l/2,1.2,.016,l-.033,'#21aa7e'],
  [0,.023,l/2,1.16,.014,l-.076,'#0b986e'],
  [0,.037,l-.058,1.061,.016,.019,'#087350'],
  ...[-1,1].flatMap(s=>[
   [s*.525,.037,.289,.018,.016,.458,'#21aa7e'],
   [s*.446,-.026,l/2,.021,.025,.368,'#087458'],
   [0,-.026,l/2+s*.178,.905,.025,.018,'#087458'],
   [s*.083,.062,l-.106,.02,.062,.022,'#064936']
  ]),
  [0,.092,l-.106,.185,.023,.024,'#064936']
 ]
}

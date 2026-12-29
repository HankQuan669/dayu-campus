import {schoolAxis} from '../dimensions.js'

// 校友寄语信箱是新增互动设施。位置在通道外侧，朝向来校的人。
export const mailboxes=[
 {site:'old',gate:'east',name:'东大门',x:187.77,z:-13.52,a:-.49,y:.126},
 {site:'old',gate:'south',name:'南大门',x:schoolAxis+5.86,z:87.55,a:-.43,y:.14},
 {site:'new',gate:'main',name:'正大门',x:9.21,z:4.73,a:-.39,y:.105}
]
export function approach(site,gate){
 const b=mailboxes.find(o=>o.site===site&&o.gate===gate)||mailboxes.find(o=>o.site===site)
 return {id:b.gate,name:b.name+' · 校友信箱',vx:b.x+Math.sin(b.a)*3.42,vz:b.z+Math.cos(b.a)*3.42,
         tx:b.x,tz:b.z,pitch:-.153,x:b.x,z:b.z,rank:3}
}

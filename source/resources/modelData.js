import {stations} from '../stationSites.js'
import {coats} from '../art/catCoat.js'
import {choices,sliders,colors} from '../people/profile.js'

// 只包含通用模特。位置是素材文件里的排布，人物未绑定任何校友、姓名或校牌。
export const examples=[
 {id:'polo-mint',x:-.94,kit:0,style:0,hair:9,skin:1,eyes:2,glasses:1},
 {id:'polo-collar',x:0,kit:1,style:1,hair:6,skin:0,eyes:0,glasses:0},
 {id:'polo-sleeves',x:.94,kit:2,style:0,hair:2,skin:2,eyes:1,glasses:0}
]
export const specimens=Object.keys(coats).map((id,i)=>({
 id,x:i%4*.79-1.185,z:i<4?.485:-.485,pose:['walk','curl','walk','loaf','walk','walk','crouch','arch'][i],
 colors:coats[id]
}))
export function modelData(){
 return {version:1,units:'m',up:'+Y',front:'+Z',
  stations:{note:'位置与尺寸据影像估算。yaw 以弧度计，span 为百叶箱与主杆中心距。表盘为虚拟天气示例。',...stations},
  people:{file:'students.glb',examples,choices,sliders,colors},
  cats:{file:'cats.glb',palette:['背毛','暗纹','下颌','足尖','虹膜'],examples:specimens},
  containers:{file:'class-bin.glb',height:.85,pivot:'bottom center',handles:['左提环','右提环']}}
}

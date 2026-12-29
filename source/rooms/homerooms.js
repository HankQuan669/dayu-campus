// 老校区的分班回忆和考场图各自按年份保存。这里只给新校区的三对楼排一套可改的班牌。
// 2024 年秋招生计划 1600，扩招 400 人增 8 班，因此以每级 32 班示意。不要写入校友的真实回忆表。
// 有定位依据后在此按房号覆盖（空串表示撤牌），再排其余班级，同一个班号只出现一次。
const confirmed=new Map()
const groups=[['eclass','XC','XD','一'],['westclass','XA','XB','二'],['emei','XE','XF','三']]
const proposed=new Map()
for(const [block,south,north,grade] of groups){
 let seq=1
 for(const [k,code] of [[block,south],[block+'N',north]]){
  for(let floor=1;floor<=5;floor++)for(let n=1;n<=6;n++){
   const room=code+floor+'0'+n
   let label=confirmed.get(room)
   if(label===undefined&&floor>1&&n>=2&&n<=5){
    while([...confirmed.values()].includes('高'+grade+'（'+seq+'）班'))seq++
    if(seq<=32)label='高'+grade+'（'+seq+++'）班'
   }
   if(label)proposed.set(k+'-'+floor+'0'+n,{room,label,inferred:!confirmed.has(room)})
  }
 }
}
export function homeroom(wing,unit){return proposed.get(wing+'-'+unit)}
export const homeRooms=Array.from(proposed.values())
export const placementNote='班牌按每级 32 班推排，楼栋和教室位置可在「补充地点」里纠正。房号用来定位，三楼有环廊。'

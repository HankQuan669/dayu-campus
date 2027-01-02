import {atmosphere,civilDay} from '../atmosphere.js'
import {dayIndex} from '../sunlight.js'

// 取景器和公开相纸用同一个日期、太阳方位和季节。
export function cameraLight({date,minute,weather,palette,stars,chart=false},angle){
 const when=new Date(date+'T12:00:00')
 return {...atmosphere(minute,dayIndex(when),angle,civilDay(when),weather,palette),
  year:when.getFullYear(),season:Math.floor(((when.getMonth()+10)%12)/3),chart,showStars:stars}
}

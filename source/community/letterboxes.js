import {at,box,beam,cyl,mark,sign,block,shadow,W} from '../world.js'
import {mailboxes} from './mailLocations.js'
export {approach,mailboxes} from './mailLocations.js'

export function letterboxes(site){
 for(const {x,z,a,y,name,site:s} of mailboxes)if(s===site)at(x,z,a,()=>{
  W.part=name+' · 校友信箱'
  const dark='#0b413c',jade='#06736c',green='#098780',gold='#edc885',brass='#b99652',ink='#fff5d2'
  block(0,0,.78,.55,1.6)
  mark(0,0,.9,.67,'#08766b',5,.06)
  shadow(.018,.026,1.45,1.09,.81,.018)
  box(0,.053,0,.79,.106,.556,'#827861','stone')
  box(0,.132,0,.698,.061,.48,dark,'metal')
  box(0,.406,0,.434,.497,.325,jade,'metal')
  for(const h of [.182,.603]){
   box(0,h,0,.468,.049,.367,dark,'metal')
   box(0,h+.021,0,.471,.011,.371,gold,'metal')
  }
  // 箱身、圆拱顶和翻边。
  box(0,.661,0,.782,.074,.528,dark,'metal')
  box(0,1.067,0,.75,.78,.493,jade,'metal')
  box(0,.701,0,.752,.013,.499,gold,'metal')
  box(0,1.423,0,.78,.067,.534,dark,'metal')
  box(0,1.461,0,.792,.015,.54,brass,'metal')
  for(let j=0;j<=11;j++){
   const t=j/11
   box(0,1.472+t*.132,0,.781*Math.sqrt(1-t*t*.995),.017,.522,green,'metal')
  }
  sign('江西省大余中学',0,1.523,.267,.465,.065,ink,'',0,'song')
  for(const r of [-1,1]){
   box(r*.359,1.053,.251,.027,.68,.014,green,'metal')
   for(const h of [.833,1.111])cyl(.318,h,.27,.016,.052,brass,'metal',.016,8)
   at(0,0,r*Math.PI/2,()=>{
    box(0,1.059,.377,.32,.527,.007,green,'metal')
    sign('信',0,1.075,.387,.157,.165,ink,'',0,'kai')
   })
  }
  box(0,1.312,.254,.607,.136,.022,brass,'metal')
  box(0,1.311,.268,.538,.078,.016,'#142721')
  box(0,1.382,.306,.659,.027,.112,dark,'metal')
  box(0,1.378,.365,.661,.016,.011,gold,'metal')
  box(0,.964,.252,.644,.495,.019,dark,'metal')
  box(0,.965,.266,.622,.47,.017,green,'metal')
  for(const h of [.762,1.165])box(0,h,.278,.562,.009,.008,gold,'metal')
  // 信封浮雕。
  box(0,1.087,.282,.16,.098,.013,ink,'metal')
  for(const s of [-1,1]){
   beam([s*.079,1.132,.293],[0,1.066,.293],.006,dark,'metal')
   beam([s*.079,1.04,.293],[s*.024,1.086,.293],.004,dark,'metal')
  }
  sign('校友寄语',0,.954,.283,.509,.118,ink,'',0,'song')
  sign('寄一封信给余中',0,.84,.284,.381,.047,'#eaf5de','',0,'sans')
  beam([-.29,.944,.268],[-.29,.944,.294],.019,brass,'metal',12)
  box(-.29,.938,.298,.006,.019,.008,dark)
  // 背面也标注功能，从校内走出时可辨认。
  sign('校友寄语',0,1.116,-.253,.536,.123,ink,'',Math.PI,'song')
  sign('江西省大余中学',0,.958,-.253,.463,.06,gold,'',Math.PI,'kai')
 },y)
}

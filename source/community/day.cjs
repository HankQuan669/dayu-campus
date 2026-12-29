'use strict'
// 落款用落笔当天的本地日期，保存后不随阅读者的时区改变。
function localDay(stamp=Date.now()){
 const d=new Date(stamp)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function validDay(value){
 if(typeof value!=='string'||!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value))return false
 const d=new Date(value+'T00:00:00Z')
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value
}
function chineseDay(value){
 const [year,month,day]=value.split('-')
 return year+'年'+Number(month)+'月'+Number(day)+'日'
}
module.exports={localDay,validDay,chineseDay}

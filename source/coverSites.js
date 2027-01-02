// 井盖中心和铺装的顶标高，单位为米。编号独立于本次漫游抽到的物品。
export const covers={
 old:[
  ['梅国楼前',83,-2.956,.095],['萤竹楼前',29,-2.956,.095],
  ['丽泽楼正门',-40,-2.956,.119],['丽泽楼西侧',-67,-2.956,.095],
  ['光华楼前',-117,-2.956,.095]
 ],
 new:[
  ['正大门内',18,-6.5,.094],['丽泽楼西侧',45.5,-85,.086],
  ['梅国楼南侧路口',66,-130.5,.087],['田径场东侧',-137.5,-55,.092],
  ['食堂东侧路口',-51,-325,.084]
 ]
}
export function distribute(random=Math.random){
 const items=['roe','heart','tear',null,null]
 for(let i=items.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}

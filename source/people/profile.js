export const choices={
 style:['男生','女生'],hair:['短碎发','偏分短发','寸头','齐耳短发','高马尾','丸子头','披肩发'],
 glasses:['不戴','黑色方框','细圆框','半框','浅色椭圆框'],
 kit:['新校服 · 薄荷青','老校服 · 白衣藏青领'],bag:['不背包','双肩包','斜挎包'],
 skin:['浅肤色','自然肤色','小麦色','深肤色'],action:['站立','看书','拍球','挥手','点头','招手']
}
const max=(n,d,m)=>Number.isFinite(+n)?Math.max(0,Math.min(m,Math.round(+n))):d
export function appearance(q={}){
 const o={}
 for(let k of ['style','hair','glasses','kit','bag','skin'])o[k]=max(q[k],k==='skin'?1:0,choices[k].length-1)
 o.build=max(q.build,50,100)
 return o
}

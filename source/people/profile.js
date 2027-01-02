// 数字写入过往校牌和角色包。新增款式往后排，旧款永远保留原编号。
export const choices={
 style:['男生','女生'],hair:['短碎发','偏分短发','寸头','齐耳短发','高马尾','丸子头','齐肩发','中分长发','低马尾','平头短发'],
 glasses:['不戴','黑色方框','细圆框','半框','浅色椭圆框','玫瑰金圆框'],
 kit:['最新款 · 薄荷青','老款 · 藏青领','中间款 · 藏青袖'],bag:['不背包','双肩包','斜挎包'],
 skin:['白皙','自然','日晒','小麦色'],action:['站立','看书','拍球','挥手','点头','招手','眺望','伸懒腰'],
 shape:['鹅蛋脸','圆脸','方脸','瓜子脸','长脸'],brow:['自然眉','平眉','弯眉','剑眉'],
 eyes:['杏眼','圆眼','细长眼','上挑眼','下垂眼'],nose:['小巧','挺直','圆润'],
 mouth:['浅笑','平静','微扬','露齿笑','抿嘴']
}
export const kitOrder=[1,2,0]
export const colors={skin:['#ffdcc6','#f5c9ac','#e9b696','#cf9875'],hair:'#201f23',iris:'#49332a'}
export const sliders={build:['体型','纤细','结实'],width:['脸宽','窄','宽'],spacing:['眼距','近','远'],eyeSize:['眼睛大小','小','大'],chin:['下巴','短','长']}
export const lookKeys=['style','hair','glasses','kit','bag','skin','shape','brow','eyes','nose','mouth',...Object.keys(sliders)]
const max=(n,d,m)=>Number.isFinite(+n)?Math.max(0,Math.min(m,Math.round(+n))):d
export function appearance(q={}){
 const o={}
 for(const k of lookKeys)o[k]=sliders[k]?max(q[k],50,100):max(q[k],k==='skin'?1:0,choices[k].length-1)
 return o
}

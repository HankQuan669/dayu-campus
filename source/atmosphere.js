import {campusLight} from './sunlight.js'

// 颜色分别对应高空、地平线、受光云边和楼面。最后两列控制层云伸展与云量。
// 图集只保留画面参数，可单独用于地图和离线渲染。
export const skies=[
 {id:'amber',name:'桂花金',top:0x4c86ba,rim:0xffca7a,lit:0xffda85,beam:0xffb55a,stretch:1.45,cover:.36},
 {id:'persimmon',name:'橘子汽水',top:0x465990,rim:0xff8647,lit:0xffab59,beam:0xff9140,stretch:2.52,cover:.48},
 {id:'peach',name:'水蜜桃',top:0x82a4d5,rim:0xffbeab,lit:0xffb6be,beam:0xffad87,stretch:1.18,cover:.44},
 {id:'fire',name:'火烧云',top:0x423862,rim:0xff6132,lit:0xff4820,beam:0xff7136,stretch:1.88,cover:.66},
 {id:'rose',name:'蔷薇红',top:0x524887,rim:0xff8892,lit:0xff6087,beam:0xff8880,stretch:3.05,cover:.55},
 {id:'wisteria',name:'紫藤花',top:0x534388,rim:0xe7a0c8,lit:0xf98fde,beam:0xf796ae,stretch:1.32,cover:.53},
 {id:'jade',name:'青橙',top:0x236a83,rim:0xffb986,lit:0xffb072,beam:0xffb774,stretch:2.12,cover:.29},
 {id:'blue',name:'蓝调时刻',top:0x243e83,rim:0x8cabef,lit:0xe4a1c8,beam:0xffb7a9,stretch:3.78,cover:.4}
]
export const weathers={auto:'自动',sunny:'晴天',overcast:'阴天',rain:'雨天',snow:'下雪'}
export const civilDay=date=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
export const cssColor=n=>'#'+n.toString(16).padStart(6,'0')
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
function tint(a,b,f){
 const c=s=>Math.round(mix((a>>s)&255,(b>>s)&255,f))
 return c(16)*65536+c(8)*256+c(0)
}
// 按本地日历分段生成天气，不用定位或外部天气服务。跨校区和刷新网页时保留同一片天空。
function noise(n){
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
// 校园里常绿树较多，保留绿色树冠。基础色随月份渐变，秋冬的黄叶另按叶簇分组。
export function seasonTint(day){
 const stops=[[15,.88,.92,1.1],[105,1.44,1.24,.8],[196,.87,1.02,.88],[298,1.78,.93,.57],[380,.88,.92,1.1]]
 if(day<15)day+=365
 const i=stops.findIndex(k=>k[0]>day),a=stops[i-1],b=stops[i]
 const t=smooth((day-a[0])/(b[0]-a[0]))
 return a.slice(1).map((v,j)=>mix(v,b[j+1],t))
}
const forecast=block=>{
 const v=noise(block+8102)
 const month=new Date(Math.floor(block/6)*86400000).getUTCMonth()
 const winter=month===11||month<=1
 const wet=month>=2&&month<=5
 return v<(wet?.47:.64)?'sunny':v<(wet?.73:.87)?'overcast':winter&&v>.995?'snow':'rain'
}
export function weatherAt(day,minute,mode='auto'){
 const n=day*6+Math.floor(minute/240)
 const blend=smooth((minute%240)/38)
 const a=mode==='auto'?forecast(n-1):mode,b=mode==='auto'?forecast(n):mode
 const amount=m=>mix(+(a===m),+(b===m),blend)
 const rain=amount('rain'),snowDepth=amount('snow')
 return {weather:blend>=.5?b:a,rain,snow:snowDepth>.001,snowDepth,overcast:rain+.84*amount('overcast')+.64*snowDepth}
}
export function atmosphere(minute,day,angle,serial,mode='auto',color='auto'){
 const a=campusLight(minute,day,angle)
 const state=weatherAt(serial,a.minute,mode),{rain,overcast:o,snowDepth}=state
 const morning=a.minute<744,offset=morning?a.minute-a.rise:a.set-a.minute
 // 太阳落下后，云底先亮一阵，再由天空上缘逐渐暗下去。
 const tintWeight=smooth((offset+53)/43)*smooth((96-offset)/88)
 const seed=serial*2+(morning?0:1)
 const i=Math.floor(noise(seed+111)*skies.length)
 const choice=skies.find(p=>p.id===color)??skies[i]
 const glow=tintWeight*(1-.8*o)
 const e=clamp(a.day*.85+glow*.33)
 const band=(dayColor,nightColor)=>tint(nightColor,dayColor,e)
 const upper=tint(a.sky,choice.top,glow*.88)
 const rim=tint(a.fog,choice.rim,glow*.95)
 const dim=tint(0x768ca0,0x465c70,rain),pale=tint(0xe3e6e5,0xafc1c9,rain)
 a.sky=tint(upper,band(dim,0x101e37),o*.96)
 a.fog=tint(rim,band(pale,0x384863),o*.98)
 a.hemi=tint(tint(a.hemi,tint(choice.top,choice.lit,.58),glow*.36),band(0xd5e3ef,0x8fadd8),o*.8)
 a.base=tint(tint(a.base,choice.beam,glow*.29),band(0xa9b6c3,0x626d82),o*.74)
 a.halo=tint(a.halo,choice.lit,glow)
 a.light=tint(tint(a.light,choice.beam,glow),0xe9f2fd,o*.85)
 a.amb*=1+.135*o-.091*rain
 a.key*=1-.92*o
 a.stars*=1-o
 a.far*=1-.26*o-.29*rain
 a.day*=1-.13*o-.15*rain
 a.amb+=.11*snowDepth
 if(a.name==='晴日'&&o>.4)a.name='正午'
 return {...a,...state,leafTint:seasonTint(day),glow,palette:choice.id,paletteName:choice.name,
  cloudTint:tint(a.halo,choice.lit,glow),cloudStretch:mix(1.3,choice.stretch,tintWeight),
  cloudDensity:mix(.31,choice.cover,tintWeight),cloudSeed:((serial+a.minute/1440)/48)%1,
  morning,offset}
}

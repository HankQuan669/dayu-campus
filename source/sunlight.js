// 统一用设备当地的分时。校园保持自己的纬度与朝向，不读取访客的位置。
// 色彩按校园印象调制，使用近似季节曲线，供漫游、离线渲染和素材导出共用。
const rad=Math.PI/180,latitude=25.4*rad,noon=744
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const channel=(a,b,t)=>Math.round(mix(a&255,b&255,t))
function tint(a,b,t){
 return (channel(a>>16,b>>16,t)<<16)|(channel(a>>8,b>>8,t)<<8)|channel(a,b,t)
}
export const timeText=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export const localMinute=date=>date.getHours()*60+date.getMinutes()
export const dayIndex=date=>(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(date.getFullYear(),0,0))/86400000
export function sunlightHours(day){
 const tilt=23.44*rad*Math.sin(2*Math.PI*(day-80)/365.242)
 const half=4*Math.acos(-Math.tan(latitude)*Math.tan(tilt))/rad
 return {tilt,rise:noon-half,set:noon+half}
}
export const presetMinute=(i,day)=>[noon,Math.round(sunlightHours(day).set-39),21*60][i]
// 第一列是等分昼夜后的小时，6 与 18 对应当天日出、日落。最后一行与次日首行相接。
// 顶空、地平线、天光、地面反射、主光、辉光、环境强度、主光强度、云亮度、白昼比例、雾远界。
export const lightKeys=[
 [0,    0x080f2b,0x344265,0x8ca8e4,0x6d7492,0xb7ccff,0x253763,.58,.37,.041,0,940],
 [4.6,  0x111c42,0x4d6288,0x91afe7,0x757c9c,0xc1d5ff,0x354466,.72,.34,.067,.05,930],
 [5.35, 0x293d71,0xbc91a1,0xb1b5df,0x9888a3,0xffb791,0xff9c7e,.99,.19,.34,.22,860],
 [6,    0x657fba,0xffbb91,0xcfcef1,0xf0ab89,0xffa05a,0xff9852,1.34,1.58,.66,.54,825],
 [6.85, 0x749dd4,0xffdfbd,0xffe5ce,0xf2d2b1,0xffcb87,0xffc685,1.58,2.56,.96,.92,955],
 [8.8,  0x599dda,0xe0edf2,0xe2eeff,0xf3e5cd,0xffebc4,0xffdfaa,1.72,2.4,1,1,1150],
 [12,   0x519ace,0xd5e6ed,0xe1edfc,0xf1e9dc,0xfff5e1,0xffe2ac,1.795,2.27,1,1,1250],
 [15.5, 0x5597cf,0xf4e6d0,0xe2eaff,0xffe0c4,0xffdfaa,0xffdc93,1.72,2.48,1,1,1200],
 [17.3, 0x587fb6,0xffca92,0xb9c8ed,0xefbb99,0xffb765,0xffbd75,1.67,2.78,.88,.67,1020],
 [18,   0x475a94,0xff9982,0xc5b1da,0xee9f85,0xff8348,0xff794b,1.32,1.63,.62,.4,910],
 [18.6, 0x293869,0xbc7793,0xb4ace2,0x987893,0xff986d,0xfe8070,.99,.17,.29,.16,905],
 [19.4, 0x132659,0x556894,0x9ab7f0,0x727da1,0xc4ddff,0x6c79b1,.8,.36,.112,.08,965],
 [21,   0x0b1c43,0x425477,0x8ab4f1,0x727b94,0xc2d7ff,0x455784,.69,.41,.057,.035,1030],
 [24,   0x080f2b,0x344265,0x8ca8e4,0x6d7492,0xb7ccff,0x253763,.58,.37,.041,0,940]
]
export function campusLight(minute,day,angle=0){
 minute=((Math.floor(minute)%1440)+1440)%1440
 const {tilt,rise,set}=sunlightHours(day)
 const h=minute<rise?6*minute/rise:minute<set?6+12*(minute-rise)/(set-rise):18+6*(minute-set)/(1440-set)
 const i=lightKeys.findIndex(k=>k[0]>h)
 const a=lightKeys[i-1],b=lightKeys[i],f=clamp((h-a[0])/(b[0]-a[0])),t=f*f*(3-2*f)
 const rgb=j=>tint(a[j],b[j],t),value=j=>mix(a[j],b[j],t)
 const hour=(minute-noon)*rad/4,meridian=Math.cos(tilt)*Math.cos(hour)
 const east=-Math.cos(tilt)*Math.sin(hour)
 const south=Math.sin(latitude)*meridian-Math.cos(latitude)*Math.sin(tilt)
 const up=Math.cos(latitude)*meridian+Math.sin(latitude)*Math.sin(tilt)
 // 世界 +X 向右、+Z 向南。各校区各自旋转到指南针的北向。
 const x=east*Math.cos(angle)-south*Math.sin(angle)
 const z=east*Math.sin(angle)+south*Math.cos(angle)
 const sign=up<-.09?-1:1
 const phase=h<5.1||h>=19?2:h<7.25||h>=16.75?1:0
 const name=h<4.75?'深夜':h<5.9?'破晓':h<7.25?'清晨':h<10?'上午':h<14?'晴日':h<16.75?'午后':h<17.95?'黄昏':h<19?'晚霞':h<22.5?'入夜':'深夜'
 return {minute,dayOfYear:day,name,phase,rise:Math.round(rise),set:Math.round(set),
  sky:rgb(1),fog:rgb(2),hemi:rgb(3),base:rgb(4),light:rgb(5),halo:rgb(6),
  amb:value(7),key:value(8)*clamp(Math.abs(up+.09)/.14),cloud:value(9),day:value(10),far:value(11),
  sun:[x,up,z],direction:[sign*x,Math.max(.145,sign*up),sign*z],stars:clamp((-up-.06)*4.6)}
}

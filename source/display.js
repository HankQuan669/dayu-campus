// 只在本机估算，初档根据可用资源选定，随后按连续漫游的帧间隔逐级调整。
export const profiles=[
 {key:'low',name:'流畅',density:1.12,pixels:1450000,shadow:1024},
 {key:'medium',name:'均衡',density:1.5,pixels:2650000,shadow:2048},
 {key:'high',name:'高清',density:2,pixels:4620000,shadow:4096}
]
export function defaultTier({software,cores,memory,touch}){
 if(software||cores>0&&cores<=3||memory>0&&memory<=2)return 0
 // 手机的八核未必能持续带动高分辨率。先从均衡起步，流畅时再上调。
 if(!touch&&cores>=8&&(!memory||memory>=8))return 2
 return 1
}
export function resolution(level,dpr,width,height){
 const plan=profiles[level]
 const native=level===0?dpr*.86:level===2?Math.max(1.25,dpr):dpr
 return Math.min(native,plan.density,Math.sqrt(plan.pixels/Math.max(1,width*height)))
}
export class Quality{
 constructor(device,preference='auto'){
  this.initial=defaultTier(device)
  this.ceiling=device.software?0:device.memory>0&&device.memory<=2?1:2
  this.set(preference)
 }
 set(choice){
  const index=profiles.findIndex(p=>p.key===choice)
  this.auto=index<0
  this.level=this.auto?this.initial:index
  this.last=0;this.cooldown=0;this.fast=0;this.slow=0;this.frames=[];this.stalls=0
 }
 observe(now,active){
  if(!this.auto||this.ceiling===0)return false
  const dt=now-this.last
  if(!active||!this.last||dt<=0||dt>1000||now<this.cooldown){
   this.stalls=0
   if((this.last&&dt>5000)||now<this.cooldown)this.frames.length=0
   this.last=active?now:0
   return false
  }
  this.last=now
  this.frames.push(dt)
  this.stalls=dt>90?this.stalls+1:0
  if(this.frames.length<40&&(!this.level||this.stalls<12))return false
  // 偶发的贴图上传或垃圾回收不降档。升档要求更长时间的余量，避免反复跳变。
  this.frames.sort((a,b)=>a-b)
  const typical=this.frames[Math.ceil(this.frames.length*.6)-1]
  this.frames.length=0
  this.slow=typical>34?this.slow+1:0
  this.fast=typical<19?this.fast+1:0
  if((this.slow>=2||this.stalls>=12)&&this.level>0)this.level--
  else if(this.fast>=10&&this.level<this.ceiling)this.level++
  else return false
  this.fast=this.slow=this.stalls=0
  this.cooldown=now+9000
  return true
 }
}
export function effects(selection,level,system){
 if(selection==='full')return 'full'
 if(selection==='light')return 'light'
 if(selection==='reduce'||system)return 'reduce'
 return level===0?'light':'full'
}

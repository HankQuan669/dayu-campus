// Quaternius Universal Animation Library, CC0. See bakeMotion.mjs for source and layout.
import tracks from './motion.json'
const clamp=x=>Math.max(0,Math.min(1,x))
function blend(out,frames,u,w){
 const index=clamp(u)*(frames.length-1),i=Math.min(frames.length-2,Math.floor(index))
 const a=frames[i],b=frames[i+1]
 for(let j=0;j<out.length;j++)out[j]+=(.001*(a[j]+(b[j]-a[j])*(index-i))-out[j])*w
}
export function sampleMotion(out,t,{phase,weight,run,flight,landing}){
 const cycle=phase/(2*Math.PI)%1
 out.fill(0)
 blend(out,tracks.Idle_Loop,t/2.5%1,1)
 blend(out,tracks.Walk_Loop,cycle,weight)
 blend(out,tracks.Jog_Fwd_Loop,cycle,weight*run)
 if(flight>0){
  blend(out,tracks.Jump_Start,flight/.79,clamp(flight/.16))
  if(flight>.79)blend(out,tracks.Jump_Loop,(flight-.79)*1.3,1)
  if(flight>.86)blend(out,tracks.Jump_Land,0,clamp((flight-.86)/.14))
 }else if(landing>0){
  blend(out,tracks.Jump_Land,(1-landing)*.75,clamp(landing*3))
 }
}

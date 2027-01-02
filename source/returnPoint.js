// 只保存漫游的落脚点和朝向，不收集轨迹，不把机位、昵称或邀请链接带到别的设备。
const key='dayu.return.v1'
const range=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max
function point(data){
 if(!data||data.v!==1||!['old','new'].includes(data.site)||!['air','walk'].includes(data.mode))return null
 const {site,mode,x,z,yaw,pitch,card,level,fov,d,pivot}=data
 if(!Number.isSafeInteger(card)||card<0||!range(x,-1500,1500)||!range(z,-1500,1500)||
    !range(yaw,-Math.PI,Math.PI)||!range(pitch,-1.571,1.571))return null
 const common={v:1,card,site,mode,x,z,yaw,pitch}
 if(mode==='air'){
  if(!range(d,6,1800)||pitch<=0||pivot!=null&&!range(pivot,-20,140)||fov!=null&&!range(fov,8,115))return null
  return {...common,d,pivot,fov}
 }
 if(!range(level,-40,150)||!range(fov,15,115))return null
 return {...common,level,fov,third:data.third===true}
}
const hosted=()=>parent!==window&&document.querySelector('meta[name="dayu-host"]')?.content==='launcher'
function local(){
 try{return point(JSON.parse(localStorage.getItem(key)))}catch{return null}
}
export function pointMeta(resume){
 const value=point(resume)||local()
 return value?'<meta name="dayu-return" content="'+encodeURIComponent(JSON.stringify(value))+'">':''
}
export function readPoint(card,route){
 if(!card||card.admission!==1||route&&!['still','scene'].includes(route))return null
 try{
  const p=hosted()?point(JSON.parse(decodeURIComponent(document.querySelector('meta[name="dayu-return"]')?.content||'null'))):local()
  return p&&p.card===(card.created||0)?p:null
 }catch{return null}
}
export function writeLocal(data){
 const p=point(data)
 if(!p)return
 try{localStorage.setItem(key,JSON.stringify(p))}catch{}
}

export function makePoint(card,site,mode,pose,third){
 const {x,z,yaw,pitch,level,fov,d,pivot}=pose
 return point({v:1,site,card:card.created||0,mode,x,z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch,level,fov,d,pivot,third})
}

// 同一位置不反复写入。离开时只补最后一步，避免后台标签把后打开的窗口覆盖。
export function tracker(){
 let previous='',next=0
 return (card,site,mode,pose,third,now)=>{
  if(now&&now<next)return
  if(now)next=now+650
  const p=makePoint(card,site,mode,pose,third)
  if(!p)return
  const value=JSON.stringify(p)
  if(previous===value)return
  previous=value
  if(hosted())parent.postMessage({type:'dy:return',point:p},'*')
  else writeLocal(p)
 }
}

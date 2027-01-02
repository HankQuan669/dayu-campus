'use strict'
// 公开相片只记录可由校园重绘的数值。每个版本固定顺序，字段不能夹带文字、链接、昵称或图像。
const models=['phone','ccd','slr']
const types={phone:'手机',ccd:'CCD',slr:'单反'}
const weather=['auto','sunny','overcast','rain','snow']
const palettes=['auto','amber','persimmon','peach','fire','rose','wisteria','jade','blue']
const fStops=[0,11,8,5.6,4,2.8,2,1.4]
const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
const wrap=y=>Math.atan2(Math.sin(y),Math.cos(y))
const scale=(x,n=1)=>Math.round(x*n)
const neutral=()=>({exposure:0,warmth:0,contrast:0,color:0,stop:0,focus:6})
function frame(v){
 const p=v.follow||v
 return {x:p.x,y:p.y,z:p.z,yaw:wrap(p.yaw),pitch:p.pitch,fov:v.fov,ground:true}
}
function pack(site,v,aspect,sky,model,edit){
 const p=frame(v)
 return [site==='old'?0:site==='new'?1:-1,scale(p.x,100),scale(p.y,100),scale(p.z,100),scale(p.yaw,1e4),
  scale(p.pitch,1e4),scale(p.fov,100),scale(aspect,1e4),Number(sky.date.replaceAll('-','')),scale(sky.minute),
  weather.indexOf(sky.weather),palettes.indexOf(sky.palette),Number(!!sky.stars),models.indexOf(model),
  edit.exposure,edit.warmth,edit.contrast,edit.color,edit.stop,scale(edit.focus,100)]
}
const limits=[[0,1],[-150000,150000],[-3000,130000],[-150000,150000],[-31416,31416],[-15708,15708],[900,12600],[2000,50000],
 [19000101,21001231],[0,1439],[0,4],[0,8],[0,1],[0,2],[-20,20],[-50,50],[-50,50],[-50,50],[0,7],[20,200000]]
function unpack(a){
 if(!Array.isArray(a)||a.length!==limits.length||limits.some(([lo,hi],i)=>!Number.isSafeInteger(a[i])||a[i]<lo||a[i]>hi))return null
 const [camp,x,y,z,yaw,pitch,fov,aspect,date,minute,w,p,s,m,exposure,warmth,contrast,color,stop,focus]=a
 const d=String(date).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3')
 const t=new Date(d+'T12:00:00Z')
 if(!Number.isFinite(t.valueOf())||t.toISOString().slice(0,10)!==d)return null
 return {site:camp?'new':'old',view:{x:x/100,y:y/100,z:z/100,yaw:yaw/1e4,pitch:pitch/1e4,fov:fov/100,ground:true},
  aspect:aspect/1e4,sky:{date:d,minute,weather:weather[w],palette:palettes[p],stars:!!s},model:models[m],
  edit:{exposure,warmth,contrast,color,stop,focus:focus/100}}
}
function encode(a){
 if(!unpack(a))return ''
 return 'c1.'+a.map(n=>n.toString(36)).join('.')
}
function decode(s){
 if(typeof s!=='string'||s.length>144||!/^c1(?:\.-?[0-9a-z]{1,6}){20}$/.test(s))return null
 const a=s.split('.').slice(1).map(n=>parseInt(n,36))
 return encode(a)===s?unpack(a):null
}
module.exports={models,types,weather,palettes,fStops,limit,wrap,neutral,frame,pack,unpack,encode,decode}

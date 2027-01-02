'use strict'
// 队列只存书页、画面和提示的序号。不同校区和在线、离线画库分别轮换。
function drawIndex(state,key,size,random,avoid){
 let old=state[key]
 let left=old?.left
 if(old?.size!==size||!Array.isArray(left)||left.length>size||new Set(left).size!==left.length||
    left.some(i=>!Number.isInteger(i)||i<0||i>=size))left=[]
 if(!left.length){
  left=Array.from({length:size},(_,i)=>i)
  for(let j=left.length-1;j>0;j--){
   const i=Math.floor(random()*(j+1))
   ;[left[i],left[j]]=[left[j],left[i]]
  }
  if(size>1&&left.at(-1)===old?.last)left.unshift(left.pop())
 }
 if(avoid&&left.length>1&&avoid(left.at(-1))){
  const k=left.findIndex(i=>!avoid(i))
  if(k>=0)[left[k],left[left.length-1]]=[left.at(-1),left[k]]
 }
 const last=left.pop()
 state[key]={size,left,last}
 return last
}

function validDraw(d){
 return !!d&&(d.site==='old'||d.site==='new')&&Number.isInteger(d.groups)&&d.groups>=0&&d.groups<=256&&
  Number.isInteger(d.pictures)&&d.pictures>0&&d.pictures<=1024&&Number.isInteger(d.tips)&&d.tips>0&&d.tips<=128
}
function turn(state,index,d,random=Math.random,avoid){
 const {site,groups,pictures,tips}=d
 const image=drawIndex(state,site+(pictures>32?'Gallery':groups?'Pocket':'Intro'),pictures,random)
 const tip=drawIndex(state,'tips',tips,random)
 if(!groups)return {image,tip,leaf:-1}
 // 等候笺每组按「人、人、AI、人、人、AI、人」排印。分开洗牌，书架原顺序不动。
 const ai=index%7===2||index%7===5
 const slots=ai?[2,5]:[0,1,3,4,6]
 const at=n=>Math.floor(n/slots.length)*7+slots[n%slots.length]
 const n=drawIndex(state,ai?'notes':'memoir',slots.length*groups,random,avoid&&((i)=>avoid(at(i))))
 const leaf=at(n)
 state.last={count:index+1,leaf}
 return {image,tip,leaf}
}
module.exports={validDraw,turn}

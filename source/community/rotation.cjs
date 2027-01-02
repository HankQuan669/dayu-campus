'use strict'
// 只在设备上记录公开条目编号、抽取顺序。信箱、共建簿及等候页不传递正文或署名。
const storageKey='dayu.letter.rotation.v1'
const category=['all','letters','memoir','press','mine','short']
const human=id=>typeof id==='string'&&/^(?:[a-f0-9]{32}|(?:memoir|press)-[a-z0-9-]{1,64})$/.test(id)
const valid=id=>human(id)||typeof id==='string'&&/^gpt-[1-9]\d{0,3}$/.test(id)
const list=a=>Array.isArray(a)&&a.length<=8192?a.filter(valid):[]
let memory
function history(){
 let data=memory
 if(!data)try{data=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const state={recent:list(data?.recent).slice(0,96)}
 if(Number.isInteger(data?.step)&&data.step>=0&&data.step<7)state.step=data.step
 for(const key of category)if(data?.[key])state[key]=list(data[key])
 return state
}
function remember(state,id){
 if(!valid(id))return
 state.recent=[id,...state.recent.filter(i=>i!==id)].slice(0,96)
 try{localStorage.setItem(storageKey,JSON.stringify(state))}
 catch{memory=state}
}
function choose(state,{kind,ids,last,shorts},random=Math.random){
 if(!category.includes(kind)||kind==='short'||!Array.isArray(ids)||ids.length>8192||!ids.every(human)||
    !Number.isInteger(shorts)||shorts<1||shorts>1024)return
 if(kind==='all'){
  const turn=state.step??Math.floor(random()*7)
  state.step=(turn+1)%7
  if(turn===0||turn===3||!ids.length){
   ids=Array.from({length:shorts},(_,i)=>'gpt-'+(i+1))
   kind='short'
  }
 }
 if(!ids.length)return
 // 先用完该类尚未抽过的编号。晚到的公开来信随时加入，离线缺页不重置整轮。
 const used=new Set(state[kind]||[])
 let pool=ids.filter(id=>!used.has(id))
 if(!pool.length){
  for(const id of ids)used.delete(id)
  pool=ids
 }
 // 跨分类和换轮时也尽量远离刚读过的文字，候选太少时优先给出间隔最久的一条。
 const recent=[last,...state.recent].filter(Boolean)
 let choices=pool
 if(pool.length>1){
  const avoid=new Set(recent.slice(0,Math.max(1,Math.floor(ids.length/2))))
  choices=pool.filter(id=>!avoid.has(id))
  if(!choices.length)choices=[pool.reduce((a,b)=>recent.indexOf(a)>recent.indexOf(b)?a:b)]
 }
 const id=choices[Math.floor(random()*choices.length)]
 used.add(id)
 state[kind]=Array.from(used).slice(-8192)
 return id
}
function nextLetter(query){
 if(!query)return {ok:false}
 const state=history(),pick=choose(state,query)
 if(!pick)return {ok:false}
 remember(state,pick)
 return {ok:true,pick}
}
module.exports={history,remember,choose,nextLetter}

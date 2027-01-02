'use strict'
// 只有随项目发布的小笺使用 ChatGPT 字标。公开稿署名不参与身份判断。
const notes=require('../people/ai-notes.json')
const {nextLetter}=require('./rotation.cjs')
const cards=notes.map((body,i)=>({id:'gpt-'+(i+1),key:'gpt-'+(i+1),ai:true,body}))
const originals=new Map(cards.map(r=>[r.id,r]))
const isOriginal=r=>!!r&&originals.get(r.id)===r

function drawLetters(device){
 const bridged=device&&document.querySelector('meta[name="dayu-draw"]')?.content==='1'
 return function draw(rows,kind,last,open){
  const pool=new Map(rows.map(r=>[r.id,r]))
  const request={kind,ids:[...pool.keys()],shorts:cards.length,last}
  const result=({pick})=>pool.get(pick)||originals.get(pick)
  if(!bridged)return result(nextLetter(request))
  device('drawLetter',request,r=>open(result(r)||result(nextLetter(request))))
 }
}
module.exports={drawLetters,isOriginal}

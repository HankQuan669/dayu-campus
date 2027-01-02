'use strict'
// 以实际公开条目验证刷新、不同入口、断网、跨轮及旧版启动页无法存储的情形。
const assert=require('node:assert/strict')
const {drawLetters,isOriginal}=require('./draw.cjs')
const {choose,nextLetter,history:readHistory,remember}=require('./rotation.cjs')
const {turn}=require('../people/turn.cjs')
const notes=require('../people/ai-notes.json')
const {leaves,chapters}=require('../people/keepsakes.cjs').editionForWait()
const memoir=require('./memoir.json').map(r=>({...r,id:'memoir-'+r.key}))
const press=require('./clippings.json').map(r=>({...r,id:'press-'+r.key}))
const online=['community','community-camera','community-folded'].flatMap(p=>require('../../docs/'+p+'.json').entries.filter(r=>r.type==='note'))
const ready=[...memoir,...press],rows=[...ready,...online]
const ids=rows.map(r=>r.id)
assert.equal(new Set([...rows.map(r=>r.body),...notes]).size,rows.length+notes.length)
assert(notes.every(s=>s.length<=54&&s.trim()===s))
const store=new Map()
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
const draw=(data,kind='all')=>drawLetters()(data,kind)
function round(data,kind,seen=new Set()){
 const r=draw(data,kind)
 assert(data.includes(r)||isOriginal(r))
 assert(!seen.has(r.id),'轮内不应重复 '+r.id)
 seen.add(r.id)
 return r
}
for(let i=0;i<7;i++){
 const state={step:i,recent:[]}
 const h=new Set(),a=new Set()
 let prev
 for(let t=0;t<(rows.length+notes.length)*3;t++){
  const id=choose(state,{kind:'all',ids,shorts:notes.length})
  assert.notEqual(id,prev);prev=id
  const ai=id.startsWith('gpt-'),set=ai?a:h
  if(set.size===(ai?notes.length:rows.length))set.clear()
  assert(!set.has(id),id);set.add(id)
  state.recent=[id,...state.recent].slice(0,96)
 }
}
const seen=new Set()
for(let i=0;i<Math.min(Math.floor(rows.length/5),Math.floor(notes.length/2));i++){
 let shorts=0
 for(let j=0;j<7;j++)if(isOriginal(round(rows,'all',seen)))shorts++
 assert.equal(shorts,2)
}
console.log('连续重建抽取器',seen.size,'篇不重，按七种起点验证三轮。')
store.clear()
const offline=new Set()
for(let i=0;i<49;i++)round(ready,'all',offline)
for(let i=0;i<49;i++)round(rows,'all',offline)
for(let i=0;i<49;i++)round(ready,'all',offline)
for(let i=0;i<49;i++)round(rows,'all',offline)
assert.equal(offline.size,196)
for(const [kind,pool] of [['letters',online],['press',press],['memoir',memoir],['mine',online.slice(0,3)]]){
 let prev
 for(let i=0;i<3;i++){
  const current=new Set()
  for(let j=0;j<pool.length;j++){
   const r=round(pool,kind,current)
   assert(!isOriginal(r));assert.notEqual(r.id,prev)
   prev=r.id
  }
 }
}
assert.equal(nextLetter({kind:'all',ids:['letter-author'],shorts:90}).ok,false)
assert.equal(nextLetter({kind:'all',ids:['letter-chatgpt'],shorts:90}).ok,false)
assert.equal(nextLetter({kind:'__proto__',ids,shorts:90}).ok,false)
assert.equal(nextLetter({kind:'press',ids:[],shorts:90}).ok,false)
assert.equal(store.size,1)
const key=[...store.keys()][0],raw=store.get(key)
assert(!/body|alias|[\u4e00-\u9fff]/.test(raw))
store.set(key,'not-json')
assert(draw(rows))
const settings={site:'old',groups:chapters.length,pictures:20,tips:10}
const keyOf=i=>leaves[i].ai?leaves[i].key:'memoir-'+leaves[i].key
for(let k=0;k<28;k++){
 store.clear()
 const s={},state=readHistory()
 const blocked=keyOf(turn({},k,settings,()=>0).leaf)
 remember(state,blocked)
 const leaf=turn(s,k,settings,()=>0,i=>readHistory().recent.includes(keyOf(i))).leaf
 assert.notEqual(keyOf(leaf),blocked)
 remember(readHistory(),keyOf(leaf))
 const r=draw(rows)
 assert(![blocked,keyOf(leaf)].includes(r.id))
}
global.localStorage={getItem(){throw Error()},setItem(){throw Error()}}
const fallback=new Set()
for(let i=0;i<35;i++)round(rows,'all',fallback)
console.log('PASS',rows.length,'篇校友文字 +',notes.length,'张原创，等候',leaves.length,'张，跨分类、跨入口、缺网、损坏与只读存储。')

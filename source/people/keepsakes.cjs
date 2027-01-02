// 只选随项目公开的回忆录。保留原句、署名和段落，不读取来信、草稿或用户资料。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const source=require('../community/memoir.json')
const edition=require('../postcards/edition.json')
const sets=require('./leaf-ids.cjs')
// 按一次出现的顺序穿插。每七张恰有五段校友回忆、两张 ChatGPT 的短笺。
const notes=require('./ai-notes.json')
// 每组的首条校友摘录也是稳定的书签。只追加新组，以免打乱等待读者的进度。
const chapters=[
 '只有同桌知道',
 '窗帘拉开以后',
 '夹在书里的夏天',
 '操场上的风',
 '挨着你坐',
 '那一声加油',
 '还想再来一次',
 '楼下落雪',
 '订蛋糕的人',
 '好久不见',
 '明早吃什么',
 '我来换个说法',
 '还剩五分钟',
 '去操场吧',
 '在教室外头',
 '自行车的影子',
 '离校以后',
 '一棵树的地址',
 '番茄酱还是沙拉酱',
 '早到的下午',
 '真的会怀念吗',
 '隔着屏幕的校庆',
 '一门喜欢的课',
 '慢一点也行',
 '说不出口的话',
 '吹过河边的风',
 '忽然成了学姐',
 '南门的月亮',
 '那间绿色的教室',
 '开口就认得',
 '小年想家',
 '试卷上的往事'
]
function editionForWait(){
 const human=new Map(source.map(r=>[r.key,r])),leaves=[]
 let ai=0
 for(const [a,b,c,d,e] of sets){
  for(const key of [a,b,null,c,d,null,e]){
   if(!key){
    const body=notes[ai++]
    assert(body&&body.length<=54)
    leaves.push({key:'gpt-'+ai,body,ai:true})
   }else{
    const row=human.get(key)
    assert(row&&row.body.length<=54,'核对《余中回忆录》 '+key)
    const {alias,body}=row
    leaves.push({key,alias,body})
   }
  }
 }
 assert.equal(ai,sets.length*2)
 assert.equal(chapters.length,sets.length)
 assert.equal(new Set(leaves.map(v=>v.key)).size,leaves.length)
 assert.equal(new Set(leaves.map(v=>v.body)).size,leaves.length)
 // 仅作原创小笺的署名。官方黑色组合标识及其留白保持原样。
 const mark=fs.readFileSync(path.join(__dirname,'chatgpt.svg'),'utf8')
 assert(!/<script|href=|onload=/i.test(mark))
 return {leaves,mark,chapters,views:edition.map(({id,title,place})=>[id,title,place])}
}
function insertDeck(html,slides,target='portable'){
 const reading=editionForWait(),images={...slides}
 if(target!=='portable'){
  const picks=new Map(reading.views.map(v=>[v[0],v]))
  const gallery=Object.entries(require('../postcards/subjects.json').atlas).map(([id,[area,name,,,,title]])=>{
   assert(/^[ON]\d{2,3}$/.test(id)&&fs.existsSync(path.resolve(__dirname,'../../docs/postcards/art',id+'.jpg')))
   if(target==='web')assert(images[id]?.endsWith('/'+id+'.webp'),'缺少等候小图 '+id)
   return picks.get(id)||[id,title||name,area]
  })
  if(target==='web')reading.views=gallery
  else reading.gallery=gallery
 }
 const data=JSON.stringify({...images,reading}).replaceAll('<','\\u003c')
 return html.replace('<!--DAYU_WAIT-->',()=>'<script id="album-slides" type="application/json">'+data+'</script>')
}
module.exports={editionForWait,insertDeck}

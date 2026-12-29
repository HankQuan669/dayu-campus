'use strict'
// 只从构建产物中取固定的公开资料。房间编辑器的个人导出文件不参与发布。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../..'),out=path.join(root,'outputs'),site=path.join(root,'docs')
const assets={
 'rooms.html':'大余中学·房间回忆标注.html',
 'new-rooms.html':'新校区·点房间填名称.html',
 'building-distances.csv':'建桂街·楼距表.csv',
 'prompt-short.txt':'校园角色·简短提示词.txt',
 'prompt.txt':'校园角色·AI 访谈提示词.txt',
 'print/old.pdf':'房间编号图/老校区·逐楼编号图.pdf',
 'print/new.pdf':'房间编号图/新校区·逐楼编号图.pdf',
 'print/campuses.pdf':'房间编号图/大余中学·双校区逐楼编号图.pdf',
 'class19/rooms.csv':'2019级房间回忆/2019级·房间回忆.csv',
 'class19/rooms.json':'2019级房间回忆/2019级·房间回忆.json'
}
const pictures=fs.readdirSync(path.join(out,'房间编号图')).filter(n=>/^\d\d-.*\.png$/.test(n)).sort()
assert.equal(pictures.length,9)
;['facades','labs','living','new-a','new-b','new-front','new-public','new-life1','new-life2'].forEach((slug,i)=>{
 assert.equal(Number(pictures[i].slice(0,2)),i+1)
 assets['print/'+slug+'.png']='房间编号图/'+pictures[i]
})
assets['print/old.png']=assets['print/facades.png']
for(const room of ['B·丽泽楼','C·萤竹楼','E·第二实验楼','F·图书馆','G·综合楼']){
 assets['class19/'+room[0].toLowerCase()+'.png']='2019级房间回忆/'+room+'.png'
}
const files=Object.entries(assets).map(([dest,name])=>{
 const bytes=fs.readFileSync(path.join(out,name))
 assert(bytes.length>0,name)
 if(/\.(?:csv|txt|html|json)$/.test(name)){
  assert.doesNotMatch(bytes.toString('utf8'),/(?:[a-z]:[\\/]Users[\\/]|[a-z]:[\\/]\.codex[\\/]|-----BEGIN [^-]*PRIVATE KEY|github_pat_|restapi\.amap\.com)/i,name)
 }else if(name.endsWith('.pdf'))assert(bytes.subarray(0,5).equals(Buffer.from('%PDF-')),name)
 else assert(bytes.subarray(1,4).equals(Buffer.from('PNG')),name)
 return [path.join(site,dest),bytes]
})
for(const [dest,bytes] of files){
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.writeFileSync(dest,bytes)
 assert(fs.readFileSync(dest).equals(bytes),dest)
}
console.log('公开房间图、标注页、距离表和角色卡提示词共',files.length,'份')

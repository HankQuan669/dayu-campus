'use strict'
// 按需制作桌面用单文件画笺。网页和普通画稿包仍然只加载选中的画。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const repo=path.resolve(__dirname,'../..'),art=path.join(repo,'docs/postcards')
const read=f=>fs.readFileSync(path.join(art,f)),text=f=>read(f).toString('utf8')
const db=JSON.parse(text('catalog.json'))
const photos={},templates={}
for(const p of [...db.art,...db.notes,...db.papers]){
 const data=read(p.src)
 assert.equal(p.revision,createHash('sha256').update(data).digest('hex'))
 photos[p.src]='data:image/'+(p.src.endsWith('.png')?'png':'jpeg')+';base64,'+data.toString('base64')
}
for(const f of Object.keys(JSON.parse(text('../resources/postcards.json')).slots)){
 const key='../resources/'+f
 templates[key]=read(key).toString('base64')
}
const pdf=read('cards.pdf').toString('base64')
const script=js=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>'
const init='window.embedded='+JSON.stringify(templates)+';window.portable='+JSON.stringify(photos)+';'
const links=String.raw`
const pdfText=atob('${pdf}'),pdfBytes=new Uint8Array(pdfText.length)
for(let k=0;k<pdfText.length;k++)pdfBytes[k]=pdfText.charCodeAt(k)
for(const [name,file,type,src] of [['cards.pdf','余中十二景·双面明信片.pdf','application/pdf',pdfBytes],
 ['catalog.json','catalog.json','application/json',document.getElementById('catalog').textContent]]){
 const href=URL.createObjectURL(new Blob([src],{type}))
 document.querySelectorAll('a[href="'+name+'"]').forEach(a=>{a.href=href;a.download=file})
}
document.querySelectorAll('[data-image]').forEach(i=>{i.src=window.portable[i.dataset.image]})
`
const file=path.join(repo,'outputs/distribution/dayu-postcards.html')
const html=text('index.html').replace(/<img ([^>]*?)src="((?:notes|art)\/[^"]+)"/g,'<img $1data-image="$2"')
 .replace('class="folio">《回家》<i></i> 校园插画集','class="folio">《回家》<i></i> 离线画笺')
 .replace('<body>',()=>'<body>'+script(init)+script(text('preview.js')))
 .replace('</body>',()=>script('(()=>{'+links+'})()')+'</body>')
fs.mkdirSync(path.dirname(file),{recursive:true})
fs.writeFileSync(file,html)
console.log('Single file',fs.statSync(file).size,'bytes',Object.keys(photos).length,'illustrations')

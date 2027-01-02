'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {buildSync,transformSync}=require('esbuild')
const {locate,archives}=require('./validate.cjs')
const gallery=require('./gallery.json'),records=require('./records.json')
const brand=require('../art/brand.cjs')
const dest=path.resolve(__dirname,'../../docs')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const output=(name,value)=>fs.writeFileSync(path.join(dest,name),value)
const images=new Set()
for(const g of Object.values(gallery))for(const [id] of g.scenes){
 locate({site:'old',spot:'view-'+id});images.add(id)
}
for(const r of records){
 locate({site:'old',spot:r.view?'view-'+r.view:'',room:r.room})
 images.add(r.view||r.room)
}
for(const id of images){
 if(!/^[a-z0-9]+$/i.test(id))throw Error('请检查图片编号')
 const src=path.resolve(__dirname,'../captures/vp_'+id+'.webp'),end=path.join(dest,'film',id+'.webp')
 if(fs.existsSync(src))fs.copyFileSync(src,end)
 if(!fs.existsSync(end)||fs.statSync(end).size<512)throw Error('缺少校园画面 '+id+'，请先生成视点图片')
}
const board=archives().rows
const css=transformSync(['site','reply','grid-latin','grid-fang','manuscript','leaflet'].map(k=>read(k+'.css')).join('\n')+read('../camera/album.css')+read('../people/leaf.css'),{loader:'css',minify:true,charset:'utf8'}).code
const js=buildSync({absWorkingDir:__dirname,entryPoints:['app.js'],loader:{'.svg':'text'},minify:true,write:false,bundle:true,format:'iife',platform:'browser',target:'es2022',charset:'utf8',legalComments:'inline'}).outputFiles[0].text.replace(/<\/script/ig,'<\\/script')
const hash=crypto.createHash('sha256').update(js).digest('base64')
// 独立信箱先送达表单，校徽和字体交给浏览器按需加载、跨页复用。
const fonts=css.replace(/data:font\/(woff2?);base64,([a-z0-9+/=]+)/gi,(_,type,b64)=>{
 const bytes=Buffer.from(b64,'base64')
 const name='dayu-ink-'+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,8)+'.'+type
 output('fonts/'+name,bytes)
 return './fonts/'+name
})
let html=brand(read('index.html').replace(/\r\n/g,'\n').replace('/*STYLE*/',()=>fonts).replace('/*APP*/',()=>js).replace('__HASH__',hash))
for(const file of ['school.webp','school-name.png','favicon.png']){
 const src=fs.readFileSync(path.resolve(__dirname,'../art',file))
 const target=path.join(dest,'mobile',file)
 if(fs.existsSync(target)&&fs.readFileSync(target).equals(src))html=html.replaceAll('data:image/'+file.split('.')[1]+';base64,'+src.toString('base64'),'./mobile/'+file)
}
if(html.includes('PRIVATE KEY')||html.includes('__SCHOOL_EMBLEM__')||html.includes('.dpapi'))throw Error('共建页资源检查失败')
output('join.html',html)
console.log('共建簿',images.size,'幅图，',board.length,'条公开记录，',Buffer.byteLength(html),'字节')

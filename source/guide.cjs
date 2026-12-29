// 使用本项目的渲染画面、楼层数据与照片读数制作离线对照页。
const fs=require('node:fs'),path=require('node:path'),esp=require('esbuild')
process.chdir(__dirname)
const bundle=esp.buildSync({stdin:{contents:"export {shots} from './viewpoints.js';export {oldBlocks} from './decks.js'",resolveDir:__dirname},write:false,bundle:true,platform:'node',format:'cjs'}).outputFiles[0].text
const data={};Function('module',bundle)(data)
const {shots,oldBlocks}=data.exports
const overlay=JSON.parse(fs.readFileSync('calibration/engineering/overlay.json','utf8'))
function render(id){
 const file='captures/vp_'+id+'.webp'
 if(!fs.existsSync(file))throw Error('先运行 npm run thumbs 生成 1600 像素视点图')
 return 'data:image/webp;base64,'+fs.readFileSync(file).toString('base64')
}
const wings=oldBlocks.map(b=>({name:b.name,id:b.id,w:b.width,H:b.H,d:b.d,rows:b.levels.map(({cells})=>cells.filter(r=>r.key==='r').map(r=>[r.exam||r.short,r.unit,r.exam]))}))
const content={shots:shots.map(({site,id,link,name,source,desc,party,night,dusk,ceremony})=>({site,id,link,name,source,desc,party,night,dusk,ceremony,jpg:render(id)})),wings,overlay,holdout:JSON.parse(fs.readFileSync('calibration/engineering/holdout.json','utf8'))}
const dir=path.resolve('../outputs')
fs.mkdirSync(dir,{recursive:true})
let source=fs.readFileSync('guide.template.html','utf8')
source=source.replace('/*DATA*/',()=>JSON.stringify(content).replace(/<\/script/ig,'<\\/script'))
const file=path.join(dir,'光华楼与双校区影像对照3.0.html')
fs.writeFileSync(file,require('./art/brand.cjs')(source.replaceAll('__COUNT__',String(shots.length))))
console.log(file,fs.statSync(file).size,shots.length,wings.length)

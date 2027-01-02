'use strict'
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const {chromium}=require('playwright-core')
const {zipSync}=require('fflate')
const {mapSheet,variant}=require('./maps.cjs')
const out=path.resolve(__dirname,'../../docs/resources')
const bundle=(name,browser=false)=>esbuild.buildSync({
 entryPoints:[path.join(__dirname,name+'.js')],bundle:true,platform:browser?'browser':'node',format:browser?'iife':'cjs',
 write:false,charset:'utf8',minify:browser,target:'es2020'
}).outputFiles[0].text
const catalog={}
Function('module',bundle('catalog'))(catalog)
const {publicSite,skyData,books,skyGlow}=catalog.exports
fs.mkdirSync(out,{recursive:true})
const files={}
function write(name,data){
 const copy=Buffer.from(data)
 fs.writeFileSync(path.join(out,name),copy)
 files[name]=copy
}
const json=(name,data)=>write(name+'.json',JSON.stringify(data,(_,v)=>typeof v==='number'?Number(v.toFixed(6)):v,2)+'\n')
const cell=v=>'"'+String(v==null?'':typeof v==='number'?Number(v.toFixed(4)):v).replaceAll('"','""')+'"'
function csv(name,rows){
 write(name+'.csv','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\n')+'\n')
}
async function generate(){
 const printDir=path.resolve(__dirname,'../captures')
 fs.mkdirSync(printDir,{recursive:true})
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1120,height:1584},deviceScaleFactor:1.5})
  await p.addScriptTag({content:bundle('models',true)})
  const items=await p.evaluate(()=>window.models())
  for(const [file,{data,triangles}] of Object.entries(items)){
   write(file,Buffer.from(data,'base64'));console.log(file,files[file].length,triangles||'')
  }
  json('books',books);json('daylight',skyData())
  json('campus-kit',catalog.exports.modelData())
  json('postcards',catalog.exports.postcardData())
  json('water',{type:'drinking-water-station',version:1,placements:[],pair:catalog.exports.waterLayout(),single:catalog.exports.waterLayout({count:1})})
  const places=[['校区','地点编号','地点','x_m','z_m','站位_x_m','站位_z_m','看向_x_m','看向_z_m','视角俯仰_rad']]
  const rooms=[['校区','楼栋编号','楼栋','楼层','层面_y_m','房号','功能码','开放','中心_x_m','中心_z_m','开间_m']]
  let buildingCount=0,viewCount=0
  for(const id of ['old','new']){
   const data=publicSite(id)
   buildingCount+=data.buildings.length
   viewCount+=data.viewpoints.length
   json(id,data)
   for(const q of data.places)places.push([data.name,q.id,q.name,q.x,q.z,q.vx,q.vz,q.tx,q.tz,q.pitch])
   for(const b of data.buildings)for(const f of b.levels)for(const r of f.rooms)rooms.push([data.name,b.id,b.name,f.floor,f.y,r.unit,r.kind,r.open,r.cx,r.cz,r.width])
   console.log(id,data.places.length,data.buildings.length,data.viewpoints.length)
   for(const k of Object.keys(variant)){
    const svg=mapSheet(data,k,skyGlow)
    if(/NaN|undefined|Infinity/.test(svg))throw Error('地图中存在缺失坐标 '+id+' '+k)
    const file=id+'-'+k
    write(file+'.svg',svg+'\n')
    const html='<meta charset="utf-8"><style>*{margin:0}svg{display:block;width:100%;height:auto}</style>'+svg
    await p.setContent(html)
    await p.evaluate(()=>document.fonts.ready)
    write(file+'.png',await p.screenshot({type:'png'}))
    await p.screenshot({path:path.join(printDir,file+'-map.jpg'),type:'jpeg',quality:91,scale:'css'})
   }
  }
  csv('places',places);csv('rooms',rooms)
  console.log('public catalogue',places.length-1,'places',rooms.length-1,'rooms')
  for(const name of ['README.md','index.html']){
   const file=path.join(__dirname,name)
   const page=fs.readFileSync(file,'utf8')
    .replace(/\d+ (?=条房间记录)/g,(rooms.length-1)+' ')
    .replace(/\d+ (?=个(?:地点与朝向|常用地点))/g,(places.length-1)+' ')
    .replace(/\d+ (?=栋楼的)/g,buildingCount+' ')
    .replace(/\d+ (?=处取景)/g,viewCount+' ')
   write(name,page)
  }
  const entries=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,[v,{mtime:new Date(2026,11,29,12,0,0),level:/png$/.test(k)?0:6}]]))
  // 离线打开时只索引已解压的内容。网页保留整包下载入口。
  const html=files['index.html'].toString('utf8').replace('href="dayu-resources.zip" download','href="https://dayucampus.github.io/dayu-campus/resources/"').replace('下载地图与模型','在线查看新版')
  entries['index.html'][0]=Buffer.from(html)
  write('dayu-resources.zip',zipSync(entries))
  console.log('archive',files['dayu-resources.zip'].length,'bytes')
 }finally{await browser.close()}
}
generate().catch(e=>{console.error(e);process.exitCode=1})

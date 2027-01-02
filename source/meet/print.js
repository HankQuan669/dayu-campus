import {campuses} from '../data.js'
import {Plan} from '../map.js'
import floors from './floors.json'
import {grid,tint} from './fold.js'
import {withFooter,readyPrint} from '../camera/print.js'
import {download} from '../postcards/paper.js'
import {selection,stock} from '../postcards/rack.js'
import edition from '../postcards/edition.json'
import {localSlides} from '../people/album.js'

const site='https://dayucampus.github.io/dayu-campus/postcards/'
const red='#ad3936',blue='#194d88',green='#1e5147',sub='#5c6c62'
const song='"STZhongsong","Songti SC",SimSun,serif',hand='KaiTi,STKaiti,"Kaiti SC","FangSong",'+song,sans='system-ui,sans-serif'
const charts=new Map()
const pin=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
function rule(g,x,y,u,v,c,t=2){
 g.beginPath();g.lineWidth=t;g.strokeStyle=c;g.moveTo(x,y);g.lineTo(u,v);g.stroke()
}
function type(g,text,x,y,size,c=green,font=song,align='left',weight=500,width=3000){
 g.fillStyle=c;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y,width)
}
export function when(t){
 const d=new Date(t),n=v=>String(v).padStart(2,'0')
 return d.getFullYear()+'.'+n(d.getMonth()+1)+'.'+n(d.getDate())+'　'+n(d.getHours())+':'+n(d.getMinutes())
}
export function where(spot){
 if(!spot)return '此刻未显示位置'
 const [site,x,z]=spot,c=campuses[site]
 const dist=p=>Math.hypot(p.x-x,p.z-z)
 const p=c.points.reduce((a,b)=>dist(a)<dist(b)?a:b)
 return c.name+' · '+p.name+(dist(p)>15?'附近':'')
}
export function paper(g,rows,tone,mine,n,total){
 g.fillStyle=tint(tone);g.fillRect(0,0,1000,1000)
 const top=g.createLinearGradient(0,0,0,1000)
 for(const [offset,s] of [[0,'#6b511411'],[.07,'#fff9db50'],[.84,'#fffdf237'],[1,'#53331c0a']])top.addColorStop(offset,s)
 g.fillStyle=top;g.fillRect(0,0,1000,1000)
 type(g,'余中传笺',65,73,32,'#493927af',song,'left',600)
 type(g,String(n+1).padStart(2,'0')+'   /   '+String(total).padStart(2,'0'),933,73,26,'#493927af',sans,'right')
 for(let k=0;k<6;k++)rule(g,65,264+118*k,935,264+118*k,'#866b392c',2)
 for(const [id,glyph,x,y]of grid(rows).cells)type(g,glyph,104+x*72,215+y*118,63,id===mine?red:blue,hand,'center',500,71)
 g.fillStyle='#71542711';g.beginPath();g.moveTo(916,1000);g.lineTo(1000,916);g.lineTo(1000,1000);g.fill()
 g.fillStyle='#fff7d996';g.beginPath();g.moveTo(916,1000);g.lineTo(1000,916);g.lineTo(913,919);g.fill()
}
function shadow(g,fn){
 g.save();g.shadowColor='#34200a35';g.shadowOffsetY=13;g.shadowOffsetX=4;g.shadowBlur=24
 fn();g.restore()
}
function spotMap(g,person,x,y,c,dir){
 const [name,spot]=person,w=450,h=198
 pin(g,x+11,y-40,10,c);type(g,dir+'　'+name,x+35,y-40,32,c,song,'left',600,w-45)
 g.save()
 g.beginPath();g.rect(x,y,w,h);g.clip()
 g.fillStyle='#eef0e8';g.fillRect(x,y,w,h)
 if(spot){
  const [id,vx,vz]=spot,cam=campuses[id]
  if(!charts.has(id))charts.set(id,new Plan({data:cam,bounds:cam.bounds,trees:[],plan:floors[id]}))
  const p=charts.get(id),k=3.2
  const cx=x+w/2,cy=y+h/2
  g.drawImage(p.image,cx+(p.fx-vx)*k,cy+(p.fz-vz)*k,p.dx*k,p.dz*k)
  pin(g,cx,cy,23,c+'35');pin(g,cx,cy,15,'#fff');pin(g,cx,cy,10,c)
  g.fillStyle='#fffdf0cb';g.fillRect(x+w-53,y+8,44,52)
  type(g,'北',x+w-31,y+41,21,green,sans,'center',600)
  type(g,'▲',x+w-31,y+21,16,green,sans,'center')
  rule(g,x+15,y+h-15,x+15+20*k,y+h-15,green,5)
  type(g,'20 m',x+20,y+h-36,19,green,sans)
 }else type(g,'位置未共享',x+w/2,y+h/2,28,sub,song,'center')
 g.restore()
 type(g,where(spot),x,y+h+42,28,sub,song,'left',600,w)
}
function postmark(g,x,y){
 g.save();g.translate(x,y);g.rotate(-.16);g.globalAlpha=.84;g.strokeStyle=red
 for(const r of [69,61]){
  g.lineWidth=r===69?4:2;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
 }
 for(let j=-1;j<=1;j++){
  g.beginPath();g.moveTo(-170,j*16);g.bezierCurveTo(-132,j*16-23,-117,j*16+18,-74,j*16)
  g.lineWidth=3;g.stroke()
 }
 type(g,'大 余',0,-32,23,red,song,'center',700)
 type(g,'1 9 2 3',0,0,23,red,sans,'center',650)
 type(g,'同 游',0,33,23,red,song,'center',700)
 g.restore()
}
function easel(g,image,caption,style,contain){
 const instant=style==='instant'
 g.save();g.translate(1643,467);g.rotate(instant ? .027 : -.018)
 const w=instant?754:942,h=680,margin=instant?32:24
 shadow(g,()=>{g.fillStyle='#fffef9';g.fillRect(-w/2,-h/2,w,h)})
 const x=margin-w/2,y=margin-h/2,iw=w-margin*2,ih=h-margin-(instant?105:69)
 const a=iw/image.naturalWidth,b=ih/image.naturalHeight
 const k=contain?Math.min(a,b):Math.max(a,b)
 const dw=image.naturalWidth*k,dh=image.naturalHeight*k
 g.save();g.beginPath();g.rect(x,y,iw,ih);g.clip()
 g.fillStyle='#f0eee6';g.fillRect(x,y,iw,ih)
 g.drawImage(image,x+(iw-dw)/2,y+(ih-dh)/2,dw,dh);g.restore()
 type(g,caption,instant?0:x,instant?286:306,instant?37:29,green,instant?hand:song,instant?'center':'left',600,iw-(instant?0:240))
 if(!instant)type(g,'DAYU   /   POSTCARD',-x,306,19,sub,sans,'right',600)
 g.restore()
 postmark(g,instant?2070:2098,187)
}
export function renderNote(canvas,{rows,tone,mine,index,total,stamp,image,style,caption,contain,draft}){
 const full=!!stamp&&!!image
 canvas.width=full?2220:1200;canvas.height=full?1320:1200
 const g=canvas.getContext('2d')
 if(!full){g.scale(1.2,1.2);paper(g,rows,tone,mine,index,total);return}
 g.fillStyle='#f6f1e3';g.fillRect(0,0,2220,1320)
 for(let j=0;j<22000;j++){
  g.fillStyle=j%3?'#91663a0b':'#fffef2b0'
  g.fillRect(j*127.77%2220,j*213.44%1320,1.5,1.5)
 }
 type(g,'写在余中的一页',88,97,58,green,song,'left',650)
 type(g,when(stamp[0]),1070,102,32,sub,sans,'right',500)
 rule(g,89,151,1070,151,'#819c89',2)
 g.save();g.translate(97,198);g.rotate(-.01);g.scale(.961,.961)
 shadow(g,()=>{g.fillStyle=tint(tone);g.fillRect(0,0,1000,1000)})
 paper(g,rows,tone,mine,index,total)
 g.fillStyle='#d6c6a073';g.fillRect(341,-29,330,61)
 g.restore()
 g.setLineDash([5,13]);rule(g,1110,69,1110,1258,'#a88c6675',3);g.setLineDash([])
 type(g,'大余中学数字计划　 /　 同游留念',88,1238,32,green,song,'left',600)
 type(g,'DAYU     ·     TWO CAMPUSES',1070,1241,23,sub,sans,'right')
 easel(g,image,caption,style,contain)
 spotMap(g,stamp[1],1175,989,stamp[3]===false?blue:red,draft?'写下':'传出')
 spotMap(g,stamp[2],1669,989,stamp[3]===false?red:blue,draft?'想传给':'接到')
}
const picture=async src=>{const im=new Image();im.src=src;await im.decode();return im}
async function blobPhoto(blob){
 const u=URL.createObjectURL(blob)
 try{return await picture(u)}finally{URL.revokeObjectURL(u)}
}
export function souvenir(root){
 const $=k=>root.querySelector('#pn'+k),canvas=$('Large'),pick=$('Art'),mode=$('Border')
 let data,choices,photo,stamp,remote,uploaded,request=0
 let captionRevision=0
 const info=msg=>{$('Info').textContent=msg;return ++captionRevision}
 function update(){
  if(!data)return
  const custom=pick.value==='mine',full=mode.value!=='simple'
  $('Design').hidden=!full
  $('HandOver').hidden=!full||data.stamps.length<2
  $('Save').disabled=full&&!photo
  if($('Save').disabled)return
  const caption=custom?'我的相片':choices.get(pick.value)?.title||''
  renderNote(canvas,{...data,style:mode.value,image:full?photo:null,caption,stamp,contain:$('Fit').checked})
  info(!full?'只存本页纸条和页码。':(data.draft?'未传出 · 此刻位置　':'')+when(stamp[0])+'　'+stamp[1][0]+' → '+stamp[2][0])
 }
 async function load(){
  const n=++request
  if(mode.value==='simple'||pick.value==='mine'&&uploaded){
   photo=uploaded;update();return
  }
  photo=null;$('Save').disabled=true;info('正在洗印…')
  try{
   const {src,id}=choices.get(pick.value)
   let image
   if(src)image=await picture(src)
   else{
    const res=await fetch(site+'art/'+id+'.jpg',{referrerPolicy:'no-referrer',credentials:'omit',redirect:'error'})
    if(!res.ok)throw Error()
    const blob=await res.blob()
    if(blob.size>1600000||!/^image\/jpeg$/i.test(blob.type))throw Error()
    image=await blobPhoto(blob)
   }
   if(request!==n)return
   photo=image;update()
  }catch{
   if(request===n)info('这张画没能洗出来，换一本机画笺或自己的照片试试。')
  }
 }
 function group(label,rows){
  if(!rows.length)return
  const group=document.createElement('optgroup')
  group.label=label
  for(const rec of rows){
   choices.set(rec.id,rec)
   group.append(new Option(rec.id+' · '+rec.title,rec.id))
  }
  pick.append(group)
 }
 function albums(){
  const local=localSlides()||{}
  choices=new Map()
  pick.replaceChildren()
  const stockIds=new Set(selection.map(x=>x.id))
  group('本机画笺',edition.map(x=>({...x,src:stockIds.has(x.id)?stock(x.id):local[x.id]})).filter(x=>x.src))
  if(remote)extra()
 }
 function extra(){
  for(const [s,label]of [['O','老校区'],['N','新校区']])group(label,remote.filter(x=>x.id.startsWith(s)&&!choices.has(x.id)))
  $('More').hidden=true
 }
 $('More').onclick=async()=>{
  if(remote)return
  $('More').disabled=true
  // 画册只补全选项。等候时若已改选本机图片或打开另一张纸条，保留新的落款。
  const message=info('正在翻开余中画笺…')
  try{
   const response=await fetch(site+'catalog.json',{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error()
   const records=(await response.json()).art
   if(!Array.isArray(records)||records.length>600)throw Error()
   remote=records.filter(r=>/^[NO]\d{2,3}$/.test(r?.id)&&typeof r.title==='string').map(r=>({id:r.id,title:r.title.slice(0,42)}))
   if(data){extra();if(message===captionRevision)info('打开选画列表，按编号挑一张。')}
  }catch{if(data&&message===captionRevision)info('暂时没能连上画廊，仍可用本机画笺或自己的照片。')}
  finally{$('More').disabled=false}
 }
 pick.onchange=mode.onchange=load
 $('Fit').onchange=update
 $('Stamp').onchange=()=>{stamp=data.stamps[+$('Stamp').value];update()}
 $('Choose').onclick=()=>$('File').click()
 $('File').onchange=async e=>{
  const f=e.target.files[0];e.target.value=''
  if(!f||!data)return
  if(!/^image\/(jpeg|webp|png|avif)$/i.test(f.type)||f.size>25*1024*1024){info('请选择 25 MB 内的 JPG、PNG、WebP 或 AVIF 照片。');return}
  const generation=++request
  try{
   const fresh=await blobPhoto(f)
   if(request!==generation||!data)return
   uploaded=fresh
   if(!pick.querySelector('option[value=mine]'))pick.add(new Option('我的相片 · 仅本机','mine'))
   pick.value='mine';$('Fit').checked=true
   if(mode.value==='simple')mode.value='instant'
   load()
  }catch{if(data&&request===generation)info('没能打开照片，请换一张。')}
 }
 $('Save').onclick=()=>{
  if(!data)return
  const file='余中传笺 · '+(mode.value==='simple'?'第':'纪念版 · 第')+(data.index+1)+'张.png'
  const key=data
  readyPrint().then(()=>{
   if(key!==data)return
   withFooter(canvas).toBlob(b=>{
    if(key!==data)return
    if(b)download(b,file)
    else info('存图失败，请换浏览器重试。')
   },'image/png')
  })
 }
 const close=()=>{
  request++;data=photo=uploaded=stamp=null
  pick.replaceChildren();$('Stamp').replaceChildren();choices=null
  $('File').value='';canvas.width=1;canvas.height=1;info('')
 }
 return {close,open(d,full){
  close()
  data=d
  mode.value=full?'card':'simple'
  stamp=d.stamps.at(-1)
  $('Stamp').replaceChildren(...d.stamps.map(([t,a,b],i)=>new Option(when(t)+' · '+a[0]+' → '+b[0],String(i))))
  $('Stamp').value=String(d.stamps.length-1)
  $('Fit').checked=false
  albums()
  pick.value=d.site==='old'?'O01':'N105'
  if(!pick.value)pick.selectedIndex=0
  load()
 }}
}

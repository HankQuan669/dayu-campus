// 纪念校牌的花纹和图形均由本地画布绘制。照片只在浏览器里处理。
export const shells=[
 ['红壳','#c62136','#891527','#ef4956'],['蓝壳','#2466a8','#124277','#63a6dd'],
 ['黄壳','#edb527','#ad7510','#ffdf66'],['绿壳','#198963','#0c5c40','#57c99a']
]
export const cards=[
 ['蓝色','#006eae','#0b90c2','#74c7d9','#244e8c','#29aaa4','#b8c665'],
 ['红橙黄','#bc202e','#e14f2b','#ffcb3f','#b6322b','#f1a833','#eeca45'],
 ['红色','#b31e35','#d73d37','#f5856b','#992843','#e3534d','#f7be57'],
 ['橙色','#cf5515','#f58224','#fcb04a','#be421c','#e06827','#edc752'],
 ['黄色','#c08014','#ebb02e','#fede68','#a45a1a','#ed9337','#dbc961']
]
const cn='"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
function rounded(c,x,y,w,h,r){
 c.beginPath()
 if(c.roundRect)c.roundRect(x,y,w,h,r)
 else{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
}
function grad(c,x,y,u,v,stops){
 const g=c.createLinearGradient(x,y,u,v)
 stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g
}
export function printCard(person,img){
 const {name,year,grade,kind=0}=person
 const paper=document.createElement('canvas')
 paper.width=1080;paper.height=1728
 const c=paper.getContext('2d',{alpha:false}),[,a,b,d,e,f,g]=cards[kind]
 c.scale(1.8,1.8)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 function tile(x,y,w,r,color,rotation=.68){
  c.save();c.translate(x,y);c.rotate(rotation);c.fillStyle=color
  rounded(c,-w/2,-w/2,w,w,r);c.fill();c.restore()
 }
 function label(s,x,y,font,color,w=580,align='center'){
  c.textAlign=align;c.fillStyle=color;c.font=font;c.fillText(s,x,y,w)
 }
 c.fillStyle=grad(c,0,0,550,960,['#fffefb','#faf9f3','#f3f0ec']);c.fillRect(0,0,600,960)
 const top=grad(c,0,0,60,270,[a,b,b,d])
 tile(55,16,436,41,top,.526)
 tile(277,3,130,14,'#f8f9f3')
 tile(277,3,117,10,grad(c,238,-35,280,120,[a,b,d]))
 tile(350,-29,119,11,'#f8f9f3')
 tile(350,-29,103,8,a)
 tile(487,-3,95,6,e);tile(565,22,117,10,'#fffaf5')
 tile(567,22,102,8,d)
 for(let [x,y,w,v]of [[302,186,65,g],[411,149,33,b],[492,132,43,d],[534,219,55,f],[477,178,17,d],[408,218,19,e],[578,168,16,f],[571,272,33,a],[566,249,12,e]])tile(x,y,w,3,v)
 for(let [x,y,w,v]of [[44,776,62,f],[132,848,42,g],[220,836,36,b],[522,862,52,g],[430,925,33,f],[472,897,16,e],[564,940,42,d],[568,903,18,f],[513,927,12,f]])tile(x,y,w,3,v)
 tile(148,959,122,11,'#fbf9f1');tile(147,960,104,9,e)
 tile(34,945,161,15,'#fbf9f1');tile(32,946,144,12,grad(c,0,890,35,960,[b,a]))
 tile(360,1000,171,14,d);tile(266,992,123,10,'#fff9f0');tile(266,992,108,9,e)
 c.save();c.translate(120,83)
 for(let k=0;k<6;k++){
  c.beginPath();c.moveTo(-3,-6);c.bezierCurveTo(-31,-34,-3,-52,9,-37);c.bezierCurveTo(20,-25,8,-13,3,-6);c.fillStyle='#f5f8eb';c.fill()
  c.rotate(Math.PI/3)
 }
 c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();c.restore()
 label('江西省大余中学',119,164,'700 25px "KaiTi","STKaiti",'+cn,'#fff',222)
 label('校园漫游纪念',307,876,'500 20px '+cn,'#797f7a')
 c.fillStyle='#dfddd6';c.fillRect(177,285,246,326)
 if(img)c.drawImage(img,179,287,242,322)
 else{c.fillStyle='#5399be';c.fillRect(179,287,242,322);label('照片',300,465,'700 32px '+cn,'#fff')}
 const lines=[['姓名','NAME',name||'你的昵称'],['班级','CLASS',year||grade?(year||'　')+'级'+(grade||'　')+'班':'入学年份和班级']]
 lines.forEach(([k,l,v],i)=>{
  const y=684+i*79
  const accent=kind===0?'#1478a2':kind===4?'#9a6311':a
  label(k,106,y,'700 29px '+cn,accent,70,'left')
  label(l,180,y,'700 18px Arial',accent,70,'left')
  label(v,379,y,'600 '+(i?34:38)+'px '+cn,i?(year||grade?'#273034':'#90908b'):(name?'#273034':'#90908b'),249)
  c.fillStyle='#b9b8b1';c.fillRect(102,y+14,409,1.65)
 })
 return paper
}
export function renderCase(dst,paper,idx){
 const [,main,shade,shine]=shells[idx]
 dst.width=1125;dst.height=1764
 const c=dst.getContext('2d');c.scale(1.5,1.5);c.imageSmoothingQuality='high'
 function roundedFill(x,y,w,h,r,col){
  rounded(c,x,y,w,h,r);c.fillStyle=col;c.fill()
 }
 roundedFill(3,21,744,1153,61,shade)
 roundedFill(3,16,744,1150,61,grad(c,0,0,650,1220,[shine,main,main,shade]))
 roundedFill(12,23,726,1133,52,main)
 roundedFill(284,42,182,58,25,shade)
 roundedFill(293,46,164,48,21,'#4a3a35')
 roundedFill(323,1,104,91,13,grad(c,0,0,0,85,['#bbc7c8','#ebeee9','#fefef9','#bdc3c2']))
 roundedFill(330,69,90,4,2,'#9ca2a1')
 roundedFill(42,129,666,1030,43,grad(c,70,170,634,1368,[shade,main,shine]))
 roundedFill(52,135,646,1016,34,grad(c,88,215,567,990,[shine,main,shade]))
 roundedFill(66,146,618,978,26,shade)
 c.save();rounded(c,75,155,600,960,18);c.clip();c.drawImage(paper,75,155,600,960)
 c.shadowBlur=23;c.shadowColor='#230f11a0';c.strokeStyle='#14090288';c.lineWidth=5;rounded(c,74,152,603,964,18);c.stroke()
 c.shadowBlur=0;c.fillStyle=grad(c,350,250,490,478,['#ffffff00','#ffffff1d','#ffffff00']);c.fillRect(74,155,605,960);c.restore()
 return dst
}
export function cropPhoto(img,focus=[1,0,0]){
 const out=document.createElement('canvas')
 out.width=540;out.height=720
 const c=out.getContext('2d'),[zoom,dx,dy]=focus
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 const s=Math.max(out.width/img.width,out.height/img.height)*zoom
 let w=img.width*s,h=img.height*s
 c.fillStyle='#edf0f1';c.fillRect(0,0,540,720)
 c.drawImage(img,-(w-540)*(1+dx)*.5,-(h-720)*(1+dy)*.5,w,h)
 return out
}
import {inspectPhoto,checkPixels,pictureSize} from '../photo-transfer/inspect.js'
export async function readPhoto(file){
 if(!file||file.size>20*1024*1024||!/^image\/(jpeg|png|webp|bmp|avif|heic|heif)$/i.test(file.type))throw Error('请选择 20 MB 以内的 JPG、PNG 或 WebP 照片')
 await inspectPhoto(file)
 const u=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=u;await img.decode()
  checkPixels(img.naturalWidth,img.naturalHeight)
  return img
 }catch{throw Error('这张图片在当前浏览器里无法读取，请使用 JPG 或 PNG')}
 finally{URL.revokeObjectURL(u)}
}
export async function preloadPhoto(data){
 if(!data||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>2500000)return
 const [format,raw]=data.split(',')
 pictureSize(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)),format.slice(5,-7),4000000)
 const img=new Image();img.src=data;await img.decode()
 checkPixels(img.naturalWidth,img.naturalHeight,4000000)
 return img
}

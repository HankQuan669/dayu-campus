import * as T from 'three'
import {books} from '../bookList.js'
const tileW=320,tileH=384,cols=4,W=tileW*cols,H=tileH*Math.ceil(books.length/cols)
const paper='#f9f4e8',ink='#232832',gold='#ffcf46'
function cover(g,q,k){
 const {band,deep,title,volume,publisher}=q
 function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function text(t,x,y,size,color=ink,bold=700,width=219,font='sans-serif'){
  g.fillStyle=color;g.font=bold+' '+size+'px '+font;g.textAlign='center';g.textBaseline='middle'
  g.fillText(t,x,y,width)
 }
 function path(points,fill,stroke,width){
  g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
 }
 function vertical(t,y,color,size=16,lead=18){
  Array.from(t).forEach((c,i)=>text(c,264,y+i*lead,size,color,600,24,'serif'))
 }
 const coverBase=k<9?paper:band
 rect(coverBase,0,0,tileW,tileH)
 g.save();g.beginPath();g.rect(0,0,240,344);g.clip()
 if(publisher){
  const tint=g.createLinearGradient(0,0,0,310)
  tint.addColorStop(0,k===1?'#b5dfeb':paper);tint.addColorStop(.44,k===1?'#d8e9ee':paper);tint.addColorStop(.96,band)
  rect(tint,0,0,240,344)
  rect(band,0,0,12,344);rect(band,13,13,227,3)
  text('普通高中教科书',120,40,16,deep,500)
  text(title,123,90,title.length>2?45:57,deep,800,205,'serif')
  text(volume,123,139,15,deep,600,205)
  if(k===1||k===3||k===4||k===5){
   for(let j=0;j<7;j++){
    g.lineWidth=j===1?3:1.5;g.strokeStyle=j%2?'#ffffffb0':deep+'88'
    g.beginPath()
    if(k===1)g.ellipse(119+j*3,224,90-j*4,27+j*2,j*.284,0,Math.PI*2)
    if(k===3){g.moveTo(12,283-j*3);g.quadraticCurveTo(144+j*3,78+j*25,257,298-j*6)}
    if(k===4){
     g.arc(123+54*Math.cos(j),232+57*Math.sin(j),15+j*.8,0,Math.PI*2)
     g.fillStyle=band;g.fill()
    }
    if(k===5){
     for(let i=0;i<160;i++)g.lineTo(25+i*1.25,224+(j-3)*12+Math.sin(i*.063+j*.34)*18)
    }
    g.stroke()
   }
   if(k===3)text('●',114,208,29,deep)
  }else{
   text('●',178,186,43,'#ffdf9d')
   for(let i=0;i<4;i++){
    const mountain=[]
    for(let j=0;j<=26;j++)mountain.push([j*10,202+i*25+22*Math.cos(.27*j+k+i)+11*Math.sin(.57*j+k)-6*Math.sin(j*4)])
    path([...mountain,[260,352],[0,352]],i===3?deep:deep+'6b')
   }
   if([0,7,8].includes(k))for(let i=0;i<4;i++){
    const d=12+i*2,y=199+14*i
    rect(deep,58-d*.58,y-4,d*1.16,27)
    path([[58-d,y],[58,y-13],[58+d,y],[58,y+6]],deep)
    rect(gold,55,y+4,5,7)
   }
  }
  rect(deep,0,302,240,42);text(publisher,121,323,15,paper,500,185,'serif')
 }else if(k===9){
  rect('#f9f2e6',50,0,190,344)
  text('新课标 · 高考总复习',139,29,15,deep)
  for(let i=0;i<2;i++){
   text(i?'3':'5',41,95+i*72,80,deep,900)
   text(i?'年模拟':'年高考',148,97+i*72,44,ink,800,146,'serif')
  }
  rect(band,48,201,181,32);text('精讲册　·　A 版',140,217,18,paper)
  text(volume,165,284,31,band)
 }else if(k===10){
  text('名 校 模 拟 试 题 汇 编',120,42,17,paper)
  g.save();g.translate(124,131);g.rotate(-.14)
  text('45套',0,0,90,deep,900,215)
  rect('#dd3233',-89,54,181,34);text('6 维解析册',0,71,22,paper);g.restore()
  rect(paper,0,257,240,87)
  text(volume,174,301,22,band);text('□ 真题  □ 模拟',64,302,14,ink)
 }else if(k===11){
  for(let i=0;i<4;i++){
   const pts=[]
   for(let j=0;j<121;j++){
    const a=j*Math.PI/60,r=106-i*23+Math.cos(a*5)*9
    pts.push([120+r*Math.cos(a),167+r*Math.sin(a)])
   }
   path(pts,'',paper,11)
  }
  text(title,120,52,42,ink)
  rect('#19291b',0,271,240,73)
  text(volume,120,309,25,paper)
 }else if(k===12){
  for(let i=0;i<10;i++){
   g.beginPath();g.moveTo(216+i*5,-6);g.lineTo(102+i*5,208)
   g.quadraticCurveTo(78+i*5,253+i*5,130+i*5,253+i*5)
   g.lineTo(247,253+i*5);g.strokeStyle=deep+'94';g.stroke()
  }
  text('高中重点 · 难点突破',100,38,12,paper)
  text(title,81,127,64,paper,700,146,'serif')
  text('同步解读',185,142,19,deep)
  rect(deep,24,235,102,36);text(volume,75,253,21,paper)
 }else if(k===13){
  text('★★★　天 星',90,27,23,gold)
  rect(deep,0,54,240,155)
  text(title,120,121,62,paper,800)
  text(volume,119,178,18,paper);rect(paper,0,252,240,94)
  text('专题训练',119,295,26,band)
 }else if(k===14){
  for(let i=0;i<18;i++){
   g.beginPath();g.ellipse(168,190,89+i*5,46+i*5,-.41,0,Math.PI*2);g.strokeStyle='#d9f5d843';g.stroke()
  }
  text(title,119,108,65,deep,800,211,'serif')
  text('核心方法',120,180,31,paper)
  text(volume,119,284,25,deep)
 }else{
  text('高三年级模拟试题',120,29,17)
  rect(ink,18,45,201,1);rect('#237a92',0,6,29,31);rect('#aaaeb1',4,12,32,6)
  for(let y=65;y<310;y+=85){
   for(let j=0;j<8;j++)rect('#505458',16,y+j*8,200-((y+j*j*11)%45),1.2)
   rect('#ab2623',167,y+41,41,2)
   path([[142,y+32],[149,y+47],[171,y+13]],'','#bb4640',2.3)
  }
 }
 g.restore()
 // 书脊与三面纸边各有专用纹理，避免近看时把封面挤到侧面。
 rect(band,246,0,36,344)
 if(publisher){
  rect(k===1?band:'#7a9283',246,0,36,108)
  vertical('普通高中教科书',17,ink,14,13)
  vertical(title,123,k===1?paper:ink,20,title.length>2?18:28)
  rect('#f1dfbd',246,186,36,47);vertical('必修',199,ink,16,18)
  rect(deep,246,233,36,111);vertical(volume.replace(/.*必修 /,'').split('　')[0].slice(0,3),242,paper,12,12)
  vertical(publisher,282,paper,10,9)
 }else{
  if(k===9)rect(deep,246,50,36,217)
  if(k===13){rect(deep,246,78,36,192);rect(paper,246,270,36,74);vertical('★★★',14,gold,16)}
  if(k===10)rect(paper,246,243,36,101)
  g.save();g.translate(264,161);g.rotate(Math.PI/2)
  text(title,0,0,k===9?22:24,[9,11,15].includes(k)?ink:k===10?deep:paper,800,194)
  g.restore()
  vertical(volume.slice(-2),294,k===13||k===10||k===15?ink:paper,17)
 }
 const round=g.createLinearGradient(246,0,282,0)
 round.addColorStop(0,'#0005');round.addColorStop(.22,'#fff3');round.addColorStop(.63,'#fff0');round.addColorStop(1,'#0005')
 rect(round,246,0,36,344)
 rect('#eeeadd',288,0,31,344)
 for(let i=289;i<319;i+=3)rect('#b9b59f',i,0,1,344)
 rect(band,288,0,2.4,344);rect(band,316,0,3,344)
}
export function bookAtlas(){
 const c=document.createElement('canvas');c.width=W;c.height=H
 const g=c.getContext('2d')
 books.forEach((q,i)=>{
  g.save();g.translate(i%cols*tileW,Math.floor(i/cols)*tileH)
  g.beginPath();g.rect(0,0,tileW,tileH);g.clip()
  cover(g,q,i);g.restore()
 })
 return c
}
export function bookMaterial(){
 const map=new T.CanvasTexture(bookAtlas());map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshLambertMaterial({map,vertexColors:true})
 mat.userData={key:'books',free:true}
 return mat
}

// 一间教室的所有书共享同一张图和一次绘制，楼层复用现有桌椅模板。
export function bookGeometry(layout){
 const p=[],uv=[],idx=[],col=[]
 for(const {id,at:[x,y,z],a,up} of layout){
  const {width,height,thickness}=books[id],ca=Math.cos(a),sa=Math.sin(a)
  function side(left,right,points,shade=1,turn=false){
   const start=p.length/3
   points.forEach(([r,d,f],i)=>{
    const dx=(up?-r*width:d*height)/2,dz=(up?-f*thickness:-r*width)/2
    p.push(x+dx*ca+dz*sa,y+(up?-d*height:f*thickness)/2,z+dz*ca-dx*sa)
    let u=i===1||i===2,v=i>=2
    if(turn)[u,v]=[v,!u]
    uv.push((id%cols*tileW+(u?right:left))/W,1-(Math.floor(id/cols)*tileH+(v?341:3))/H)
    col.push(shade,shade,shade)
   })
   idx.push(start,start+2,start+1,start,start+3,start+2)
  }
  side(2,238,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])
  side(2,12,[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],.86)
  side(247,281,[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]])
  side(289,318,[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]])
  side(289,318,[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],1,true)
  side(289,318,[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],.94,true)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

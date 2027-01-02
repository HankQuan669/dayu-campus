'use strict'
const {bands,labels,contours}=require('./starlight.cjs')
const starlight={paper:'#101931',text:'#f5f1de',second:'#aacee7',grass:'#192d54',tree:'#396377',road:'#6e8da9',water:'#132442',line:'#56779a',building:'#a2b2cd',dark:'#37526e',accent:'#ffcc7c',light:'#183154'}
const fmt=n=>Number(n.toFixed(3)),xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const guide={paper:'#f9f5e9',text:'#103f3a',second:'#356864',grass:'#d4e3c8',tree:'#638e60',road:'#fffdf4',water:'#70bebc',line:'#7b9d88',building:'#cb704e',dark:'#924930',accent:'#b1412b',light:'#fffef2'}
const survey={paper:'#ffffff',text:'#161616',second:'#424242',grass:'#fafafa',tree:'#d9d9d9',road:'#fff',water:'url(#water)',line:'#777',building:'#e5e5e5',dark:'#222',accent:'#1b1b1b',light:'#fff'}
const dusk={paper:'#172c3a',text:'#ffe7bb',second:'#a8c7bd',grass:'#336158',tree:'#588073',road:'#beaa82',water:'#1e455c',line:'#8ca885',building:'#ef9f65',dark:'#69382c',accent:'#f7b461',light:'#153142'}
const rect=(x,y,w,h,f,r=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`
const circle=(x,y,r,f,stroke='none',width=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${stroke}" stroke-width="${width}"/>`
const line=(x,y,u,v,color,t=1,extra='')=>`<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${color}" stroke-width="${t}" ${extra}/>`
const text=(x,y,t,size,col,bold=500,align='start',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" font-weight="${bold}" fill="${col}" ${extra}>${xml(t)}</text>`
const group=(x,y,a=0)=>`<g transform="translate(${fmt(x)},${fmt(y)}) rotate(${fmt(a)})">`
const path=(points,color,d=0)=>`<path d="M${points.map(a=>a.map(fmt).join(' ')).join('L')}${d?'':'Z'}" fill="${d?'none':color}" stroke="${d?color:'none'}" stroke-width="${d}"/>`
const variant={
 guide:{label:'校园导览图',caption:'按图中的编号，找回熟悉的地方',key:'CAMPUS GUIDE',palette:guide},
 survey:{label:'踏勘记录图',caption:'对照现场，标出站位和拍摄方向',key:'FIELD NOTES',palette:survey},
 stars:{label:'观星地图',caption:'从灯下走到操场，再抬头看一眼',key:'NIGHT SKY',palette:starlight},
 dusk:{label:'暮色校园',caption:'日落以后，教室的灯一盏盏亮起来',key:'AFTER CLASS',palette:dusk}
}
function mapSheet(data,style,glow){
 const {label,caption,key,palette:c}=variant[style]
 const old=data.site==='old',stars=style==='stars',dark=style==='dusk'||stars,bw=style==='survey'
 const [x0,z0,x1,z1]=data.bounds,tw=1016,th=dark?1178:1014
 const k=fmt(Math.min((tw-42)/(x1-x0),(th-42)/(z1-z0))),ox=fmt(560-(x1+x0)*k/2),oy=fmt(196+th/2-(z1+z0)*k/2)
 const xy=([x,z])=>[fmt(ox+x*k),fmt(oy+z*k)]
 const title=data.name+'  ·  '+label,subtitle=old?'建桂街':'庾岭大道'
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="1584" viewBox="0 0 1120 1584" role="img" aria-labelledby="mapTitle"><title id="mapTitle">大余中学 · ${title}</title><defs>
 <clipPath id="crop"><rect x="52" y="196" width="${tw}" height="${th}" rx="4"/></clipPath>
 <pattern id="water" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="white"/><path d="M0 7L7 0" stroke="#949494" stroke-width=".65"/></pattern>
 <pattern id="grid" x="${ox}" y="${oy}" width="${k*50}" height="${k*50}" patternUnits="userSpaceOnUse"><path d="M0 ${k*50}V0H${k*50}" stroke="${c.second}" stroke-width="1.6" stroke-dasharray="2 5" fill="none"/></pattern>
 <radialGradient id="glow"><stop stop-color="#ffbe61" stop-opacity=".38"/><stop offset="1" stop-color="#ffbe61" stop-opacity="0"/></radialGradient>
 </defs><g font-family="Microsoft YaHei,PingFang SC,Noto Sans CJK SC,sans-serif" stroke-linejoin="round" stroke-linecap="round">`
 s+=rect(0,0,1120,1584,c.paper)+line(52,46,1068,46,c.line,2)+line(52,46,204,46,c.accent,6)
 s+=text(52,83,'江西省大余中学     /     '+subtitle,22,c.second,600)+text(1068,83,key+'    '+(old?'01':'02'),17,c.second,700,'end','letter-spacing="3"')
 s+=text(49,152,stars?title:dark?(old?'建桂街的傍晚':'庾岭大道的傍晚'):title,54,c.text,800,'start','letter-spacing="3"')+text(1067,148,caption,22,c.second,500,'end')
 s+='<g clip-path="url(#crop)">'+rect(52,196,tw,th,stars?'#101e38':dark?'#152c3c':bw?'#fff':'#e9ecdf')
 s+=group(ox,oy)+`<g transform="scale(${k})">`
 s+=path(data.edge,c.grass)+path([...data.edge,data.edge[0]],c.line,.94)
 if(stars){
  const clip=data.edge.map(p=>p.map(fmt).join(',')).join(' ')
  s+='<clipPath id="grounds"><polygon points="'+clip+'"/></clipPath>'
  s+='<g clip-path="url(#grounds)">'+path(data.edge,bands[0])+contours(data,glow)+'</g><g opacity=".35">'
 }
 for(const p of data.plan.slice().sort((a,b)=>a.layer-b.layer)){
  if(p.pts){
   if(!p.w){
    s+=path(p.pts,p.paint==='#8bcac8'?c.water:bw?'#e8e8e8':dark?'#344f51':p.paint)
   }else{
    s+=path(p.pts,c.line,p.w+.54)+path(p.pts,p.layer<3?c.road:c.line,p.w)
   }
   continue
  }
  if(!p.w||!p.d)continue
  const building=p.layer>=4,green=['#94af75','#59924d','#8caa6b','#90b878','#8ea362','#8ba354'].includes(p.paint)
  const roof=building&&!green&&p.w>4&&p.d>4&&p.round<5
  const fill=green?c.tree:building?(p.layer>=5?c.dark:c.building):bw?'#eee':dark?(p.paint==='#d66f5d'?'#be6846':p.layer<3?'#8b856f':'#48766e'):p.paint
  s+=group(...p.x,-p.r*180/Math.PI)
  if(building&&!bw)s+=rect(-p.w/2+1.16,-p.d/2+1.86,p.w,p.d,dark?'#162e32':'#9aa78c',p.round)
  s+=rect(-p.w/2,-p.d/2,p.w,p.d,fill,p.round,`stroke="${building?c.dark:c.line}" stroke-width="${building?.48:.24}"`)
  if(roof&&!stars){
   s+=line(-p.w/2+.5,-p.d/2+.57,p.w/2-.5,-p.d/2+.57,bw?'#555':dark?'#ffcf94':'#ffe5ca',.63)
   if(dark&&p.w>8)for(let i=-p.w/2+1.1;i<p.w/2-1;i+=3.28){
    s+=rect(i,p.d/2-.6,1.86,1.18,'#ffdf8f')
   }
  }
  s+='</g>'
 }
 if(!stars)for(let [x,z,r] of data.trees){
  r=fmt(Math.max(1.25,Math.min(4.2,r*.58)));x=fmt(x);z=fmt(z)
  if(!bw)s+=circle(x+.7,z+.77,r,dark?'#254740':'#adc397')
  s+=circle(x,z,r,c.tree,bw?'#808080':dark?'#669480':'#f5f5d5',.42)
  if(!bw)s+=circle(x-.33*r,z-.33*r,r*.44,dark?'#739781':'#85ae72')
 }
 if(stars)s+='</g>'
 s+='</g></g>'
 if(bw){
  s+=rect(52,196,tw,th,'url(#grid)',0,'opacity=".53"')
  for(let x=Math.ceil(x0/50)*50;x<=x1;x+=50){
   const [u]=xy([x,0]);s+=text(u,218,x,15,c.second,600,'middle')
  }
  for(let z=Math.ceil(z0/50)*50;z<=z1;z+=50){
   const [,v]=xy([0,z]);s+=text(60,v+5,z,15,c.second,600)
  }
 }
 const ids=old?['east','sculpt','mei','ying','li','guang','tree','lab1','general','library','lab2','south','court','track','fort','dining','dorm','river']:['main','rock','clock','office','west','westclass','eastwing','eclass','emei','academy','sports','stand','court','food','res']
 const points=ids.map(id=>data.places.find(p=>p.id===id))
 if(stars){
  const spots=old?[
   [-78,-217,'田径场'],[0,-182,'章水河畔'],[-84,-142,'古城墙'],[24,-78,'食堂'],[-119,-85,'篮球场'],[-8,-8,'教学楼'],[-16,33,'图书馆'],[182,-9,'东大门'],[-44,87,'南大门']
  ]:[
   [-38,-419,'山坡'],[-132,-313,'食堂'],[-8,-321,'宿舍'],[-53,-226,'道源书院'],[-190,-209,'篮球场'],[-191.2,-62,'田径场'],[0,-117,'办公楼'],[94,-85,'教学楼'],[0,-22,'校门广场']
  ]
  for(const [u,v,name] of spots){
   const [x,y]=xy([u,v]),w=22*name.length+24,isDim=glow(data.site,u,v)<.14
   if(isDim){
    s+=group(x,y)+'<path fill="#fff0ac" d="M0 -19Q2 -2 16 0Q2 2 0 19Q-2 2 -16 0Q-2 -2 0 -19"/>'+circle(-15,-14,2.5,'#eefffd')+circle(14,9,2,'#eefffd')+'</g>'
   }else s+=circle(x,y,5.7,c.paper,'#fcebc3',2)
   const ty=y+(isDim?20:10)
   s+=rect(x-w/2,ty,w,33,c.paper,8,'fill-opacity=".91"')+text(x,ty+23,name,20,isDim?'#fff0ac':c.text,600,'middle')
  }
 }else if(!dark){
  points.forEach(({x,z},i)=>{
   const [u0,v0]=xy([x,z])
   const offset=old&&points[i].id==='tree'
   const u=u0+(offset?6:0),v=v0-(offset?18:0)
   if(offset)s+=circle(u0,v0,2.6,c.text)+line(u0,v0,u,v,c.text,2)
   s+=circle(u,v,16.8,c.text,c.light,2.5)+text(u,v+6.2,String(i+1).padStart(2,'0'),17,c.light,700,'middle')
  })
 }else{
  const captions=(old?['track','fort','dining','li','ying','east','library','south']:['res','food','academy','sports','office','clock','westclass','emei','main']).map(id=>points.find(p=>p.id===id))
  for(const p of captions){
   const [x,y]=xy([p.x,p.z])
   const dx=p.x>x1-51?-24:24,w=20*p.name.length+22
   s+=circle(x,y,46,'url(#glow)')+circle(x,y,5,'#ffe8a2','#fff6cf')
   const u=x+dx-(dx<0?w:0),v=y-32
   s+=line(x,y,x+dx,v+15,c.accent,1.4)+rect(u,v,w,31,'#142b38',4,'stroke="#be9d6b" stroke-width=".75"')
   s+=text(u+w/2,v+22,p.name,19,c.text,500,'middle')
  }
  const [u,v]=[812,319]
  s+=circle(u,v,83,'url(#glow)')+circle(u,v,23,'#ffdf9d')+circle(u+10,v-8,21,'#1a3140')
 }
 s+='</g>'+rect(52,196,tw,th,'none',4,`stroke="${c.line}" stroke-width="1.5"`)
 // 图面上方对应模型 -Z，北箭头和漫游中的指南针使用同一偏角。
 s+=group(975,300,data.northDegrees)+circle(0,0,51,c.paper,c.line,1.45)
 s+=path([[0,-25],[-12,22],[0,13]],c.text)+path([[0,-25],[12,22],[0,13]],c.accent)+text(0,-31,'N',16,c.text,700,'middle')+'</g>'
 s+=group(100,300)+rect(-15,-30,k*100+36,64,c.paper,4)
 for(let n=0;n<4;n++)s+=rect(25*n*k,0,k*25,9,n%2?c.paper:c.text,0,`stroke="${c.text}" stroke-width="1"`)
 s+=text(0,-9,'0',15,c.text,600)+text(k*50,-9,'50',15,c.text,600,'middle')+text(k*100,-9,'100 m',15,c.text,600,'end')+'</g>'
 if(stars){
  labels.forEach((label,i)=>{
   const x=53+i*257
   s+=rect(x,1413,28,18,bands[i],5,'stroke="#bdd5df" stroke-width=".65"')+text(x+38,1429,label,18,c.text,600)
  })
  s+=text(53,1482,'漫游内的灯光分区  /  '+(old?'建桂街':'庾岭大道')+'　·　按模型预设，未测量真实照度。',19,c.second)
  s+=text(1068,1482,'晴夜看星，先找 ✦',19,c.accent,600,'end')
 }else if(!dark){
  s+=text(53,1251,bw?'图上每格约 50 米':'地点索引',22,c.text,750)
  s+=text(1068,1251,bw?'日期 ____________　站位 ____________　朝向 ____________':'位置与距离按漫游模型绘制',18,c.second,500,'end')
  points.forEach((p,i)=>{
   const x=55+Math.floor(i/6)*342,y=1295+(i%6)*36
   s+=text(x,y,String(i+1).padStart(2,'0'),18,c.accent,700)+text(x+44,y,p.name,21,c.text,600)
   if(bw)s+=line(x+52+p.name.length*22,y+2,x+283,y+2,c.line,.8)
  })
 }else{
  s+=text(52,1436,old?'从怀朴大道走过去，你还认得自己那扇窗吗？':'从校门出发，去操场看最后一抹晚霞。',30,c.text,650)
  s+=text(54,1480,data.name+'  /  '+data.epoch+'     ·     大余中学双校区漫游',20,c.second)
 }
 s+=line(52,1513,1068,1513,c.line,1.5)+text(52,1551,'DayuCampus   ·   CC BY 4.0',18,c.second,600)+text(1068,1551,'dayucampus.github.io/dayu-campus/',18,c.second,600,'end')
 return s+'</g></svg>'
}
module.exports={mapSheet,variant}

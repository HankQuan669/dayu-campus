import {asBlob,readyPrint,withFooter,downloadBlob,photoArea,footer} from '../camera/print.js'
import {letters,answerLayout,perLine,baseRows,warning} from './grid.cjs'
import {emptySpace,legend,bitmap} from './picture.js'
import {decode} from '../camera/negative.cjs'
import {chineseDay} from './day.cjs'

const song='"STZhongsong","Songti SC","SimSun","Noto Serif CJK SC",serif'
const kai='"STKaiti","KaiTi","FangSong","Songti SC","SimSun",serif'
const green='#155649',ink='#2a302b',vermilion='#a44134'
function label(g,text,x,y,size,alignment='left',color=green,font=song,max=4000){
 g.font=size+'px '+font;g.textAlign=alignment;g.textBaseline='middle';g.fillStyle=color
 g.fillText(text,x,y,max)
}
function rule(g,x,y,x1,y1,color='#baa982',line=2){
 g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.lineWidth=line;g.strokeStyle=color;g.stroke()
}
function autograph(g,row,x,y,w,size,exam=false){
 const text=[row.alias?.trim(),row.year?.trim()].filter(Boolean).join('　')
 const day=row.writtenOn||row.publishedOn||row.date
 const dayText=day?(row.writtenOn?'':row.publishedOn?'首发于 ':'收录于 ')+(exam?chineseDay(day):day.replaceAll('-',' · ')):row.credit
 const mask=row.hiddenName
 if(!mask)label(g,text,x,y,size,'right',ink,kai,w)
 else{
  const suffix=row.year?.trim()?'　'+row.year.trim():''
  g.save()
  g.font=size+'px '+kai
  const length=g.measureText(mask.surname+suffix).width+mask.size*size
  g.translate(x,y);g.scale(Math.min(1,w/length),1)
  label(g,mask.surname,-length,0,size,'left',ink,kai)
  const right=-g.measureText(suffix).width
  g.fillStyle='#989b98'
  for(let i=0;i<mask.size;i++)g.fillRect(right-(i+.9)*size,-.43*size,.78*size,.86*size)
  if(suffix)label(g,suffix,0,0,size,'right',ink,kai)
  g.restore()
 }
 if(dayText)label(g,dayText,x,y+(text?1.45:0)*size,size*.76,'right','#6f604b',song,w)
}
function page(w,h,fill){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 g.fillStyle=fill;g.fillRect(0,0,w,h)
 return {c,g}
}
function note(row,color,withPhoto=false){
 const w=1340
 const {c,g}=page(w,w,withPhoto?'transparent':'#fffdf4')
 const layer=(x,y,k)=>{
  g.fillStyle=k
  g.beginPath();g.roundRect(x,y,1200,1186,9);g.fill()
 }
 g.save()
 g.shadowBlur=28;g.shadowOffsetY=10;g.shadowColor='#47280d30'
 layer(76,94,'#d2bf9f');g.restore()
 layer(74,87,'#eee0bb');layer(72,80,'#cdbda1');layer(70,73,color)
 label(g,row.series||'余 中 寄 语',151,159,34,'left',green,song)
 label(g,'便 笺',1185,159,33,'right',green)
 rule(g,150,221,1190,221,'#80492549')
 const title=letters((row.title||'').trim()),heading=Math.ceil(title.length/16)
 const max=row.dense?16:12,rows=row.dense?10:6,dx=1032/max,dy=(795-heading*56)/rows
 // 短句靠近纸心，较长的信自然排满，不改变作者主动换行的位置。
 const used=row.body.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(letters(line).length/max)),0)
 const offset=Math.max(0,(rows-used)*dy*.42)
 for(let i=0;i<heading;i++){
  const part=title.slice(i*16,(i+1)*16)
  label(g,part.join(''),670,280+56*i+offset,46,'center',vermilion,song,1055)
 }
 let x=0,y=0
 for(const a of letters(row.body)){
  if(a==='\n'){x=0;y++;continue}
  if(x===max){x=0;y++}
  if(y>=rows)throw Error('便签已经写满，请转到答题卡保存。')
  label(g,a,154+(x+.5)*dx,240+heading*56+(y+.5)*dy+offset,Math.min(dx*.82,dy*.79),'center',ink,kai,dx-1)
  x++
 }
 autograph(g,row,1186,1087,1030,44)
 return c
}
// 按阅读页的方格、栏距和密封线导出。单栏随最后一行收纸，跨栏沿用每栏 25 行。
function letter(row){
 const {lines,head,rows,panels}=answerLayout(row.body,(row.title||'').trim())
 const cell=42,pitch=56,span=perLine*cell,stride=714,top=71
 const bottom=top+(rows-1)*pitch+cell,width=805+stride*(panels-1),height=bottom+139
 const scale=panels===1?1.8:panels===2?1.45:1.2
 const {c,g}=page(Math.round(width*scale),Math.round(height*scale),'#fcfaf1')
 g.scale(scale,scale)
 const wash=g.createLinearGradient(0,0,width,height)
 wash.addColorStop(0,'#fffef9');wash.addColorStop(.55,'#fbfaf3');wash.addColorStop(1,'#fffdf7')
 g.fillStyle=wash;g.fillRect(0,0,width,height)
 g.strokeStyle='#dbd5c3';g.lineWidth=1;g.strokeRect(.5,.5,width-1,height-1)
 rule(g,23,18,23,height-18,'#d6d0c5',.9)
 for(const [i,ch] of [...'密封线'].entries())label(g,ch,37,top+(bottom-top)*(.23+.27*i),15,'center','#554e42',song)
 const prompt='请在答题区域内作答，超出答题区域的答案无效'
 for(let p=0;p<panels;p++){
  const x=101+p*stride,center=x+span/2
  g.fillStyle='#201f1c'
  for(let i=0;i<31;i++)g.fillRect(x-6+i*(span-9)/30,i===0||i===30?21:24,i===0||i===30?21:12,i===0||i===30?12:8)
  for(const u of [x-6,x+span-15])g.fillRect(u,bottom+39,21,12)
  g.lineWidth=1;g.strokeStyle='#e99283'
  g.beginPath();g.roundRect(x-33,top-33,span+66,bottom-top+66,13);g.stroke()
  g.strokeStyle='#635e55';g.strokeRect(x-23,top-14,span+46,bottom-top+28)
  for(const y of [top-22,bottom+23])label(g,prompt,center,y,16,'center','#ba3828',song)
  label(g,panels===1?'语文　作文':'语文　第 '+(p+1)+' 栏（共 '+panels+' 栏）',center,bottom+49,15,'center','#3d3935')
  for(let r=0;r<rows;r++){
   const y=top+pitch*r,n=p*baseRows+r,line=lines[n]||[]
   g.fillStyle='#fffef8';g.fillRect(x,y,span,cell)
   g.strokeStyle='#dfa39b';g.lineWidth=1.1;g.strokeRect(x,y,span,cell)
   for(let k=1;k<perLine;k++)rule(g,x+k*cell,y,x+k*cell,y+cell,'#e0b1ab',1)
   const shift=n<head?Math.floor((perLine-line.length)/2):0
   for(const [i,ch] of line.entries()){
    const title=n<head
    const color=row.masked&&ch.text==='■'?'#989b98':title?'#8d3f2d':ch.red?'#b8544d':'#24221e'
    label(g,ch.text,x+(i+shift+.5)*cell,y+cell*.55,title?33:34,'center',color,title?song:kai,cell-2)
   }
   const first=(n-head)*perLine,mark=Math.floor(first/100+1)*100
   if(first>=0&&mark<=first+perLine&&mark<=warning){
    label(g,'▲'+mark,x+(mark-first)*cell-1,y+cell+7,11.5,'right',mark===800?vermilion:'#403c32',song)
   }
  }
 }
 if(row.series)label(g,row.series,72,bottom+91,16,'left',green,song,width*.34)
 const room=width*(row.series ? .53 : .82)
 autograph(g,row,width-45,bottom+82,room,23,true)
 return c
}
// 拍立得边缘以照片宽度为单位。保留原取景比例，只有本机保存过的成片需要拆掉旧的校徽页脚。
function printOn(g,image,crop,q,x,y,width,angle,tape=true){
 const {pad,w,h}=crop
 const border=width*.029,dw=width-2*border,dh=dw*h/w
 const height=border+dh+width*.103
 g.save()
 g.translate(x,y);g.rotate(angle);g.translate(-width/2,-height/2)
 g.save()
 g.shadowColor='#33251546';g.shadowOffsetX=width*.002;g.shadowOffsetY=width*.012;g.shadowBlur=width*.021
 g.fillStyle='#fffefa';g.fillRect(0,0,width,height)
 g.restore()
 g.strokeStyle='#c7c0ae77';g.lineWidth=Math.max(1,width/950)
 g.strokeRect(0,0,width,height)
 g.imageSmoothingQuality='high'
 g.drawImage(image,pad,pad,w,h,border,border,dw,dh)
 label(g,q?legend(q):'余 中 · 随 信 风 景',width/2,height-width*.051,width*.042,'center','#4a534a',song,dw*.91)
 if(tape){
  g.translate(width/2,0);g.rotate(-.082)
  g.fillStyle='#ebdcaddb';g.fillRect(-width*.175,-width*.033,width*.35,width*.066)
  rule(g,-width*.175,width*.032,width*.175,width*.032,'#ccbc935c',1)
 }
 g.restore()
}
function combine(c,image,row,slip){
 const crop=row.publicShot?{pad:0,w:image.width,h:image.height}:photoArea(image)
 const aspect=crop.w/crop.h,q=decode(row.publicShot||row.localShot)
 const ratio=.132+.942/aspect
 const {width:W,height:H}=c
 const layout=!slip&&answerLayout(row.body,row.title)
 const slot=layout&&emptySpace(layout.lines.length,aspect)
 if(slot){
  const {p,width,used}=slot
  const scale=W/(805+714*p)
  printOn(c.getContext('2d'),image,crop,q,(101+714*p+315)*scale,
   (71+56*(used+baseRows)/2-5)*scale,630*scale*width,.048)
  return c
 }
 // 横图藏在便签下沿，竖图斜靠右侧。底边按旋转后的包围盒留出阴影。
 const side=aspect<.9
 const margin=W*.036
 const width=side?Math.min(.84*W,Math.max(H,W*.9)/ratio):Math.min(W*(slip?.79:.88),1480)
 const height=width*ratio
 const angle=side?.049:-.056
 const dw=width*Math.cos(angle)+height*Math.abs(Math.sin(angle))
 const dh=height*Math.cos(angle)+width*Math.abs(Math.sin(angle))
 const gap=slip?-(side?.052:.07)*W:margin
 const wide=side?W+gap+dw:W
 const tall=side?Math.max(H,dh):H+dh+gap
 const scale=Math.min(1,3540/wide,3510/tall)
 const {g,c:dst}=page(Math.ceil((wide+margin)*scale),Math.ceil((tall+margin)*scale),'#f4f1e9')
 g.scale(scale,scale)
 g.translate(margin/2,margin/2)
 g.save()
 if(!slip){g.shadowColor='#23190620';g.shadowBlur=margin*.35;g.shadowOffsetY=margin*.15}
 if(!slip)g.drawImage(c,0,(side?tall-H:0)/2)
 g.restore()
 printOn(g,image,crop,q,side?W+gap+dw/2:W/2,side?tall/2:H+gap+dh/2,width,angle,!slip)
 if(slip)g.drawImage(c,0,(side?tall-H:0)/2)
 return dst
}
export async function saveLetter(row,slipColor,picture){
 if(!row.body.trim())throw Error('请先写几句话。')
 await readyPrint()
 let c=slipColor?note(row,slipColor,!!picture):letter(row)
 if(picture){
  const image=await bitmap(picture)
  try{c=combine(c,image,row,!!slipColor)}
  finally{image.close?.()}
 }
 return downloadBlob(await asBlob(withFooter(c,row.publicShot)),'余中寄语 · '+(slipColor?'便签':'答题卡')+' · '+(row.writtenOn||row.publishedOn||row.date||'留念')+'.png')
}

// 小笺沿用等候页的留白、字标和字形。把标点留在上一行，末行尽量不落单字。
export async function saveShort(row,brand){
 await readyPrint()
 await brand.decode()
 const {c,g}=page(1580,958,'#f0f2f1')
 g.fillStyle='#fff';g.beginPath();g.roundRect(20,20,1540,918,64);g.fill()
 g.drawImage(brand,1226,40,296,296*brand.naturalHeight/brand.naturalWidth)
 const text=letters(row.body),lines=[]
 const close=/^[，。！？、；：”’…）》]/u,open=/^[（“‘《]/u
 while(text.length){
  let end=Math.ceil(text.length/Math.ceil(text.length/17))
  if(end<text.length){
   for(let i=end;i>=end-3&&i>=1;i--)if(close.test(text[i-1])){end=i;break}
   if(open.test(text[end-1]))end--
   while(end<text.length&&close.test(text[end]))end++
  }
  lines.push(text.splice(0,Math.max(1,end)).join(''))
 }
 const size=lines.length<=2?76:68,step=size*1.78
 for(const [i,line] of lines.entries())label(g,line,790,497+(i-(lines.length-1)/2)*step,size,'center','#262828',song,1324)
 return downloadBlob(await asBlob(withFooter(c)),'余中小笺 · ChatGPT · '+row.key.slice(4)+'.png')
}

// 与白底阅读页共用问题、字标和手册封面。先量正文，再生成单张连续长图。
const sans='-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif'
function linesOf(g,text,max){
 const lines=[],close=/^[，。？、！…：；」’”）】》〉％,.!?)]$/u,open=/^[（「‘“【《〈(]$/u
 for(const para of text.split('\n')){
  let chars=letters(para)
  if(!chars.length)lines.push('')
  while(chars.length){
   let left=1,right=chars.length
   while(left<right){
    const cut=Math.ceil((left+right)/2)
    if(g.measureText(chars.slice(0,cut).join('')).width<=max)left=cut
    else right=cut-1
   }
   if(left<chars.length){
    while(left>1&&(open.test(chars[left-1])||close.test(chars[left])))left--
    const run=chars.slice(0,left).join('').match(/[A-Za-z0-9]{1,15}$/)?.[0]
    if(run&&left>run.length&&/^[A-Za-z0-9]$/.test(chars[left]))left-=run.length
   }
   lines.push(chars.splice(0,left).join(''))
  }
 }
 return lines
}
export async function saveEdition(r,status,layout){
 if(!layout?.brand)return saveLetter({series:'致 余 中 校 友　 /　特别来信',title:r.title,alias:r.name,year:r.role,publishedOn:r.publishedOn,body:r.paragraphs.join('\n')})
 const {brand,question,files}=layout
 const cards=[...files.querySelectorAll('.filePreview')].map(link=>({
  img:link.querySelector('img'),type:link.querySelector('i')?.textContent,
  title:link.querySelector('b').textContent,tip:link.querySelector('small').textContent
 }))
 await Promise.all([readyPrint(),brand.decode(),...cards.map(o=>o.img?.decode())])
 const width=1440,margin=96,content=width-2*margin,step=55,size=31
 const canvas=document.createElement('canvas')
 const measure=canvas.getContext('2d',{alpha:false})
 if(!measure)throw Error('暂时无法排版，请稍后重试。')
 measure.font=size+'px '+sans
 const paragraphs=r.paragraphs.map(p=>linesOf(measure,p,content-4))
 const bodyHeight=paragraphs.reduce((n,lines)=>n+lines.length*step+29,0)
 const top=370,sign=top+bodyHeight+14,attachments=sign+203
 const bottom=attachments+Math.ceil(cards.length/2)*168+36,height=bottom+167
 async function paint(scale){
  canvas.width=Math.floor(width*scale)
  canvas.height=Math.ceil(height*canvas.width/width)
  const g=canvas.getContext('2d',{alpha:false})
  if(!g)throw Error('无法创建长图。')
  const t=canvas.width/width
  const put=(text,x,y,size,weight=400,color='#202122',align='left',max=content)=>{
   g.font=weight+' '+size+'px '+sans;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color
   g.fillText(text,x,y,max)
  }
  const rounded=(x,y,w,h,r,color,border=false)=>{
   g.beginPath();g.roundRect(x,y,w,h,r)
   if(border){g.strokeStyle=color;g.lineWidth=2;g.stroke()}
   else {g.fillStyle=color;g.fill()}
  }
  g.save()
  g.scale(t,t)
  g.fillStyle='#fff';g.fillRect(0,0,width,height+2)
  g.drawImage(brand,margin-28,18,286,286*brand.naturalHeight/brand.naturalWidth)
  put(r.publishedOn.replace(/-/g,' . '),width-margin,63,25,400,'#636664','right')
  rule(g,margin,125,width-margin,125,'#e4e5e5')
  rounded(width-margin-206,167,206,80,40,'#f2f2f2')
  put(question.textContent,width-margin-103,207,30,400,'#191919','center',175)
  put(r.title,margin,301,46,650,'#111')
  let y=top
  for(const [i,lines] of paragraphs.entries()){
   if(i%16===0){
    status('正在排版 · 第 '+(i+1)+' / '+paragraphs.length+' 段')
    await new Promise(done=>setTimeout(done,0))
   }
   for(const line of lines){put(line,margin,y,size);y+=step}
   y+=29
  }
  put(r.name,margin,sign,32,650)
  put(r.role,margin,sign+54,26,400,'#646664')
  put('随信附件',margin,attachments-45,28,600)
  for(const [i,card] of cards.entries()){
   const w=(content-24)/2,x=margin+(i%2)*(w+24),y=attachments+Math.floor(i/2)*168
   rounded(x,y,w,146,22,'#e1e3e3',true)
   if(card.img){
    const h=106
    g.drawImage(card.img,x+24,y+20,h*card.img.naturalWidth/card.img.naturalHeight,h)
   }else{
    const sheet=card.type==='XLSX'
    rounded(x+24,y+28,78,90,12,sheet?'#e6f2ed':'#f9e9e5')
    put(card.type,x+63,y+73,21,650,sheet?'#216752':'#9c4030','center',66)
   }
   put(card.title,x+126,y+53,29,550,'#222','left',w-149)
   put(card.tip,x+126,y+99,24,400,'#666','left',w-149)
  }
  rule(g,margin,bottom,width-margin,bottom,'#e4e5e5')
  g.restore()
  const start=Math.round(bottom*t)+2
  footer(g,canvas.width,start,canvas.height-start,Math.round((margin-22)*t),true)
  status('正在保存白底长图…')
  return asBlob(canvas)
 }
 // 控制总像素，给限制长边的手机保留低内存重试。不会把五张截图同时留在内存。
 const scale=Math.min(1,14900/height,Math.sqrt(14_500_000/(width*height)))
 let blob
 try{
  try{blob=await paint(scale)}
  catch{blob=await paint(Math.min(scale*.75,8000/height))}
 }finally{canvas.width=canvas.height=1}
 return downloadBlob(blob,r.name+' · '+r.title+' · 白底长图.png')
}

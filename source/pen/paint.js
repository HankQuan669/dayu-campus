// 坐标按板面归一化。每块板只保存笔画，原板书仍来自对应教室的字形图集。
const fade=[1,.77,.54,.33,.15,0]
export function wet(age){
 return age<150000?0:Math.min(5,1+Math.floor((age-150000)/60000))
}
export const fresh=(ops,now=Date.now())=>ops.filter(a=>a[0]!=='water'||wet(now-a[3])<5)
export const dimension=(board,h=576)=>[Math.round(h*board.width/board.height),h]
export function blank(board,h){
 const c=document.createElement('canvas')
 ;[c.width,c.height]=dimension(board,h)
 return c
}
export function backing(canvas,board){
 const {width:w,height:h}=canvas,g=canvas.getContext('2d')
 g.fillStyle=board.water?'#c6c0b4':board.side?'#272b2a':'#244940'
 g.fillRect(0,0,w,h)
 const wash=g.createLinearGradient(0,0,w,h)
 for(const [u,c] of [[0,'#fff1'],[.42,'#fff0'],[.82,'#0001'],[1,'#302a280a']])wash.addColorStop(u,c)
 g.fillStyle=wash;g.fillRect(0,0,w,h)
 let seed=386
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<(board.water?14500:500);i++){
  const x=rand()*w,y=rand()*h
  if(board.water){
   g.fillStyle=i%2?'#46362620':'#fff6e230'
   g.fillRect(x,y,rand()*3,rand()*3)
  }else{
   g.strokeStyle=i%2?'#e6efdf06':'#121b1a08'
   g.lineWidth=rand()*27
   g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*151,y+(rand()-.48)*107);g.stroke()
  }
 }
 const glow=g.createLinearGradient(0,0,0,h)
 glow.addColorStop(0,'#0002');glow.addColorStop(.045,'#0000');glow.addColorStop(.965,'#0000');glow.addColorStop(1,'#0001')
 g.fillStyle=glow;g.fillRect(0,0,w,h)
}
export function original(g,b){
 const {width:w,height:h}=g.canvas
 g.clearRect(0,0,w,h)
 for(const print of b.prints||[]){
  if(!print.source)continue
  const {x,y,s,source:{atlas,pixels}}=print
  g.drawImage(atlas.image,...pixels,x*w,y*h,s.w*w/b.width,s.h*h/b.height)
 }
}
function chalkText(g,str,size,x,y){
 const {width:w,height:h}=g.canvas
 const rows=str.split('\n').filter((_,i)=>i<12)
 g.textBaseline='middle'
 const font=n=>n+'px KaiTi, STKaiti, FangSong, "Kaiti SC", serif'
 g.font=font(size)
 const longest=Math.max(1,...rows.map(s=>g.measureText(s).width))
 size*=Math.min(1,(w-16)/longest,(h-16)/(rows.length*1.28*size))
 g.font=font(size)
 const lineHeight=size*1.28
 const base=Math.max(8,Math.min(y-lineHeight*.5,h-8-lineHeight*rows.length))
 const left=Math.max(8,Math.min(x,w-8-Math.max(...rows.map(s=>g.measureText(s).width))))
 rows.forEach((s,i)=>g.fillText(s,left,base+lineHeight*(i+.5),w-16))
}
export function stroke(g,op,now=Date.now()){
 const [tool,weight,v,value]=op,{width:w,height:h}=g.canvas
 if(tool==='clean'){g.clearRect(0,0,w,h);return}
 const water=tool==='water',size=weight*h/1000,x=i=>v[i]*w/4095,y=i=>v[i+1]*h/4095
 g.save()
 g.fillStyle=g.strokeStyle=water?'#332c22':'#fffef6'
 g.lineCap=g.lineJoin='round'
 g.lineWidth=size
 if(tool==='type')chalkText(g,value,size,x(0),y(0))
 else if(water){
  // 落笔稍重，行笔按速度收放，最后一段提锋。整个笔画完成后再整体调透明度。
  const opacity=fade[wet(now-value)]
  if(opacity){
   const mask=waterMask(g.canvas)
   let l=w,rgt=0,top=h,bottom=0
   for(let i=0;i<v.length;i+=2){
    l=Math.min(l,x(i));rgt=Math.max(rgt,x(i));top=Math.min(top,y(i));bottom=Math.max(bottom,y(i))
   }
   // 每一笔只重画包围笔尖的那一小片，老水迹不参与本笔的混合。
   const sx=Math.max(0,Math.floor(l-size-1)),sy=Math.max(0,Math.floor(top-size-1))
   const sw=Math.min(w,Math.ceil(rgt+size+1))-sx,sh=Math.min(h,Math.ceil(bottom+size+1))-sy
   mask.clearRect(sx,sy,sw,sh)
   mask.beginPath()
   let r=size*.37
   for(let i=0;i<v.length;i+=2){
    const xx=x(i),yy=y(i)
    if(i){
     const dx=xx-x(i-2),dy=yy-y(i-2),d=Math.hypot(dx,dy)||1
     const next=Math.max(.85,size*Math.max(.22,.55-d/h*1.8)*Math.min(1,.17+(v.length-i-2)/9))
     const a=dy/d,b=-dx/d
     mask.moveTo(xx-dx+a*r,yy-dy+b*r)
     mask.lineTo(xx+a*next,yy+b*next)
     mask.lineTo(xx-a*next,yy-b*next)
     mask.lineTo(xx-dx-a*r,yy-dy-b*r)
     mask.closePath()
     r=next
    }
    mask.moveTo(xx+r,yy);mask.arc(xx,yy,r,0,Math.PI*2)
   }
   mask.fill()
   g.globalAlpha=opacity*.76
   g.drawImage(mask.canvas,sx,sy,sw,sh,sx,sy,sw,sh)
  }
 }else{
  if(tool==='rub')g.globalCompositeOperation='destination-out'
  g.beginPath();g.moveTo(x(0),y(0))
  if(v.length===2)g.lineTo(x(0)+.01,y(0))
  for(let i=2;i<v.length;i+=2){
   if(i+2===v.length)g.lineTo(x(i),y(i))
   else g.quadraticCurveTo(x(i),y(i),(x(i)+x(i+2))*.5,(y(i)+y(i+2))*.5)
  }
  g.stroke()
 }
 g.restore()
}
let mask
function waterMask({width,height}){
 if(!mask)mask=document.createElement('canvas').getContext('2d')
 if(mask.canvas.width!==width||mask.canvas.height!==height){mask.canvas.width=width;mask.canvas.height=height}
 mask.fillStyle='#32291d'
 return mask
}
export function paint(canvas,board,ops,now=Date.now()){
 const g=canvas.getContext('2d')
 original(g,board)
 for(const op of ops)stroke(g,op,now)
}

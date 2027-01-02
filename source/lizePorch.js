import {W,at,box,beam,face,sign,floorplan,shadow,zone,cyl,ell} from './world.js'
import {office} from './interior.js'
import {arch} from './architecture.js'
import {PI} from './data.js'
import {barrier} from './storey.js'
import {circleWindows} from './stairGlass.js'

const white='#eeede7',skirt='#898985',frame='#555d5b',sill='#a6aaa7',steel='#777d79'

// 从街的两端都能望见这组四扇窗。砌体绕开窗洞，内外两面隔着同一层玻璃。
function sideWindow(b,s,roof){
 const {half,front,depth,wall}=b.lobby.porch,mid=front-depth/2,x=b.x+s*(half-wall/2)
 const w=2.22,low=2.63,high=4.56,y=b.y(0),t=(high+low)/2
 barrier(b,0,x,mid,wall,depth)
 at(x,mid,s*PI/2,()=>{
  box(0,(low+y)/2,0,depth,low-y,wall,white)
  box(0,y+.57,0,depth+.008,1.14,wall+.012,skirt)
  box(0,(high+roof)/2,0,depth,roof-high,wall,white)
  for(const j of [-1,1])box(j*(depth+w)/4,t,0,(depth-w)/2,high-low,wall,white)
  box(0,low-.045,.058,w+.19,.092,wall+.16,sill,'stone')
  face([[-w/2,low,-.068],[-w/2,high,-.068],[w/2,high,-.068],[w/2,low,-.068]],'#76939d','clearPane')
  for(let i=0;i<=4;i++){
   const u=(i-2)*w/4
   box(u,t,-.046,i===2?.076:.046,high-low,.075,frame,'metal')
   box(u,t,.126,.027,high-low,.038,'#785c48','metal')
  }
  for(const h of [low,t,high])box(0,h,-.043,w,.055,.081,frame,'metal')
  for(let i=0;i<=10;i++)box(0,low+(high-low)*i/10,.134,w,.025,.032,steel,'metal')
  const pipe=s*(depth/2-.313)
  box(pipe,4.51,.308,.48,.147,.57,'#bcbab0')
  for(const offset of [-.071,.078]){
   const q=pipe+offset,c=offset<0?'#aaa8a0':'#898d88'
   beam([q,.265,.252],[q,4.506,.252],.046,c,'metal',8)
   beam([q,4.506,.252],[q,4.647,.115],.046,c,'metal',8)
   for(const v of [.47,1.784,3.62])box(q,v,.235,.139,.043,.165,frame,'metal')
  }
  beam([pipe,.279,.241],[pipe-s*1.124,.279,.241],.039,'#cbc9bd')
  beam([pipe-s*1.124,.279,.241],[pipe-s*1.124,.165,.241],.04,'#cbc9bd')
 })
}

function roofWing(b,s,low,high){
 const {half,shoulder,front}=b.lobby.porch,x=b.x+s*shoulder,u=b.x+s*(half-.001),rear=b.F-.024
 // 斜披的厚边与底面一直回接二层外廊，近看可见檐口和压顶。
 const highPts=(a,z)=>[x,high+a,z],lowPts=(a,z)=>[u,low+a,z]
 for(const h of [0,-.159])face([highPts(h,rear),highPts(h,front),lowPts(h,front),lowPts(h,rear)],h?'#dedcd3':'#9b9a94')
 for(const z of [front,front-.342]){
  face([[x,b.y(1),z],highPts(-.158,z),lowPts(-.158,z),[u,b.y(1),z]],white)
 }
 face([highPts(-.16,front),highPts(0,front),lowPts(0,front),lowPts(-.16,front)],'#cbc9bd')
 box((x+u)/2,(b.y(1)+low-.16)/2,rear+.111,half-shoulder,low-.16-b.y(1),.222,white)
 const a=x-s*.118
 for(let i=0;i<4;i++){
  const z=rear+.16+i*(front-rear-.32)/3
  cyl(a,high+.506,z,.034,1.035,frame,'metal',.034,8)
 }
 for(const dy of [.278,.628,.995])beam([a,high+dy,rear+.102],[a,high+dy,front-.096],dy>.8?.033:.022,frame,'metal',7)
}

// 两翼的一至四层共用柱轴。每间教室的横梁落在廊柱上，两间交界只由端间补一根。
export function galleryPiers(b,r,f){
 if(f>=4||r.key!=='r'||Math.abs(r.x-b.x)<=b.lobby.porch.half)return
 const y=b.y(f),z=b.F,top=b.y(f+1)-.207
 function pier(x){
  const w=.354,d=.354
  box(x,(y+top)/2,z,w,top-y,d,white,'cream')
  barrier(b,f,x,z,w,d)
  if(!f){
   box(x,y+.444,z,w+.012,.888,d+.012,skirt)
   box(x,y+.882,z,w+.022,.057,d+.022,'#858782')
  }else{
   box(x,y+.766,z+.239,.16,.184,.151,'#c6c3b9')
   box(x,y+.79,z+.334,.117,.092,.049,'#f2f0de','light')
  }
 }
 pier(r.x)
 if(r.index===0) pier(r.r)
 else if(r.index===b.slots.length-1) pier(r.l)
}

// 二楼另有一个小圆窗，四楼外角圆收。
export function porchGalleries(b){
 const {half}=b.lobby.porch,z=b.F
 for(const s of [-1,1]){
  const corner=b.x+s*b.width/2,span=b.width/2-half
  const x=corner-s*span/2
  box(x,b.y(0)+.444,z,span,.888,.222,skirt)
  box(x,b.y(0)+.882,z,span,.057,.238,'#858782')
  barrier(b,0,x,z,span,.229)
  for(let f=1;f<=3;f++){
   const y=b.y(f),w=f===1?3.36:2.496,h=b.H-.102
   const mid=corner-s*w/2
   box(mid,y+.559,z,w,1.118,.324,white)
   box(mid,y+h-.153,z,w,.306,.324,white)
   if(f===1){
    const r=.845,c=y+2.181
    for(let i=0;i<40;i++){
     const point=(j,v,outer=false)=>{
      const a=j*PI/20,p=Math.cos(a),q=Math.sin(a)
      const d=outer?Math.min(w/2/Math.abs(p),(q>0?h-.306-2.181:2.181-1.118)/Math.abs(q)):r
      return [mid+d*p,c+d*q,z+v]
     }
     for(const v of [-.162,.162])face([point(i,v),point(i,v,true),point(i+1,v,true),point(i+1,v)],white)
     face([point(i,-.162),point(i,.162),point(i+1,.162),point(i+1,-.162)],'#cdcac1')
    }
    for(let j=-3;j<=3;j++){
     const u=j*.205,l=2*Math.sqrt(r*r-u*u)
     box(mid,c+u,z+.143,l,.027,.038,frame,'metal')
     if(j%2===0)box(mid+u,c,z+.141,.036,l,.035,frame,'metal')
    }
    for(const i of [-1,1])for(const j of [-1,1]){
     const a=mid+.672*i,t=c+.415*j
     box(a,t,z+.386,.029,.028,.678,frame,'metal')
     box(a,c,z+.718,.027,.845,.024,frame,'metal')
    }
    for(const j of [-1,1])box(mid,c+.415*j,z+.718,1.34,.024,.028,frame,'metal')
   }else{
    box(mid,y+h*.5,z,w,h,.324,white)
    if(f===3){
     const r=1.025,origin=corner-s*w,c=y+h-.306
     for(let i=0;i<12;i++){
      const p=(j,v)=>[origin-s*r*(1-Math.cos(j*PI/24)),c-r*(1-Math.sin(j*PI/24)),z+v]
      for(const v of [-.162,.162])face([[origin,c,z+v],p(i,v),p(i+1,v)],white)
      face([p(i,.162),p(i,-.162),p(i+1,-.162),p(i+1,.162)],'#dad9d3')
     }
    }
   }
   // 楼端的三层方洞和一层的拱门同宽。
   box(corner,y+h-.119,b.hall,.248,.334,b.F-b.front,white)
   for(const v of [b.front+.069,b.F-.07])box(corner,y+h*.5,v,.26,h,.21,white)
  }
 }
}

function notice(x,z){
 box(x,2.018,z+.034,.823,1.264,.068,'#65787e','metal')
 box(x,2.018,z+.077,.771,1.222,.024,'#1c5284')
 box(x,2.54,z+.094,.65,.057,.016,'#eaf6f9')
 for(let j=0;j<3;j++){
  const y=2.313-j*.325
  box(x+(j===1?-.14:.14),y,z+.094,.251,.226,.01,'#c5d9e4')
  for(let k=0;k<4;k++)box(x+(j===1?.165:-.165),y+.09-k*.053,z+.096,.264-k*.019,.017,.012,'#dfdfd3')
 }
}

// 外墙开平口。再向里，三扇圆窗的下方是一大两小三道券门。
function innerArches(b,ceiling){
 const {front,opening,recess}=b.lobby.porch
 const z=front-recess,y=b.y(0),x=b.x,d=.464
 function pier(a,t,w,depth){
  box(a,(y+ceiling)/2,t,w,ceiling-y,depth,white)
  box(a,y+.551,t,w+.012,1.102,depth+.016,skirt)
  box(a,y+1.098,t,w+.042,.046,depth+.057,'#869391')
  barrier(b,0,a,t,w,depth)
 }
 arch(x,z,1.17,ceiling-1.187,ceiling,d,white,'flat',.018)
 for(const s of [-1,1]){
  const m=x+s*1.735,o=x+s*4.425
  pier(m,z,1.13,d)
  pier(x+s*(opening+3.82)/2,z,opening-3.82,d)
  pier(x+s*(opening+.137),front-(recess+.34)/2,.274,recess-.34)
  arch(x+s*3.06,z,.76,ceiling-1.029,ceiling,d,white,'flat',.019)
  box(o,y+1.49,z+.248,.426,.312,.039,'#b64625')
  sign('出入口',o,y+1.49,z+.271,.374,.119,'#ffdc84','',0,'hei')
  box(m,y+1.457,z+.254,.46,.572,.05,s===1?'#397775':'#264b7a')
  for(let k=0;k<4;k++)box(m,y+1.625-k*.104,z+.281,.327,.021,.013,'#e6e2cd')
  if(s===1){
   box(m,y+.656,z+.262,.647,.42,.031,'#293c40')
   for(let k=0;k<3;k++)box(m,y+.757-k*.097,z+.281,.49-k*.052,.021,.011,'#d5ccaa')
  }
 }
 for(const v of [z-.615,b.front+1.026]){
  const cy=ceiling-.258
  cyl(x,cy+.115,v,.016,.32,'#632823')
  ell(x,cy,v,.195,.161,.195,'#b8311f')
  for(const side of [-1,1])cyl(x,cy+.146*side,v,.094,.049,'#d4a039','metal')
  cyl(x,cy-.222,v,.025,.122,'#b92d19')
 }
}

export function porch(b,corridorWall){
 const {front,depth,opening,half,wall,shoulder}=b.lobby.porch,y=b.y(0),h=b.y(1)
 const mid=b.F+depth/2,u=b.y(1),top=b.y(2),low=5.07
 W.part='丽泽楼 · 南穿堂与圆窗办公室'
 zone(b.id,b.x,mid,half*2,depth,top)
 floorplan(half*2,depth,b.x,mid,'#b2a794')
 shadow(b.x,mid,half*2+4.2,depth+4.5,.74,.119)
 box(b.x,y-.107,mid,2*half,.214,depth,'#d0cfc9','floor')
 box(b.x,y-.042,front+.021,2*opening,.091,.19,'#aeada6','stone')
 // 三圆窗办公室在中央，折返梯占用两翼，最后四步由南往北接走廊。
 const room=b.roundOffice,inner=room.w/2
 box(b.x,u-.095,mid,room.w,.19,depth,'#dad8ce','floor')
 barrier(b,1,b.x,front-.236,room.w,.47)
 for(const s of [-1,1]){
  const x=b.x+s*(inner-.085)
  box(x,(top+u)/2,mid,.17,b.H,depth,white,'cream')
  barrier(b,1,x,mid,.17,depth)
 }
 corridorWall(b,room,1,b.F)
 office(b,room,1,front-.42)
 for(const s of [-1,1]){
  const x=b.x+s*(opening+half-wall)/2,w=half-opening-wall,z=front-wall/2
  box(x,(u+y)/2,z,w,u-y,wall,white)
  box(x,y+.57,z,w+.006,1.14,wall+.014,skirt)
  barrier(b,0,x,z,w,wall)
  sideWindow(b,s,low)
  roofWing(b,s,low,top)
  box(b.x+s*2.421,h-.215,mid,.118,.076,1.245,'#fcf5d4','light')
  const stair=b.stairs[+(s>0)].entry,cut=Math.abs(stair.cut-b.x)
  // 二层在走廊南沿收口，两侧窗前均为通高梯井。
  barrier(b,1,(stair.end+b.x+s*half)/2,b.F,half-inner-b.lobby.width,.093)
  box(b.x+s*(cut+half)/2,u+.501,b.F,half-cut,1.003,.21,white)
 }
 innerArches(b,h-.178)
 box(b.x,(h+u-.18)/2,front-.232,2*opening,u-h+.18,.464,white)
 circleWindows(b,u)
 box(b.x,top-.087,mid+.028,shoulder*2,.177,depth+.24,'#cdcac1')
 box(b.x,top+.014,mid,shoulder*2+.025,.036,depth+.068,'#b0aea5')
 // 一字对一窗。按楼下照片的仰角让牌脚及横架露在檐口上方。
 const foot=top+.433,pz=front-.323
 for(let k=-1;k<=1;k++){
  const x=b.x+k*3.3
  box(x,foot+.692,pz,1.394,1.384,.107,'#f2f0eb')
  sign('麗澤樓'[k+1],x,foot+.692,pz+.076,1.379,1.37,'#402f3b','',0,'lizeInk')
  for(const dx of [-.541,.541]){
   box(x+dx,top+.233,pz-.043,.042,.41,.046,frame,'metal')
   beam([x+dx,foot+1.14,pz-.055],[x+dx,top+.035,pz-.946],.033,frame,'metal')
  }
 }
 box(b.x,foot-.023,pz-.003,8.09,.046,.068,frame,'metal')
 notice(b.x-6.155,front)
 barrier(b,0,b.x-6.155,front+.05,.823,.1)
 barrier(b,0,b.x+6.137,front+.188,1.457,.376)
}

import {W,random as R,choose,loc,pos,at,mark,lineMark,block,stair,item,box,ell,cyl,beam,face,sign,seg,strip,arc,rounded,pad,shadow,zone} from './world.js'
import {rostrum} from './arrival.js'
import {PI,TAU,D,oldCourt,courtEast,sportsFlag,trackSite,oldGoal} from './data.js'
import {lamp,smallTree,flag,bench,hedge} from './landscape.js'
const white='#fff6e1'
function courtLine(points,w=.093,y=.138,c=white){
 if(W.part==='老篮球场'){w*=.61;c='#cbd4c4'}
 for(let j=1;j<points.length;j++)seg(points[j-1],points[j],l=>box(0,y,0,l+.012,.008,w,c,'line'))
}
function rectLine(x,z,w,d,t,y){
 courtLine([[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]],t,y)
}
export function oldCourts(){
 const {west,east,north,south,run,drop,steps}=oldCourt
 W.part='老篮球场'
 const tread=run/steps,rise=drop/steps,low=.035-drop
 // 两条楼梯按同一圈线在东南角斜接。踏步、俯视图和脚底判定共用 courtEast。
 const outline=(t,y)=>[[east-t,y,north],[courtEast(south-t)-t,y,south-t],[west+t,y,south-t]]
 for(let j=0;j<steps;j++){
  const t=j*tread,y=.035-j*rise
  const a=outline(t,y),b=outline(t+tread,y),c=outline(t+tread,y-rise),edge=outline(t+tread-.055,y+.003)
  for(let i=0;i<2;i++){
   face([a[i],b[i],b[i+1],a[i+1]],'#bcb8ad','stone')
   face([b[i],c[i],c[i+1],b[i+1]],'#918e86','stone')
   face([edge[i],b[i],b[i+1],edge[i+1]],'#d9d4c9','trim')
  }
  lineMark(outline(t+tread/2,y).map(([x,,z])=>[x,z]),tread,j%2?'#aea99b':'#d5cfc1',3)
 }
 const [ne,se,sw]=outline(run,low),nw=[west+run,low,north]
 face([[west,.035,north],[west,.035,south],sw,nw],'#a7a395','stone')
 face([nw,sw,se,ne],'#9aac9c','worn')
 face([[east,.001,north],[east,.001,south],[courtEast(south),.001,south]],'#a7b97c','grass')
 at(0,0,0,()=>{
  // 北排与西排的长边方向不同，两个球架之间有独立的底座和背撑。
  for(let i=0;i<5;i++)basketball(-129.64,-49.7-i*17.78,PI/2,false)
  for(let i=0;i<3;i++)basketball(-104.92,-51.18-i*31.88,0,false)
  pad(-113.76,-82.8,.102,95.72,.126,'#b48673','worn')
  for(let i=0;i<3;i++)pad(-104.92,-67.023-31.879*i,17.533,.117,.126,'#bc9787','worn')
 },-drop)
 courtFlag()
}

function courtFlag(){
 const {x,z,angle,side}=sportsFlag
 at(x,z,angle,()=>{
  W.part='篮球场 · 方砖升旗台'
  const n=5,tile=side/n
  for(let i=0;i<3;i++){
   const d=side+(2-i)*.49,y=.052+(i+1)*.154
   box(0,y-.086,0,d,.168,d,'#6e3c2c','stone')
   box(0,y-.018,0,d+.032,.026,d+.032,i===2?'#4f3027':'#a66948','stone')
   stair(0,0,d,d,y,y)
   for(const k of [-1,1])for(let j=1;j<n;j++){
    const edge=k*(d/2+.004),u=(j/n-.5)*d
    box(u,y-.095,edge,.012,.13,.009,'#c39c79')
    box(edge,y-.095,u,.009,.13,.012,'#c39c79')
   }
  }
  // 大块棕色瓷砖，台上接缝与正面的分缝对齐。
  const palette=['#98593e','#9a593c','#915038','#a16144','#985334']
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   box(i*tile,.519,j*tile,tile-.014,.027,tile-.014,palette[(i*i+3*j+11)%5],'flat')
  }
  mark(0,0,side+.98,side+.98,'#94563a',6)
  mark(0,0,1.03,1.03,'#f6ece1',7)
  zone('courtflag',0,0,side+.98,side+.98,13.1)
  flag(0,0,12.34,'national',.533)
  for(const k of [-1,1])cyl(.206,.834,.071*k,.009,.56,'#c1b396','metal',.009,6)
  beam([.206,1.08,0],[.099,12.995,0],.009,'#e4d9c1','flat',5)
 })
}

function olderHoop(){
 let green='#2d8564',pale='#4d9a77'
 box(0,.337,15.236,1.117,.458,1.226,green)
 for(let dx of [-.554,.554])box(dx,.232,15.234,.049,.27,1.223,'#23654b')
 box(0,.186,15.862,.972,.072,.035,'#1c4539')
 box(0,2.228,15.348,.167,.126,.021,'#e0e7d7')
 for(let v of [-1,1])box(0,2.22+v*.028,15.361,.129,.015,.016,'#438360')
 box(0,.572,15.236,1.123,.062,1.252,pale)
 box(0,2.265,15.201,.185,3.461,.219,green)
 for(let s of [-1,1]){
  let x=s*.529,z=15.788
  box(x,.717,z,.049,.263,.06,green)
  beam([x,.761,z],[s*.093,1.417,15.303],.038,green,'flat',5)
  beam([x,.672,z],[x,.854,14.689],.033,green,'flat',5)
  beam([x,.854,14.689],[s*.089,1.387,15.114],.035,green,'flat',5)
  beam([s*.096,2.893,15.293],[s*.871,4.064,12.963],.036,pale)
  beam([s*.082,2.39,15.273],[s*.847,3.158,12.962],.033,green)
  box(s*.898,3.596,12.919,.055,1.084,.066,green)
  box(0,3.596+s*.53,12.919,1.839,.056,.068,green)
  box(0,3.596+s*.507,12.873,1.751,.023,.021,'#e3e8dc')
  box(s*.868,3.59,12.879,.026,1.029,.019,'#ddded4')
 }
 box(0,3.576,14.058,.153,.153,2.274,green)
 beam([0,3.761,15.21],[0,3.935,12.968],.071,green)
 beam([0,2.803,15.163],[0,3.251,12.966],.058,green)
 // 旧篮板为透明板，边框和方框单独建模。
 face([[-.886,3.073,12.903],[.886,3.073,12.903],[.886,4.117,12.903],[-.886,4.117,12.903]],'#89aeaa','backboard')
}
export function basketball(x,z,ang=0,modern=false){
 at(x,z,ang,()=>{
  const main=modern?'#d47a77':'#96b5a5',end=modern?'#54a298':'#9cb6a5',surface=modern?'sport':'worn'
  pad(0,0,modern?18.25:17.61,modern?31.92:31.684,.108,modern?end:main,surface)
  if(modern)pad(0,0,15,28,.115,main,surface)
  mark(0,0,modern?18.25:17.61,modern?31.92:31.68,main,3,.4)
  rectLine(0,0,15,28)
  courtLine([[-7.5,0],[7.5,0]])
  courtLine(arc(0,0,1.8,0,TAU,32))
  for(let i=0;i<2;i++)at(0,0,i*PI,()=>{
   pad(0,11.1,4.91,5.8,.121,end,surface)
   mark(0,11.1,4.91,5.8,end,3.1)
   rectLine(0,11.1,4.91,5.8)
   courtLine(arc(0,8.2,1.8,0,TAU,28))
   courtLine([[6.64,14],[6.64,11.19],...arc(0,12.425,6.75,-.184,-PI+.184,31),[-6.64,14]])
   courtLine(arc(0,12.425,1.25,0,-PI,16))
   let col=modern?'#304e9a':'#266048'
   if(!modern)olderHoop()
   else{
   box(0,.38,15.23,1.08,.52,1.33,col)
   box(0,1.78,15.25,.196,3.1,.22,col)
   beam([0,2.71,15.25],[0,3.39,12.94],.093,col)
   beam([0,2.16,15.25],[0,3.13,13.86],.06,col)
   box(0,3.565,12.914,1.82,1.08,.063,'#c7e1e0','backboard')
   for(let s of [-1,1]){
    box(.921*s,3.565,12.915,.062,1.171,.091,col,'metal')
    box(0,3.565+s*.546,12.916,1.91,.058,.092,col,'metal')
    box(.817*s,3.565,12.869,.026,.952,.013,white)
    box(0,3.565+s*.462,12.869,1.66,.023,.016,white)
   }
   box(0,3.163,12.785,.16,.085,.223,'#d85533','metal')
   }
   for(let s of [-1,1]){
    box(s*.3,3.374,12.84,.043,.46,.023,white)
    box(0,3.374+s*.232,12.84,.64,.045,.023,white)
   }
   let rim=arc(0,12.516,.225,0,TAU,16)
   for(let j=0;j<16;j++){
    beam([rim[j][0],3.18,rim[j][1]],[rim[j+1][0],3.18,rim[j+1][1]],.022,'#da5127','flat',5)
    if(modern){
     if(j%2===0)for(let step of [-3,3]){
      const other=rim[(j+step+16)%16]
      beam([rim[j][0],3.165,rim[j][1]],[other[0]*.71,2.773,12.516+(other[1]-12.516)*.71],.008,'#faf0da','trim',4)
     }
    }else{
     const knot=(i,k)=>{let t=(i+(k%2)*.5)*TAU/16,r=.225-.062*Math.sin(k*.46);return [r*Math.cos(t),3.165-.088*k,12.516+r*Math.sin(t)]}
     for(let k=0;k<4;k++)for(let s of [0,k%2?1:-1])beam(knot(j,k),knot(j+s,k+1),.0067,k?'#ac4439':'#efe8d7','trim',3)
    }
   }
   block(0,15.23,1,1.33,3.5);shadow(0,15,2.27,2.6,.6,.139)
  })
 })
}
function goals(w,d){
 const gw=w>50?7.32:5.4,h=w>50?2.44:2.03
 for(let i=0;i<2;i++)at(0,0,i*PI,()=>{
  let z=d/2
  for(let a of [-1,1]){
   box(a*gw/2,h/2+.15,z,.135,h,.135,white)
   beam([a*gw/2,h+.15,z],[a*gw/2,.15,z+1.97],.054,white)
   block(a*gw/2,z,.14,.14,h)
  }
  for(let j=0;j<=10;j++){
   let r=j/10
   box(0,.15+h*(1-r),z+1.97*r,gw,.024,.024,white,'trim')
  }
  for(let i=-gw/2;i<=gw/2;i+=.24)beam([i,h+.15,z],[i,.15,z+1.97],.013,white,'trim',3)
  box(0,h+.15,z,gw,.127,.135,white);block(0,z+1.7,gw,.11,1.1)
 })
}
// 田径场东侧旗台。沿车道的一面有五扇石栏板，跑道一面留出入口。
function flagRailing(){
 const stone='#ddd7c6',shade='#b3aa9b',width=7.36,z=-.794
 function post(x,z){
  box(x,.848,z,.197,1.318,.201,stone,'stone')
  for(const y of [.269,1.365])box(x,y,z,.242,.107,.242,'#cec7b7','stone')
  cyl(x,1.539,z,.123,.107,stone,'stone',.097,8)
 }
 const step=width/5
 for(let j=0;j<=5;j++)post(step*(j-2.5),z)
 function panel(w){
  box(0,.683,0,w,.826,.118,stone,'stone')
  for(const h of [.304,.99,1.14])box(0,h,0,w,.078,.166,'#eee7d5','stone')
  box(0,.646,-.064,w-.36,.485,.026,shade,'stone')
  for(let i=-2;i<=2;i++){
   const dx=i*.16
   ell(dx,.645+.084*Math.cos(2.47*i),-.082,.153,.086,.033,stone,'stone','tiny')
  }
  block(0,0,w+.151,.219,1.46)
 }
 for(let j=-2;j<=2;j++)at(j*step,z,0,()=>panel(step))
 for(const k of [-1,1]){
  post(k*width/2,-z)
  at(k*width/2,0,k*PI/2,()=>panel(-2*z))
 }
}

export function stadium(x,z,angle,modern){
 at(x,z,angle,()=>{
  W.part='田径场与看台'
  let n=modern?8:6,r=modern?36.5:trackSite.r,L=modern?84.39:trackSite.L,w=modern?66:45,d=modern?104:83,wide=r+n*1.195+(modern?1.7:.94)
  let outer=wide*2
  pad(0,0,outer+5,L+outer+6,.04,'#b1b4a3','stone',wide+1)
  pad(0,0,outer,L+outer,.07,'#c2594b','sport',wide)
  mark(0,0,outer,L+outer,'#d66f5d',3,wide)
  pad(0,0,2*r-.6,L+2*r-.6,.093,'#71a955','grass',r-.3)
  mark(0,0,2*r,L+2*r,'#90b878',3.1,r)
  let nStrip=modern?18:0
  for(let i=0;i<nStrip;i++)pad(0,-d/2+(i+.5)*d/nStrip,w+.78,d/nStrip+.007,.113,i%2?'#68a456':'#84b94b','grass')
  for(let j=0;j<=n;j++){
   let R=r+j*1.195
   for(let i=0;i<2;i++)at(0,0,i*PI,()=>{
     let curve=arc(0,L*.5,R,0,PI,52)
     for(let t=1;t<curve.length;t++){
      let u=(t-1)*PI/52,v=t*PI/52,b=(j===0||j===n)?.137:.085
      face([curve[t-1],curve[t],[(R+b)*Math.cos(v),L*.5+(R+b)*Math.sin(v)],[(R+b)*Math.cos(u),L*.5+(R+b)*Math.sin(u)]].map(([x,z])=>[x,.084,z]),'#ffedd7','line')
     }
     pad(R,0,.11,L,.087,white,'line')
     if(j>0){
      let ux=R-.585
      pad(ux,L/2,1.19,.148,.101,white,'line')
      pad(ux,L/2-9.7+1.2*j,1.19,.1,.099,'#ffe37b','line')
     }
   })
  }
  if(modern){
  rectLine(0,0,w,d,.156,.14)
  courtLine([[-w/2,0],[w/2,0]],.159,.14)
  let scale=w/66
  courtLine(arc(0,0,9.15*scale,0,TAU,55),.141,.14)
  cyl(0,.143,0,.255,.017,white,'line')
  for(let i=0;i<2;i++)at(0,0,i*PI,()=>{
    for(let [ww,dd] of [[40.32,16.5],[18.32,5.5]])rectLine(0,d/2-dd*scale*.5,ww*scale,dd*scale,.15,.14)
    courtLine(arc(0,d/2-11*scale,9.15*scale,-2.495,-.646,22),.133,.14)
    cyl(0,.144,d/2-11*scale,.195,.017,white,'line')
    for(let s of [-1,1]){
     cyl(w/2*s,.89,d/2,.039,1.5,'#f2f0e9','metal',.032,6)
     face([[w/2*s,1.64,d/2],[w/2*s+.46,1.47,d/2+.1],[w/2*s,1.32,d/2]],'#f5a82f','flat')
    }
  })
  goals(w,d)
  }else{
    // 河岸一侧的直道外伸。原航拍中场内为连续草地，南弯处有红色扇面。
    pad(r+3.525,5,7.26,L+70,.062,'#b55045','sport')
    for(let i=0;i<=6;i++)for(let sign of [-1,1])pad(r+1.195*i,sign*(L/2+14)+5,.071,28,.096,'#ebc5b6','line')
    pad(-r-3.7,-7,7.39,97,.057,'#a94647','sport')
    for(let i=0;i<=6;i++)pad(-r-1.195*i,-L/2-9.2,.071,18.4,.096,'#ebc4ac','line')
    for(let i=0;i<38;i++){
     let a=i*PI/38,b=(i+1)*PI/38
     face([[0,.108,L/2],[r*Math.cos(a),.108,L/2+r*Math.sin(a)],[r*Math.cos(b),.108,L/2+r*Math.sin(b)]],'#b24c49','sport')
    }
    face([[-r,.115,L/2],[0,.115,L/2+4.01],[r,.115,L/2]],'#71a955','grass')
    const {z:line,half,bar,brace,post,spot}=oldGoal
    for(let f of [-1,1]){
     box(f*half,1.293,line,post*2,2.41,.113,'#909184')
     block(f*half,line,.12,.12,2.52)
     beam([f*half,bar,line],[f*half,.124,line+brace],.041,'#93928a','metal',6)
    }
    box(0,bar,line,half*2+.13,.112,.125,'#93948e')
    cyl(0,.098,spot,.148,.009,white,'line',.148,24)
    pad(19.77,54.61,29.738,26.227,.045,'#d1c2ae','paving')
    for(let a=0;a<30;a++)for(let b=0;b<26;b++)if((a+b)%2===0){
       let x=5.373+a*.976,z=42.161+b*.981
       if(Math.hypot(x,z-L/2)<wide+.317||x>=r-.381)continue
       pad(x,z,.957,.95,.058,'#d59788','paving')
    }
    for(let i=0;i<16;i++)for(let s of [-1,1]){
     let x=s*(r+8.33),z=-L/2+i*3.88
     box(x,.092,z,.175,.103,3.845,'#babcab','stone')
    }
  }
  if(modern)for(let i of [-1,1])for(let j of [-1,1])at(i*(wide+1.8),j*(L*.5+9),i*.75,()=>{
    let h=modern?21:14
    cyl(0,h/2,0,.208,h,'#9da5a0','metal',.099)
    box(0,h,0,3.42,1.64,.24,'#818881')
    for(let u=-2;u<=2;u++)for(let v of [-.38,.38])
     box(u*.63,h+v,.15,.49,.54,.24,'#e4ebe7','light')
    block(0,0,.32,.32,h)
    W.flares.push([loc(0,h,.5),13])
  })
  if(modern){
   at(-54,0,PI/2,rostrum)
   // 成人礼照片里，正对中线的三根旗杆在跑道和教学区之间。
   at(51.72,0,-PI/2,()=>{
    pad(0,0,7.638,1.89,.193,'#b2afab','stone',.139)
    for(const j of [-1,0,1])flag(j*2.32,0,j?12.89:13.86,!j&&'national',.167,2.72)
    flagRailing()
    zone('fieldstaff',0,0,7.638,1.89,13.86)
   })
  }
  zone(modern?'sports':'track',0,0,outer,L+outer,.25)
 },modern?0:-oldCourt.drop)
}

export function ballFence(points){
 const col='#2b5548',h=4.15
 for(let i=1;i<points.length;i++)seg(points[i-1],points[i],len=>{
  const span=Math.ceil(len/3.18)
  for(let k=0;k<=span;k++)box((k/span-.5)*len,2.123,0,.065,h+.07,.065,col,'metal')
  for(let y of [.14,2.365,h])box(0,y,0,len,.045,.046,col,'metal')
  face([[-len/2,.14,0],[len/2,.14,0],[len/2,h,0],[-len/2,h,0]],col,'cyclone',[[0,0],[len*2,0],[len*2,8],[0,8]])
  block(0,0,len,.058,h)
 })
}

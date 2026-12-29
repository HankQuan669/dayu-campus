import {flowerRack,guangBanner} from './guangFront.js'
import {washroom} from './washroom.js'
import {roomKey} from './rooms/catalog.js'
import {modernDoor} from './classFurniture.js'
import {stairWindow,frontStairWindow} from './stairGlass.js'
import {porch,porchGalleries} from './lizePorch.js'
import {westTerrace} from './westTerrace.js'
import {W,at,cyl,box,ell,item,beam,face,sign,zone,floorplan,block,pad,shadow,mark,loc} from './world.js'
import {PI,TAU,mix,clamp,rng} from './data.js'
import {arch,centreArch,pitched,glass,footing} from './architecture.js'
import {initDecks,barrier} from './storey.js'
import {skyFloor,outerBay} from './skyway.js'
import {classroom,stacks,lampRow} from './interior.js'
import {cooling,guangRear,liDetails,yingDetail} from './details.js'
import {floorLabel,firstRise,frogSpot} from './decks.js'
const tile='#f3f3f0',old='#eeefea',white='#fffdf6',edge='#d1cfca',gray='#7b7e7f',metal='#6f7979',blue='#5f7d80',red='#9c4036',brick='#ac5142',ink='#553b3d'
function slab(a,b,c,d,y,h=.201,col='#dddcd6',m='floor'){
 if(b-a>.025&&d-c>.025)box((a+b)/2,y-h/2,(c+d)/2,b-a,h,d-c,col,m)
}
function wall(b,f,x,z,w,d,col=old,h=b.H,mt='cream'){
 let y=b.y(f)
 box(x,y+h/2,z,w,h,d,col,mt)
 if(h>.46)barrier(b,f,x,z,w,d)
}
function lineWall(b,f,a,c,z,d,col=tile,h=b.H,mt='cream'){
 if(c-a>.014)wall(b,f,(a+c)/2,z,c-a,d,col,h,mt)
}
// 固定窗的窗框、窗台及高窗。教室内外可透过玻璃开口互望。
function gatheredCurtain(x,y,z,h,side,tone){
 const folds=9,sizes=[[0,.369,.143],[.38,.218,.082],[.626,.098,.031],[.652,.096,.032],[1,.298,.119]]
 // 从横杆一直垂到窗台，系带内收，褶线向下张开。
 const point=(j,k)=>{
  const [v,width,dx]=sizes[k],a=j/folds
  return [x+side*(dx+(a-.5)*width),y-h*v-(k===4?.008*Math.sin(j*2):0),z+.178+Math.sin(j*2.41)*.029*(k===2?.5:1)]
 }
 for(let j=0;j<folds;j++)for(let k=0;k<4;k++)face([point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1)],k===2?'#676c79':tone[(j*5+1)%3])
}
function windowBand(b,f,l,r,z,kind='rear'){
 let fore=kind==='front',m=b.modern,y=b.y(f),w=r-l,h=b.H
 let s=fore?1:-1,c=(l+r)/2,shade=m?(fore?white:brick):tile
 let g=!fore&&b.id==='guang',grille=fore&&!f&&b.id==='guang',n=fore?2:g&&(l<=b.left+.1||r>=b.right-.1)?4:3,fw=m?'#584e45':grille?'#444846':'#687677'
 let base=fore?1.003:g&&!f?1.166:.962,head=m?h-.695:h-.627
 box(c,y+base*.5,z,w,base,.218,g&&!f?'#676967':shade,m?(fore?'flat':'brick'):'cream')
 box(c,y+(h+head)*.5,z,w,h-head,.218,shade,m?(fore?'flat':'brick'):'cream')
 box(c,y+base+.027,z,w+.038,.074,.34,fore?'#b9b4a6':'#c4c5bf','stone')
 box(c,y+head,z,w,.114,.159,fw)
 box(c,y+head-.519,z,w,.061,.101,fw)
 barrier(b,f,c,z,w,.23)
 for(let i=0;i<=n;i++){
  let x=l+w*i/n
  let inset=fore?.112:g?((w/n)-2.154)*.5:.313
  let border=(i===n||i===0)?inset:inset*2
  box(x+(i===n?-inset/2:i===0?inset/2:0),y+(head+base)*.5,z,border,head-base+.056,.219,shade,m?(fore?'flat':'brick'):'cream')
  if(i===n)continue
  const a=x+inset,v=x+w/n-inset
  if(!fore){
   const p=z-.003,bottom=y+base,top=y+head
   if(!m){
    const col=f%3===2?['#9ba6b6','#c7cdd4','#b3bac6']:['#8a96ac','#bcc4d1','#a1afc8']
    box((a+v)*.5,top+.125,z+.183,v-a+.33,.034,.044,'#adb1b5','metal')
    gatheredCurtain(a,top+.11,z,head-base+.274,1,col)
    gatheredCurtain(v,top+.11,z,head-base+.274,-1,col)
   }
   face([[a,bottom,p],[a,top,p],[v,top,p],[v,bottom,p]],g?'#364c53':'#42626a','veil')
   box((a+v)*.5,bottom-.059,z-.128,v-a+.132,.093,.135,'#c7c8c0')
   // 由食堂南窗看向萤竹楼。只沿教室后窗布置，楼梯和背门留空。
   if(b.id==='ying'&&x<61){
    box(x+inset*.45,y+h/2,z-.154,.238,h,.174,'#dbdad1','cream')
    if(f>0&&!(i===1&&f%3===1))cooling((a+v)/2,y+.48,z-.325,PI)
    for(let j=1;j<12;j++)box(mix(a,v,j/12),y+(base+head)/2,z-.152,.025,head-base,.031,'#7b827f','metal')
    for(const dy of [.48,1.45])box((a+v)/2,bottom+dy,z-.152,v-a,.046,.048,'#767e78','metal')
   }
  }
  if(grille)for(let j=0;j<7;j++)box((a+v)/2,y+base+.197+j*.287,z+.112,v-a,.023,.032,fw,'metal')
  for(let j=0;j<=4;j++){
   let cx=mix(a,v,j/4)
   box(cx,y+(base+head)/2,z,j%2===0?.051:.032,head-base,.074,fw)
  }
  if(!m&&!grille){
    if(!fore&&f>0)box((a+v)/2,y+head-.238,z+.025,v-a,.486,.037,'#8da6b0','glass')
    for(let j=0;j<(fore||!f?4:1);j++)box((a+v)/2,y+1.24+.351*j,z+s*.074,v-a,.021,.025,'#657475')
  }else if(m)box((a+v)/2,y+head-.223,z,v-a,.45,.041,'#87a6aa','glass')
 }
}
function rail(b,f,l,r,z,style='plaster'){
 let w=r-l,x=(l+r)*.5,y=b.y(f),wire=style==='wire',thin=style==='thin'
 if(w<=0)return
 let col=b.modern?brick:wire?'#f3ebe6':tile
 let base=wire?.303:b.modern?.842:thin?.698:1.047
 box(x,y+base*.5,z,w,base,.211,col,b.modern?'brick':'cream')
 box(x,y+base-.01,z,w+.025,.055,.249,edge)
 if(wire||thin){
  box(x,y+1.102,z,w,.086,.103,thin?metal:'#f3eee2','metal')
  if(wire&&b.id==='mei'){
   const spans=Math.ceil(w/2.68)
   box(x,y+1.075,z,w,.142,.225,col,'cream')
   box(x,y+.528,z,w,.022,.039,'#797a73','metal')
   for(let j=0;j<=spans;j++)box(l+j*w/spans,y+.686,z,.146,.803,.21,col,'cream')
  }
  if(thin&&!b.modern)box(x,y+.904,z,w,.033,.055,metal,'metal')
  if(b.modern)box(x,y+base*.5,z-.107,w,base,.033,'#e9ebea','block')
  let n=Math.ceil(w/(wire?.19:b.modern?.212:1.48))
  for(let j=0;j<=n;j++)box(l+j*w/n,y+(1.076+base)/2,z,j%6===0?.046:.024,1.066-base,.044,wire?'#78796b':metal,'metal')
 }
 barrier(b,f,x,z,w,.227)
}
// 外侧向北起步，平台上折返内侧。两边的回梯一起落在圆窗后的平台。
function lobbyRail(x1,z1,h1,x2,z2,h2,n){
 const c='#525754'
 for(let i=0;i<=n;i++){
  const t=i/n
  box(mix(x1,x2,t),mix(h1,h2,t)+.504,mix(z1,z2,t),.042,1.016,.042,c,'metal')
 }
 for(const h of [.52,1.02])beam([x1,h1+h,z1],[x2,h2+h,z2],h>1?.045:.022,h>1?'#60473e':c,'metal',8)
}
function lobbySteps(x,w,z1,z2,y1,y2,n){
 const dz=(z2-z1)/n
 for(let j=0;j<n;j++){
  const z=z1+(j+.5)*dz,h=mix(y1,y2,(j+1)/n)
  box(x,h-.096,z,w,.192,Math.abs(dz)+.002,'#c8c4b9','stone')
  box(x,h-.03,z-dz*.404,w,.06,.049,'#77756d')
  box(x,h+.003,z-dz*.25,w,.008,.032,'#e4d8ac')
 }
 const l=x-w/2,r=x+w/2
 face([[l,y1-.109,z1],[r,y1-.109,z1],[r,y2-.263,z2],[l,y2-.263,z2]],edge)
 for(const u of [l,r])face([[u,y1-.109,z1],[u,y1,z1],[u,y2,z2],[u,y2-.263,z2]],edge)
}
function sideFlight(b,s,y){
 const {outer,inner,split,width:w,extent}=s.entry
 const {start,knee,back,top,rise,merge,steps}=b.lobby
 const m=y+rise,h=y+merge,u=y+b.H,k=s.dir
 lobbySteps(outer,w,start,knee,y,m,steps)
 slab(split-extent,split+extent,back,knee,m,.194,'#dbd7cc')
 lobbySteps(inner,w,knee,start,m,h,steps)
 const a=split-k*.067,c=split+k*.067
 lobbyRail(a,start,y,a,knee,m,steps)
 lobbyRail(c,knee,m,c,start,h,steps)
 beam([a,m+1.02,knee],[c,m+1.02,knee],.045,'#60473e','metal',8)
 // 过厅四面互通。转台背面和回梯外沿只做扶手，梯下不立隔墙。
 const side=split+k*(extent-.034),outside=split-k*(extent-.035)
 lobbyRail(outside,back,m,side,back,m,12)
 lobbyRail(side,back,m,side,knee,m,6)
 if(top>knee)lobbyRail(side,knee,m,side,top,m+rise*(top-knee)/(start-knee),2)
 lobbyRail(c,start,h,c,b.F-.12,h,6)
 // 承托第一折，露出斜底板。栏杆沿梯井布置，转角在二楼开口外沿收住。
 for(const j of [-1,1]){
  box(split+j*(extent-.134),y+(rise-.18)/2,back+.14,.263,rise-.18,.273,tile,'cream')
 }
 box(split,m-.226,back+.138,extent*2,.147,.282,edge)
 lobbyRail(split,top,u,split,b.F-.16,u,12)
}
function commonFlight(b){
 const x=b.x,y=b.y(0),u=b.y(1),{merge,top,start,half,finish}=b.lobby,h=y+merge
 const {split,extent}=b.stairs[1].entry,span=split-x
 // 两个回梯落在同一整块平台。共用梯段两侧的楼板一直铺到梯边，不留悬空的小天井。
 slab(x-span,x+span,start,b.lobby.porch.front-.325,h,.179,'#d9d6cc')
 lobbySteps(x,half*2,start,top,h,u,finish)
 for(const k of [-1,1]){
  const side=x+k*half,end=x+k*(span-extent),outer=x+k*span
  slab(Math.min(side,end),Math.max(side,end),top,start,h,.179,'#d9d6cc')
  box((side+end)/2,(u+h)/2,top+.054,Math.abs(end-side),u-h,.106,tile,'cream')
  const apron=(z,v)=>[side,v,z]
  face([apron(start,h-.16),apron(top,h-.16),apron(top,u-.02),apron(start,h)],edge)
  lobbyRail(side,start,h,side,top,u,finish)
  lobbyRail(side,top,u,outer,top,u,13)
  const lip=end-k*.07
  lobbyRail(lip,start,h,lip,top,h,7)
 }
}
function flight(b,s,f){
 const x=s.x,y=b.y(f),ny=b.y(f+1),rise=firstRise(b,s,f),d=s.w/2-.213
 let gray='#c3beb1',cap='#595a57'
 const sideways=s.entry&&f===0
 if(sideways)sideFlight(b,s,y)
 else slab(s.l,s.r,b.N,b.T,y+rise,.2,'#dbd7cc','floor')
 if(!sideways)for(let a of [-1,1]){
   let left=a===s.dir,z0=left?b.B:b.T,u=left?-1:1,x0=x+a*(d*.5+.078),low=left?y:y+rise
   let h=left?rise:b.H-rise,n=s.rear&&f===0?(left?14:9):b.steps,depth=(b.B-b.T)/n
   for(let j=0;j<n;j++){
     let z=z0+(j+.5)*depth*u,t=low+(j+1)*h/n
     box(x0,t-.155,z,d,.31,depth+.013,gray,'stone')
     box(x0,t-.034,z-u*depth*.42,d,.067,.067,'#75766e')
     box(x0,t-.006,z-u*depth*.26,d,.013,.023,'#e6d4a6')
   }
   let ea=z0+u*depth*.12,ez=z0+u*depth*(n-.1),cx=x+.091*a
   let top=low+h
   // 梯段底板、靠井口的立杆与木扶手。
   let u1=x0-d/2,u2=x0+d/2
   face([[u1,low-.159,z0],[u2,low-.159,z0],[u2,top-.256,z0+u*n*depth],[u1,top-.256,z0+u*n*depth]],edge)
   for(let x1 of [u1,u2])face([[x1,low-.159,z0],[x1,low,z0],[x1,top,z0+u*n*depth],[x1,top-.256,z0+u*n*depth]],edge)
   for(let i=0;i<=n;i++){
    let t=i/n
    box(cx,low+t*h+.522,mix(ea,ez,t),.039,1.029,.043,cap,'metal')
   }
   for(let i of [0,.48])beam([cx,low+1.025-i,ea],[cx,top+1.025-i,ez],i?.022:.049,i?cap:b.modern?'#88583c':'#484444','metal',8)
 }
 if(!sideways)beam([x-.091,y+rise+1.025,b.T],[x+.091,y+rise+1.025,b.T],.05,'#85533c','wood')
 let mid=y+(sideways?2.39:rise),backH=y+1.5*b.H-mid
 stairWindow(b,s,mid,backH)
 sign('靠 右 通 行',x,mid+.682,b.N+.149,1.386,.285,'#e7eee9','#34726a',0,'sans')
 lampRow(x,mid+b.H-.359,b.T-1.565)
}
export function landing(b,s,f){
 let z=b.B,x=s.x,y=b.y(f),l=s.l,r=s.r
 if(s.entry&&f===1){
  const {top}=b.lobby,{split}=s.entry
  const inside=x+s.dir*s.w/2,outer=x-s.dir*s.w/2
  slab(l,r,z,top,y,.15)
  slab(Math.min(split,outer),Math.max(split,outer),top,b.F,y,.15)
  barrier(b,f,(split+inside)/2,(b.F+top)/2,Math.abs(split-inside),b.F-top)
 }else if(!b.interior)slab(l,r,z,b.F,y)
 if(f===0&&s.rear){
  // 首层穿廊和梯后相通。楼梯下方只在净高不足的第一跑保留碰撞，平台下可横穿。
  slab(l,r,b.N,z,y,.177,'#c8cac7','floor')
  const span=z-b.T-.34
  block(x+s.dir*(s.w/4-.044),b.T+span/2,s.w*.5+.088,span,b.H)
  box(x,y+2.113,b.N+.74,1.27,.068,.152,'#fffae3','light')
  for(let j of [.29,.62])box(x,y-.054-(j>.4?.056:0),b.N-j,s.w-.227,.093,.38,'#c4c5bd','stone')
 }else if(f===0&&s.entry){
  const {start,back}=b.lobby,{pass,split,extent}=s.entry
  const outer=x-s.dir*(s.w/2-.1),rear=b.N-1.08
  slab(l,r,b.N,z,y,.177,'#c8cac7','floor')
  // 只让真实的梯脚挡住地面导航，转台后方留出横穿两座梯间的过厅。
  block(split,(back+start-.4)/2,extent*2,start-.4-back,b.H)
  slab(pass-.533,pass+.533,rear,b.N,y,.161)
  box(x,y+b.H-.187,back-.076,s.w,.373,.248,tile,'cream')
  sign(s.index?'东 梯':'西 梯',outer+s.dir*.09,y+1.922,start-.41,.77,.296,white,'#327769',s.dir*PI/2,'sans')
 }else if(f===0){
  // 平面导航不穿过梯间。楼梯的坡面与平台在三维移动中单独计算。
  block(x,(b.N+z-.34)/2,s.w,z-b.N-.34,b.H)
  wall(b,f,x-s.dir*s.w*.25,z-.062,s.w*.5,.154,edge,1.132)
  box(x-s.dir*s.w*.25,y+1.298,z-.062,s.w*.5,.082,.128,metal)
  box(x,y+.954,b.N+.014,s.w,1.905,.224,tile)
 }else if(f===b.n-1){
  rail(b,f,s.dir<0?l:x,s.dir<0?x:r,z-.065,'thin')
  box(x,y+b.H*.741,b.N,s.w,b.H*.523,.26,tile,'cream')
 }
 if(f<b.n-1)flight(b,s,f)
 for(let a of [-1,1]){
  if(s.entry&&f===0&&a===s.dir)continue
  const end=s.entry&&f===1&&a===s.dir?b.lobby.office:b.front
  box(x+a*(s.w/2-.013),y+b.H*.5,(b.N+end)*.5,.193,b.H,end-b.N,'#eae9e1','cream')
  barrier(b,f,x+a*(s.w/2-.013),(b.N+end)/2,.2,end-b.N)
  box(x+a*(s.w/2-.018),y+.653,(b.N+end)*.5,.211,1.306,end-b.N,'#afb9b3')
 }
 if(s.entry&&f<2)return
 box(x,y+b.H-.406,b.front,s.w,.408,.266,old)
 const pillar=s.rear&&f===0?.287:.55
 let t=x+(s.index?1:-1)*(s.w*.5-pillar*.5-.023)
 box(t,y+1.48,b.front+.035,pillar,2.957,.35,tile)
 barrier(b,f,t,b.front+.035,pillar+.006,.359)
 sign(String(f+1),t,y+1.99,b.front+.218,.291,.45,red,'',0,'sans')
 sign('楼 梯',x,y+b.H-.39,b.front+.141,1.007,.254,'#fffcf6','#327769',0,'sans')
 for(let side of [-1,1]){
  let u=x+side*(s.w*.5-.134)
  sign(floorLabel(f),u,y+1.881,z+.67,.717,.314,white,'#327769',-side*PI/2,'sans')
 }
}
function academicRoom(b,r,f){
 let modern=b.modern,F=b.front,N=b.N,H=b.H,y=b.y(f),x=r.x,w=r.w
 const recessed=b.lobby&&f===1&&r.index===2
 if(recessed){
  F=b.lobby.office
  const {top}=b.lobby
  barrier(b,f,x,(top+b.F)/2,w,b.F-top)
  commonFlight(b)
 }
 slab(r.l,r.r,N,recessed?b.lobby.top:b.F,y,.215,modern?'#c3beb6':'#d3d2ca',modern?'terrazzo':'floor')
 if(r.kind==='P'){
   for(let z of b.lobby?[N+.13]:[N+.13,F+.11]){
    box(x,y+H-.257,z,r.w,.402,.239,tile)
    for(let k of [-1,1]){
      let u=k*1.683
      wall(b,f,x+u,z,.432,.44,old)
      lineWall(b,f,x+(k===1?3.489:-r.w/2),x+(k===1?r.w/2:-3.489),z,.38)
      arch(x+k*2.694,z,.795,y+2.147,y+H-.151,.379,old,'cream',.036)
    }
    centreArch(x,z,y,y+H-.146)
    if(b.id!=='li')cyl(x,y+3.173,z+.027,.189,.268,'#b83926')
   }
   // 报栏和选科指南挂在后厅两边的实墙上。中央不设隔墙，三座拱门与两侧后门相通。
   if(b.id==='li')for(let side of [-1,1]){
    const stair=b.stairs[+(side>0)],outer=stair.x+side*(stair.w/2-.16)
    at(outer,(b.N+b.lobby.back)/2,-side*PI/2,()=>{
     const left=side===-1
     const post='#536369'
     box(0,1.43,0,2.48,1.63,.087,post,'metal')
     box(0,1.43,.051,2.39,1.54,.03,left?'#e7e4d2':'#e3eee4')
     sign(left?'今日报刊':'选科指南',0,2.016,.08,2.19,.293,white,left?'#922e28':'#116756',0,'sans')
     for(let j=-1;j<=1;j++){
      box(.765*j,1.274,.082,.71,1.068,.022,white)
      for(let k=0;k<8;k++)box(.765*j,1.742-k*.128,.096,k%4?.57:.48,k%4?.018:.076,.009,k%4?post:left?'#6f7070':['#84522e','#40776b','#335778'][j+1])
     }
     for(let k of [-1,1])box(k*.961,.386,0,.05,.706,.05,post,'metal')
    },y)
   }
   return
 }
 if(r.kind==='W')return washroom(b,r,f)
 if(r.kind==='X'||r.kind==='O'){
   wall(b,f,x,(N+F)/2,w,F-N,modern?brick:tile,H,modern?'brick':'cream')
   box(x,y+.489,F+.073,w,.977,.213,f?old:gray)
   if(b.id==='guang'){
    for(let j=0;j<4;j++)glass(r.l+(j+.5)*w/4,y+2.01,N-.065,2.154,2.16,PI,false,true)
    box(x,y+.6,N-.068,w,1.2,.123,'#646568')
   }else for(let u of [-.2,.23])glass(x+u*w,y+2.03,N-.084,w*.334,1.981,PI)
   for(let u of [0,.315])glass(x+u*w,y+1.93,F+.031,w*.225,1.983)
   box(x-w*.344,y+1.241,F+.14,1.18,2.49,.177,'#375c56')
   glass(x-w*.344,y+1.818,F+.234,.903,.806,0,false,false)
   if(r.kind==='O')sign('办公室',x-w*.344,y+2.788,F+.132,1.138,.328,white,'#3a6a62',0,'sans')
   return
 }
 const reading=r.kind==='R'
 const pitch=r.w*.5-1.061
 for(let s of [-1,1]){
  const p=x+pitch*s
  lineWall(b,f,p-.8,p-.7,F,.227)
  lineWall(b,f,p+.7,p+.8,F,.227)
  box(p,y+2.69,F,1.574,.412,.118,'#6f8887','glass')
  box(p,y+(2.892+H)/2,F,1.62,H-2.892,.221,tile)
  for(let j of [-1,1])box(p+j*.722,y+1.286,F+.071,.074,2.539,.14,modern?'#37454b':b.id==='guang'&&!f?'#4b3c36':'#465d51')
  box(p,y+2.473,F,1.536,.079,.282,metal)
  box(p,y+.018,F,1.46,.029,.299,gray)
 }
 if(!reading)for(let s of [-1,1]){
  let xx=x+s*w/2
  box(xx,y+.69,(N+F)*.5,.239,1.358,F-N,modern?'#efefea':'#c5cbc7')
  box(xx,y+.11,(N+F)*.5,.251,.216,F-N,'#868983')
  box(xx,y+1.34,(N+F)*.5,.248,.044,F-N,modern?'#dbd9d1':'#858d86')
 }
 windowBand(b,f,r.l,r.r,N+.046)
 windowBand(b,f,r.l+1.819,r.r-1.819,F,'front')
 const t=reading?'阅览区':r.unit
 if(modern)modernDoor(x-pitch-.924,y,F,r.plate?.label||t,roomKey(b.id,f,r.index))
 if(!reading)sign(t,x-pitch,y+2.694,F+.128,.746,.293,'#fef7d8','#23665d',0,'sans')
 for(let j of [-1,1]){
   let u=x+j*(r.w/2-1.878)
   if(modern)continue
   box(u,y+1.68,F+.145,.282,.389,.042,'#e9ece2')
   box(u,y+1.806,F+.17,.245,.071,.037,'#29745e')
   for(let k=0;k<3;k++)box(u,y+1.729-.056*k,F+.169,.212,.018,.034,'#899889')
 }
 if(reading)stacks(b,r,f)
 else classroom(b,r,f)
}
function frontModule(b,r,f){
 let z=b.F,y=b.y(f),l=r.l,u=r.r,w=r.w,x=r.x,H=b.H
 let guang=b.id==='guang',li=b.id==='li',ying=b.id==='ying',mei=b.id==='mei',m=b.modern
 let lip=mei?'#e9e1dc':old
 const across=li&&f<2&&Math.abs(x-b.x)<6
 const balcony=b.terrace&&f>=b.terrace.first&&f<=b.terrace.last&&l<b.terrace.right
 const bay=m&&f===skyFloor&&outerBay(b)
 const opening=bay&&bay.x===x
 const start=balcony?Math.min(u,b.terrace.right):l
 if(!across&&!opening&&u>start)box((start+u)/2,y-.062,z,u-start+.016,.33,.369,li?'#eeede7':lip,li?'flat':'cream')
 if(!m&&!across)box(x,y-.228,z+.139,w,.044,.156,mei?'#b79986':'#b6aca0')
 let type='plaster'
 if(mei)type='wire'
 if(guang&&f>1)type='plaster'
 if(m)type='thin'
 if(guang&&f===4&&r.key!=='s'&&r.index>0&&r.index<4)type='plaster'
 if(f){
   if(opening){
    rail(b,f,start,x-bay.half,z,type)
    rail(b,f,x+bay.half,u,z,type)
   }else if(!(li&&f===1&&Math.abs(x-b.x)<6))rail(b,f,start,u,z,type)
   if(m||ying){
    let n=m?Math.max(1,Math.round(w/3.22)):Math.max(1,Math.round(w/5.25))
    for(let j=0;j<n;j++){
     let t=l+j*w/n
     if(balcony&&t<b.terrace.right)continue
     box(t,y+H/2,z,m?.398:.315,H,.372,m?white:tile,'cream')
     if(m){
      box(t,y+H-.406,z,.607,.352,.538,white)
      box(t,y+.824,z-.024,.446,1.643,.407,'#e2e5e2','block')
      box(t,y+.076,z-.023,.472,.139,.465,'#a7aaab','stone')
     }
    }
    if(m){
     box(x,y+H-.312,z,w,.338,.297,white)
     if(!opening)box(x,y+.088,z+.126,w,.181,.188,white)
    }else{
     if(f<5){
       box((start+u)/2,y+1.106,z+.092,u-start,.073,.286,tile,'cream')
       if(r.key==='s'){
        const a=Math.max(start,x-w*.4085),end=x+w*.4085
        if(end>a)box((a+end)/2,y+.684,z+.105,end-a,.176,.213,edge)
       }
     }
     if(f===5){
       let count=Math.ceil(w/.571)
       for(let j=0;j<count;j++)box(l+(j+.5)*w/count,y+2.14,z+.13,.12,H-1.05,.553,'#f6f5ee')
     }
    }
   }
 }else{
  if(guang){
   let n=Math.max(1,Math.round(w/3.14))
   for(let k=0;k<n;k++){
    let t=l+k*w/n
    wall(b,f,t,z,.344,.391,tile)
    box(t,y+.612,z,.369,1.224,.408,gray)
   }
  }
  if(mei||ying)box(x,y+H-.545,b.front+.042,w,.337,.233,tile)
  if(m){
    wall(b,f,l,z,.413,.418,white)
    box(l,y+.483,z,.602,.967,.55,'#bfbbae','block')
    box(l,y+H-.326,z,.623,.324,.65,white)
  }
 }
 if((li&&f===4||guang&&(f===1||f===4))&&(f===1||r.key==='r'&&(li||r.index>0&&r.index<4))){
   if(!(li&&f===1&&Math.abs(x-b.x)<6)){
    let n=Math.max(1,Math.round(w/3.18)),gap=w/n
    for(let j=0;j<n;j++){
      let x=l+(j+.5)*gap
      box(x-gap/2,y+H*.5,z,.219,H,.225,tile)
      arch(x,z,gap/2-.11,y+1.949,y+H-.095,.231,tile,'cream',.032)
      if(f===4)for(let a of [-1,1])box(x+a*.398,y+1.942,z-.081,.035,1.788,.068,metal)
    }
   }
 }
 if(guang){
   if(r.key==='r'){
    if(!f)flowerRack(b,r)
    else guangBanner(b,r,f)
   }
   if(f>0&&r.key==='r'){
    let mid=r.index>0&&r.index<4
    if(f===1||f===4&&mid)box(l,y+1.85,z+.011,.36,H,.31,tile,'cream')
    for(let h of [1.15,1.331])box(x,y+h,z-.043,w,.041,.059,'#686e6b','metal')
    for(let k=0;k<Math.ceil(w/1.75);k++)box(l+k*w/Math.ceil(w/1.75),y+1.159,z-.055,.046,.396,.048,'#757873','metal')
   }
   if(f===0){
    for(let k=0;k<Math.round(w/3.14);k++){
     let a=l+w*k/Math.round(w/3.14)
     box(a,y+1.1,z+.033,.379,.038,.403,'#e1e1df')
    }
   }
 }
 if(m){
   box(x,y+H-.287,b.hall,w-.002,.118,b.F-b.front,'#bf8d4e','strips')
   for(let i=0,n=Math.round(w/3.76);i<n;i++){
    let t=l+(i+.5)*w/n
    box(t,y+H-.357,b.hall,.168,.037,1.493,'#e8e5da')
    box(t,y+H-.381,b.hall,.12,.022,1.452,'#fffde8','light')
   }
   if(f>=1&&r.key==='r'&&(r.index+f)%2===0&&!opening)windowGarden(b,r,f)
 }
 if(r.key==='r'){
  if(!m&&!(li&&f===0&&r.index===2))box(r.x,y+H-.372,b.hall,.241,.356,b.F-b.front,edge)
  if(!m&&!(li&&f===0&&r.index===2))lampRow(r.x+1.81,y+H-.216,b.hall)
  if(f>0&&!m&&f<5)box(r.x,y+H-.355,b.front+.45,w,.068,.093,metal)
 }
}
function windowGarden(b,r,f){
 // 小盆沿走廊外边缘并排摆放，避开门口与梯口。
 const y=b.y(f),z=b.F-.39
 const rand=rng(f*59+r.index+21),col=['#a9593e','#ad7956','#e2dfcd','#879b77']
 barrier(b,f,r.x-.527,z,1.572,.398)
 for(let j=-1;j<=1;j++){
  const x=r.x-.526+j*.506,h=.241+rand()*.106
  cyl(x,y+h/2,z,.126,h,col[(j+2+f)%4],'flat',.179)
  cyl(x,y+h,z,.182,.041,col[(j+2+f)%4])
  cyl(x,y+h+.021,z,.156,.016,'#604b3e')
  for(let k=0;k<5;k++){
   const a=k*TAU/5+.24*j,l=.106+rand()*.112,dy=h+.161+rand()*.505
   const u=x+Math.cos(a)*l,v=z+Math.sin(a)*l*.766
   beam([x,y+h,z],[u,y+dy,v],.009,'#51632c','flat',4)
   ell(u,y+dy,v,.128,.083,.095,k%2?'#598335':'#74953b','flat','bush',a)
  }
 }
}
function cabinet(b,f){
 let z=b.F,y=b.y(f),x=b.x
 if(b.id==='li'){
  if(f===0){
   porchGalleries(b)
   porch(b)
   barrier(b,1,frogSpot.x,frogSpot.z,.712,.757)
   W.part='丽泽楼 · 一层'
   for(let side of [-1,1]){
    const t=x+side*1.683
    wall(b,f,t,b.front+.326,.369,.412,old,b.lobby.merge-.142)
   }
  }
   if(f===2||f===3)for(let k of [-1,1])box(x+k*4.16,y+b.H/2,z,.527,b.H,.461,tile)
   if(f===0)liDetails(b)
   if(f===0)for(let k of [-1,1]){
    // 北侧凸窗止于后墙外沿，内侧是两跑楼梯共用的转弯平台。
    const stair=b.stairs[k>0?1:0]
    const sx=stair.x+k*.55
    for(let side of [-1,1])box(sx+side*1.094,y+1.177,b.N-.482,.33,2.354,1.079,tile,'cream')
    box(sx,y+2.304,b.N-.482,2.52,.157,1.079,tile,'cream')
    barrier(b,f,sx,b.N-.476,2.52,.882)
   }
 }
 if(b.id==='ying'){
   westTerrace(b,f)
   if(f===0){
    for(let k of [-1,1]){
     let u=x+k*2.149
     for(let s of [-1,1]){
       wall(b,f,u+s*1.383,z,.358,.437,tile)
       box(u+s*1.383,y+.596,z,.363,1.19,.471,gray)
       box(u+s*1.289,y+1.4,z+.168,.079,2.81,.139,metal)
     }
     box(u,y+2.969,z,2.569,.326,.157,'#607476','glass')
     box(u,y+b.H-.363,z,2.659,.711,.257,tile)
    }
    for(let a of [-1,1]){
     wall(b,f,x+a*4.582,z,2.194,.385,tile)
     box(x+a*4.582,y+.518,z,2.205,1.02,.397,gray)
    }
    box(x,y+3.25,z+.826,11.627,.132,1.739,'#536367','metal')
    for(let i=-4;i<=4;i++)box(x+i*1.333,y+3.148,z+.84,.046,.103,1.729,metal)
    yingDetail(b)
   }
   if(f>0&&f<5){
    const u=x+(f-2.4)*.026
    box(u,y+b.H/2,z+.143,1.414,b.H,.317,tile,'cream')
    if(f===4)box(u,y+3.155,z+.121,1.407,.758,.317,tile)
   }
 }
 if(b.id==='guang'){
  if(!f)guangRear(b)
  for(let s of b.stairs){
   box(s.x,y+b.H/2,z+.036,3.267,b.H,.441,tile,'cream')
   barrier(b,f,s.x,z,3.267,.464)
   if(!f)box(s.x,y+.654,z+.117,3.276,1.308,.327,gray)
  }
  if(f===2)sign('光华楼',b.stairs[1].x,y+2.121,z+.291,1.596,7.5,'#733f40','',0,'kai',true)
 }
 if(b.id==='mei'&&f===0){
   for(const [i,letter] of [...'梅国楼'].entries()){
    const px=b.x+(i-1)*3.86,py=b.y(2)+.62,pz=b.F+.177
    box(px,py,pz-.028,1.362,1.411,.12,'#b8afa6','stone')
    box(px,py+.014,pz+.038,1.348,1.391,.047,'#f1ede6','cream')
    sign(letter,px+.02,py-.01,pz+.066,1.205,1.235,'#a09b94','',0,'plaque')
    sign(letter,px,py+.012,pz+.094,1.205,1.235,'#29262d','',0,'plaque')
   }
   let xx=b.right+.137,zz=b.z-.806
   // 端墙上的节庆装饰按搬迁前照片中的红色书卷轮廓塑造。
   box(xx,b.y(2)+.463,zz,.12,1.938,6.39,red)
   for(let k of [-1,1])face([[xx+.076,b.y(2)+1.41,zz],[xx+.076,b.y(2)+1.44,zz+3.244*k],[xx+.076,b.y(2)+3.69,zz+3.786*k],[xx+.076,b.y(2)+3.062,zz]],'#bc322d')
   sign('大 余 中 学',xx+.119,b.y(2)+.497,zz,4.095,.746,'#ffe3aa','',PI/2)
   box(xx,y+1.984,zz,.214,2.16,6.53,'#424446')
   box(xx+.084,y+3.241,zz,.937,.146,7.226,edge)
  }
 if(b.modern){
  // 赭红墙和白色柱带，顶层收口于白檐。
  for(let s of b.stairs){
   if(f>0){
    frontStairWindow(s.x,y,z,s.w+.212,b.H)
   }
   for(let a of [-1,1])box(s.x+a*s.w*.489,y+b.H/2,z+.168,.314,b.H,.519,white)
  }
  if(f===0)for(let q of (b.mapId==='westclass'?[1]:[-1,1]))sign(b.name.slice(0,3),b.x+q*(b.width/2+.261),b.y(b.n)-2,b.z,6.384,1.495,'#ac6b32','',q*PI/2)
 }
}
const ivoryText='#fff8e9'
function roof(b,f){
 const l=b.levels[f],left=l.left,right=l.right,z=b.z,H=b.y(f+1)
 slab(left-.458,right+.458,b.N-.542,b.F+.754,H,.299,b.modern?white:tile,'cream')
 slab(left+.121,right-.121,b.N+.083,b.F-.05,H+.036,.04,b.id==='guang'?'#707071':'#868782',b.modern?'stone':'tar')
 for(let v of [b.N,b.F])box((left+right)/2,H+.156,v,right-left,.312,.172,edge)
 for(let u of [left,right])box(u,H+.156,z,.201,.314,b.d,edge)
 for(let s of b.stairs){
  if(s.x<left||s.x>right)continue
  if(b.id==='guang'){
   // 俯拍中屋面较平，分隔带贴着屋面，没有高挑的楼梯塔。
   box(s.x+s.w*.45,H+.181,z,.178,.355,b.d,'#5d615d','stone')
   for(let k of [-1,1])box(s.x+s.w*.45+k*.186,H+.091,z,.163,.073,b.d,'#555353','stone')
   continue
  }
  if(b.id==='li'){
   box(s.x,H+.68,z+.3,s.w-.27,1.36,4.69,old,'cream')
   box(s.x,H+1.348,z+.3,s.w+.19,.23,5.09,'#94584a')
   box(s.x,H+1.486,z+.3,s.w+.357,.074,5.293,'#b25846')
   continue
  }
  if(b.id==='mei')continue
  box(s.x,H+.695,z-2.84,s.w+.24,1.39,5.217,old,'cream')
  box(s.x,H+1.512,z-2.84,s.w+.581,.23,5.576,tile,'cream')
  box(s.x,H+1.63,z-2.84,s.w+.123,.075,5.143,'#797b79')
 }
 if(b.id==='guang'){
  for(let a of [-1,1]){
   box((left+right)/2,H+.223,z+a*b.d/2,right-left+.346,.467,.251,'#b9b8b0','cream')
   box((left+right)/2,H+.463,z+a*b.d/2,right-left+.461,.083,.333,'#737671')
   box((left+right)/2,H-.229,z+a*(b.d/2+.233),right-left+.628,.213,.683,'#dfdfdc','cream')
  }
  for(let u of [left,right])box(u,H+.235,z,.222,.47,b.d,'#b9b8b0','cream')
 }
 if(b.modern)at(b.x,b.z,0,()=>pitched(b.width,b.d,H+.385,2.537,'#515a66',1.064))
}
function build(b){
 W.part=b.name
 zone(b.mapId||b.id,b.x,b.z,b.width,b.d,b.y(b.n))
 floorplan(b.width,b.d,b.x,b.z,b.modern?'#bb735e':'#b2a794')
 shadow(b.x,b.z,b.width+3,b.d+5,.65,.117)
 for(let l of b.levels){
  const f=l.f,y=l.y
  W.part=b.name+' · '+floorLabel(f)
  const cells=l.cells.filter(q=>q.kind!=='-')
  if(b.id==='li'&&f===4){
   for(let r of [l.cells[0],l.cells.at(-1)]){
    slab(r.l,r.r,b.N,b.F,y,.211,'#767877','stone')
    for(let v of [b.N,b.F])box(r.x,y+.308,v,r.w,.615,.212,tile,'cream')
    box(r.x>0||r.x>b.x?r.r:r.l,y+.308,b.z,.21,.615,b.d,tile,'cream')
   }
  }
  for(let r of cells){
    if(r.kind==='S')landing(b,r,f)
    else academicRoom(b,r,f)
    frontModule(b,r,f)
    const sideEntry=f<=1&&b.id==='li'&&(r.key==='r'&&r.index===2||r.entry&&r.index===1)
    if(!sideEntry&&r.l>l.left+.1&&(r.kind!=='R'||r.index===0)){
     wall(b,f,r.l,(b.N+b.front)/2,.2,b.front-b.N,b.modern?'#f4f0e8':old,b.H,b.modern?'flat':'cream')
    }
    if(r.kind==='R'&&r.index>0){
     wall(b,f,r.l,b.N+.53,.36,1.07,tile)
     wall(b,f,r.l,b.front-.406,.36,.84,tile)
    }
  }
  for(let k of [-1,1]){
    let x=k<0?l.left:l.right,depth=b.front-b.N
    if(b.id==='li'&&f===0)at(x,b.hall,k*PI/2,()=>{
     const half=(b.F-b.front)/2
     arch(0,0,half-.221,y+2.264,y+b.H-.164,.295,tile,'cream',.038)
     for(const side of [-1,1]){
      box(side*(half-.109),y+1.169,0,.222,2.338,.294,tile,'cream')
      box(side*(half-.109),y+.561,0,.232,1.122,.309,gray)
     }
     box(-half+.033,y+1.72,0,.532,3.44,.319,tile)
     box(-half+.033,y+.552,0,.544,1.104,.33,gray)
     sign('丽泽楼',-half+.033,y+2.091,.176,.422,1.225,'#ffe275','#bc3327',0,'kai',true)
     box(0,y+3.248,.159,3.07,.046,.053,metal,'metal')
     box(-half-.108,y+3.242,.221,.171,.149,.362,white)
     box(-half-.108,y+3.242,.408,.134,.123,.017,metal)
     if(k===1)for(const [j,z] of [-2.58,-1.94,-3.36].entries()){
      const u=half-.27,h=[.47,.32,.39][j]
      cyl(u,y+h/2,z,.184,h,j===1?'#545754':'#984d37','flat',.124,10)
      block(u,z,.35,.35,h)
      for(let m=0;m<8;m++){
       const dx=.131*Math.cos(m*2.4),dz=.17*Math.sin(m*2.4),v=y+h+.23+.105*(m%4)
       beam([u,y+h,z],[u+dx,v,z+dz],.012,'#4d6636','flat',5)
       ell(u+dx,v-.068,z+dz,.096,.152,.084,m%2?'#768844':'#567039','hedge','bush')
       if(j===1)ell(u+dx,v+.064,z+dz,.052,.046,.063,'#db8494')
      }
     }
    })
    wall(b,f,x,(b.N+b.front)/2,.236,depth,tile)
    if(f===0)box(x,y+.546,(b.N+b.front)/2,.259,1.098,depth,gray)
    let joined=f<5&&(k===1&&b.id==='ying'||k===-1&&b.id==='mei')
    // 只有萤竹、丽泽四个朝中轴的首层廊口通向柱廊。教室山墙保留。
    const galleryEnd=b.modern&&k===-Math.sign(b.x)
    const groundExit=galleryEnd&&f===0&&b.mapId!=='emei'
    const toHall=galleryEnd&&f===skyFloor
    if(!joined&&!toHall&&f>0){
     wall(b,f,x,b.hall,.202,b.F-b.front,b.modern?brick:tile,b.modern?b.H:1.072,b.modern?'brick':'cream')
     if(!b.modern)box(x,y+1.075,b.hall,.26,.083,b.F-b.front,edge)
    }
    if(b.modern){
     let stop=toHall||groundExit?b.front:b.F
     box(x+k*.049,y+b.H/2,(b.N+stop)*.5,.282,b.H,stop-b.N,f===4?white:brick,'brick')
     if(k===-1&&b.mapId==='westclass'){
      // 从球场望过来，两栋萤竹楼的侧墙各有一条偏向南端的窄竖窗。
      const pane=b.z+3.782
      glass(x-.21,y+2.339,pane,2.213,2.123,-PI/2,false,true)
      for(let s of [-1,1])box(x-.208,y+b.H/2,pane+1.132*s,.138,b.H,.154,white)
      box(x-.206,y+.061,pane,.129,.109,2.345,white)
      if(f===4){
       box(x-.184,y-.021,b.z,.497,.411,b.d+.707,white)
       box(x-.269,y+b.H-.095,b.z,.677,.233,b.d+.728,white)
       for(let t of [-.846,.846]){
        box(x+2.239,y+b.H+1.712,b.z+t,.612,2.501,.693,white)
        box(x+2.239,y+b.H+2.921,b.z+t,.737,.113,.813,white)
       }
      }
     }else for(let j of [-1,1]){
      if(toHall&&j>0||groundExit&&(j>0||b.id!==b.mapId))continue
      glass(x+k*.204,y+2.055,b.z+j*3.365,2.318,2.171,k*PI/2)
     }
     if(groundExit){
      box(x,y+b.H-.205,b.hall,.38,.41,b.F-b.front,white)
      mark(x,b.hall,1.4,b.F-b.front,'#d8c6a1',4.1)
     }
     if(toHall){
      box(x,y+3.568,b.hall,.285,.927,3.015,white)
      sign('三层环廊',x-k*.154,y+3.41,b.hall,1.377,.315,white,'#1f6553',-k*PI/2,'sans')
     }
     box(x,y+.137,(b.N+stop)*.5,.734,.268,stop-b.N,white)
    }
  }
  if(b.id==='guang'&&f===0){
   for(let k of [-1,1]){
    const u=k<0?b.left:b.right,h=b.n*b.H
    box(u+k*.126,b.y(0)+h*.5,b.z-(b.F-b.front)*.5,.062,h,b.front-b.N,'#f1f0ec','cream')
    box(u+k*.164,.759,b.z-(b.F-b.front)*.5,.037,1.194,b.front-b.N-.148,'#606464')
    for(let a of [b.front+.013,b.N+.127])cyl(u+k*.19,h*.5,a,.072,h,'#ccc8b9','metal',.072,9)
    for(let i=0;i<14;i++)box(u+k*.19,i*1.38+.85,b.front+.012,.179,.034,.195,'#969a98')
    for(let j of [b.N,b.front,b.F]){
     box(u,b.y(0)+h*.5,j,.341,h,.346,'#f3f3ed','cream')
     box(u,.765,j,.365,1.179,.365,'#5f6260')
    }
   }
  }
  cabinet(b,f)
  if(f===b.n-1)roof(b,f)
 }
}
export function schoolBlocks(){
 initDecks()
 for(let b of W.buildings)if(!b.interior&&!b.lab)build(b)
 if(W.data.id==='old'){
   let b=W.buildings[2],l=b.right,r=W.buildings[3].left
   W.part='萤竹楼与梅国楼之间的外廊'
   for(let f=0;f<5;f++){
    slab(l,r,b.front,b.F,b.y(f))
    box((l+r)/2,b.y(f)+b.H/2,b.front,r-l,b.H,.25,tile)
    if(f)rail(b,f,l,r,b.F,'wire')
   }
 }
}

export function libraryLandings(b){
 W.part='图书馆 · 北侧内梯'
 for(let s of b.stairs)for(let f=0;f<b.n;f++)landing(b,s,f)
}

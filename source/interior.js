import {studyDesk,modernFront,boardLabels} from './classFurniture.js'
import {W,at,box,cyl,beam,ell,face,sign,block,shadow,loc,item} from './world.js'
import {PI,TAU,rng,mix} from './data.js'
import {deskRows} from './decks.js'
import {barrier} from './storey.js'
const ivory='#faf8ef',iron='#555e64',slate='#375952',oak='#b88651',rust='#bc3433'
const pages=['#cee0e1','#eae5cf','#b6cce2','#dfd2c4','#eee7dc','#dddba8','#b86a52','#5a8a8b','#f4c978','#6b97b3']
// 成套桌椅以共享网格引用，室内物件跟随其楼层。独立 GLB 也复用同一份几何。
export function repeat(key,x,y,z,fn){
 const title='@'+key
 const p=loc(x,y,z),proto=W.repeats[title]??={o:p,copies:[]}
 proto.copies.push({part:W.part,p})
 if(proto.copies.length===1){
   W.asset=title
   at(x,z,0,fn,y)
   W.asset=null
 }
}
function fan(x,y,z,steel){
 cyl(x,y-.216,z,.025,.429,steel,'metal',.025,7)
 cyl(x,y-.459,z,.15,.126,'#b7b8a9','metal',.155,12)
 cyl(x,y-.532,z,.125,.041,'#999d93','metal',.086)
 for(let j=0;j<3;j++)at(x,z,j*TAU/3+.57,()=>{
  box(.412,y-.496,0,.647,.032,.146,steel,'blade')
  box(.167,y-.472,0,.197,.045,.06,iron,'blade')
 })
}
export function lampRow(x,y,z,w=1.29){
 const metal='#afb2aa'
 for(let k of [-1,1])box(x+k*w*.369,y-.108,z,.013,.22,.013,metal)
 box(x,y-.245,z,w,.087,.176,'#dbdbd0')
 for(let k of [-1,1])box(x,y-.304,z+k*.045,w-.04,.038,.043,'#fffcdf','light')
}
function desk(x,z,modern,seed,k,withBooks){
 let rng=seed
 if(modern)studyDesk(x,z)
 else{
 let blue='#345ca5'
 let c=['#dcb876','#d3a964','#e0bb70','#eac790'][k%4],lx=x+.365
 let leg='#717774'
 box(x,.751,z,.485,.058,.652,blue)
 box(x,.784,z,.463,.014,.607,c,'wood')
 box(x-.148,.796,z-.167,.037,.008,.205,blue)
 box(x,.641,z,.401,.151,.582,'#b9a788')
 box(x+.207,.649,z,.018,.108,.539,'#595348')
 box(x+.204,.619,z,.073,.036,.361,'#eaefea')
 for(let s of [-1,1]){
  box(x,.345,z+s*.27,.043,.69,.033,leg)
  box(x,.043,z+s*.27,.435,.039,.053,leg)
  box(lx+.017,.224,z+s*.218,.039,.415,.046,leg)
  box(lx+.015,.022,z+s*.218,.351,.041,.049,leg)
  box(lx+.173,.568,z+s*.19,.03,.432,.034,leg)
 }
 box(x,.31,z,.045,.035,.532,leg)
 box(lx,.442,z,.334,.06,.46,'#b7a372')
  box(lx+.153,.754,z,.037,.164,.428,'#bf985e','wood')
  box(lx+.184,.721,z,.033,.043,.406,leg,'metal')
 }
 if(withBooks>0){
  let n=1+Math.floor(rng()*(modern?10:4))
  for(let i=0;i<n;i++){
   let a=(rng()-.5)*.241,u=x-.026+rng()*.04
   box(u,.817+i*.034,z+.131,.281,.031,.206,'#f8f4df','flat',a)
   box(u,.834+i*.034,z+.131,.29,.006,.214,pages[Math.floor(rng()*pages.length)],'flat',a)
  }
 }
 if(withBooks>1){
  let n=4+Math.floor(rng()*5)
  for(let i=0;i<n;i++){
   let h=.225+rng()*.094,a=x-.092+rng()*.02
   box(a,.796+h*.5,z-.245+i*.027,.186,h,.025,pages[Math.floor(rng()*pages.length)])
   box(a+.007,.797+h*.5,z-.245+i*.027,.174,h-.01,.021,'#f2edda')
  }
 }else if(withBooks===0&&rng()>.52)box(x+.089,.801,z-.145,.118,.012,.017,'#493e38','flat',rng()*.45)
}
function boardAndLight(b,r,variant,seed){
 let L=-r.w/2,R=r.w/2,d=b.front-b.N,co=b.modern?'#f2ead9':'#edeee8',H=b.H
 // 讲台、推拉板、粉笔槽、挂钟和电子屏。
 if(b.modern){
  modernFront(L,variant===2)
 }else{
 box(L+.69,.075,0,1.29,.15,5.71,'#a49079','wood')
 box(L+.72,.16,0,1.292,.035,5.7,'#d7c5aa','wood')
 box(L+1.276,.518,.12,.57,.733,1.39,'#926448','wood')
 box(L+1.276,.915,.12,.7,.072,1.57,'#85583e','wood')
 box(L+1.05,.993,.12,.073,.151,1.57,'#a67448','wood')
 box(L+1.576,.59,.12,.022,.485,1.19,'#b08056','wood')
 box(L+.183,1.734,0,.143,1.75,5.71,'#80714a','wood')
 for(let i=0;i<4;i++){
   box(L+.264,1.74,(i-1.5)*1.391,.05,1.596,1.369,i%2?'#26504a':'#285249','board')
   if(i<3)box(L+.30,1.74,(i-1)*1.391,.035,1.61,.025,'#bfad82','metal')
 }
 }
 if(!b.modern){
 box(L+.301,.883,0,.158,.052,5.75,'#ababa1','metal')
 box(L+.337,.938,-.91,.082,.06,.22,'#d3cdb3')
 for(let i=0;i<5;i++)box(L+.324,.923,-.5+i*.14,.021,.017,.1,i%2?'#e7b273':'#e6eee1')
 let ax=L+.196
 for(let [x,rr,cc] of [[ax,.238,'#777c74'],[ax+.031,.211,'#faf9f2']])item('cyl24_1','flat',cc,loc(x,2.963,0),[rr,.05,rr],0,[1,0,0])
 for(let j=0;j<12;j++)box(ax+.065,2.963+Math.sin(j*PI/6)*.172,.172*Math.cos(j*PI/6),.017,.02,.021,'#535351')
 beam([ax+.08,2.963,0],[ax+.08,3.06,.067],.012,iron)
 beam([ax+.08,2.963,0],[ax+.08,2.95,.158],.009,iron)
 for(let k of [-1,1]){
  box(L+.173,3.05,k*3.04,.15,.21,.32,'#454640')
  box(L+.198,3.211,k*1.95,.047,.36,1.63,rust)
  for(let j=0;j<4;j++){
    let z=k*(.533+j*.428)
    lozenge(L+.202,2.773,z)
  }
 }
 }else item('cyl24_1','flat','#5c2922',loc(L+.211,3.018,0),[.216,.077,.216],0,[1,0,0])
 box(R-.153,1.822,0,.09,1.675,5.55,'#918364','wood')
 box(R-.215,1.822,0,.04,1.57,5.41,variant===1?'#365e55':'#d3b997')
 for(let a=0;a<8;a++){
   let z=(a-3.5)*.626
   box(R-.25,1.87,z,.016,.81,.531,pages[(a*3+variant)%pages.length])
   for(let j=0;j<6;j++)box(R-.26,2.038-j*.074,z,.008,.014,j===5?.214:.354,'#727979')
 }
 if(!b.modern){
 box(L+.152,1.949,-3.38,.056,.96,.668,'#fffbef')
 box(L+.192,2.375,-3.38,.027,.12,.681,rust)
 for(let i=0;i<8;i++)box(L+.201,1.72+i*.067,-3.38,.02,.012,.52,'#a79580')
 }else for(let s of [-1,1]){
  const x=L+.873
  box(x,H-.635,s*1.665,.129,.087,2.31,ivory)
  box(x,H-.687,s*1.665,.1,.035,2.177,'#fffeeb','light')
  for(let t of [-1,1])box(x,H-.405,s*1.665+t*.871,.01,.443,.01,iron)
 }
 for(let j of [-1,1]){
  for(let k of [-1,1])fan(j*r.w*.23,H-.215,k*1.743,'#d9dad3')
  for(let k of [-1,0,1])lampRow(k*r.w*.294,H-.227,j*2.956)
 }
 lampRow(0,H-.241,0)
 for(let u of [-r.w*.265,r.w*.265])box(u,H-.272,0,.275,.172,d-.22,co)
 for(let o of [-1,1])box(0,H-.263,o*d*.455,r.w-.25,.043,.059,'#9a9a90')
}
function lozenge(x,y,z){
 item('box','flat','#b92e2e',loc(x,y,z),[.029,.257,.257],0,[0,Math.SQRT1_2,Math.SQRT1_2])
}
export function classroom(b,r,f){
 let x=r.x,z=r.cz,y=b.y(f),L=r.l,R=r.r,modern=b.modern
 // 留出一间毕业影像中清桌后的教室。其余班级保留书堆、笔和黑板上的练习。
 let variant=(b.id==='guang'&&r.index===2&&f===2||b.id==='ying'&&f===5)?3:(r.index+f*2)%3
 const {n,columns,first,last,taken}=deskRows(b,r)
 const angle=r.axis<0?PI:0
 repeat((modern?'新校区':b.id)+'-课桌-'+r.w.toFixed(3)+'-'+variant+'-'+r.axis+(taken?'-'+r.unit:''),x,y,z,()=>at(0,0,angle,()=>{
   let seed=rng(248+variant*13+b.id.length)
   boardAndLight(b,r,variant,seed)
   for(let row=0;row<n;row++){
    let px=mix(first,last,row/(n-1))
    for(let k=0;k<8;k++){
      let v=seed(),how=v>(variant===1?.46:.76)?2:v>.27?1:0
      const clear=variant===3||modern&&variant===2||row===taken?.row&&k===taken.col
      desk(px,columns[k],modern,seed,k+row,clear?-1:how)
    }
   }
 }))
 // 两侧门前及四列课桌之间留出连续通道。
 for(let i=0;i<4;i++){
  let z0=(columns[i*2]+columns[i*2+1])/2
  barrier(b,f,x+r.axis*((first+last)*.5+.166),z+r.axis*z0,last-first+.894,1.344)
 }
 barrier(b,f,x+r.axis*(1.264-r.w/2),z+.12*r.axis,.74,1.6)
 if(modern)barrier(b,f,L+.462,z+3.634,.56,.66)
 at(x,z,angle,()=>{
 const L=-r.w/2,R=r.w/2,z=0
 if(modern){
  boardLabels(L,y,variant===2)
 }else{
 for(let k of [-1,1]){
  sign(k<0?'守正出新':'怀朴寻道',L+.227,y+3.212,z+1.95*k,1.44,.285,'#f7e2ae','',PI/2,'kai')
 }
 for(let j=0;j<8;j++){
  sign('静能生慧勤能补拙'[j],L+.223,y+2.777,z+(3.5-j)*.428+.319*Math.sign(3.5-j),.213,.21,'#f6dfa5','',PI/2,'kai')
 }
 if(variant===2){
   sign('大 余 中 学',L+.307,y+1.884,z,2.337,.379,'#e8eee0','',PI/2)
   sign('怀 朴 寻 道     守 正 出 新',L+.307,y+1.387,z,2.713,.204,'#e3dfa8','',PI/2,'kai')
 }else if(variant!==3){
   const lines=variant===0?[
    ['语 文','背诵课文','整理笔记','预习新课'],['数 学','函数与导数','完成练习','订正错题'],['英 语','单词听写','阅读训练','周练一份'],['物 理','复习电场','整理实验','习题三、四']
   ]:[
    ['论 语','学而时习之','不亦说乎','温故而知新'],['有朋自远方来','不亦乐乎','知之为知之','是知也'],['数 学','三角函数','正弦定理','余弦定理'],['今日值日','擦黑板','关灯关扇','关好门窗']
   ]
   for(let j=0;j<4;j++){
    for(let i=0;i<4;i++){
     let t=lines[j][i],u=z+(1.5-j)*1.391+.46
     sign(t,L+.305,y+2.233-i*.305,u-t.length*.082,Math.min(1.233,t.length*.184),.204,i===0?'#e8deab':'#e0e5d7','',PI/2,'kai')
    }
   }
 }
 if(b.H>=3.76)sign('五星红旗',L+.224,y+3.408,0,.637,.425,'','',PI/2,'flag')
 }
 sign('学习园地',R-.248,y+2.463,z,1.65,.241,'#fbf5dd','',-PI/2,'sans')
 if(!modern)sign('高考倒计时',L+.198,y+2.374,z-3.38,.62,.102,'#f7ecd5','',PI/2,'sans')
 })
 // 开向外廊的两扇门，向内敞开后贴墙。
 for(let k of [-1,1]){
   let xx=x+k*(r.w/2-.31),zz=b.front-.74
   const walnut=b.id==='guang'&&!f
   let color=modern?'#454f52':walnut?'#523a32':'#386e61'
   box(xx,y+1.173,zz,.074,2.337,1.225,color,modern?'metal':'wood')
   box(xx-k*.04,y+.666,zz,.042,.964,1.048,modern?'#4b5658':walnut?'#684737':'#43786b','wood')
   if(modern){
    box(xx-k*.044,y+1.813,zz,.029,.808,1.043,'#70848a','glass')
    for(let i=-2;i<=2;i++){
     const p=zz+i*.16
     for(let v of [-1,1])beam([xx-k*.067,y+1.429,p-v*.147],[xx-k*.067,y+2.192,p+v*.147],.011,color,'metal',5)
    }
   }else for(let j=0;j<4;j++)box(xx-k*.044,y+1.671,zz+(j-1.5)*.253,.031,.621,.194,'#86a0a5','glass')
   if(!modern){
    let pt=a=>[xx-k*.056,y+2.037+.221*Math.sin(a),zz+.471*Math.cos(a)]
    for(let j=0;j<14;j++){
     let a=PI*j/14,d=a+PI/14
     face([[xx-k*.056,y+2.037,zz],pt(a),pt(d)],'#263f3b')
     beam(pt(a),pt(d),.016,'#73a184','flat',5)
     if(j%3===1)beam([xx-k*.065,y+2.037,zz],pt(a),.022,'#5e976e','flat',6)
    }
    box(xx-k*.063,y+2.022,zz,.027,.048,.973,'#73a685')
    for(let j of [-1,1]){
     box(xx-k*.065,y+.683,zz+j*.244, .02,.821,.428,walnut?'#5d4035':'#38665c','wood')
     box(xx-k*.076,y+1.083,zz+j*.244, .019,.041,.422,walnut?'#795446':'#5f8775')
    }
    for(let j of [.289,1.069,2.023])box(xx,y+j,zz+.559,.145,.152,.065,'#7a7164','metal')
   }
   box(xx-k*.041,y+1.322,zz,.042,.067,1.178,color)
   cyl(xx-k*.089,y+.991,zz-.452,.039,.14,'#b9b7a2','metal')
   barrier(b,f,xx,zz,.152,1.23)
 }
}
// 保留靠窗和书架两端的通道。模型、椅背和书架的阻挡用相同中心线。
export const readingLayout={row:2.132,shelf:4.14,shelfLength:5.18}
export function stacks(b,r,f){
 const {row,shelf,shelfLength}=readingLayout
 let x=r.x,z=r.cz,y=b.y(f)
 repeat(b.id+'-阅览桌',x,y,z,()=>{
   const random=rng(485)
   for(let j of [-1,1]){
    const d=j*row
    for(let s of [-1,1]){
     box(s*1.637,.761,d,2.96,.076,1.52,'#e1c091','wood')
     for(let k of [-1,1])box(s*1.637+k*1.24,.36,d,.12,.731,1.357,'#dbd8cb')
     for(let k of [-1,1])for(let i of [-.793,.0,.793]){
      let u=s*1.637+i
      box(u,.468,d+k*1.002,.508,.099,.535,'#578ca9')
      box(u,.691,d+k*1.253,.508,.485,.074,'#6996ab')
      for(let a of [-1,1])box(u+.202*a,.253,d+k*.99,.04,.5,.431,iron)
     }
    }
    lampRow(0,b.H-.226,d)
    for(let i=0;i<5;i++)box(-2.3+i*1.145,.83,d+random()*.43,.329,.077,.26,pages[i])
   }
   const u=shelf
   box(u,1.15,0,.45,2.299,shelfLength-.132,'#af794c','wood')
   for(let k=0;k<5;k++){
    box(u,.14+.42*k,0,.8,.073,shelfLength,'#d4b082','wood')
    for(let s of [-1,1])for(let i=0;i<38;i++)box(u+s*.29,.33+k*.42,(i-18.5)*shelfLength/38,.209,.219+random()*.127,.125,pages[Math.floor(random()*pages.length)])
    for(let z of [-2.54,-1.27,0,1.27,2.54])box(u,.339+.42*k,z,.811,.429,.066,'#c18e61','wood')
   }
 })
 for(let j of [-1,1])barrier(b,f,x,z+j*row,6.246,2.598)
 barrier(b,f,x+shelf,z,.828,shelfLength)
}

import {W,at,box,cyl,ell,sign,wall,block,shadow,pad,zone,floorplan} from './world.js'
import {PI,TAU} from './data.js'
import {oldHalls,diningWestBay,diningWestZ} from './dimensions.js'
import {glass,windowRow} from './architecture.js'
import {counterX,counterDepth,counterShell,serviceWindow} from './counterBay.js'
import {diningInterior} from './diningStairs.js'
import {repeat} from './interior.js'
const ivory='#faf8f3',green='#a9c752',light='#c8d986',dark='#41474b',iron='#7e8384',timber='#c9a889'
function table(x,z,crosswise=false){
 let w=2.6,h=.796
 repeat(crosswise?'食堂餐桌横列':'食堂餐桌',x,.153,z,()=>{
  box(0,h,.019,w,.058,.716,'#bdb9a5','metal')
  box(0,h-.055,.019,w-.145,.092,.619,iron,'metal')
  box(0,h+.032,0,.236,.008,.11,'#b74031')
  for(let j=-1;j<=1;j++)box(j*.057,h+.037,0,.035,.005,.052,'#fcdfbf')
  for(let m of [-1,1]){
   box(m*1.082,.392,0,.108,.755,.132,dark,'metal')
   box(m*1.082,.074,0,.083,.073,1.465,iron,'metal')
   box(0,.225,m*.687,2.249,.081,.065,dark,'metal')
   box(m*1.082,.172,m*.352,.071,.263,.769,dark)
   for(let i=0;i<4;i++){
    let u=(i-1.5)*.637
    cyl(u,.353,m*.687,.031,.239,iron,'metal',.031,6)
    cyl(u,.462,m*.687,.182,.054,'#247db9','flat',.193,16)
    cyl(u,.499,m*.687,.194,.035,'#268dcb','flat',.179,16)
   }
  }
 })
 block(x,z,2.591,1.706,.98)
}
export const lunchPrices=['5元一素','6元一荤一素','7元两荤一素']
export const lunchWish='余中人，不管到哪都要好好吃饭呀'
function lunchSigns(x,z,width,n){
 // 从大厅面向北排，右手是石磨肠粉所在的东端。只在这头的上半扇玻璃贴一组价目。
 const bay=width/n
 lunchPrices.forEach((t,i)=>{
  const u=x+width/2-(2.5-i)*bay
  sign(t,u,2.289,z+.148,t.length*.311,.345,'#fff1a7','',0,'sans')
 })
 // 窗台以下的寄语横幅。铜扣压住包边，避开上面的金属台面。
 const cx=x+.47*bay,y=.702,w=6.1*bay,h=.866
 box(cx,y,z+.214,w+.034,h+.033,.035,'#7f191d')
 box(cx,y,z+.237,w,h,.026,'#e02025')
 for(const side of [-1,1]){
  box(cx,y+side*(h/2-.043),z+.254,w-.06,.014,.006,'#ffb059')
  box(cx+side*(w/2-.05),y,z+.252,.054,h-.055,.008,'#c01520')
  for(const k of [-1,1])ell(cx+side*(w/2-.088),y+k*(h/2-.086),z+.266,.034,.034,.018,'#dfa657','metal')
 }
 sign(lunchWish,cx,y,z+.263,w-1.45,.75,'#fff3b9','',0,'sans')
}
function stall(x,z,width,n){
 lunchSigns(x,z,width,n)
 wall(x,z,width,.368,1.272,timber,'cream')
 box(x,1.252,z+.148,width,.103,.605,'#dee1d9','metal')
 box(x,3.567,z,width,1.589,.362,timber,'cream')
 for(let j=0;j<n;j++){
  let u=x-width/2+(j+.5)*width/n,w=width/n
  box(u,1.971,z-.081,w,1.731,.113,'#b7c3b7','glass')
  box(u,1.982,z+.116,w,.073,.133,iron,'metal')
  for(let k of [-1,0,1])box(u+k*w*.495,2.02,z+.136,.068,1.537,.087,iron,'metal')
  for(let k=0;k<5;k++){
   let a=u+(k-2)*w*.174
   box(a,1.279,z+.312,w*.166,.068,.298,'#84908a','metal')
   box(a,1.32,z+.312,w*.135,.022,.235,['#d1a45b','#89a34d','#ba7556','#e8dec3','#638846'][k])
  }
  if(j%2===0){
   box(u+.639,2.752,z+.24,.995,.55,.163,dark)
   box(u+.639,2.753,z+.338,.94,.48,.044,'#22404e')
   box(u+.527,2.79,z+.378,.342,.053,.024,'#d6bb7b')
  }
  sign(String(j+1).padStart(2,'0'),u,3.313,z+.192,.681,.415,'#fff7ea','#994243',0,'sans')
  block(u,z+.026,w,.527,4.34)
 }
}
function fan(x,z){
 cyl(x,3.777,z,.025,.807,'#dadcd8','metal',.025,6)
 cyl(x,3.388,z,.11,.139,'#b7b6af','metal',.146,10)
 for(let k=0;k<3;k++)at(x,z,k*TAU/3+.492,()=>box(.412,3.423,0,.675,.026,.121,'#d6d9d2','blade'))
}
// 面向东侧档口，局部横轴由北向南。以实拍中关东水煮和石磨肠粉之间的卷帘门为原点。
function eastCounters(){
 const z=0
 const counters=[
  [-10.555,-7.785,'口口鲜','#9b2d26','#ffe59a',['蒸饺　粽子','水饺　芋包子','馄饨　麻圆','年糕　卤鸡蛋']],
  [-7.785,-4.415,'正宗兰州拉面','#283456','#fff0b8',['拉面　热干面','凉面　杂酱面','刀削面　酸辣粉','番茄鸡蛋面　麻辣面']],
  [-4.415,-1.055,'关东水煮','#ebc458','#8c271e',['燕饺　海带　干蒸','虾球　淡水丸　蟹排','生菜　龙凤片　鱿鱼花','豆干　金针菇　牛肉丸']],
  [1.055,4.855,'石磨肠粉','#ffdc6d','#39354c',['鸡蛋肠　白粥','肉沫肠　八宝粥','火腿肠　绿豆粥','肉沫加蛋　皮蛋瘦肉粥']],
  [4.855,8.565,'老台門','#f0c053','#9d3326',['鲜肉小笼包　豆沙包','粉丝包　香辣土豆包','木耳包　奶黄包','鲜肉包　红糖馒头']]
 ]
 counterShell()
 for(const [i,[left,right,title,bg,ink,items]] of counters.entries()){
  const x=(left+right)/2,w=right-left
  serviceWindow(left,right,i)
  box(x,3.321,z,w,2.068,.32,timber,'wood')
  box(x,2.867,z+.18,w,1.183,.047,bg)
  const red=title==='口口鲜',buns=title==='老台門'
  if(red)sign(title,left+.228,2.867,z+.216,.312,1.038,ink,'',0,'kai',true)
  else if(buns){
   sign('土家酱香饼',left+.303,2.867,z+.216,.576,1.152,ink,'#ffde80',0,'sans',true)
   sign('现磨豆浆',right-.284,2.867,z+.216,.533,1.152,ink,'#ffde80',0,'sans',true)
   sign(title,x,3.238,z+.216,1.13,.336,'#ffedbe','#9e3424',0,'kai')
  }else{
   sign(title,x,3.238,z+.216,w*.855,title==='石磨肠粉'?.417:.366,ink,'',0,title==='关东水煮'?'kai':'sans')
  }
  const itemInk=red||title==='正宗兰州拉面'?ink:'#43362d'
  for(let i=0;i<items.length;i++)
   sign(items[i],red?x+.208:x,(red?3.26:2.945)-i*(red?.238:.163),z+.216,w*.551,red?.199:.157,itemInk,'',0,'sans')
  for(const j of [-1,1]){
   if(red&&j<0)continue
   const u=x+j*w*(buns?.279:.386),y=buns?3.238:2.641
   ell(u,y,z+.22,.255,.175,.02,'#f7ede1')
   ell(u,y,z+.243,.222,.142,.013,j<0?'#ad5c30':'#daa15a')
   for(let k=-1;k<=1;k++)ell(u+k*.105,y+.045*k,z+.259,.061,.038,.009,k?'#eebb6a':'#6d8845')
  }
 }
 // 卷帘仅设在通道最外端，内端不再立第二重门框。
 const back=-counterDepth,open=3.13
 box(0,open+.218,back,2.04,.436,.108,'#818983','metal')
 for(let j=0;j<5;j++)box(0,open+.045+j*.086,back+.063,2.04,.015,.022,'#555f59','metal')
 box(0,open,back,2.073,.077,.169,'#45514e','metal')
 for(const s of [-1,1]){
  wall(1.05*s,back,.083,.294,4.35,ivory)
  box(1.01*s,1.904,back+.06,.072,3.515,.173,iron,'metal')
 }
 box(0,3.68,back+.111,2.123,.254,.343,'#4b6644')
 box(0,4.061,back,2.11,.512,.33,ivory)
}
export function canteen(){
 const {width:w,depth:d,x:cx,z:cz,H,floors:n}=oldHalls.dining
 W.part='食堂 · 一层'
 zone('dining',cx,cz,w,d,H*n)
 floorplan(w,d,cx,cz,'#b4a48d')
 pad(cx,cz,w,d,.153,'#a49e91','floor')
 shadow(cx,cz,w+2,d+2,.48,.119)
 at(cx-18,cz+78.5,0,()=>groundHall(diningWestZ-(cz+78.5)))
 at(cx,cz,0,()=>upperHall(w,d,H,n))
 diningInterior(W.buildings.find(b=>b.dining))
}
function groundHall(westZ){
 // 2023 年校庆图集从西向东拍到北侧连续的售饭窗和宽过道。
 wall(18,-93.72,45,3.56,4.48,ivory)
 stall(13.05,-91.71,27.1,9)
 for(const [x,w] of [[-2.5,4],[33.55,13.9]])wall(x,-91.71,w,.39,4.405,ivory)
 for(let i=0;i<4;i++){
  const u=28.34+i*2.31
  box(u,2.36,-91.481,2.052,1.343,.077,i%2?'#b2d3bf':'#ebddaf')
  for(let k=0;k<4;k++)box(u,2.531-k*.152,-91.433,1.363,.027,.017,'#63716e')
  box(u,2.799,-91.433,1.452,.086,.019,'#ae4934')
 }
 // 黄线处是售卖窗，档口后厨一直延伸到院墙。
 at(counterX-6.5,-76.4,-PI/2,eastCounters)
 // 西门对着宿舍院，门扇、雨篷、平台与门洞一起定位。局部横轴朝北。
 at(-4.32,westZ,PI/2,()=>{
  for(const s of [-1,1]){
   wall(s*2.32,0,.502,.52,4.41,ivory)
   box(s*2.014,1.754,0,.115,3.232,.343,iron,'metal')
   box(s*1.951,1.536,.826,.105,2.758,1.615,'#658782','glass')
   block(s*1.951,.826,.105,1.615,2.925)
  }
  box(0,3.83,0,4.34,1.113,.384,ivory)
  box(0,3.078,0,4.01,.443,.217,'#52766f','glass')
  box(0,3.534,-.975,6.407,.241,2.158,'#d2cec2','stone')
  pad(0,-1.277,5.772,2.718,.142,'#bdb6a9','stone')
  wall(4.12+diningWestBay,0,3.13,.341,4.406,ivory)
  for(const bay of [1,-1,-2,-3,-4]){
   const side=Math.sign(bay),x=side*(2.571+(Math.abs(bay)-.5)*diningWestBay)
   wall(x,0,diningWestBay,.338,1.066,ivory)
   wall(x+side*2.118,0,.19,.383,4.41,ivory)
   box(x,3.873,0,diningWestBay,1.153,.344,ivory)
   for(let k=-3;k<=3;k++)box(x+.616*k,2.18,0,.054,2.279,.089,dark,'metal')
   for(const y of [1.07,2.72,3.287])box(x,y,0,diningWestBay,.064,.092,dark,'metal')
  }
 })
 // 南面只有雨篷下的正门，其余开间均为格窗。
 for(let i=0;i<9;i++){
  let x=18+(i-4)*4.534,z=-61.644
  wall(x-2.193,z,.222,.319,4.406,ivory)
  box(x,3.85,z,4.54,1.231,.318,ivory)
  if(i===4){
    for(let k of [-1,1]){
      wall(x+k*1.853,z,.847,.283,3.38,ivory)
      box(x+k*1.432,1.702,z,.109,3.285,.338,iron)
      box(x+k*1.417,1.476,z-.772,.093,2.636,1.511,'#739393','glass')
      block(x+k*1.417,z-.771,.099,1.537,2.897)
    }
    box(x,3.012,z,2.741,.381,.16,'#507470','glass')
   }else{
    wall(x,z,4.531,.26,1.063,ivory)
    for(let j=-3;j<=3;j++)box(x+.63*j,2.111,z,.068,2.29,.098,'#252b2d')
    for(let j of [1.084,2.686,3.238])box(x,j,z,4.532,.083,.106,'#252b2d')
   }
 }
 for(let i=0;i<4;i++){
  let z=-65.262-i*7.237
  for(let x of [12.46,25.5]){
   wall(x,z,.636,.665,4.401,green,'flat')
   box(x,.862,z,.695,1.439,.707,'#e4ccaa','cream')
   box(x,1.599,z,.709,.099,.732,'#ebe1c5')
   box(x,3.96,z,.844,.486,.815,light)
   box(x,1.273,z+.36,.343,.452,.021,'#f2e8d2')
   box(x,1.093,z+.376,.319,.062,.017,'#a42e27')
   for(let j=0;j<3;j++)box(x,1.39-j*.062,z+.376,.231,.022,.013,iron)
  }
  const cut=i===0?4.566:0
  box(18+cut/2,4.134,z,44.85-cut,.539,.574,ivory)
  box(18+cut/2,3.853,z,44.85-cut,.05,.511,green)
  for(let x of [6.33,17.182,28.933,35.58])fan(x,z-.861)
 }
 for(let x of [7.405,12.46,17.456,21.44,25.5,31.42,38.4]){
   box(x,4.158,-76.719,.466,.47,30.589,ivory)
   box(x,3.899,-76.719,.432,.052,30.599,green)
   for(let i=0;i<4;i++){
    const z=-68.776-i*7.22
    cyl(x,3.597,z,.012,.631,ivory,'metal',.012,6)
    cyl(x,3.273,z,.074,.089,'#deded5','metal',.037,10)
    cyl(x,3.219,z,.067,.022,'#fff7d5','light',.067,10)
   }
 }
 // 以地面坐标排桌。北侧按 2023 年图集横排，东窗附近按 3564、3565 顺排。
 // 南门中轴和东西向通道连续，近东墙留作排队，近西门的一段做集散区。
 at(-6.5,-5.9,0,()=>{
  for(const x of [10.1,12.74,15.23,17.51,21.02,26.89,30.17,33.88]){
   for(const z of [-77.54,-74.67])at(x,z,PI/2,()=>table(0,0,true))
  }
  for(const x of [9.32,12.48,15.64,20.96,26.45,30.3,34.13,37.34,40.55]){
   for(const z of [-59.91,-62.58,-65.24,-67.9]){
    if(x===9.32&&z===-59.91)continue
    table(x,z)
   }
  }
  for(const x of [37.34,40.55])for(const z of [-75.24,-77.91])table(x,z)
  for(const x of [22.68,26.16])box(x,.167,-68.26,.068,.018,20.76,'#d5b949')
  for(const x of [11.33,18.91,32])box(x,.167,-76.13,.072,.018,5.493,'#d5b949')
 })
 // 雨篷西侧给路缘的老樟树干留出凹口。
 for(const [l,r,depth] of [[7.635,10.34,2.818],[10.34,12.18,1.57],[12.18,28.365,2.818]])
   box((l+r)/2,4.321,-61.649+depth/2,r-l,.385,depth,'#d7ccbf','stone')
 box(18,4.556,-58.91,13.332,1.065,.328,ivory)
 sign('食　堂',18,4.595,-58.72,3.995,.873,'#933931')
 for(let x of [8.056,27.944])wall(x,-59.293,.451,.467,4.308,ivory)
}
// 西南角为开敞转角平台，三面水平长窗。高起的外框从一楼直至顶层。
function upperHall(w,d,H,n){
 const x=w/2,z=d/2,y0=4.56,h=H*n,bay=(h-y0)/(n-1)
 const cream='#eee9da',pearl='#f9f5e5',metal='#798987'
 W.part='食堂 · 上部楼层'
 for(let s of [-1,1]){
  if(s>0)for(let a of [-1,1])wall(s*(x-1),z-1.61+a*1.38,1.95,.245,y0,cream)
  glass(s*(x+.028),2.35,z-1.83,1.735,1.938,s*PI/2,false,s>0,s<0)
  if(s<0){
   box(-x+.051,.66,z-1.81,.186,1.342,3.543,cream,'cream')
   box(-x+.051,3.852,z-1.81,.186,1.161,3.543,cream,'cream')
   for(let v of [-1,1])box(-x+.051,2.35,z-1.83+v*1.373,.186,2.055,1.011,cream,'cream')
   for(let v of [-1,0,1])box(-x-.043,2.35,z-1.83+v*.853,.077,2.006,.049,metal,'metal')
   for(let h of [1.362,2.934,3.328])box(-x-.043,h,z-1.83,.077,.052,1.766,metal,'metal')
  }
  box(s*(x-(s<0?.061:.495)),h*.5,z-3.55,s<0?.208:.978,h,.643,cream,'cream')
  box(s*(x-3.24),h*.5,z+.31,1.39,h+.035,1.25,pearl,'cream')
  box(s*(x-5.185),(h-3.22)/2,z+.168,1.473,h-3.22,.843,cream,'cream')
  box(s*(x-4.158),h*.5,z+.012,.272,h-.221,.334,'#706f66')
 }
 box(0,h-.246,z+.314,w-5.345,1.249,1.264,pearl,'cream')
 box(0,h-3.512,z+.213,w-9.34,1.01,1.041,pearl,'cream')
 box(x-2.34,h*.53,z-1.95,.305,h-.64,4.03,'#73746b','cream')
 const roof='#8a8b86'
 for(let j=1;j<n;j++){
  let y=y0+(j-1)*bay
  for(let k=0;k<10;k++){
   let u=(k-4.5)*3.366
   glass(u,y+1.927,z-2.05,3.153,j===n-1?1.975:2.315,0,false,false)
   box(u+1.642,y+1.793,z-1.946,.163,3.53,.276,pearl,'cream')
  }
  box(1.801,y+.712,z-.41,w-9.87,1.17,.259,cream,'cream')
  box(1.805,y+.562,z-.21,w-10.031,.072,.24,'#cecfbc')
  for(let side of [-1,1]){
   at(side*x,0,side*PI/2,()=>{
    box(0,y+.451,-.048,d,.782,.18,cream,'cream')
    box(0,y+bay-.112,-.032,d,.38,.247,pearl,'cream')
    for(let k=0;k<=5;k++){
     let u=side*(13.52-4.453*k)
     const last=k===5,center=last?side*(-7.777):u,span=last?2.289:4.221
     const open=j===1&&side<0
     glass(center,y+1.931,-2.207,span,2.061,0,false,false,open)
     if(open){
      box(center,y+.449,-2.273,span+.27,.901,.194,cream,'cream')
      box(center,y+3.376,-2.273,span+.27,.849,.194,cream,'cream')
      for(let s of [-1,1])box(center+span*s*.5,y+1.924,-2.273,.245,2.056,.194,cream,'cream')
      for(let q=-1;q<=1;q++)box(center+span*q*.25,y+1.931,-2.227,.047,2.061,.057,metal,'metal')
      box(center,y+2.527,-2.227,span,.044,.057,metal,'metal')
     }
     if(k>=3||k===0)box(u+side*2.185,y+1.97,-.082,.334,bay,.281,cream,'cream')
    }
    box(-side*10.359,y+bay/2,-.088,.399,bay,.278,cream,'cream')
   })
   box(side*(x-1.38),y+.69,z-.091,2.782,1.214,.185,pearl,'cream')
   for(let k=0;k<3;k++){
    let a=x-2.566+k*.831
    box(side*a,y+1.392,z-.077,.049,.241,.063,metal,'metal')
   }
   box(side*(x-1.38),y+1.491,z-.084,2.765,.046,.052,metal,'metal')
  }
  at(0,-z-.022,PI,()=>windowRow(w-5,12,y+1.976,0,2.166,2.944))
 }
 box(0,h-.056,0,w+.053,.315,d+.11,ivory,'cream')
 box(0,h+.125,0,w-.367,.108,d-.377,roof,'tar')
 for(let s of [-1,1]){
  box(0,h+.336,s*z,w,.652,.25,cream,'cream')
  box(s*x,h+.337,0,.227,.65,d,cream,'cream')
 }
 box(-11.33,h+1.015,-4.231,7.24,1.832,14.85,ivory,'cream')
 box(-11.336,h+2.067,-4.23,7.768,.341,15.334,'#c2c5bf','slate')
 for(let k=0;k<8;k++)for(let s of [-1,1])cyl(-3.31+k*3.09,h+.779,s*10.72,.093,1.21,metal,'metal',.112,7)
 cyl(-17.8,h+1.078,-12.17,.945,1.849,'#e2e2d6','metal',.945,16)
}

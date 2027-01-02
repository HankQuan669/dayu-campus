import {PI} from './data.js'
import {box,beam,cyl,ell,loc,item,sign,face,dial} from './world.js'

const blue='#305ba8',wood='#e6c997',frame='#b5b6b0',steel='#c7c8bf',graphite='#414753'
function rounded(x,y,z,w,h,d,c,mat='flat'){item('softDesk',mat,c,loc(x,y,z),[w,h,d])}
// 蓝色塑胶包边、开口桌斗、升降桌脚与钢管凳。取学生坐姿向 -X 看讲台。
export function studyDesk(x,z){
 rounded(x,.763,z,.468,.038,.643,blue)
 rounded(x,.783,z,.443,.012,.612,wood,'wood')
 box(x-.182,.679,z,.027,.152,.56,'#777672')
 box(x,.599,z,.396,.024,.57,frame)
 box(x+.196,.609,z,.016,.031,.574,steel)
 const seat=x+.365
 for(let s of [-1,1]){
  const a=z+s*.274,b=z+s*.197
  box(x,.674,a,.40,.149,.022,frame)
  box(x,.441,a,.093,.335,.047,frame)
  box(x,.196,a,.057,.30,.04,'#9fa19e')
  for(let i=0;i<3;i++)box(x+.048,.357+i*.04,a,.005,.012,.012,graphite)
  box(x,.046,a,.401,.047,.038,frame)
  for(let d of [-.21,.21])box(x+d,.04,a,.036,.074,.046,blue)
  box(seat,.234,b,.066,.37,.034,frame)
  box(seat,.045,b,.354,.039,.035,frame)
  for(let d of [-.18,.18])box(seat+d,.034,b,.029,.068,.04,blue)
  box(seat+.163,.585,b,.037,.353,.035,steel)
 }
 box(x,.309,z,.041,.036,.546,steel)
 box(seat,.254,z,.032,.032,.41,steel)
 rounded(seat,.441,z,.34,.031,.44,blue)
 rounded(seat,.459,z,.317,.018,.415,wood,'wood')
 // 椅背木芯两面可见，向后留出书袋和金属连接件的位置。
 box(seat+.169,.766,z,.036,.20,.461,blue)
 box(seat+.17,.766,z,.04,.174,.43,wood,'wood')
 for(const j of [-1,1])box(seat+.193,.71,z+j*.18,.008,.019,.019,'#969796')
}
export function modernFront(L,exam){
 const pale='#c6cbc6',ink='#27292a',cold='#f7f6f0',trim='#c1c2bd'
 box(L+.921,.08,0,1.64,.16,7.96,'#bcb7b1','terrazzo')
 box(L+1.73,.151,0,.026,.023,7.953,'#a7a5a0')
 // 带圆角包边的多媒体讲台，正面是校徽，两侧开散热孔。
 box(L+1.25,.504,.118,.49,.69,1.12,pale,'metal')
 box(L+1.25,.198,.118,.504,.076,1.137,'#a0a7a1')
 box(L+1.497,.596,.118,.019,.426,.804,'#8a918e')
 box(L+1.507,.594,.118,.012,.405,.788,trim)
 for(const k of [-1,1]){
  for(let i=0;i<3;i++)box(L+1.516,.742-i*.034,.118+k*.273,.012,.008,.115,'#606967')
 }
 box(L+1.269,.992,.118,.678,.364,1.5,pale,'metal')
 box(L+1.269,1.175,.118,.681,.025,1.504,'#c1a379','wood')
 box(L+1.593,1.023,.118,.062,.452,1.483,pale)
 box(L+1.624,1.005,.118,.013,.291,1.048,'#767e7a')
 box(L+1.632,1.005,.118,.009,.279,1.033,'#cfd5cc')
 for(const k of [-1,1]){
  box(L+1.267,1.202,.118+k*.736,.68,.063,.037,pale)
  for(let j=0;j<9;j++){
   const t=.628-Math.abs(j-4)*.002
   box(L+1.627,.948+.014*j,.118+k*t,.009,.004,.074-Math.abs(j-4)*.006,'#8e9590')
  }
 }
 if(!exam){
  for(let i=0;i<3;i++)box(L+1.154,1.214+i*.056,.56,.32,.053,.22,['#708c87','#c0b6a2','#ece2cf'][i],'flat',i*.035)
  box(L+1.16,1.219,-.222,.327,.045,.53,'#4b5055')
 }
 box(L+.183,1.88,0,.13,1.72,5.972,ink,'metal')
 for(const s of [-1,1])box(L+.24,1.88,s*2.16,.055,1.665,1.62,'#282a2a','board')
 box(L+.264,1.88,0,.083,1.718,2.779,'#16191d')
 box(L+.298,1.024,0,.061,.06,2.75,trim,'metal')
 box(L+.332,1.021,-1.047,.01,.034,.521,'#313336')
 for(let i=0;i<5;i++)box(L+.34,1.021,-1.245+.059*i,.017,.014,.014,i===0?'#6d9f99':trim)
 box(L+.281,2.763,0,.097,.039,.152,ink)
 // 侧柜、线缆、壁挂音箱、半球监控与落地柜机。
 box(L+.196,1.31,3.119,.135,.744,.249,'#efefeb')
 box(L+.267,1.602,3.119,.013,.076,.132,ink)
 beam([L+.213,.953,3.12],[L+.23,.859,3.054],.009,'#363739','flat',6)
 beam([L+.23,.859,3.054],[L+.232,1.043,2.886],.009,'#363739','flat',6)
 box(L+.287,3.271,3.304,.306,.456,.278,'#232525')
 box(L+.448,3.271,3.304,.02,.383,.228,'#343638')
 box(L+.228,2.681,3.989,.24,.13,.177,cold)
 cyl(L+.306,2.616,3.989,.097,.111,cold)
 ell(L+.306,2.558,3.989,.081,.081,.081,'#282b2c','flat','tiny')
 box(L+.462,1.253,3.634,.535,2.178,.64,cold)
 box(L+.734,2.091,3.634,.024,.426,.592,'#cecfc8')
 for(let k=0;k<10;k++)box(L+.75,1.915+k*.039,3.634,.02,.024,.554,'#edefeb')
 box(L+.737,1.7,3.63,.013,.049,.124,'#9fa39b')
 for(let i=0;i<5;i++)box(L+.741,.897,3.82+i*.019,.017,1.391,.007,'#b5b7b5')
 box(L+.745,1.238,3.421,.019,.291,.09,'#d8dcce')
 box(L+.753,1.372,3.421,.014,.041,.094,'#426989')
 if(!exam){
  cyl(L+.452,2.418,3.607,.079,.15,'#bb7253','flat',.105,9)
  for(let s of [-1,0,1])ell(L+.452+s*.085,2.532,3.596+s*.063,.109,.116,.089,s?'#417341':'#76a858','flat','tiny')
 }
}
export function boardLabels(L,y,exam){
 sign('校徽',L+1.64,y+1.003,.118,.228,.228,'','',PI/2,'lectern')
 sign('挂钟',L+.259,y+3.018,0,.423,.423,'','',PI/2,'dial')
 dial(L+.267,y+3.018,0,.185,PI/2)
 if(exam){
  sign('考场电子屏',L+.312,y+1.895,0,2.683,1.579,'','',PI/2,'darkLcd')
  sign('沉着应试创佳绩',L+.269,y+1.88,-2.17,1.581,1.655,'','',PI/2,'examBoard')
 }else{
  sign('五星红旗',L+.233,y+3.527,0,.804,.536,'','',PI/2,'flag')
  sign('数学课',L+.312,y+1.895,0,2.683,1.579,'','',PI/2,'lcd')
  for(let [s,lines] of [[1,['二次函数','顶点式','y = (x−1)²−1','顶点 (1, −1)']],[-1,['课后练习','整理错题','复习导数','预习新课']]]){
   for(let i=0;i<lines.length;i++)sign(lines[i],L+.272,y+2.357-i*.28,s*2.147,Math.min(1.321,lines[i].length*.147),.171,i?'#d8dfd2':'#eddfa8','',PI/2,'kai')
  }
 }
}

export function platePose(x,y,z){
 const half=.122,reach=.247,a=Math.atan2(reach,half)
 return [-1,1].map(k=>({x:x+k*half*.538,y,z:z+reach*.51,a:k*a,w:Math.hypot(half,reach)-.013,h:.733}))
}
export function modernDoor(x,y,z,text,key){
 // 楔形侧挂架和银色压边，底边在门把手上方。
 const white='#f4f2ec',trim='#b6baba',base=z+.117
 box(x,y+1.932,z,.264,3.864,.224,white)
 box(x,y+2.067,base,.264,.781,.034,'#4e5051')
 for(const p of platePose(x,y+2.067,base)){
  box(p.x,p.y,p.z,p.w+.014,.755,.007,trim,'metal',p.a)
  const card=sign(text,p.x+.006*Math.sin(p.a),p.y,p.z+.006*Math.cos(p.a),p.w,p.h,'','',p.a,'classCard')
  if(card)card.room=key
 }
 for(const k of [-1,1]){
  box(x+k*.126,y+2.066,base+.018,.018,.762,.023,trim,'metal')
  const Y=y+2.067+k*.383
  face([[x-.137,Y,base],[x+.137,Y,base],[x,Y,base+.268]],'#5f6467')
 }
 cyl(x,y+2.066,base+.254,.012,.77,trim,'metal',.012,7)
}

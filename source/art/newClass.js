import {PI} from '../data.js'

// 班牌是一块向走廊凸出的三棱牌。从两个方向走近都能看清年级与班号。
export function classCard(g,w,h,label){
 g.save();g.scale(w/180,h/480)
 g.fillStyle='#813b3e';g.fillRect(0,0,180,480)
 const film=g.createLinearGradient(0,0,174,405)
 film.addColorStop(0,'#dde9e9');film.addColorStop(.5,'#f1f2ed');film.addColorStop(1,'#d7e8e9')
 g.fillStyle=film;g.beginPath();g.moveTo(22,15);g.lineTo(180,15);g.lineTo(180,358);g.lineTo(24,411)
 g.quadraticCurveTo(13,415,13,402);g.lineTo(13,25);g.quadraticCurveTo(13,15,22,15);g.fill()
 g.fillStyle='#ffede4';g.fillRect(0,452,180,1.3)
 g.font='15px "STKaiti","KaiTi",serif';g.fillText('江西省大余中学',94,433,150)
 const num=label.match(/^高([一二三])[（(]?(\d+)[)）]?班$/)
 const lines=num?['高',num[1],'('+num[2]+')','班']:[...label]
 if(lines.length>7)lines.splice(6,lines.length,'…')
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='#19272b'
 lines.forEach((s,i)=>{
  g.font='bold '+Math.min(s.length>3?36:44,245/lines.length)+'px "Microsoft YaHei","PingFang SC",sans-serif'
  g.fillText(s,98,220+Math.min(64,292/lines.length)*(i-(lines.length-1)/2),129)
 })
 g.restore()
}
export function clockFace(g,w,h){
 g.save();g.scale(w/240,h/240);g.translate(120,120)
 const circle=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*PI);g.fill()}
 circle(119,'#481c19');circle(111,'#75352c');circle(105,'#f8f5f0')
 g.fillStyle='#35252a'
 g.font='600 22px Arial'
 for(let i=0;i<60;i++){
  g.save();g.rotate(i*PI/30);g.fillRect(-.8,-101,1.6,i%5===0?7:3.5);g.restore()
  if(i%5===0)g.fillText(i/5||12,81*Math.sin(i*PI/30),-81*Math.cos(i*PI/30)+1)
 }
 for(const [a,length,size] of [[4+43/60,57,6],[8.6,87,4],[2.6,94,1.4]]){
  g.save();g.rotate(a*PI/6);g.fillRect(-size/2,-length,size,length+14);g.restore()
 }
 circle(5,'#752c1c');g.restore()
}
// 两栋北楼共用同一张示意榜，只列序号和模拟分数。
export function gradeBoard(g,w,h){
 g.save();g.scale(w/1440,h/460)
 g.fillStyle='#185448';g.fillRect(0,0,1440,460)
 g.fillStyle='#f5da9d';g.fillRect(18,70,1404,2)
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold 44px "Microsoft YaHei",sans-serif'
 g.fillText('年 级 成 绩 单',720,38)
 g.font='20px "Microsoft YaHei",sans-serif'
 g.fillStyle='#edf3e8';g.fillText('示意数据',1350,40)
 for(let i=0;i<5;i++){
  const x=23+i*281
  g.fillStyle='#12342e';g.fillRect(x+4,93,268,352)
  g.fillStyle='#fffef5';g.fillRect(x,89,268,352)
  g.fillStyle='#a23d30';g.font='bold 15px "Microsoft YaHei",sans-serif'
  g.fillText('年级成绩汇总表',x+134,108)
  g.font='13px "Microsoft YaHei",sans-serif'
  for(let j=0;j<=16;j++){
   const y=122+j*18,n=i*16+j
   if(j%2===0){
    g.fillStyle=j?'#e9eae6':'#d9e6e1'
    g.fillRect(x+9,y,250,18)
   }
   const a=85+n*17%60,b=81+n*13%67,c=87+n*23%59
   const cells=j?[n,a,b,c,a+b+c]:['序号','语文','数学','英语','合计']
   g.fillStyle='#363f3f'
   cells.forEach((v,k)=>g.fillText(v,x+34+k*50,y+9))
  }
  g.fillStyle='#9baba8'
  for(let k=0;k<=5;k++)g.fillRect(x+9+k*50,122,1,306)
  for(let j=0;j<=17;j++)g.fillRect(x+9,122+j*18,250,1)
 }
 g.restore()
}
export function examBoard(g,w,h){
 g.save();g.scale(w/512,h/496)
 g.fillStyle='#242626';g.fillRect(0,0,512,496)
 g.textAlign='center'
 g.font='38px "STXingkai","KaiTi","STKaiti",serif'
 Array.from('沉着应试创佳绩').forEach((c,i)=>{
  g.fillStyle=i%2?'#f6f2df':'#e0ded2'
  g.fillText(c,48+3*Math.sin(i),69+i*58)
 })
 g.textAlign='left'
 for(const [i,t] of ['考试时间：','考试科目：','试卷页数：','试卷大题数：','注意：开考和结束时间以','信号为准，考场内时钟','所示时间仅供参考。'].entries()){
  g.font=(i<4?'37':'26')+'px "STXingkai","KaiTi","STKaiti",serif'
  g.save();g.translate(127,i<4?78+i*70:355+(i-4)*38);g.rotate(-.025+.006*i)
  g.fillStyle=['#eeeade','#dfded8','#efece4'][i%3];g.fillText(t,0,0,361);g.restore()
 }
 g.restore()
}
export function offScreen(g,w,h){
 const sheen=g.createLinearGradient(0,0,w*.95,h)
 for(const [s,c] of [[0,'#57646a'],[.26,'#424d54'],[.72,'#2a3035'],[1,'#1a2227']])sheen.addColorStop(s,c)
 g.fillStyle=sheen;g.fillRect(0,0,w,h)
 const spot=g.createRadialGradient(w*.11,h*.27,0,w*.11,h*.27,w*.53)
 spot.addColorStop(0,'#e9ffff82');spot.addColorStop(.53,'#cdf1ff22');spot.addColorStop(1,'#c4f1ff00')
 g.fillStyle=spot;g.fillRect(0,0,w,h)
}

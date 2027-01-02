import * as T from 'three'

const pi=Math.PI
function outline(w,h,r){
 const a=w/2,b=h/2,s=new T.Shape()
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-pi/2,0)
 s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,pi/2)
 s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,pi/2,pi)
 s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,pi,pi*1.5)
 return s
}
function housing({mesh},p,c,w,h,r,d,z,x=0,y=0,bevel=.001){
 const g=new T.ExtrudeGeometry(outline(w-bevel*2,h-bevel*2,r-bevel),{
  depth:d-bevel*2,curveSegments:6,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3
 })
 return mesh(p,g,c,x,y,z-d/2+bevel)
}
function display(p,label,w,h,r,x,y,z,width,height,paint){
 const cv=document.createElement('canvas')
 cv.width=width;cv.height=height
 const c=cv.getContext('2d')
 paint(c)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const g=new T.ShapeGeometry(outline(w,h,r),7),{position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
 const mat=new T.MeshBasicMaterial({map,toneMapped:false})
 mat.userData.free=true
 const screen=new T.Mesh(g,mat)
 screen.position.set(x,y,z);screen.name=label
 // 让曲面玻璃和带贴图的 LCD 保持独立，避免被实色合批吞掉。
 const holder=new T.Group()
 holder.add(screen);p.add(holder)
 return screen
}
function dial(c){
 c.fillStyle='#081925';c.fillRect(0,0,512,256)
 c.textAlign='center'
 c.fillStyle='#85f9e5';c.font='bold 30px Arial';c.fillText('FRI   01',128,57)
 c.font='bold 79px Arial';c.fillStyle='#f1fcff';c.fillText('19:23',128,153)
 c.fillStyle='#385763';c.fillRect(49,189,158,11)
 c.fillStyle='#46edbc';c.fillRect(49,189,115,11)
 for(const [k,col] of ['#fa6574','#a5e941','#6fefff'].entries()){
  c.beginPath();c.strokeStyle=col;c.lineWidth=13;c.lineCap='round'
  c.arc(384,128,101-k*20,-pi/2,pi*(1.21-k*.24));c.stroke()
 }
 c.fillStyle='#ffffff';c.font='bold 43px Arial';c.fillText('82%',384,143)
}

// 表带绕前臂闭合。手的局部 +Y 沿腕部指向指尖，-Z 为手背。
export function watch(parts,parent){
 const {joint,mesh,ball}=parts
 const band=joint(parent,0,-.044,0)
 band.name='左腕电子表'
 const strap=0x222c39
 parts.shape(band,strap,[[-.017,.0358,.0368],[-.015,.0372,.039],[.015,.0367,.0384],[.017,.0353,.037]],40)
 for(const side of [-1,1]){
  parts.shape(band,0x424e5b,[[side*.013-.0007,.03735,.0391],[side*.013+.0007,.03735,.0391]],36)
  ball(band,0x141923,side*.0366,0,0,.002,.0033,.002)
 }
 mesh(band,new T.BoxGeometry(.024,.035,.005),0x59616b,0,0,.038)
 const face=joint(band,0,0,-.0458)
 face.rotation.set(0,pi,-pi/2,'ZXY')
 face.name='表盘'
 housing(parts,face,0x515e6b,.052,.055,.012,.013,-.007,0,0,.0025)
 housing(parts,face,0x10171d,.049,.052,.011,.004,-.002)
 ball(face,0xd1d9df,.026,.008,-.006,.0025,.0043,.0043)
 mesh(face,new T.BoxGeometry(.002,.012,.0035),0x222933,.026,-.008,-.006)
 const glass=display(face,'电子表屏幕',.044,.046,.008,0,0,.00022,512,256,dial)
 glass.material.map.repeat.x=.5
 return {face,glass}
}

function flightView(c){
 const sky=c.createLinearGradient(0,0,0,280)
 sky.addColorStop(0,'#77b7ec');sky.addColorStop(.52,'#e7f3f6');sky.addColorStop(1,'#79b5c6')
 c.fillStyle=sky;c.fillRect(0,0,512,280)
 for(let j=0;j<3;j++){
  c.beginPath();c.moveTo(0,280)
  for(let x=0;x<514;x+=4)c.lineTo(x,113+18*j+13*Math.sin(.025*x+j)+7*Math.cos(.062*x+2*j)+3*Math.cos(.19*x))
  c.lineTo(512,280);c.closePath()
  c.fillStyle=['#90b5c4','#719ca1','#498479'][j];c.fill()
 }
 c.fillStyle='#58aaba'
 c.beginPath();c.moveTo(385,149);c.bezierCurveTo(68,173,345,200,-16,258)
 c.lineTo(0,280);c.lineTo(179,280);c.bezierCurveTo(350,217,102,187,404,148);c.fill()
 for(const [x,y,w,h] of [[276,185,159,33],[349,230,173,40],[43,196,93,29]]){
  c.fillStyle='#efe8d9';c.fillRect(x,y,w,h)
  c.fillStyle='#52697a';c.fillRect(x-4,y-8,w+9,12)
  for(let row=0;row<3;row++)for(let i=5;i<w-7;i+=12)c.fillRect(x+i,y+8+row*8,8,5)
 }
 c.fillStyle='#132c4080';c.fillRect(0,0,512,31);c.fillRect(0,248,512,32)
 c.fillStyle='#e1fff7';c.font='bold 17px Arial';c.fillText('GPS   16',13,22);c.fillText('H  32 m      D  85 m',13,271)
 c.fillStyle='#99fcbb';c.fillText('87%',447,22)
 c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(237,120,38,38)
 c.beginPath();c.arc(477,140,20,0,pi*2);c.stroke()
 c.beginPath();c.arc(477,140,14,0,pi*2);c.fillStyle='#f05243';c.fill()
}

function mark(c){
 c.fillStyle='#b8bfc6';c.fillRect(0,0,184,86)
 c.fillStyle='#fafcff';c.textAlign='center';c.font='italic 900 86px Arial';c.fillText('dji',91,66)
}

// 手柄以操作者看到的屏幕为 XY 面。握把背面的握指、正面的拇指共用同一局部坐标。
export function controller(parts){
 const {root:p,joint,ball,mesh,sweep}=parts
 const shell=0xb8bfc6,rim=0x808890,black=0x23272d,skin=0xf5c9ac
 const disc=(g,col,x,y,z,r,h)=>mesh(g,new T.CylinderGeometry(r,r,h,28),col,x,y,z,pi/2)
 p.name='大疆遥控器'
 housing(parts,p,shell,.237,.151,.03,.052,0,0,0,.008)
 housing(parts,p,rim,.2375,.1515,.03,.002,0,0,0,.0004)
 housing(parts,p,0x171b21,.193,.089,.006,.003,.027,0,-.024)
 display(p,'遥控器屏幕',.184,.081,.003,0,-.024,.0287,512,280,flightView)
 display(p,'机身标记',.026,.012,.001,0,.049,.0263,184,86,mark)
 // 手柄背面的两侧防滑垫、中央折叠支架与肩键。
 housing(parts,p,0xa2aab2,.079,.093,.012,.008,-.027,0,.014,.002)
 housing(parts,p,0x626c76,.051,.009,.003,.006,-.031,0,.053)
 for(let i=-2;i<=2;i++)housing(parts,p,rim,.052,.002,.0008,.003,-.031,0,.018+.005*i,.0003)
 for(let i=0;i<4;i++)disc(p,0x9dfe8d,(i-1.5)*.008,.063,.0268,.0022,.0017)
 housing(parts,p,black,.031,.008,.004,.002,.027,0,.033,.0006)
 housing(parts,p,0xcdc7bf,.01,.006,.002,.005,.029,0,.033)
 disc(p,0xd6833b,0,.033,.032,.0018,.001)
 const grips=[]
 for(const s of [1,-1]){
  const x=-s,side=s>0?'左':'右'
  housing(parts,p,rim,.047,.118,.019,.013,-.028,x*.089,0,.004)
  housing(parts,p,black,.041,.013,.005,.03,-.005,x*.075,.073,.003)
  disc(p,black,x*.031,.035,.027,.008,.003)
  disc(p,0xa1adb6,x*.031,.035,.029,.005,.001)
  disc(p,black,x*.031,.035,.03,.004,.001)
  disc(p,0x65686d,x*.072,.046,.027,.023,.003)
  disc(p,black,x*.072,.046,.029,.020,.002)
  disc(p,0x12161e,x*.072,.046,.031,.014,.002)
  const stick=joint(p,x*.072,.046,.031)
  stick.name=side+'摇杆'
  disc(stick,rim,0,0,.006,.0045,.015)
  disc(stick,black,0,0,.014,.008,.005)
  disc(stick,0x44484e,0,0,.017,.0067,.0016)
  const grip=joint(p,x*.148,-.028,-.003)
  grip.name=side+'手握把'
  ball(grip,skin,0,0,0,.032,.035,.031)
  ball(grip,skin,-x*.014,.019,.002,.029,.053,.035,0,0,-x*.15)
  ball(grip,skin,-x*.019,.039,.025,.021,.038,.02,-.13,0,-x*.07)
  for(let i=0;i<4;i++){
   const y=.037-i*.022,bend=(i===0?.016:i===3?-.006:0)
   const end=x*(.071+i*.004)
   sweep(p,skin,[[x*.139,y-.006,-.006],[x*.129,y,-.032],[x*.111,y+bend*.6,-.047],
    [end,y+bend,-.046],[end-x*.008,y+bend,-.043],[end-x*.012,y+bend,-.042]],
    [.013,.012,.011,.01,.009,.001],16,12)
  }
  // 以同一支点转动拇指末节和杆帽，手臂摆动时两者依然接触。
  sweep(stick,skin,[[x*.055,-.035,-.003],[x*.043,-.019,.012],[x*.022,-.008,.023],
    [x*.002,-.001,.027],[-x*.009,.001,.028]], [.018,.016,.013,.012,.001],18,12)
  ball(stick,skin,x*.003,-.001,.028,.013,.012,.011)
  ball(stick,0xf4b795,x*.003,-.001,.038,.0078,.006,.0015,0,0,x*.3)
  grips.push({s,grip,stick})
 }
 return grips
}

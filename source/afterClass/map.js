import {start,advance,arrow,cover,court,bins,width,height} from './patrol.js'

function paint(g,s,wide){
 const W=wide?height:width,H=wide?width:height
 const cw=g.canvas.width,ch=g.canvas.height
 g.setTransform(cw/W,0,0,ch/H,0,0)
 g.fillStyle='#f6f4e8';g.fillRect(0,0,W,H)
 g.lineJoin='round';g.lineCap='round'
 if(wide)g.transform(0,1,-1,0,height,0)
 function line(points,color,w,close=false,fill=null){
  g.beginPath()
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
  if(close)g.closePath()
  if(fill){g.fillStyle=fill;g.fill()}
  if(color){g.strokeStyle=color;g.lineWidth=w;g.stroke()}
 }
 for(let x=2;x<width;x+=2)line([[x,0],[x,height]],'#e1e3d7',.037)
 for(let y=2;y<height;y+=2)line([[0,y],[width,y]],'#e1e3d7',.037)
 function tag(x,y,text,c,size=.946){
  g.save();g.translate(x,y)
  if(wide)g.rotate(-Math.PI/2)
  g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  g.textBaseline='middle';g.textAlign='center'
  g.fillStyle=c;g.fillText(text,0,.042)
  g.restore()
 }
 function rect(r,fill,stroke,w,radius=.25){
  const [x,y,a,b]=r
  g.beginPath();g.roundRect(x,y,a-x,b-y,radius)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
 }
 function spot(x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()
 }
 for(let r of [court,bins]){
  const target=s.back?r===bins:r===court,x=(r[0]+r[2])/2,y=(r[1]+r[3])/2
  rect(r,target?'#c4e7bc':'#e4e8e0',target?'#50945e':'#a4b09e',.095)
  if(r===court){
   line([[13,.71],[13,5.5]],'#fffef4',.118)
   for(let dx of [-2.73,2.73])rect([x+dx-.92,y-.665,x+dx+.92,y+.665],null,'#fffef4',.11,.029)
   g.beginPath();g.arc(x,y,1.23,0,Math.PI*2);g.stroke()
  }
  if(target)tag(x,y,r===court?'篮球场':'垃圾站','#195034',1.02)
 }
 for(let r of cover){
  const [a,b,c,d]=r
  rect([a,b+.21,c,d+.21],'#bdc7ba')
  rect(r,'#728479','#66796d',.036,.08)
  line([[a+.26,d-.24],[c-.26,d-.24]],'#86988c',.091)
 }
 const u=s.guard
 const glow=g.createRadialGradient(u.x,u.y,.1,u.x,u.y,29)
 glow.addColorStop(0,'rgba(237,95,50,.53)');glow.addColorStop(1,'rgba(235,84,42,.22)')
 line(s.cone,'#d46642',.064,true,glow)
 spot(u.x,u.y,.762,'#fff8ea');spot(u.x,u.y,.615,'#b62f24')
 spot(u.x+.358*Math.cos(u.angle),u.y+.358*Math.sin(u.angle),.141,'white')
 const tri=arrow(s)
 line(tri,'#fffcf6',.31,true,'#116451')
 line(tri,'#084239',.085,true,'#06665c')
 if(!s.started){
  tag(wide?10.92:13,wide?37.22:35.78,'你俩','#145045')
  tag(u.x+(wide?-1.43:0),u.y+(wide?0:-1.43),'主任','#963721')
 }
 if(s.result){
  const x=s.x,y=s.y
  g.beginPath();g.arc(x,y,1.13,0,Math.PI*2);g.strokeStyle=s.result==='caught'?'#9f2520':'#288355';g.lineWidth=.12;g.stroke()
 }
}

export function hideAndSeek(mount,finish){
 const s=start(),keys=new Set()
 mount.innerHTML='<section class="routeHeader"><b>晚自习前</b><span data-where></span></section>'+
 '<div class="mapWrap"><canvas aria-label="避开红色视线，从垃圾站走到篮球场，再原路或绕路返回"></canvas></div>'+
 '<div class="directions"><div class="routeKey"><span>▲ 你俩</span><span>● 主任</span></div><div class="routeHint" aria-live="polite"></div>'+
 '<small class="useKeys">WASD 或方向键移动 · 按住 Shift 加速</small>'+
 '<div class="handControls"><div class="stick" role="group" aria-label="拖动控制方向"><i></i></div><button class="dash" type="button" aria-label="按住加速">加速</button></div></div>'
 const get=k=>mount.querySelector(k),canvas=get('canvas'),g=canvas.getContext('2d')
 const wrap=get('.mapWrap'),hint=get('.routeHint'),target=get('[data-where]'),stick=get('.stick'),dash=get('.dash')
 let wide=null,pid=null,dashId=null,padX=0,padY=0,last='',elapsed=0
 function reset(){
  pid=dashId=null;padX=padY=0;keys.clear()
  stick.firstChild.style.translate='0 0';dash.classList.remove('pressed')
 }
 function resize(){
  const cw=wrap.clientWidth,ch=wrap.clientHeight
  wide=cw>ch
  const w=wide?height:width,h=wide?width:height
  const unit=Math.min((cw-2)/w,(ch-2)/h),ratio=Math.min(2.5,window.devicePixelRatio||1)
  canvas.style.width=unit*w+'px';canvas.style.height=unit*h+'px'
  canvas.width=Math.max(1,Math.round(unit*w*ratio));canvas.height=Math.max(1,Math.round(unit*h*ratio))
  paint(g,s,wide)
 }
 const ro=new ResizeObserver(resize)
 ro.observe(wrap)
 function drag(e){
  if(pid!==e.pointerId)return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  const len=Math.hypot(x,y),radius=r.width*.31,den=Math.max(radius,len)
  padX=len<4?0:x/den;padY=len<4?0:y/den
  stick.firstChild.style.translate=padX*radius+'px '+padY*radius+'px'
 }
 stick.onpointerdown=e=>{
  if(pid!==null)return
  stick.setPointerCapture(e.pointerId);pid=e.pointerId;drag(e)
 }
 stick.onpointermove=drag
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
  if(pid!==e.pointerId)return
  pid=null;padX=padY=0;stick.firstChild.style.translate='0 0'
 }
 dash.onpointerdown=e=>{
  if(dashId!==null)return
  dash.setPointerCapture(e.pointerId);dashId=e.pointerId;dash.classList.add('pressed')
 }
 dash.onlostpointercapture=dash.onpointerup=dash.onpointercancel=e=>{
  if(dashId===e.pointerId){dashId=null;dash.classList.remove('pressed')}
 }
 function status(){
  const state=s.result||(s.back?'回程':s.started?'去程':'准备')
  if(state===last)return
  last=state
  target.textContent=s.back?'2 / 2　返回垃圾站':'1 / 2　到篮球场'
  hint.textContent=s.result==='home'?'你俩：呼~吓死我了':s.result==='caught'?'主任：站住！！':
   s.back?'到球场了，提好桶往回走！':s.started?'躲在灰墙后，等主任转身。':'开始移动后，主任才会巡逻。避开红色视线。'
  hint.classList.toggle('shout',!!s.result)
 }
 const has=(a,b)=>+(keys.has(a)||keys.has(b))
 resize();status()
 return {
  key(e){
   if(/^(Arrow|Shift|Key[ASDW]$)/.test(e.code)){
    if(e.type==='keydown')keys.add(e.code)
    else keys.delete(e.code)
    e.preventDefault()
   }
  },
  pause:reset,
  frame(dt){
   if(s.result){
    if((elapsed+=dt)>1.78)finish(s.result)
    return
   }
   const x=has('ArrowRight','KeyD')-has('ArrowLeft','KeyA')+padX,y=has('ArrowDown','KeyS')-has('ArrowUp','KeyW')+padY
   if(!s.started&&Math.hypot(x,y)<.05)return
   advance(s,dt,wide?y:x,wide?-x:y,!!has('ShiftLeft','ShiftRight')||dashId!==null)
   status();paint(g,s,wide)
  },
  dispose(){ro.disconnect();reset()}
 }
}

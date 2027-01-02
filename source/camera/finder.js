// 机位始终在圆心，向上就是镜头看去的方向。取景器外的 DOM 不会进入照片或录像。
export function guideDial(canvas,cam,p,aspect){
 const dx=p.x-cam.x,dz=p.z-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw)
 const range=Math.max(5.5,Math.hypot(dx,dz)*1.18)
 const x=(dx*c-dz*s)/range*45,y=(dx*s+dz*c)/range*45
 const direction=(p.mode===1||p.mode===2?p.dir+Math.PI:p.yaw)-cam.yaw
 const theta=Math.atan(Math.tan(cam.fov*Math.PI/360)*aspect)
 const g=canvas.getContext('2d')
 if(!g)return
 g.setTransform(canvas.width/100,0,0,canvas.height/100,0,0)
 g.clearRect(0,0,100,100)
 g.translate(50,50)
 const disk=(r,color)=>{
  g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fillStyle=color;g.fill()
 }
 disk(49,'rgba(4,7,8,.78)')
 g.strokeStyle='#ffffff70';g.lineWidth=.85;g.stroke()
 g.beginPath()
 g.moveTo(0,0);g.arc(0,0,47,-Math.PI/2-theta,-Math.PI/2+theta);g.closePath()
 const wash=g.createRadialGradient(0,0,0,0,0,47)
 wash.addColorStop(0,'#ffffff85');wash.addColorStop(1,'#ffffff18')
 g.fillStyle=wash;g.fill()
 g.strokeStyle='#ffffffc4';g.lineWidth=1.1;g.stroke()
 disk(3.5,'#fff')
 g.translate(x,y)
 g.rotate(-direction)
 g.beginPath()
 g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3.4);g.lineTo(-6,6);g.closePath()
 g.lineJoin='round';g.lineWidth=2.7;g.strokeStyle='#0009';g.stroke()
 g.fillStyle='#60f1d0';g.fill();g.lineWidth=1;g.strokeStyle='#f8fff9';g.stroke()
}

// 按两次实际取景之间的差值模拟 CCD 较慢的快门。固定机位、贴墙空走时没有位移模糊。
export function sampleShutter(state,view,now){
 if(state.model!=='ccd'||state.fixed||state.mode!=='walk'){
  state.shutter=state.previousShot=null
  return
 }
 const prev=state.previousShot
 const dt=prev?now-prev.time:Infinity
 if(dt<4)return
 const {x,y,z,yaw,pitch}=view
 state.previousShot={x,y,z,yaw,pitch,time:now}
 if(!prev||dt>450){state.shutter=null;return}
 const dx=x-prev.x,dy=y-prev.y,dz=z-prev.z
 const turn=Math.atan2(Math.sin(yaw-prev.yaw),Math.cos(yaw-prev.yaw)),rise=pitch-prev.pitch
 if(Math.hypot(dx,dy,dz)>1.35||Math.abs(turn)+Math.abs(rise)>.75){state.shutter=null;return}
 if(Math.hypot(dx,dy,dz,turn,rise)<.00004){
  if(!state.shutter||now-state.shutter.at>=92)state.shutter=null
  return
 }
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.sin(pitch),b=Math.cos(pitch)
 const forward=-dx*s-dz*c
 const shutter=32/Math.max(10,dt)
 state.shutter={right:(dx*c-dz*s)*shutter,up:(dy*b-forward*a)*shutter,
  depth:(forward*b+dy*a)*shutter,turn:turn*shutter,rise:rise*shutter,at:now}
}

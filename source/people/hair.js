import * as T from 'three'
import {colors} from './profile.js'
const V=T.Vector3,pi=Math.PI,tau=2*pi
const tone=(c,f)=>new T.Color(c).multiplyScalar(f).getHex()

// 发片沿样条线弯曲，截面沿路径逐步变扁，到发尾收住。亮面跟着发束走。
export function lock(tool,parent,color,points,widths,axis=[1,0,0],ratio=.42,steps=14,sides=9){
 const spline=new T.CatmullRomCurve3(points.map(a=>new V(...a)))
 const xyz=[],rgb=[],idx=[],base=new T.Color(color)
 let side=new V(...axis).normalize()
 for(let j=0;j<=steps;j++){
  const f=j/steps,v=f*(widths.length-1),n=Math.min(Math.floor(v),widths.length-2)
  const w=T.MathUtils.lerp(widths[n],widths[n+1],v-n)
  const pt=spline.getPoint(f),t=spline.getTangent(f)
  if(Math.abs(side.dot(t))>.994)side.set(0,0,1)
  if(Math.abs(side.dot(t))>.994)side.set(0,1,0)
  const up=new V().crossVectors(t,side).normalize()
  side.crossVectors(up,t).normalize()
  for(let k=0;k<sides;k++){
   const a=k*tau/sides
   xyz.push(...pt.clone().addScaledVector(side,w*Math.cos(a)).addScaledVector(up,w*ratio*Math.sin(a)).toArray())
   const shine=.84+.41*Math.exp(-((f-.36)**2)/.026)+.16*Math.cos(3*a+.13)
   rgb.push(base.r*shine,base.g*shine,base.b*shine)
   if(j<steps){
    const p=j*sides+k,b=j*sides+(k+1)%sides
    idx.push(p,b,b+sides,p,b+sides,p+sides)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 return tool.mesh(parent,g,color)
}
export function hairCut(tool,parent,q,resting=false){
 const {mesh,ball,curve}=tool
 const k=q.hair,flat=k===9,buzz=k===2||flat,short=k<=2||flat,long=[3,6,7].includes(k)
 const center=k===7||resting,side=k===1
 const dark=colors.hair,shade=tone(dark,.84)
 const strand=(i,pts,w,axis,r,n)=>lock(tool,parent,tone(dark,[1.04,1.24,.9,1.13][Math.abs(i)%4]),pts,w,axis,r,n)
 const scalp=(a,v,off=0)=>{
  const co=Math.cos(a),si=Math.sin(a)
  const front=T.MathUtils.smoothstep(co,-.28,.94)
  const rear=Math.max(0,-co)
  const temple=buzz?.23*Math.exp(-((co-.35)**2)/.018):0
  const stop=(buzz?1.706:1.688)+.728*rear-(buzz?.475:.593)*front+temple+(buzz?.027:.061)*Math.sin(3*a)*(side?1:.33)+.025*Math.sin(5*a+.27)
  const t=stop*v
  const b=(buzz?.006:.018)+off+.0018*Math.sin(18*a+.28)*Math.sin(t)
  const part=center?.009*Math.exp(-((si*v)**2)/.00105)*Math.max(0,co)*Math.sin(.53*pi+.85*v):0
  if(flat){
   // 平头顶面略弧，额角清晰，两鬓渐短。寸头则循着头骨的圆弧。
   const crown=T.MathUtils.smoothstep(Math.cos(t),0,.77)
   const profile=Math.pow(Math.sin(t),1-.25*crown)
   return [(b+.154+.002*crown)*profile*si,.012+(.17+b)*Math.cos(t)+.012*crown+.006*Math.sin(t*2)*crown,(b+.157+.002*crown)*profile*co-.005]
  }
  return [(b+.154)*Math.sin(t)*si,.012+(.17+b)*Math.cos(t)-part,(b+.157)*Math.sin(t)*co-.004]
 }
 const dots=[],idx=[],rgb=[],cols=60,rows=buzz?12:18,c=new T.Color(dark)
 for(let j=0;j<=rows+1;j++)for(let i=0;i<cols;i++){
  const u=i/cols,a=u*tau,v=Math.max(0,(j-1)/rows)
  const h=scalp(a,1-v)
  if(!j){h[0]*=.77;h[1]*=.69;h[2]*=.46}
  dots.push(...h)
  const shine=buzz?1.05+2*(1-v)**6+.15*Math.sin(i*132.33+j*7.1):.73+.24*v+.073*Math.cos(16*a+.38*v)+.3*Math.exp(-((v-.57)**2)/.021)
  rgb.push(c.r*shine,c.g*shine,c.b*shine)
  if(j<=rows){
   const n=j*cols+i,m=j*cols+(i+1)%cols
   idx.push(n,m,m+cols,n,m+cols,n+cols)
  }
 }
 const cap=new T.BufferGeometry()
 cap.setAttribute('position',new T.Float32BufferAttribute(dots,3));cap.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 cap.setIndex(idx);cap.computeVertexNormals();mesh(parent,cap,dark)
 // 让发际线收回皮肤，低头也看不到发帽内侧。
 if(!buzz){
  const rim=Array.from({length:49},(_,i)=>scalp(tau*i/48,.99,-.007))
  curve(parent,dark,.011,rim,64)
 }
 if(buzz){
  for(let i=-9;i<=9;i++){
   const a=i*.098
   strand(i,[scalp(a,.83,.0003),scalp(a,.93,.0009),scalp(a,1.012,.001)],[.001,.003,.00022],[Math.cos(a),0,-Math.sin(a)],.46,4)
  }
  return
 }
 for(const s of [-1,1]){
  // 细鬓发顺着耳朵前侧落下。
  strand(0,[[s*.107,.13,.027],[s*.151,.061,.038],[s*.147,.012,.059],[s*.14,-.039,.06]],[.031,.039,.018,.002],[0,0,1],.49)
 }
 // 头发的分缝决定左右两组发束的方向。
 if(center||side||k===8){
  const origin=side?.056:k===8?-.033:0
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    const a=j/3
    const end=short?.058-.071*a:.029-.109*a
    strand(j,[[origin+s*.004,.184,.016-.037*a],
     [origin*.84+s*(.027+.047*a),.171-.009*a,.084-.059*a],
     [s*(.06+.064*a)+origin*.48,.128+.004*(1-a),.137-.08*a],
     [s*(.094+.059*a),.078+.012*a,.137-.076*a],
     [s*(.098+.057*a),end,.127-.081*a]],
     [.011,.033,.04,.028,.0004],[s*.95,0,-.62],.57)
   }
   if(!short)strand(1,[[s*.081,.142,.101],[s*.122,.071,.108],[s*.137,-.012,.095],
    [s*.127,-.09,.089],[s*.132,-.136,.101]],[.018,.022,.012,.007,.0007],[1,0,-s*.58],.52)
  }
 }else{
  for(let j=-4;j<=4;j++){
   const u=j/4,at=Math.abs(u),x=.144*u
   const d=k===0?.029+.016*Math.sin(j*3.87):k===3?.022+.004*Math.cos(j*4):.049+.012*Math.sin(j*2.4)
   const skew=k===0?.016+.011*Math.sin(1.9*j):-.016*Math.sin(j*.6)
   strand(j,[[x*.46+skew,.17,.042],[x*.74+skew,.154,.095-.036*at],
    [x*.9+skew,.113,.139-.05*at*at],[x,.063,.158-.073*at*at],
    [x-skew*.85,d-.03*at*at,.158-.069*at*at]],
    [.022,.031,.028,.021,.005],[1,0,-u*.54],.43)
   if(at<.85)strand(j+2,[[x*.66+skew,.147,.095-.03*at],
    [x*.9+skew+.01,.107,.146-.052*at*at],[x+.008,.069,.166-.075*at*at],
    [x-skew+.002,d-.011-.024*at*at,.161-.07*at*at]],
    [.002,.009,.007,.0003],[1,0,-u*.54],.34)
  }
 }
 // 披发用一圈连续的发片包住后脑。齐肩发有轻微内扣，长发落到校服前后。
 if(long&&!resting){
  const end=k===7?-.451:k===6?-.277:-.122
  for(let j=-8;j<=8;j++){
   const a=pi+j*.261,si=Math.sin(a),co=Math.cos(a),front=Math.max(0,co*2)
   const y=end+.012*Math.sin(j*3.9)+.006*Math.cos(j*2.4)
   const p=(d,h,z=0)=>[si*d,h,co*d+z]
   const points=[p(.116,.14,-.007),p(.164,.069),p(.166,-.025)]
   if(k===3){
    points.push(p(.159,-.091),p(.15,y-.032*front,.009))
   }else{
    points.push(p(.166,-.143,-.01),p(.164,-.204,.018*front))
    // 两侧落到肩上，后方给书包上沿留出厚度。
    const back=co<0?(q.bag===1?-.098:-.025)*Math.abs(co):.033*front
    points.push(p(.156,y+.045,back),p(.136,y,back+.008))
   }
   strand(j,points,k===3?[.026,.045,.045,.04,.001]:[.031,.041,.042,.041,.039,.031,.004],[co,0,-si],.53,17)
   if(k!==3&&Math.abs(j)>=5)strand(j+1,[p(.172,-.045),p(.18,-.152,.01),p(.175,y+.063,.032*front),p(.143,y-.006,.055*front)],[.003,.009,.008,.0002],[co,0,-si],.39,13)
  }
 }
 if(k===4||k===8){
  const high=k===4,top=high?.121:-.083
  ball(parent,shade,0,top,-.163,.064,.061,.053)
  ball(parent,high?'#953d39':'#42656a',0,top,-.189,.055,.04,.038,.25)
  for(let j=-2;j<=2;j++){
   const h=top+(high?.058:-.013)
   strand(j,[[j*.009,top,-.189],[j*.018,h-.012,-.222],[j*.021+.015,h-.062,-.26],
    [j*.017+.043,h-.168,-.263],[j*.016+.036,h-.267,-.231],[j*.011-.002,h-.327+.018*Math.sin(j*3.86),-.248]],
    [.017,.032,.031,.029,.019,.0007],[1,0,0],.82,18)
  }
 }
 if(k===5){
  ball(parent,dark,.004,.186,-.089,.088,.079,.084,0,0,0,24)
  for(let j=0;j<4;j++){
   const pts=Array.from({length:12},(_,i)=>{
    const a=i*.38+1.57*j
    return [.087*Math.sin(a)*Math.sin(i*.189+.41),.25-.009*i,.08*Math.cos(a)*Math.sin(i*.189+.41)-.088]
   })
   strand(j,pts,[.001,.02,.017,.011,.002],[0,1,0],.67)
  }
  curve(parent,'#975441',.0075,Array.from({length:22},(_,j)=>[.079*Math.sin(tau*j/21),.158,.071*Math.cos(tau*j/21)-.083]),24)
 }
}

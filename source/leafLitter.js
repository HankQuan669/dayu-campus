import * as T from 'three'
import {clamp,rng,ground} from './data.js'
import {wingAt} from './storey.js'

// 每半米一格。树脚的叶堆取最高值，外围的薄层相加，成排的树才会连成片。
// 地面着色与脚步查同一张图，树冠的投影不随镜头或天气重排。
const resolution=2
export function leafField(w){
 const [l,n,r,s]=w.data.bounds,x0=l-8,z0=n-8
 const width=Math.ceil((r-l+16)*resolution),height=Math.ceil((s-n+16)*resolution)
 const pixels=new Uint8Array(width*height*2)
 const random=rng(2901)
 for(const [x,z,radius] of w.trees){
  const cx=(x-x0)*resolution-.5,cz=(z-z0)*resolution-.5
  const reach=resolution*clamp(radius*1.67+1.35,3.2,9.5)
  const base=.25*reach,drift=random()-.34
  const hi=Math.min(width-1,Math.ceil(cx+reach*1.18)),end=Math.min(height-1,Math.ceil(cz+reach))
  for(let j=Math.max(0,Math.floor(cz-reach));j<=end;j++){
   const dz=j-cz
   for(let i=Math.max(0,Math.floor(cx-reach*1.18));i<=hi;i++){
    const dx=i-cx,dist=dx*dx+dz*dz
    const spread=1-((dx-drift*2)**2+1.09*dz*dz)/(reach*reach)
    if(spread<=0)continue
    const k=2*(i+j*width)
    const bank=Math.max(0,1-dist/(base*base))
    const edge=spread*spread*(.7+.6*random())
    pixels[k]=Math.min(255,pixels[k]+Math.round(57*edge+202*bank*bank))
    pixels[k+1]=Math.min(255,pixels[k+1]+Math.round(66*spread))
   }
  }
 }
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const k=2*(i+j*width)
  if(!pixels[k+1])continue
  const x=x0+(i+.5)/resolution,z=z0+(j+.5)/resolution
  // 树列之间有落叶，屋内和上层走廊没有。高度按四分之一米编码。
  const overlap=clamp((pixels[k+1]-58)/68,0,1)
  pixels[k]=wingAt(w,x,z,.3)?0:Math.min(255,pixels[k]+Math.round(133*overlap*overlap))
  pixels[k+1]=clamp(Math.round(ground(x,z,w.data.id)*4)+64,0,255)
 }
 function sample(x,z,y){
  const a=(x-x0)*resolution-.5,b=(z-z0)*resolution-.5
  const i=Math.floor(a),j=Math.floor(b)
  if(i<0||j<0||i>=width-1||j>=height-1)return 0
  const k=2*(i+j*width),du=a-i,dv=b-j,row=width*2
  const mix=p=>(1-dv)*((1-du)*pixels[p]+du*pixels[p+2])+dv*((1-du)*pixels[p+row]+du*pixels[p+row+2])
  return Math.abs(mix(k+1)*.25-16-y)>.46?0:mix(k)/255
 }
 return {pixels,width,height,x0,z0,sample}
}

// 一小张无缝的枯叶纹理，叶脉、卷边和背光面一并画进去，不给每片叶子创建网格。
function driedLeaves(){
 const random=rng(4127),canvas=document.createElement('canvas'),n=canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 const colours=['#deb04a','#b67625','#e4ab3f','#b78b37','#a8a242','#9a6325','#f1c35d','#c7812e']
 const leaves=colours.map(ink=>{
  const tile=document.createElement('canvas')
  tile.width=36;tile.height=24
  const ctx=tile.getContext('2d')
  ctx.translate(18,12)
  const blade=new Path2D('M-11,0 Q-4,-11 14,0 Q0,10 -11,0')
  ctx.fillStyle='rgba(59,31,4,.5)';ctx.translate(1,2);ctx.fill(blade)
  ctx.translate(-1,-2);ctx.fillStyle=ink;ctx.fill(blade)
  ctx.fillStyle='rgba(97,40,5,.26)';ctx.fill(new Path2D('M-11,0 Q0,10 14,0 Q0,-2 -11,0'))
  ctx.lineWidth=1.1;ctx.strokeStyle='rgba(255,218,131,.85)'
  ctx.stroke(new Path2D('M-15,1 Q-4,-1 10,0 M-4,0 l4,-3 M0,0 l4,2'))
  return tile
 })
 for(let i=0;i<1680;i++){
  const x=random()*n,y=random()*n,scale=.38+.56*random(),wide=scale*(.58+.64*random())
  const angle=random()*Math.PI*2,leaf=leaves[Math.floor(random()*leaves.length)]
  for(let dx=-n;dx<=n;dx+=n)for(let dy=-n;dy<=n;dy+=n){
   if(x+dx< -23||x+dx>n+23||y+dy< -23||y+dy>n+23)continue
   c.setTransform(1,0,0,1,x+dx,y+dy)
   c.rotate(angle);c.scale(scale,wide);c.drawImage(leaf,-18,-12)
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function forestFloor(viewer,u){
 const {w}=viewer
 const {pixels,width,height,x0,z0,sample}=leafField(w)
 const field=new T.DataTexture(pixels,width,height,T.RGFormat)
 field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
 u.leafBounds.value.set(x0,z0,resolution/width,resolution/height)
 u.leafField.value=field
 const tile=u.leafTile.value=driedLeaves()
 return {sample,banks:leafBanks(viewer),dispose(){field.dispose();tile.dispose()}}
}

// 靠近树池时才画卷起的叶片，步道上的薄层仍然紧贴原来的铺装。
function leafBanks(viewer){
 const {w,model,shoeFloor}=viewer
 const random=rng(832),verts=[],colors=[],index=[]
 const colour=new T.Color(),palette=[0xe7ae39,0xc07d2b,0xb29432,0x9c5a18,0xebc255,0xb47821]
 for(let i=0;i<(viewer.lite?112:208);i++){
  const theta=random()*Math.PI*2,r=.16+.84*random()
  const x=r*Math.cos(theta),z=r*Math.sin(theta),y=(1-r)*(.09+.088*random())+.002
  const turn=random()*Math.PI*2,ca=Math.cos(turn),sa=Math.sin(turn)
  const width=.021+.026*random(),size=.045+.06*random()
  colour.set(palette[Math.floor(random()*palette.length)]).multiplyScalar(.71+.4*random())
  const k=verts.length/3
  for(const [a,b,h,shade] of [[-size,0,.018,.85],[0,width,.009,.83],[0,0,-.005,1],[0,-width,.016,1.1],[size,0,.027,1]]){
   verts.push(x+ca*a+sa*b,y+h,z-sa*a+ca*b)
   colors.push(colour.r*shade,colour.g*shade,colour.b*shade)
  }
  index.push(k,k+1,k+2,k+2,k+1,k+4,k+3,k,k+2,k+3,k+2,k+4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const bank=new T.InstancedMesh(geo,mat,w.trees.length)
 bank.name='树脚的落叶';bank.userData.litter=true;bank.frustumCulled=false;bank.visible=false
 bank.instanceMatrix.setUsage(T.DynamicDrawUsage)
 model.add(bank)
 const matrix=new T.Matrix4(),scale=new T.Vector3()
 let lastX=Infinity,lastZ=Infinity,lastSeason=-1
 const levels=new Map()
 return (view,amount)=>{
  bank.visible=amount>.1&&view.y<42
  if(!bank.visible)return
  if((lastX-view.x)**2+(lastZ-view.z)**2<.36&&lastSeason===amount){bank.visible=bank.count>0;return}
  lastX=view.x;lastZ=view.z;lastSeason=amount
  let count=0
  for(const tree of w.trees){
   const [x,z,r]=tree,d2=(x-view.x)**2+(z-view.z)**2
   if(d2>19**2)continue
   let y=levels.get(tree)
   if(y===undefined){
    const base=ground(x,z,w.data.id)
    const bed=shoeFloor(x,z,base+.157)
    y=bed===base+.157?shoeFloor(x,z,base):bed
    levels.set(tree,y)
   }
   const f=amount*clamp((19-Math.sqrt(d2))*.25,0,1)
   const radius=clamp(r*.26,.63,1.26)*f
   matrix.makeRotationY((x+z)*3.41).scale(scale.set(radius,f,.91*radius)).setPosition(x,y,z)
   bank.setMatrixAt(count++,matrix)
  }
  bank.visible=!!count;bank.count=count
  bank.instanceMatrix.needsUpdate=true
 }
}

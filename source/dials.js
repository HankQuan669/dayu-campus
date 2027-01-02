import * as T from 'three'

// 同一校区的教室、办公室和塔楼只增加一批指针。复用的桌椅组按各教室原点展开。
export function clocks(w,group){
 const faces=[]
 for(const d of w.dials){
  const q=w.repeats[d.asset]
  if(q)for(const {p} of q.copies)faces.push({...d,p:d.p.map((n,i)=>n+p[i]-q.o[i])})
  else faces.push(d)
 }
 if(!faces.length)return ()=>{}
 const mat=new T.MeshBasicMaterial()
 mat.userData.key='flat'
 const hands=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,faces.length*2)
 hands.name='校园时钟'
 const ink=new T.Color('#20333b')
 for(let i=0;i<hands.count;i++)hands.setColorAt(i,ink)
 group.add(hands)
 let last=-1
 const pose=new T.Object3D()
 function setHands(minute){
  if(last===minute)return
  last=minute
  const hour=(minute%720)*Math.PI/360,min=(minute%60)*Math.PI/30
  let i=0
  for(const {a,p:[x,y,z],r} of faces){
   const c=Math.cos(a),s=Math.sin(a)
   for(let j=0;j<2;j++){
    const angle=j?min:hour,len=j?.841:.566,width=j?.069:.104
    const move=(len-.068)*r/2,dx=Math.sin(angle)*move,dy=Math.cos(angle)*move
    const depth=(j?.039:0)*r
    pose.position.set(x+dx*c+s*depth,y+dy,z-dx*s+c*depth)
    pose.rotation.set(0,a,-angle,'YXZ')
    pose.scale.set(width*r,(len+.068)*r,.034*r)
    pose.updateMatrix()
    hands.setMatrixAt(i++,pose.matrix)
   }
  }
  hands.instanceMatrix.needsUpdate=true
  hands.computeBoundingSphere()
 }
 setHands(12*60+24)
 return setHands
}

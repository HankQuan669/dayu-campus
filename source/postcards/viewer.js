import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

// 模型就绪、窗口改变或用户拖动时才绘制。收起预览即释放所有网格和纹理。
window.previewCard=async(container,bytes,current=()=>true)=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.001,8)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
 const surface=renderer.domElement
 surface.setAttribute('aria-label','三维预览，拖动旋转，滚轮或双指缩放')
 const orbit=new OrbitControls(camera,surface)
 orbit.enablePan=false;orbit.enableDamping=false
 const dome=new T.HemisphereLight('#fffef4','#d6ded0',1.8)
 const sun=new T.DirectionalLight('#fff5e0',1.9)
 sun.position.set(-2,3,4)
 scene.add(dome,sun)
 const resources=new Set()
 let observer
 function close(){
  observer?.disconnect();orbit.dispose()
  for(const r of resources)r.dispose()
  renderer.dispose();renderer.forceContextLoss();surface.remove()
 }
 try{
  const model=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene
  model.traverse(n=>{
   if(n.geometry)resources.add(n.geometry)
   if(n.material){resources.add(n.material);if(n.material.map)resources.add(n.material.map)}
  })
  const box=new T.Box3().setFromObject(model),dim=box.getSize(new T.Vector3())
  model.position.sub(box.getCenter(new T.Vector3()))
  scene.add(model)
  const render=()=>renderer.render(scene,camera)
  let distance=1,back=false
  function pose(flip=false){
   back=flip
   camera.position.set((back?-.105:.105)*distance,.065*distance,distance*(back?-1:1))
   orbit.update();render()
  }
  function resize(){
   const w=container.clientWidth,h=container.clientHeight
   if(!w||!h)return
   renderer.setSize(w,h)
   camera.aspect=w/h;camera.updateProjectionMatrix()
   distance=(Math.max(dim.y,dim.x/camera.aspect)*.58/Math.tan(T.MathUtils.degToRad(camera.fov*.5)))+dim.z*.55
   orbit.minDistance=distance*.31;orbit.maxDistance=distance*2.2
   pose(back)
  }
  if(!current()){close();return null}
  container.replaceChildren(surface)
  orbit.addEventListener('change',render)
  observer=new ResizeObserver(resize)
  observer.observe(container);resize()
  return {close,turn:()=>pose(!back),reset:()=>pose()}
 }catch(e){close();throw e}
}

import * as T from 'three'
import samples from './samples.json'
import {localPreview} from './localPreview.js'
import {figure,appearance} from './figure.js'
// 试衣间和照片校验在人物准备好后才用到，跟随人物分段，不占签收首屏。
export {fitting} from './fitting.js'
export {readPhoto,preloadPhoto} from './passart.js'
export function photoStudio(canvas,rect=[450,600]){
 canvas.width=rect[0];canvas.height=rect[1]
 const options={antialias:true,alpha:true,preserveDrawingBuffer:true}
 let context
 try{context=canvas.getContext('webgl2',options)}catch{}
 const r=context?new T.WebGLRenderer({canvas,context,...options}):localPreview(canvas)
 if(context)r.outputColorSpace=T.SRGBColorSpace
 const scene=new T.Scene()
 let ratio=canvas.width/canvas.height
 const cam=new T.OrthographicCamera(-ratio/2,ratio/2,.5,-.5,.01,10)
 let key=new T.DirectionalLight(0xfffaf0,2.18)
 key.position.set(-2,3,4)
 let fill=new T.HemisphereLight(0xfffaff,0xe1e8f6,1.85)
 let rim=new T.DirectionalLight(0xd3e5ff,1.76)
 rim.position.set(3,2,-4);scene.add(key,fill,rim)
 let model,cache=''
 function show(person,t=0,action=0,full=false,yaw=0,frame=null){
  let look=appearance(person),key=JSON.stringify(look)
  if(cache!==key){
   if(model){scene.remove(model.root);model.dispose()}
   cache=key;model=figure(look);scene.add(model.root)
  }
  model.pose(t,action,!full);model.root.rotation.y=yaw
  const scale=look.style?.963:1
  const h=(frame?.[0]??(full?Math.max(2.04,1.11/ratio):.73))*scale
  const center=frame?.[1]??(full?.93:1.47)
  cam.position.set((frame?.[2]||0)*scale,center*scale,4)
  cam.zoom=1/h;cam.updateProjectionMatrix()
  r.render(scene,cam)
  return canvas
 }
 return {show,samples,software:!context,close(){model?.dispose();r.dispose?.();r.forceContextLoss?.()}}
}
export function portrait(studio,q){
 const sticker=document.createElement('canvas')
 sticker.width=450;sticker.height=600
 const c=sticker.getContext('2d'),grad=c.createLinearGradient(0,0,90,600)
 grad.addColorStop(0,'#377db1');grad.addColorStop(1,'#7cb5d8')
 c.fillStyle=grad;c.fillRect(0,0,450,600)
 c.drawImage(studio.show(q),0,0,450,600)
 return sticker
}

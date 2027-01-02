// 新收到、尚无静态相纸的机位在独立画布冲印。这里只接收定长参数，不启动漫游、签收、联机或图库。
import {campuses} from '../data.js'
import {use} from '../world.js'
import {groundBase} from '../landscape.js'
import {oldSite} from '../old.js'
import {newSite} from '../new.js'
import {Viewer} from '../render.js'
import {beginTextures} from '../materials.js'
import {decode} from '../camera/negative.cjs'
import {glass} from '../camera/optics.js'
import {cameraLight} from '../camera/light.js'

async function expose(q){
 const c=campuses[q.site],canvas=document.createElement('canvas')
 const v=new Viewer(canvas)
 let lens
 try{
  const tiles=beginTextures()
  const w=use(c)
  groundBase(c)
  if(c.id==='old')oldSite()
  else newSite()
  await tiles
  v.stillFans=true
  await v.load(w,cameraLight(q.sky,c.angle))
  const side=q.model==='ccd'?1152:1440
  const span=n=>Math.max(2,2*Math.round(side*Math.min(n,1)/2))
  const width=span(q.aspect),height=span(1/q.aspect)
  v.r.setDrawingBufferSize(width,height,1)
  lens=glass(v)
  v.finder={aspect:q.aspect,draw:scene=>lens.draw(scene,q,q.edit)}
  v.frame({...q.view,printOnly:true},0,true)
  const {x,y,w:dw,h:dh}=lens.screen
  const out=document.createElement('canvas')
  out.width=width;out.height=height
  const ctx=out.getContext('2d',{alpha:false})
  ctx.drawImage(canvas,x,y,dw,dh,0,0,width,height)
  if(v.r.getContext().isContextLost())throw Error('失去画面')
  return await new Promise((ok,fail)=>out.toBlob(b=>b?.size?ok(b):fail(Error('冲印失败')),'image/webp',.91))
 }finally{
  lens?.dispose()
  v.r.dispose()
  v.r.forceContextLoss()
 }
}
// 父页只拿回照片。接收一次后即关闭通道，不从地址栏或缓存读取信息。
window.addEventListener('message',async e=>{
 const port=e.ports[0]
 if(!port||e.source!==parent)return
 try{
  const q=decode(e.data)
  if(!q)throw Error('无效底片')
  port.postMessage(await expose(q))
 }catch(err){
  console.warn('相纸',err.message)
  port.postMessage(null)
 }finally{port.close()}
},{once:true})

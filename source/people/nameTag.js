import * as T from 'three'

export const tagRadius=5.8

// 方角、白字、像素阴影。名牌随相机转动，保留深度测试，墙和楼板会挡住文字。
export function nameTag(name){
 const cv=document.createElement('canvas'),c=cv.getContext('2d')
 const font='bold 32px "Microsoft YaHei","PingFang SC",sans-serif'
 c.font=font;cv.width=Math.ceil(c.measureText(name).width)+24;cv.height=48
 c.font=font;c.textBaseline='middle';c.textAlign='center'
 c.fillStyle='rgba(12,10,14,.62)';c.fillRect(0,0,cv.width,cv.height)
 c.fillStyle='#434045';c.fillText(name,cv.width/2+2,27)
 c.fillStyle='#fff';c.fillText(name,cv.width/2,25)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 map.minFilter=T.LinearFilter;map.generateMipmaps=false
 const mat=new T.SpriteMaterial({map,fog:false,depthWrite:false,toneMapped:false})
 mat.userData.free=true
 const sprite=new T.Sprite(mat)
 sprite.name='名牌 · '+name
 sprite.renderOrder=9
 const world=new T.Vector3()
 function update(view,d,visible){
  sprite.visible=!!visible&&d<tagRadius&&!document.body.classList.contains('photoOnly')
  if(!sprite.visible)return
  // 显示范围看玩家离角色多远，字号则按实际镜头距离换算。
  const eye=view.follow
  const depth=eye?sprite.getWorldPosition(world).distanceTo(eye):d
  const perPixel=2*depth*Math.tan(view.fov*Math.PI/360)/Math.max(innerHeight,1)
  const h=T.MathUtils.clamp(.179,perPixel*19,perPixel*32)
  sprite.scale.set(h*cv.width/cv.height,h,1)
  mat.opacity=1-T.MathUtils.smoothstep(d,4.2,tagRadius)
 }
 return {sprite,update,dispose(){sprite.removeFromParent();mat.dispose();map.dispose()}}
}

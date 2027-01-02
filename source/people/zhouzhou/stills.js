import {studio} from './studio.js'

// 使用与预览相同的三维模型与灯光拍摄三视图，并生成无 WebGL 时用的静帧。
export function stills(){
 const source=document.createElement('canvas')
 const {actor,size,show}=studio(source,true)
 const image=document.createElement('canvas')
 image.width=1800;image.height=1040
 const g=image.getContext('2d')
 g.imageSmoothingQuality='high'
 function photo(x,y,w,h,angle,height,center,tilt){
  size(w,h,Math.min(2,2100/Math.max(w,h)))
  actor.animate(0,{still:true})
  show(angle,height,center,tilt)
  g.drawImage(source,x,y,w,h)
 }
 const gradient=g.createRadialGradient(375,480,130,375,480,800)
 gradient.addColorStop(0,'#f8faf1');gradient.addColorStop(1,'#c9dfd7')
 g.fillStyle=gradient;g.fillRect(0,0,800,1040)
 g.fillStyle='#f8f8f2';g.fillRect(800,0,1000,1040)
 photo(0,115,800,925,.259,.748,1.443,.017)
 photo(806,40,494,972,-.06,1.94,.89,.059)
 photo(1300,40,494,972,2.46,1.94,.89,.059)
 g.fillStyle='#123f36'
 g.font='bold 63px SimSun,serif';g.fillText('洲洲',55,105)
 g.fillStyle='#92b2a6';g.fillRect(213,55,2,54)
 g.fillStyle='#365e53'
 g.font='bold 26px "Microsoft YaHei",sans-serif'
 g.fillText('老款校服 · 藏青领短袖',244,91)
 const sheet=image.toDataURL('image/jpeg',.96)
 image.width=615;image.height=1000
 photo(0,0,615,1000,-.21,1.95,.9,.07)
 return {sheet,poster:image.toDataURL('image/png')}
}

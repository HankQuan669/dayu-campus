import * as T from 'three'
import {sculpt} from '../people/sculpt.js'
import {appearance,colors} from '../people/profile.js'

// 以屏宽作单位，机身从 -.5 到 .5。四指由机背扣住左侧，右拇指搭在右框外。
export function phoneGrip(look){
 const tone=appearance(look).skin,ink=colors.skin[tone]
 const nail=['#ffd1ba','#f7bda6','#ecab93','#d98f78'][tone]
 const {root,ball,shape,sweep,finish}=sculpt()
 shape(root,ink,[
  [-3.85,.76,.59,.45,2.34],[-2.6,.64,.54,.28,1.51],[-1.8,.487,.388,.09,1.038],
  [-1.39,.411,.342,-.055,.785],[-1.19,.379,.302,-.141,.637],[-1.09,.369,.283,-.18,.564],
  [-.985,.433,.25,-.20,.423],[-.87,.501,.243,-.203,.316],[-.715,.574,.238,-.167,.233],
  [-.59,.58,.229,-.136,.208],[-.49,.548,.22,-.091,.24],[-.422,.47,.198,-.064,.309],
  [-.358,.377,.185,-.025,.393],[-.282,.241,.162,.032,.513],[-.216,.162,.14,.091,.586],
  [-.169,.132,.127,.134,.608],[-.115,.121,.121,.155,.604],[-.052,.111,.115,.178,.593],
  [.02,.106,.112,.19,.572],[.071,.097,.101,.187,.559],[.112,.079,.084,.18,.556],
  [.142,.05,.062,.17,.556],[.155,.006,.002,.165,.556]
 ])
 ball(root,nail,.574,.046,.29,.069,.082,.014,-.16,.19,.281)
 for(let i=0;i<4;i++){
  const y=.155-i*.233,d=[.13,.151,.126,.09][i],radius=[.11,.118,.111,.096][i]
  sweep(root,ink,[[-.09,y-.095,-.31],[-.428,y-.044,-.285],[-.46-d,y-.036,-.154],
   [-.482-d,y-.039,-.039],[-.446-d,y-.048,.05],[-.511,y-.064,.08],[-.437,y-.071,.082]],
  [radius*1.16,radius*1.15,radius*1.1,radius,radius*.96,radius*.91,radius*.61,.004],32,20)
 }
 finish()
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000)
 cam.position.z=2000
 const diffuse=new T.HemisphereLight(0xfff9f1,0x9c8176,1.67)
 const key=new T.DirectionalLight(0xfff6ed,1.61)
 key.position.set(-.9,1.32,1.64)
 const screen=new T.DirectionalLight(0xcaeaff,.44)
 screen.position.set(-1.88,.35,.59)
 scene.add(root,diffuse,key,screen)
 return {
  tone,
  draw(r,{x,y,width,tilt}){
   Object.assign(cam,{left:0,right:innerWidth,top:innerHeight,bottom:0})
   cam.updateProjectionMatrix()
   root.position.set(x,innerHeight-y,0)
   root.rotation.z=-tilt
   root.scale.setScalar(width)
   const clear=r.autoClear
   try{r.autoClear=false;r.clearDepth();r.render(scene,cam)}
   finally{r.autoClear=clear}
  },
  dispose(){root.traverse(a=>{if(a.isMesh){a.geometry.dispose();a.material.dispose()}})}
 }
}

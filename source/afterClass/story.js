import {notify} from '../people/storyMode.js'
import {appearance} from '../people/profile.js'
import {carryScene} from './carry.js'
import {hideAndSeek} from './map.js'
import {writeOut} from './letter.js'
import {bins,binWorld} from '../binPlan.js'
import {smooth} from '../data.js'

const lines={
 room:[[.25,'你','回教室好，不去了。'],[2.95,'另一个同学','（突然出来）等一下等一下！'],[5.06,'另一个同学','带我一个回去，我买零食不好这样跑回去。'],[8.78,'','']],
 play:[[.18,'你','走！打球！'],[2.36,'同学','我靠，主任！']],
 shop:[[.15,'你','走啊，去小卖部。'],[2.16,'同学','诶，你带钱了没？'],[4.18,'你','没带啊。想先找你借两块。'],[6.87,'同学','我也没带！还想找你借呢。'],[9.62,'你','……'],[11.1,'同学','算了回去吧。'],[13.5,'','']]
}
const end={room:13.45,play:4.32,shop:14.08}
const sat=n=>Math.max(0,Math.min(n,1))
export function invitation(look,r=Math.random()){
 return r<.5?'去不去打'+(look.style?'羽毛球':'篮球')+'？':'去不去小卖部？'
}
export function afterClass(viewer,index,input,quiet,leave,opening){
 const look=appearance(input),ask=invitation(look)
 const previous=viewer.illumination,actors=carryScene(look)
 const area=document.createElement('div')
 area.id='afterClass';area.tabIndex=-1
 area.setAttribute('role','dialog');area.setAttribute('aria-modal','true');area.setAttribute('aria-label','傍晚值日')
 area.innerHTML='<div class="acStage"><div class="acCaption" aria-live="polite"><b></b><span></span></div>'+
 '<div class="acChoices" hidden><button data-to="room">回教室好，不去了</button><button data-to="play">走！打球</button><button data-to="shop">去小卖部</button></div>'+
 '</div><button class="acExit" aria-label="退出剧情" title="退出剧情 · Esc">×</button>'
 document.body.append(area)
 const get=s=>area.querySelector(s),mount=get('.acStage'),caption=get('.acCaption'),choose=get('.acChoices')
 get('.acExit').onclick=leave
 // 开盖时站在原地，不论从哪一侧走近都沿最短方向把视线移到箱口。
 const box=bins[index],lid=binWorld(box.x,box.z)
 const origin=opening.follow||opening,{x:ox,y:oy,z:oz,yaw,pitch}=origin
 const turn=Math.atan2(ox-lid.x,oz-lid.z)-yaw
 const pan=Math.atan2(Math.sin(turn),Math.cos(turn))
 const tilt=Math.atan2(box.hingeY-.15-oy,Math.hypot(ox-lid.x,oz-lid.z))-pitch
 let state='opening',age=0,prev=null,game=null,ending=false,closed=false,elapsed=0,heldAt=0,lastWidth=0,lastHeight=0
 function set(next){
  state=area.dataset.scene=next;age=0
  area.focus({preventScroll:true})
 }
 function say(who,msg){
  const a=caption.firstChild,b=caption.lastChild
  if(b.textContent===msg&&a.textContent===who)return
  caption.hidden=!msg
  a.textContent=who;b.textContent=msg
 }
 function choice(){
  if(state!=='opening')return
  set('ask');say('同学',ask)
  choose.hidden=false
 }
 function branch(to){
  if(state!=='ask'||!lines[to])return
  choose.hidden=true;say('','');set(to)
 }
 for(const b of choose.children)b.onclick=()=>branch(b.dataset.to)
 function finish(){
  game?.dispose?.();game=null
  set('fade');ending=true
 }
 function route(){
  set('map');area.style.setProperty('--shade','0')
  game=hideAndSeek(mount,result=>{
   if(result!=='caught')return finish()
   game.dispose();set('letter')
   game=writeOut(mount,finish)
  })
 }
 function sceneAt(x,z,bearing,eye,target,fov,now){
  const c=Math.cos(bearing),s=Math.sin(bearing)
  actors.root.position.set(x,.122,z);actors.root.rotation.y=bearing
  const [u,h,v]=eye,[tx,ty,tz]=target
  const yaw=bearing+Math.atan2(u-tx,v-tz),pitch=Math.atan2(ty-h,Math.hypot(u-tx,v-tz))
  viewer.frame({x:x+u*c+v*s,y:actors.root.position.y+h,z:z-u*s+v*c,yaw,pitch,fov,ground:true,level:0},now/1000)
 }
 function take(now){
  const r=innerWidth/innerHeight,portrait=r<.93,short=innerHeight<500
  const walking=state!=='ask',t=walking?age:0
  const group=state==='room'&&t>=8.78,gate=state==='shop'&&t>=9.62
  let x=98-1.21*t,z=-50.14+(x-101)*.337,bearing=Math.atan2(-1,-.337)
  if(state==='shop'&&t>=4.18){x=24.4-1.31*t;z=-57.57;bearing=-Math.PI/2}
  let weight=walking?sat(t*2.7):0
  if(state==='play')weight*=sat((2.6-t)*4)
  let eye,target,fov
  if(group||gate){
   actors.overhead(group)
   if(group){
    x=87.38-1.21*(t-8.78)
    eye=[-2.28,5.49,-4.6];target=[.33,.87,.92];fov=portrait?59:42
   }else{
    x=-16.455;z=-56.95-Math.min(2.24,t-9.62)*.94;bearing=Math.PI
    weight*=sat((11.94-t)*2.2)
    eye=[-1.67,2.6,-3.95];target=[0,1.57,1.65];fov=portrait?68:46
   }
  }else ({eye,target,fov}=actors.closeUp(r,short,quiet,elapsed,weight))
  actors.move(elapsed,weight,quiet)
  sceneAt(x,z,bearing,eye,target,fov,now)
 }
 function frame(now){
  const dt=prev===null?0:Math.min(.125,Math.max(0,(now-prev)/1000))
  prev=now;age+=dt
  if(ending){
   area.style.setProperty('--shade',sat(age/.62))
   return age<.87
  }
  if(game){game.frame(dt);return true}
  if(state==='opening'){
   viewer.paper.move(dt,quiet)
   const focus=quiet?1:smooth(age/.54)
   origin.yaw=yaw+pan*focus;origin.pitch=pitch+tilt*focus
   viewer.frame(opening,now/1000)
   area.style.setProperty('--shade',sat((age-.37)/.4)*.76)
   if(age>.79)choice()
   return true
  }
  elapsed+=dt
  const seq=lines[state]
  let shade=state==='ask'?sat(1-age/.61)*.71:0
  if(seq){
   for(let i=seq.length-1;i>=0;i--){
    const [at,name,text]=seq[i]
    if(age>=at){say(name,text);break}
   }
   const left=end[state]-age
   if(state==='play')shade=.27*sat((age-2.09)*4)
   if(state==='room')shade=.8*sat(1-Math.abs(age-8.78)*3.9)
   if(state==='shop')shade=.71*sat(1-Math.min(Math.abs(age-9.62),Math.abs(age-4.18))*4.1)
   if(left<.72)shade=Math.max(shade,sat(1-left/.72))
   if(left<=0){
    if(state==='play'){route();return true}
    return false
   }
  }
  area.style.setProperty('--shade',shade)
  if(state!=='ask'||age<1.6||now-heldAt>(quiet?1250:72)||lastWidth!==innerWidth||lastHeight!==innerHeight){
   heldAt=now;lastWidth=innerWidth;lastHeight=innerHeight;take(now)
  }
  return true
 }
 set('opening')
 viewer.inStory=true;actors.root.visible=false
 document.body.classList.add('inStory');notify(true)
 viewer.scene.add(actors.root)
 viewer.setTime(1,false,!quiet)
 return {
  frame(now){actors.root.visible=state!=='opening';return frame(now)},
  pause(){prev=null;game?.pause?.()},
  key(e){
   if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();if(!e.repeat)leave();return}
   if(e.repeat&&['Space','Enter'].includes(e.code))e.preventDefault()
   if(state==='ask'&&!e.repeat&&e.type==='keydown'&&/^Digit[123]$/.test(e.code))choose.children[+e.code[5]-1].click()
   game?.key?.(e)
  },
  close(){
   if(closed)return
   closed=true
   game?.dispose?.();actors.dispose()
   viewer.paper.lids[index].raised=false;viewer.paper.move(1,true)
   viewer.setTime(previous)
   area.remove();viewer.inStory=false;document.body.classList.remove('inStory')
   notify(false)
  }
 }
}

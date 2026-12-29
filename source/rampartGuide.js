// 鸟瞰取景直接投影建模时的墙顶折点。所有标签落到可站立的地面视点。
import {bankCrest,fortCrest} from './historicWall.js'
import {brickHouse} from './dimensions.js'

const boards={
 wallview:['wallview','walljoin','bankramp','bankwalk','bankrelic'],
 fieldwall:['fieldwall','rampart','towersteps'],
 brickhouse:['brickhouse','towerbrick','trackbend'],
 fortstair:['fortstair'],
 wallfoot:['wallfoot']
}
const stops=[
 ['brickhouse','烽火台',[brickHouse.x,7.6,brickHouse.z]],
 ['walljoin','接河坝',fortCrest.at(-1)],
 ['wallfoot','沿河老城墙',bankCrest[3]],
 ['rampart','宿舍后墙',fortCrest[4]],
 ['bankramp','东门方向',bankCrest.at(-2)]
]
const $=id=>document.getElementById(id)

// 竖屏让河湾沿屏幕纵向展开，横屏保持运动场在左、东门在右。
export function wallCamera(q,w,h){
 const portrait=w/h<1.05,wide=q.id==='wallview'
 const [x,z,yaw,pitch,d,fov]=portrait?
  (wide?[16,-126,.74,1.255,456,70]:[-21,-129,1.285,1.07,174,69]):q.air
 const fit=portrait?Math.max(1,.466*h/w):Math.max(1,1.715*h/w)
 return {x,z,yaw,pitch,d:d*fit,fov:fov/(w<h?1.55:1),pivot:0,title:q.name,shot:q.id}
}
export function setupRamparts(visit){
 const layer=$('wallLayer'),bar=$('wallBar'),toggle=$('wallToggle')
 const places=stops.map(([id,name,p])=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=name;b.className='pin';b.title='从地面看'+name
  b.onclick=()=>visit(id);b.dataset.edge=id
  layer.append(b)
  return {b,p,id}
 })
 const buttons=Array.from(bar.querySelectorAll('[data-rampart]'))
 buttons.forEach(b=>b.onclick=()=>visit(b.dataset.rampart))
 let previous=null
 function update(id,draw){
  const selected=Object.keys(boards).find(k=>boards[k].includes(id))
  const aerial=id==='fieldwall'||id==='wallview'
  const key=(id||'')+draw
  if(key===previous)return
  previous=key
  bar.hidden=!selected
  layer.hidden=!aerial||!draw
  toggle.hidden=!aerial
  toggle.setAttribute('aria-pressed',String(draw))
  toggle.textContent=draw?'收起墙线':'显示墙线'
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.rampart===selected))
 }
 function outline(points,viewer){
  let path='',last=false
  for(const p of points){
   const [x,y,behind]=viewer.project(p)
   if(behind||!Number.isFinite(x+y)){last=false;continue}
   path+=(last?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
   last=true
  }
  return path
 }
 function paint(viewer,id){
  if(layer.hidden)return
  const detail=id==='fieldwall',vw=innerWidth,vh=innerHeight
  $('fortStroke').setAttribute('d',outline(fortCrest,viewer))
  $('bankStroke').setAttribute('d',outline(detail?bankCrest.slice(3,8):bankCrest,viewer))
  const boxes=[]
  for(const name of ['brand','switcher','moments','utilities','mini','rail','dock','card','toast']){
   const el=$(name),{x,y,width,height}=el.getBoundingClientRect()
   if(width&&height&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).opacity!=='0')boxes.push([x-4,y-4,x+width+4,y+height+4])
  }
  for(const {b,p,id:k} of places){
   const [x,y,behind]=viewer.project(p),small=vw<716
   const w=b.textContent.length*(small?12:14)+(small?26:32)
   const l=x-w/2-2,r=x+w/2+2,t=y-(small?47:52)
   b.hidden=behind||l<5||r>vw-5||t<4||y>vh-4||
     boxes.some(a=>a[0]<r&&a[2]>l&&a[1]<y+3&&a[3]>t)
   if(b.hidden)continue
   boxes.push([l,t,r,y+4])
   b.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y-18)+'px,0) translate(-50%,-100%)'
  }
 }
 return {update,paint}
}

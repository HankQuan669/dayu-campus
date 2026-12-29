const fs=require('node:fs')
const js=require('esbuild').buildSync({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {figure} from './people/figure.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,1.4,-1.4,.1,30)
const r=new T.WebGLRenderer({antialias:true,alpha:true})
document.querySelector('main').prepend(r.domElement)
r.setPixelRatio(Math.min(2,devicePixelRatio))
cam.position.set(0,1.49,8);cam.lookAt(0,1,0)
const sun=new T.DirectionalLight(0xfff4e0,2.3)
sun.position.set(3,6,4)
scene.add(sun,new T.HemisphereLight(0xf5fcff,0xffe5ce,2))
const models=[0,1,2].map(i=>{
 const m=figure({},true)
 scene.add(m.root)
 const shadow=new T.Mesh(new T.CircleGeometry(.45,48),new T.MeshBasicMaterial({color:0x164638,opacity:.13,transparent:true}))
 shadow.rotation.x=-Math.PI/2
 scene.add(shadow)
 return {...m,shadow}
})
function resize(){
 const {clientWidth:w,clientHeight:h}=document.querySelector('main')
 r.setSize(w,h)
 const width=Math.max(5.7,w/h*2.75)
 cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
 cam.updateProjectionMatrix()
 models.forEach(({root,shadow},i)=>root.position.x=shadow.position.x=(i-1)*width/3)
}
onresize=resize;resize()
let yaw=1.1,t=0,last=performance.now(),rate=1
document.querySelectorAll('button[data-angle]').forEach(b=>b.onclick=()=>yaw=+b.dataset.angle)
document.querySelector('#speed').onclick=e=>{rate=rate===1?.4:1;e.target.textContent=rate===1?'慢放':'正常速度'}
document.querySelector('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'继续':'暂停'}
let paused=false
r.domElement.onpointermove=e=>{if(e.buttons)yaw+=e.movementX*.015}
function render(now){
 if(!paused)t+=Math.min(.06,(now-last)/1000)*rate
 last=now
 models.forEach(({root,locomotion,shadow},i)=>{
  const j=i===2?t%1.65:1.65,f=j<.54?j/.54:0
  root.position.y=.401*4*f*(1-f)
  shadow.material.opacity=.13-root.position.y*.19
  root.rotation.y=yaw
  locomotion(t,{phase:t*(i===0?9.43:10.26),weight:i===2?0:1,run:i===1?1:0,flight:f,landing:j>=.54?Math.max(0,1-(j-.54)/.34):0,bend:0})
 })
 r.render(scene,cam);requestAnimationFrame(render)
}
requestAnimationFrame(render)
`},bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('../outputs/角色动作预览.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>大余中学 · 角色动作预览</title>
<style>body{margin:0;background:linear-gradient(#faf8ee,#daeae3);color:#174e46;text-align:center;font:16px system-ui;display:grid;align-content:center;min-height:100dvh}header{font-weight:bold;letter-spacing:.13em}small{display:block;color:#53756e;margin:12px}main{height:min(55vh,49vw);position:relative}canvas{touch-action:none;cursor:grab}section{display:grid;grid-template-columns:repeat(3,1fr);font-weight:bold;margin-bottom:22px}button{border:none;background:#205950;color:white;font:inherit;padding:9px 15px;border-radius:30px;margin:3px;cursor:pointer}button:hover{background:#328774}</style>
<header>大余中学 · 角色动作预览</header><small>Quaternius · Universal Animation Library · CC0</small>
<main></main><section><span>步行</span><span>跑步</span><span>跳跃</span></section>
<nav><button data-angle="0">正面</button><button data-angle="1.57">侧面</button><button data-angle="3.14159">背面</button><button id="speed">慢放</button><button id="pause">暂停</button></nav><small>左右拖动角色可旋转视角</small><script>${js}</script>`)

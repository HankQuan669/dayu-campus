// node preview-bin.cjs [输出目录] 生成可离线查看的单文件和独立 GLB。
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild'),{chromium}=require('playwright-core')
const output=path.resolve(process.argv[2]||'../outputs')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {classBin,binHeight} from './art/classBin.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.05,30)
const render=new T.WebGLRenderer({antialias:true,alpha:true})
const $=id=>document.getElementById(id)
render.setPixelRatio(Math.min(devicePixelRatio,2));render.shadowMap.enabled=true
render.shadowMap.type=T.PCFSoftShadowMap
$('stage').prepend(render.domElement)
const controls=new OrbitControls(cam,render.domElement)
controls.enablePan=false;controls.maxPolarAngle=Math.PI*.497;controls.minZoom=.65;controls.maxZoom=3.5
controls.target.set(0,.418,0)
const m=classBin()
scene.add(m)
const sun=new T.DirectionalLight(0xfff9ef,2.1)
sun.position.set(-2.9,4,2.4);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.01,far:10})
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00028;sun.shadow.normalBias=.0012
const high=new T.DirectionalLight(0xfff7f2,1.55);high.position.set(3,2,-1.35)
const soft=new T.DirectionalLight(0xfffffe,1.04);soft.position.set(2.9,2.8,4.3)
scene.add(sun,high,soft,new T.HemisphereLight(0xf8ffff,0xffe4dd,1.05))
const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({color:0x614d48,opacity:.125}))
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001
scene.add(floor)
const cv=document.createElement('canvas');cv.width=cv.height=128
const g=cv.getContext('2d'),shade=g.createRadialGradient(64,64,0,64,64,64)
shade.addColorStop(0,'rgba(38,17,12,.51)');shade.addColorStop(.58,'rgba(38,17,12,.32)')
shade.addColorStop(.74,'rgba(38,17,12,.1)');shade.addColorStop(1,'rgba(38,17,12,0)')
g.fillStyle=shade;g.fillRect(0,0,128,128)
const contact=new T.Mesh(new T.PlaneGeometry(.77,.77),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}))
contact.rotation.x=-Math.PI/2;contact.position.y=.0002;scene.add(contact)
let w,h
function draw(){
 if(!w)return
 render.render(scene,cam)
 const cos=Math.sin(controls.getPolarAngle())
 const s=h/(cam.top*2)*cam.zoom
 const el=$('measure')
 el.style.left=w*.5-.485*s+'px'
 el.style.height=(binHeight*cos*s)+'px'
 el.hidden=cos<.45||.5*w-.485*s<44||binHeight*s>h*1.2
}
function resize(){
 w=$('stage').clientWidth;h=$('stage').clientHeight
 const a=Math.max(1.2,1.34*h/w)
 cam.left=-w/h*a/2;cam.right=-cam.left;cam.top=a/2;cam.bottom=-a/2
 cam.updateProjectionMatrix();render.setSize(w,h);draw()
}
function orient(yaw,tilt){
 const d=3*Math.cos(tilt)
 cam.position.set(d*Math.sin(yaw),.418+3*Math.sin(tilt),d*Math.cos(yaw))
 cam.zoom=1;cam.updateProjectionMatrix();controls.update()
}
function focus(i){
 const view=[[.27,.196],[1.11,.27],[.34,1.165]][i]
 orient(...view)
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
controls.addEventListener('change',draw)
controls.addEventListener('start',()=>document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed','false')))
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>focus(i))
onresize=resize;resize();focus(0)
window.saveModel=async()=>{
 const buffer=await new GLTFExporter().parseAsync(m,{binary:true,trs:true})
 const size=new T.Box3().setFromObject(m).getSize(new T.Vector3())
 if(Math.abs(size.y-binHeight)>.0001)throw Error('桶高不符')
 return Array.from(new Uint8Array(buffer))
}
`},bundle:true,format:'iife',target:'es2020',write:false,minify:true,legalComments:'none'}).outputFiles[0].text
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>班级垃圾桶 · 大号</title>
<style>*{box-sizing:border-box}html,body{height:100%;margin:0}body{display:grid;grid-template-rows:auto minmax(0,1fr) auto;color:#263d3a;font:15px/1.45 system-ui,"Microsoft YaHei",sans-serif;background:radial-gradient(ellipse at 50% 58%,#fffefa 10%,#f3f1ec 68%,#edeae2)}
header,footer{padding:clamp(14px,3vh,38px) clamp(20px,4vw,58px);display:flex;align-items:center;justify-content:space-between;gap:16px}
h1{font-size:clamp(20px,2.2vw,32px);line-height:1.25;letter-spacing:.05em;margin:0}header span{font-weight:600;font-size:15px}
header div{border-left:4px solid #d62f27;padding:1px 14px}header small{display:block;color:#6d736f;letter-spacing:.18em;margin:6px 0 0}main{position:relative;min-width:0;min-height:0;overflow:hidden}canvas{position:absolute;inset:0;display:block;cursor:grab;touch-action:none}canvas:active{cursor:grabbing}
#measure{position:absolute;top:50%;transform:translateY(-50%);width:14px;border-block:1px solid #607870;pointer-events:none}
#measure:before{content:"";inset:0 auto 0 50%;border-left:1px solid #607870;position:absolute}
#measure b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid #d4dad1;background:#fffdf7;padding:.35em .85em;font-size:14px;border-radius:17px;white-space:nowrap}
footer{justify-content:center;flex-direction:column;gap:11px;color:#6b736f;font-size:13px}nav{display:flex;justify-content:center;border-radius:32px;background:#fffefa;box-shadow:0 2px 16px #23201c0e;padding:5px;gap:4px}
button{padding:11px 21px;border:0;font-family:inherit;font-size:14px;font-weight:600;line-height:1.2;border-radius:24px;background:none;color:#29433a;cursor:pointer}
button[aria-pressed=true]{background:#184d43;color:white}button:hover{box-shadow:inset 0 0 0 1px #184d43}
@media(max-width:520px){button{padding:11px 16px}#measure b{font-size:12px}header span{font-size:12px}}
</style>
<header><div><h1>班级垃圾桶</h1><small>大号 · 双提环</small></div><span>桶高约 85 厘米</span></header>
<main id="stage" aria-label="大红桶三维模型"><div id="measure"><b>85 cm</b></div></main>
<footer><nav><button>正面</button><button>侧面</button><button>看桶内</button></nav><span>拖动旋转　·　滚轮或双指缩放</span></footer>
<script>${js.replace(/<\/script/gi,'<\\/script')}</script></html>`
;(async()=>{
 fs.mkdirSync(output,{recursive:true})
 const file=path.join(output,'班级垃圾桶·旋转预览.html')
 fs.writeFileSync(file,html)
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1050,height:870}})
  page.on('pageerror',console.error)
  await page.goto(pathToFileURL(file).href)
  const bytes=Buffer.from(await page.evaluate(()=>saveModel()))
  const info=await require('gltf-validator').validateBytes(new Uint8Array(bytes))
  if(info.issues.numErrors||info.issues.numWarnings)throw Error(JSON.stringify(info.issues.messages))
  fs.writeFileSync(path.join(output,'班级垃圾桶·大号.glb'),bytes)
  console.log('GLB',bytes.length,'bytes,',info.info.totalTriangleCount,'triangles')
  await page.screenshot({path:path.join(output,'班级垃圾桶·正面.png')})
  await page.getByText('看桶内').click()
  await page.screenshot({path:path.join(output,'班级垃圾桶·桶内.png')})
  await page.setViewportSize({width:375,height:740})
  await page.getByText('侧面').click()
  await page.waitForFunction(()=>document.querySelector('canvas').clientWidth===innerWidth,null,{timeout:3000})
  if(!await page.evaluate(()=>document.body.scrollWidth===innerWidth&&document.body.scrollHeight===innerHeight))throw Error('手机视图溢出')
  await page.screenshot({path:path.join(output,'班级垃圾桶·手机.png')})
  await page.mouse.move(176,347);await page.mouse.down();await page.mouse.move(280,420,{steps:4});await page.mouse.up()
  if(await page.locator('nav button[aria-pressed=true]').count())throw Error('拖拽不能旋转')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

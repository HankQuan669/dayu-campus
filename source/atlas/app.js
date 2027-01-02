import {measure,pairTable,locationOf} from './scale.js'
import {survey} from './map.js'
import {elevation} from '../rooms/front.js'
import {sections} from '../rooms/catalog.js'

const $=k=>document.getElementById(k),all=s=>[...document.querySelectorAll(s)]
const cfg=JSON.parse($('atlas').textContent)
const {data,reference}=cfg
const index=new Map(data.map(b=>[b.key,b])),get=k=>index.get(k)
const standalone=location.protocol==='file:'
const scene=standalone?'大余中学·双校区漫游3.0.html':'scene.html'
const group=standalone?'大余中学·房间回忆标注.html':'https://dayucampus.github.io/dayu-campus/rooms.html'
const controls=[$('origin'),$('target')]
const plates=b=>sections.find(t=>t.code===b.code)
const setState=(b,v)=>b.setAttribute('aria-pressed',String(v))
let pair=['B','F'].map(get),slot=0,activeMap=null
const paint=survey(cfg,$('canvas'),b=>choose(b,slot,true))
const metric=n=>Number.isFinite(n)?n.toFixed(1):'—'
const label=b=>b.key+' · '+b.name
const number=b=>b.key==='B'?'两端 4，中部 5':b.floors
function values(b){
 const h=metric(b.H*b.floors),roof=metric(b.measured?.[4])
 return [number(b),metric(b.width),metric(b.depth),b.H.toFixed(3).replace(/0$/,''),b.cap?metric(b.H*4)+' / '+h:h,b.cap?metric(b.cap[4])+' / '+roof:roof]
}
for(let a of all('.toScene'))a.href=scene+'#old'
controls.forEach((el,i)=>{
 for(let b of data)el.append(new Option(label(b),b.key))
 el.onchange=()=>choose(get(el.value),i)
})
function card(b,i){
 const scope=b.code==='H'?'（图示东西全楼）':''
 return '<article class="facade"><div class="summary"><h2>'+label(b)+'</h2><small>宽 '+metric(b.width)+' × 深 '+metric(b.depth)+' m</small></div>'+
 '<button class="plate" data-face="'+i+'" aria-label="放大'+b.name+'立面">'+elevation(plates(b),false,'Face'+i)+'</button>'+
 '<p>'+b.note+scope+'</p><div class="links"><a href="'+scene+'#old/view/'+b.view+'">去现场看 ↗</a><a href="'+group+'#'+b.code+'">看房间编号 ↗</a></div></article>'
}
$('facades').onclick=e=>{
 const btn=e.target.closest('[data-face]')
 if(!btn)return
 const dialog=$('zoom'),frame=dialog.querySelector('.enlarge')
 frame.innerHTML=elevation(plates(pair[+btn.dataset.face]),false,'Big')
 dialog.showModal()
 frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2
 frame.scrollTop=0
}
$('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close()}
$('rows').innerHTML=data.map(b=>'<tr><td><button data-key="'+b.key+'">'+label(b)+'</button></td><td>'+values(b).join('</td><td>')+'</td><td><a href="'+scene+'#old/view/'+b.view+'">现场 ↗</a></td></tr>').join('')
function activate(i){
 slot=i
 all('[data-slot]').forEach(b=>setState(b,Number(b.dataset.slot)===slot))
 $('edit').textContent='点楼更换'+(slot===0?'甲':'乙')+' · 拖动平移'
}
for(let b of all('[data-slot]'))b.onclick=()=>activate(+b.dataset.slot)
for(let b of all('[data-set]'))b.onclick=()=>{pair=[...b.dataset.set].map(get);activate(0);update()}
for(let b of all('[data-key]'))b.onclick=()=>{
 choose(get(b.dataset.key),slot)
 $('measure').scrollIntoView({block:'start'})
}
function choose(b,i,keep=false){
 if(!b)return
 if(b===pair[1-i])pair.reverse()
 else pair[i]=b
 activate(1-i)
 update(keep)
}
function message(m,a,b){
 if(a.uncertain||b.uncertain)return '沿河宿舍按卫星图上的屋顶轮廓估算，楼间距会受拍摄角度影响。'
 if(m.edge<.05)return '东西两段共用一条分界线，最近间距记为 0。中心距按两段各自的中点计算。'
 const k=[a.key,b.key].sort().join('')
 if(k==='BF')return '最近间距从丽泽楼向外凸出的门厅量至图书馆北墙。门厅进深按实拍推算，中心距仍按两栋主体计算。'
 if(k==='CD')return '两楼之间是连廊。数值量到两边的主体墙面，经过连廊可直接走过去。'
 if(k==='AE')return '光华楼的连拱面向主路。穿过主路，先到第二实验楼的背面，再往南是车棚。'
 if(k==='CJ')return '从萤竹楼往北，穿过灰砖自行车场可到食堂。图上选的是两排楼体相对的边。'
 if(Math.abs(m.from[0]-m.to[0])<.01)return '两栋楼前后相对。图中标出了相邻两条外墙之间的垂直距离。'
 if(Math.abs(m.from[1]-m.to[1])<.01)return '两栋楼左右相邻。图中标出了两侧山墙之间的垂直距离。'
 return '两栋楼互相错开，图中标出两个最近楼角的直线距离。实际步行还要考虑道路与门的位置。'
}
function mapUrl(type){
 const [a,b]=pair,center=locationOf((a.x+b.x)/2,(a.z+b.z)/2,reference.angle)
 const u=new URL('https://www.amap.com/ssr/embed/view')
 u.search=new URLSearchParams({...center,zoom:measure(a,b).centre>112?'17':'18',maptype:type,platform:'pc',src:'dayu-campus'})
 return u.href
}
function amap(type,open=false){
 activeMap=type
 const pane=$('mapPane'),url=mapUrl(type||'satellite')
 $('newWindow').href=url
 $('locnote').textContent='以'+pair[0].name+'和'+pair[1].name+'之间为中心，查看建桂街一带。'
 for(const b of all('[data-map]'))setState(b,b.dataset.map===type)
 if(!type){pane.replaceChildren();pane.hidden=$('dismiss').hidden=true;return}
 if(self!==top){
  if(open)window.open(url,'_blank','noopener,noreferrer')
  $('locnote').textContent+=' 自动更新版在新窗口显示地图。'
  return
 }
 const f=document.createElement('iframe')
 f.title=type==='satellite'?'高德地图 · 卫星影像':'高德地图 · 标准地图'
 f.setAttribute('sandbox','allow-scripts allow-same-origin')
 f.referrerPolicy='no-referrer';f.allowFullscreen=true;f.src=url
 pane.hidden=$('dismiss').hidden=false
 pane.replaceChildren(f)
 if(open)$('amap').scrollIntoView({block:'start'})
}
for(let b of all('[data-map]'))b.onclick=()=>amap(b.dataset.map,true)
$('dismiss').onclick=()=>amap(null)
function update(keep=false){
 const [a,b]=pair,m=measure(a,b)
 controls.forEach((el,i)=>{el.value=pair[i].key})
 $('edge').textContent=metric(m.edge);$('centre').textContent=metric(m.centre)
 $('note').textContent=message(m,a,b)
 $('facades').innerHTML=pair.map(card).join('')
 all('#rows tr').forEach((tr,i)=>{tr.className=data[i]===a?'sel':data[i]===b?'sel2':''})
 all('[data-set]').forEach(btn=>setState(btn,btn.dataset.set===a.key+b.key||btn.dataset.set===b.key+a.key))
 paint(pair,keep)
 amap(activeMap)
}
function download(name,txt){
 const link=document.createElement('a')
 const url=URL.createObjectURL(new Blob(['\uFEFF',txt],{type:'text/csv;charset=utf-8'}))
 link.href=url;link.download=name+'.csv';document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),20000)
}
$('export').onclick=$('exportPairs').onclick=()=>download('建桂街·楼距表',pairTable(data))
$('exportBlocks').onclick=()=>download('建桂街·楼栋表',[
 ['编号','楼栋','层数','楼宽（米）','进深（米）','层高（米）','模型高度（米）','屋顶读数（米）','说明'],
 ...data.map(b=>[b.key,b.name,...values(b),b.note])
].map(row=>row.join(',')).join('\r\n')+'\r\n')
activate(0);update()

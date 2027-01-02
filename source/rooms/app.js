import {handheld,saveMedia} from '../save-media.js'
import {recollections} from './memories.js'
import {labelRoom,makePicture} from './annotate.js'
import {sections,groups,byCode,floorCN} from './catalog.js'
import {head,strip,compass,diagram,keyline} from './diagram.js'
import {orientation,elevation,locationDiagram} from './front.js'
import {parse,readJSON,line,csv,variants,clean,unique,locationOf,idOf} from './replies.js'
const $=k=>document.getElementById(k),on=(k,fn)=>$(k).onclick=fn, text=(k,v)=>$(k).textContent=v
const find=k=>sections.find(b=>b.code===k)
let drawBatch=false,drawYear='',picURL
let showAlumni=new URLSearchParams(location.search).get('year')==='2019'
const alumniMode=()=>showAlumni&&!drawBatch&&current?.site==='old'
const entries=()=>drawBatch?batch:alumniMode()?recollections:items
const printPages={
 old:[['facades','四栋教学楼'],['labs','主路南侧'],['living','食堂宿舍']],
 new:[['new-a','教学楼上'],['new-b','教学楼下'],['new-front','校前广场'],['new-public','书院食堂'],['new-life1','生活区前四排'],['new-life2','生活区后三排']]
}
let table=false,noNumbers=false,current,items=[],batch=[],edited,cursor=-1,timer,lastYear='',local=true,unread=[]
const key='dayu.rooms.personal.v1'
if(/^https?:$/.test(location.protocol))$('onLinks').hidden=false
function notify(s){
 const t=$('toast'),parent=document.querySelector('dialog[open]')||document.body
 parent.append(t);text('toast',s);t.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3400)
}
const save=(rows,schema='dayu.rooms.1')=>JSON.stringify({schema,rows},null,2)
try{items=readJSON(localStorage.getItem(key)||save([]));lastYear=items.at(-1)?.year||''}catch{local=false}
function store(){
 try{localStorage.setItem(key,save(items));local=true}catch{local=false}
 render()
}
const siteStart=site=>site==='new'?'XA':'A'
function render(){
 let b=current
 if(!b)return
 const mark=document.querySelector('header .mark')
 mark.setAttribute('href','#'+siteStart(b.site))
 mark.setAttribute('aria-label','回到'+(b.site==='new'?'新':'老')+'校区房间图起点')
 $('alumni').hidden=b.site!=='old'||drawBatch
 $('alumni').setAttribute('aria-pressed',String(alumniMode()))
 text('alumni',alumniMode()?'回到我的标注':'看 2019 级回忆')
 $('alumniIntro').hidden=!alumniMode()
 const years=Array.from(new Set(entries().filter(r=>locationOf(r.id)?.b===b.code&&r.year).map(r=>r.year)))
 if(!years.includes(drawYear))drawYear=''
 $('drawYear').hidden=!years.length
 $('drawYear').replaceChildren(new Option('全部年份',''),...years.map(v=>new Option(v,v)));$('drawYear').value=drawYear
 const active=entries().filter(r=>!drawYear||r.year===drawYear)
 const links=$('sheetLinks')
 if(/^https?:$/.test(location.protocol)){
  links.hidden=false;links.innerHTML='<span>发群原图</span>'+printPages[b.site].map(([src,text])=>'<a href="print/'+src+'.png" target="_blank" rel="noopener">'+text+'</a>').join('')+'<a href="print/'+b.site+'.pdf" target="_blank" rel="noopener">整册 PDF</a>'
 }
 $('showBatch').disabled=!batch.length
 $('backMine').hidden=!drawBatch
 $('lookup').placeholder=b.site==='old'?'例如 A303':'例如 XA303'
 document.querySelectorAll('#sites button').forEach(a=>a.setAttribute('aria-pressed',a.dataset.site===b.site))
 $('which').innerHTML=groups.filter(([,ids])=>find(ids[0]).site===b.site).map(([name,ids])=>'<optgroup label="'+name+'">'+ids.map(k=>'<option value="'+k+'">'+k+'　'+find(k).name+'</option>').join('')+'</optgroup>').join('')
 $('which').value=b.code
 const paper=$('paper')
 paper.className='tone'+b.group+(paper.classList.contains('big')?' big':'')
 const a0=orientation(b)
 const landmarks='<div class="landmarks"><strong>← 左边　'+a0.left+'</strong><span>'+a0.stance+'</span><strong>右边　'+a0.right+' →</strong></div>'
 let face=strip(b)+landmarks+'<div class="roll">'+elevation(b,true)+'</div>'
 let grid=head(b)+strip(b)+compass(b)+'<div class="roll">'+diagram(b,true)+'</div>'
 paper.innerHTML=(table?grid:face)+'<div class="bottomInfo"><div><p class="cardText">'+b.note+'</p><p class="legend">'+(table?keyline(b):'虚线牌只分区。点图中编号填写，左右滑动可看放大图。')+'</p></div><div class="whereMap"><b>在校园里的位置　·　左西右东</b>'+locationDiagram(b,true)+'</div></div>'
 paper.classList.toggle('noNumbers',noNumbers&&!table)
 text('styleToggle',table?'看楼正面':'切到简表');$('hideNo').hidden=table
 text('hideNo',noNumbers?'显示编号':'隐藏编号')
 let n=0
 for(let el of paper.querySelectorAll('[data-id]')){
  const code=el.dataset.id, matches=active.filter(r=>r.id===code||r.id.slice(0,-1)===code)
  el.onclick=()=>open(code)
  el.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&el.classList.contains('frontCell')){e.preventDefault();open(code)}}
  if(matches.length){n++;el.classList.add('done');labelRoom(el,matches);if(el.querySelector('.fill'))el.querySelector('.fill').textContent=matches.length>1?matches.length+' 条':matches[0].usage||'已补记'}
 }
 const rail=paper.querySelector('.strip'),a=rail.querySelector('.here')
 if(a)rail.scrollLeft=Math.max(0,a.offsetLeft-rail.offsetLeft-rail.clientWidth*.42)
 text('figure',(drawBatch?'汇总 · ':alumniMode()?'校友回忆 · ':'')+'本图记下 '+n+' 格')
 $('mine').replaceChildren()
 items.forEach((row,i)=>{
  let btn=document.createElement('button'),lab=document.createElement('b'),s=document.createElement('span'),ed=document.createElement('i')
  btn.className='record';lab.textContent=row.id+(locationOf(row.id)?.legacy?' · 旧图':'');s.textContent=[row.year,row.usage,row.detail,row.guess?'记不准':''].filter(Boolean).join(' · ');ed.textContent='编辑'
  btn.append(lab,s,ed);btn.onclick=()=>{choose(locationOf(row.id).b);open(row.id,i)};$('mine').append(btn)
 })
 text('ownCount',items.length?'· '+items.length+' 条':'')
 text('status',items.length?'记下 '+items.length+' 条':'还没填')
 text('notice',local?'只保存在当前浏览器。再次点同一格可补不同年份，点下方条目可编辑。':'这个浏览器暂时不能保存。离开页面前请先复制文字或导出文件。')
 for(let k of ['copy','review','json','saveTxt','withMine'])$(k).disabled=!items.length
}
function choose(id,hash=true){
 const next=find(id)
 if(!next)return
 current=next;render()
 if(hash&&location.hash!=='#'+id){try{history.replaceState(null,'','#'+id)}catch{}}
}
function locate(v){
 const code=idOf(v),b=find(code),c=locationOf(code)
 if(b){choose(code);return}
 if(c){choose(c.b);open(c.id);return}
 notify('没找到这个编号。可以试试 A303，或选择“补一处没画的”。')
}
$('which').onchange=e=>choose(e.target.value)
$('sites').onclick=e=>{if(e.target.dataset.site)choose(siteStart(e.target.dataset.site))}
$('paper').onclick=e=>{
 let a=e.target.closest('.strip a,.locatorBtn')
 if(a){e.preventDefault();choose(a.getAttribute('href').slice(1))}
}
$('locate').onsubmit=e=>{e.preventDefault();$('lookup').blur();locate($('lookup').value)}
on('zoom',()=>{let b=$('paper').classList.toggle('big');text('zoom',b?'还原大小':'放大看图');if(b)notify('可左右滑动查看整层')})
on('extra',()=>open(current.code+'+'))
on('styleToggle',()=>{table=!table;render()})
on('hideNo',()=>{noNumbers=!noNumbers;$('paper').classList.toggle('noNumbers',noNumbers);text('hideNo',noNumbers?'显示编号':'隐藏编号')})
function open(code,i=-1){
 let c=locationOf(code)
 if(!c)return
 let row=items[i]||{},f=$('editor').elements
 $('joinRoom').href='https://dayucampus.github.io/dayu-campus/join.html?site='+c.building.site+'&room='+encodeURIComponent(c.id)+'#add'
 cursor=i;edited=c.id;text('editorCode',c.id)
 text('title',c.building.name+' · '+(c.extra?'补画位置':floorCN(c.f)+(c.label?' '+c.label:'')))
 text('sub',c.legacy?'这是旧图编号，已另行保留。请注明当年的位置或方向。':c.extra?'请写哪一层、哪个方向，或最靠近图上的哪一格。':i>=0?'编辑这条。其他年份的记录保持原样。':items.some(v=>v.id===c.id)?'这里已填过。可再添一个年份，也可回到下面的列表改原记录。':c.loose?'这格是大致区域。可以连写它有几间、分别作什么用。':'按当时的记忆填。图中编号只用来定位。')
 const theirs=alumniMode()?recollections.filter(r=>r.id===c.id&&(!drawYear||r.year===drawYear)):[]
 $('theirWords').hidden=!theirs.length
 text('theirWords',theirs.map(r=>[r.year,r.usage+(r.guess?'？':''),r.detail].filter(Boolean).join('　')).join('\n'))
 if(theirs.length)text('sub','下方可另写一条自己的记忆，两份记录分别保留。')
 f.year.value=row.year??lastYear
 for(let k of ['usage','detail'])f[k].value=row[k]||''
 f.guess.checked=!!row.guess;text('editorError','')
 $('remove').hidden=i<0;$('remove').textContent='删除这条'
 $('edit').showModal()
}
$('editor').onsubmit=e=>{
 e.preventDefault()
 let f=e.target.elements
 let obj=clean({id:edited,year:f.year.value,usage:f.usage.value,detail:f.detail.value,guess:f.guess.checked})
 if(!obj){text('editorError','请写一下班级、用途或位置补充。');return}
 if(items.some((a,i)=>i!==cursor&&JSON.stringify(a)===JSON.stringify(obj))){text('editorError','这一条已在下面的列表里。');return}
 if(cursor>=0)items[cursor]=obj;else items.push(obj)
 if(alumniMode()){showAlumni=false;drawYear='';syncURL()}
 lastYear=obj.year;$('edit').close();store();notify('已记下 '+edited+'，还可以点其他位置')
}
on('remove',()=>{
 if($('remove').textContent!=='确定删除'){text('remove','确定删除');return}
 if(cursor>=0){items.splice(cursor,1);$('edit').close();store()}
})
for(let btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close()
const reply=()=>['大余中学 · 房间回忆',...unique(items).map(line)].join('\n')
function preview(){ $('out').value=reply();if(!$('reply').open)$('reply').showModal() }
async function copy(){
 try{await navigator.clipboard.writeText(reply());$('reply').close();notify('已复制，粘贴到群里就好')}
 catch{
  preview();$('out').focus();$('out').select()
  let copied=false
  try{copied=document.execCommand('copy')}catch{}
  if(copied){$('reply').close();notify('已复制，粘贴到群里就好')}
  else notify('浏览器没能复制。请长按选中文字，再点复制。')
 }
}
on('review',preview);on('copy',copy);on('copyAll',copy)
function download(name,contents){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([contents],{type:'application/octet-stream'}))
 a.href=url;a.download='大余中学·'+name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
on('json',()=>download('房间标注.json',save(items)))
on('saveTxt',()=>download('房间回忆.txt',reply()))
on('csv',()=>download('房间回忆汇总.csv',csv(batch)))
on('mergedJson',()=>download('房间回忆汇总.json',save(batch,'dayu.responses.1')))
function refresh(){
 const diff=variants(batch)
 text('stats','共 '+batch.length+' 条 · '+(new Set(batch.map(a=>a.id))).size+' 处 · 同年多种说法 '+diff.size+' 组'+(unread.length?' · 未识别 '+unread.length+' 行，留在输入框内':''))
 $('merged').replaceChildren()
 for(let r of batch){
  let p=document.createElement('p');p.textContent=line(r)
  if(diff.has(r.id+'|'+r.year))p.className='diff'
  $('merged').append(p)
 }
 for(let k of ['csv','mergedJson','showBatch'])$(k).disabled=!batch.length
}
on('responses',()=>{refresh();$('merge').showModal()})
on('withMine',()=>{batch=unique([...batch,...items]);refresh()})
on('parse',()=>{
 const r=parse($('paste').value)
 unread=r.missing;$('paste').value=unread.join('\n')
 batch=unique([...batch,...r.rows]);refresh()
})
on('importer',()=>$('myFile').click())
on('readBatch',()=>$('batch').click())
for(let n of ['myFile','batch'])$(n).onchange=async e=>{
 let input=e.target,rows=[],invalid=0,missing=[]
 for(let file of input.files){
  try{
   if(file.size>4000000)throw Error('文件太大')
   let data=(await file.text()).replace(/^\uFEFF/,'')
   if(file.name.toLowerCase().endsWith('.json'))rows.push(...readJSON(data))
   else if(n==='batch'){let r=parse(data);rows.push(...r.rows);missing.push(...r.missing)}
   else invalid++
  }catch{invalid++}
 }
 input.value=''
 if(n==='myFile'){items=unique([...items,...rows]);store()}
 else{batch=unique([...batch,...rows]);if(missing.length){unread=missing;$('paste').value+=('\n'+missing.join('\n')).trimStart()}refresh()}
 notify('读到 '+rows.length+' 条，重复内容已合并'+(invalid?'。有 '+invalid+' 个文件无法读取':''))
}
$('drawYear').onchange=e=>{drawYear=e.target.value;render()}
on('saveView',async()=>{
 $('saveView').disabled=true
 const b=current
 try{
  const blob=await makePicture(b,entries(),drawYear,alumniMode()?'2019 级 · 2022 届':'')
  if(picURL)URL.revokeObjectURL(picURL)
  picURL=URL.createObjectURL(blob)
  $('preview').src=picURL;$('savePic').download='大余中学·'+b.code+'-'+b.name+'房间标注.png';$('savePic').href=picURL
  if(handheld())$('savePic').onclick=e=>{
   e.preventDefault();saveMedia(blob,$('savePic').download)
  }
  $('picture').showModal()
 }catch(e){notify(e.message||'暂时不能保存，请先复制发群。')}
 finally{$('saveView').disabled=false}
})
on('showBatch',()=>{
 if(!batch.length)return
 showAlumni=false;syncURL();drawBatch=true;drawYear='';$('merge').close()
 choose(batch.some(r=>locationOf(r.id).b===current.code)?current.code:locationOf(batch[0].id).b)
 notify('已显示整理的回复，点保存标注图即可导出。新增记录会保存到个人列表。')
})
on('backMine',()=>{drawBatch=false;drawYear='';render()})
function syncURL(){
 try{
  let u=new URL(location.href)
  if(showAlumni)u.searchParams.set('year','2019')
  else u.searchParams.delete('year')
  history.replaceState(null,'',u.href)
 }catch{}
}
on('alumni',()=>{
 showAlumni=!showAlumni
 drawYear=''
 syncURL()
 if(showAlumni&&!recollections.some(r=>r.id.startsWith(current.code)))choose('B')
 else render()
})
function boot(){
 let id=location.hash.slice(1).toUpperCase()
 if(!find(id)&&!locationOf(id))id=showAlumni?'B':document.documentElement.dataset.default||'A'
 choose(find(id)?id:locationOf(id).b,false)
 if(locationOf(id))open(id)
}
boot()
addEventListener('hashchange',boot)

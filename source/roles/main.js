import {campuses} from '../data.js'
import {sections,roomIndex,byCode} from '../rooms/catalog.js'
import {elevation} from '../rooms/front.js'
import {photoStudio} from '../people/studio.js'
import {fitting} from '../people/fitting.js'
import {choices,appearance,kitOrder} from '../people/profile.js'
import {readPhoto} from '../people/passart.js'
import {normalize,parseInterview,hints,usable,key,readRole,behavior,facing,spots,consent,address,fields} from './profile.js'
import {zipSync,strToU8} from 'fflate'
import longPrompt from './访谈提示词.txt'
import shortPrompt from './简短提示词.txt'
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v,val=id=>$(id).value,n=id=>Number(val(id)),on=(id,fn)=>$(id).onclick=fn
const fill=(id,list,value)=>{const a=$(id);a.replaceChildren(...list.map((i,k)=>Array.isArray(i)?new Option(i[1],i[0]):new Option(i,k)));if(value!=null)a.value=value;if(a.selectedIndex<0&&a.options.length)a.selectedIndex=0}
let page=0,studio,meetUntil=-5,phase=0,rotation=-.21,down=null,photos=[],id=key(),source={},inputError=false
const simple=matchMedia('(prefers-reduced-motion: reduce)').matches
const camera=$('look')
const notice=(s)=>txt('alert',s)
try{studio=photoStudio(camera,[480,700])}catch{$('bad').hidden=false;camera.hidden=true}
const looks=['style','kit','hair','glasses','skin','bag','build']
for(let k of looks.slice(0,-1))fill(k,k==='kit'?kitOrder.map(i=>[i,choices.kit[i]]):choices[k],k==='skin'||k==='kit'?1:0)
fill('face',facing);fill('spot',spots);fill('idle',choices.action);fill('greet',behavior,4);fill('scope',consent,0)
let features=appearance(),closeUp=false,wardrobe
function style(){return appearance({...features,...Object.fromEntries(looks.map(k=>[k,n(k)]))})}
function setLook(q){
 features=appearance(q)
 for(const k of looks)$(k).value=features[k]
}
if(studio){
 wardrobe=fitting($('roleFit'),$('roleQuick'),studio.samples,()=>({...style(),action:n('idle')}),q=>{
  setLook(q);$('idle').value=q.action
  meetUntil=-1;doOnce=true;refresh()
 },(tab,key,i)=>{
  closeUp=tab===1||tab===2||tab===3||key==='glasses'
  rotation=key==='bag'?(i===2?.56:2.74):key==='nose'?-.63:tab===1?(i===4||i===8?.94:.34):closeUp?0:-.21
  doOnce=true;meetUntil=-1
 },true)
}
function place(){return {site:val('site'),point:val('point'),room:val('room'),spot:n('spot'),face:n('face'),detail:val('place')}}
function profile(){
 return normalize({id,look:style(),name:val('name'),when:val('when'),place:place(),words:[val('say1'),val('say2')],idle:n('idle'),greet:n('greet')})
}
function description(){
 const l=style(),q=place(),v={...source}
 Object.assign(v,{
  昵称:val('name'),时期:val('when'),校区:campuses[q.site].name,地点:address(q),房号:q.room,楼层:q.room?byCode(q.room).f+'层':'',站位:spots[q.spot]+' '+q.detail,朝向:facing[q.face],
  外形:[choices.style[l.style],choices.skin[l.skin],l.build<30?'偏瘦':l.build>70?'结实':'中等',...['shape','brow','eyes','nose','mouth'].map(k=>choices[k][l[k]]),val('detail')].filter(Boolean).join('，'),
  发型:choices.hair[l.hair],眼镜:choices.glasses[l.glasses],衣着:choices.kit[l.kit],随身物品:choices.bag[l.bag],
  平时动作:choices.action[n('idle')],靠近动作:behavior[n('greet')],台词一:val('say1')||'无',台词二:val('say2')||'无',
  图片说明:val('pics'),不要保留:val('avoid'),补充:val('more')
 })
 return ['【校园角色卡】',...fields.map(k=>k+'='+(usable(v[k],400)||'未指定')),'【结束】','使用范围='+consent[n('scope')]].join('\n')
}
function refresh(){
 wardrobe?.sync()
 const q=place()
 txt('sceneSite',campuses[q.site].short)
 txt('who',val('name').trim()||'你的昵称')
 const addr=address(q)
 txt('addr',addr)
 const l=style(),v=[(val('name').trim()||'尚未填写昵称')+'　'+val('when'),choices.kit[l.kit]+' · '+choices.hair[l.hair]+' · '+choices.glasses[l.glasses],addr,choices.action[n('idle')]+'　→　'+behavior[n('greet')],...[val('say1'),val('say2')].filter(Boolean).map(t=>'「'+t+'」')]
 $('sum').replaceChildren(...v.map(s=>{let a=document.createElement('span');a.textContent=s;return a}))
 txt('permission',[
  '只在本机预览。未授权他人使用。请先核对资料，再决定是否私发。',
  '制作人可以私下调整人物，不能把你的昵称、形象或台词发到公开仓库。请私发压缩包。',
  '同意将昵称、模型和台词随开源项目发布。公开后别人可以复制和改编。原始照片和私人备注不在此范围。'
 ][n('scope')])
}
let last=0,doOnce=true
function animate(ms){
 requestAnimationFrame(animate)
 if(!studio||document.hidden||ms-last<41&&!doOnce)return
 const t=ms*.001,active=t<meetUntil
 const near=closeUp&&!page&&!active
 if((simple||near||studio.software)&&!doOnce&&!active&&$('speech').hidden)return
 let act=active&&n('greet')?n('greet')-1:n('idle')
 const words=[val('say1'),val('say2')].filter(Boolean)
 $('speech').hidden=!active||!words.length
 txt('speech',words[words.length>1&&meetUntil-t<2.25?1:0]||'')
 studio.show(style(),simple&&!active?.79:t+phase,near?0:act,!near,rotation,near&&[2,3].includes(wardrobe.page)?[.532,1.557]:null)
 last=ms;doOnce=false
}
function meet(){
 meetUntil=performance.now()*.001+4.7
 phase=-performance.now()*.001
 if(innerWidth<756&&$('sheet').getBoundingClientRect().bottom<70)$('sheet').scrollIntoView({block:'start'})
}
requestAnimationFrame(animate)
on('meet',meet);on('reset',()=>{rotation=0;meetUntil=0;doOnce=true})
camera.onpointerdown=e=>{camera.setPointerCapture(e.pointerId);down={x:e.clientX,a:rotation}}
camera.onpointermove=e=>{if(down){rotation=down.a+(e.clientX-down.x)*.02;doOnce=true}}
camera.onlostpointercapture=()=>down=null
$('style').onchange=()=>{if([0,4].includes(n('hair')))$('hair').value=n('style')?4:0}
$('greet').onchange=meet;$('idle').onchange=()=>{meetUntil=-1;doOnce=true}
function selectSite(point,room,spot){
 const site=val('site'),b=byCode(room),ps=campuses[site].points
 const wing=b?.building
 const dest=ps.find(o=>o.id===(wing?.point||point))||ps[0]
 fill('point',ps.map(o=>[o.id,o.name]),dest.id)
 fill('wing',[['','只在地标附近'],...sections.filter(o=>o.site===site).map(o=>[o.code,o.code+' · '+o.name])],wing?.code||'')
 selectWing(b?.id||'',spot)
}
function selectWing(room='',spot){
 const building=sections.find(o=>o.code===val('wing'))
 if(building)$('point').value=building.point
 const choices=building?building.levels.slice().reverse().flatMap(l=>l.cells.filter(k=>k.id).map(k=>[k.id,k.id+' · '+k.f+'楼 '+(k.label||'第'+k.n+'格')])):[]
 fill('room',[['',building?'点下图或选编号':'请先选楼'],...choices],room)
 $('room').disabled=!building
 $('facade').hidden=!building
 $('facade').innerHTML=building?elevation(building,true,'role'):''
 for(let el of document.querySelectorAll('.frontCell')){
  el.onclick=()=>{$('room').value=el.dataset.id;selectRoom();refresh()}
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}}
 }
 selectRoom(spot)
}
function selectRoom(spot){
 let b=byCode(val('room'))
 $('unit').value=b?.id||''
 for(let a of $('facade').querySelectorAll('.frontCell'))a.classList.toggle('chosen',a.dataset.id===b?.id)
 let enter=!!b?.building.wing
 let blocked=!b?.slot||b.label==='穿堂'
 $('spot').disabled=!enter
 for(let [i,o] of [...$('spot').options].entries())o.disabled=i>1&&blocked
 $('spot').value=enter?(spot==null||blocked&&spot>1?(blocked?1:2):spot):0
 txt('positionHint',enter?'点正面图可直接换位置。教室尚未开放时会站在对应走廊。虚线按大概位置划分。':b?'这个位置暂时只建了楼的外观。先在附近相遇，详细站位写在上方。':'选择一个地标即可。想放在教学楼里，可以选楼、点图，也可直接输编号。')
}
$('point').onchange=()=>{let v=val('point');$('wing').value='';selectWing();$('point').value=v;refresh()}
$('site').onchange=()=>{selectSite();refresh()}
$('wing').onchange=()=>{selectWing();refresh()}
$('room').onchange=()=>{selectRoom();refresh()}
function locate(){
 let num=val('unit')
 if(!num){$('room').value='';selectRoom();refresh();return true}
 const room=byCode(num)
 if(!room){notice('没有找到这个位置，请试试 A303、XA303，或点图选择。');$('unit').focus();return false}
 $('site').value=room.building.site
 selectSite(room.building.point,room.id)
 notice(room.id+' · '+room.building.name+'已选中');refresh();return true
}
on('find',locate)
$('unit').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();locate()}}
selectSite('tree')
function go(i,top=true){
 if(page===1&&i>1&&val('unit')!==val('room')&&!locate())return
 if(page!==i){rotation=-.21;doOnce=true}
 page=i;notice('');$('desk').classList.toggle('fitActive',!i)
 for(let [j,b]of [...$('tabs').children].entries()){
  b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j?'true':'false')
  $('pages').children[j].hidden=i!==j
 }
 $('prev').hidden=i===0;$('next').hidden=i===3;txt('next',['选位置　→','选动作　→','核对并交卡　→',''][i]);refresh()
 if(top&&$('desk').getBoundingClientRect().top<0)$('desk').scrollIntoView({block:'start'})
}
function nameReady(){if(val('name').trim())return true;go(0);$('name').focus();notice('请填同学知道的昵称。');return false}
for(let el of $('tabs').children)el.onclick=()=>go(+el.dataset.n)
on('prev',()=>go(Math.max(0,page-1)));on('next',()=>{if(page!==0||nameReady())go(Math.min(3,page+1))})
$('pages').addEventListener('input',()=>{doOnce=true;notice('');refresh()})
$('pages').addEventListener('change',refresh)
function pasteBase(a){
 setLook(a.look);wardrobe?.home()
 $('site').value=a.site;selectSite(a.point,a.room,a.spot)
 for(let k of ['face','idle','greet'])$(k).value=a[k]
 $('scope').value='0';doOnce=true
}
function notes(v){
 source=Object.fromEntries(fields.filter(k=>usable(v?.[k],330)).map(k=>[k,usable(v[k],330)]))
 $('records').replaceChildren(...Object.entries(source).map(([k,v])=>{const d=document.createElement('div');d.textContent=k+'　'+v;return d}))
 $('notes').hidden=!Object.keys(source).length
}
on('omit',()=>notes({}))
function applyInterview(){
 const {result:r,missed}=parseInterview(val('reply'))
 if(Object.keys(r).length<1){txt('result','没有识别出字段。可以逐行写「昵称=昵称」「地点=图书馆」，或者直接手动填。');return}
 const a=hints(r)
 for(let [k,s]of Object.entries({
  name:r.昵称,when:r.时期,detail:[r.外形,r.发型,r.眼镜,r.随身物品].filter(Boolean).join('，'),
  place:[r.地点,r.楼层,r.房号,r.站位,r.朝向].filter(Boolean).join('，'),say1:r.台词一,say2:r.台词二,pics:r.图片说明,more:r.补充,avoid:r.不要保留
 }))$(k).value=usable(s,$(k).maxLength)
 pasteBase(a);notes(r);id=key();photos=[];$('picOK').checked=false;showImages()
 $('helper').close();go(0)
 notice('已读到 '+Object.keys(r).length+' 项。请核对默认的外形、校服和位置。'+(a.ambiguous?'没对上具体房间，原话保留在站位里。':'')+(missed.length?missed.length+' 行未识别，请手动补充。':''))
}
on('askAI',()=>$('helper').showModal())
on('useAI',applyInterview)
async function copy(s,kind){
 try{
  await navigator.clipboard.writeText(s)
  if(kind)txt('result','已复制，粘贴给 AI 即可。')
  else notice('已复制文字卡。')
 }catch{
  let input=$(kind?'prompt':'copyarea')
  input.value=s;input.hidden=false
  if(!kind)$('copied').showModal()
  input.focus();input.select()
  if(kind)txt('result','请长按选中文字，再点复制。')
 }
}
on('long',()=>copy(longPrompt,true))
on('short',()=>copy(shortPrompt,true))
on('text',()=>{if(nameReady())copy(description(),false)})
for(let btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close()

let processing=false
function showImages(){
 const box=$('thumbs');box.replaceChildren()
 photos.forEach((p,i)=>{
  const div=document.createElement('div'),im=document.createElement('img'),rem=document.createElement('button')
  im.src=p;im.alt='参考图 '+(i+1)
  rem.textContent='移除第 '+(i+1)+' 张'
  rem.onclick=()=>{photos.splice(i,1);showImages()}
  div.append(im,rem);box.append(div)
 })
 $('pick').disabled=!$('picOK').checked||photos.length>=4||processing
 $('send').disabled=processing
}
$('picOK').onchange=()=>{if(!$('picOK').checked)photos=[];showImages()}
on('pick',()=>$('files').click())
$('files').onchange=async e=>{
 const files=Array.from(e.target.files)
 e.target.value=''
 if(!files.length||!$('picOK').checked||processing)return
 const di=4-photos.length
 processing=true;showImages()
 let bad=[]
 for(let file of files.slice(0,di))try{
  const img=await readPhoto(file)
  if(!$('picOK').checked)break
  const k=Math.min(1,1440/Math.max(img.width,img.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.width*k));canvas.height=Math.max(1,Math.round(img.height*k))
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  ctx.fillStyle='#fefdf8';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  photos.push(canvas.toDataURL('image/jpeg',.85));canvas.width=1
 }catch(e){bad.push(e.message)}
 processing=false;showImages()
 notice((files.length>di?'每次最多保留 4 张。':'')+(bad[0]||('已处理 '+photos.length+' 张，只存入你下载的 ZIP。')))
}
function download(name,blob){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function save(zip){
 if(!nameReady()||processing)return
 try{
  const file=profile()
  const stem='校园角色·'+file.name.replace(/[\/\\:*?"<>|]/g,'_')
  const use=n('scope')
  const doc={...file,permission:consent[use],scope:use}
  if(!zip){
   download(stem+'.json',new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}))
   notice('已生成模型设置，只含形象、站位、台词、动作和使用范围，不含照片。')
   return
  }
  const detail={...doc,references:{description:usable(val('detail'),330),extra:usable(val('more'),300),avoid:usable(val('avoid'),160),notes:usable(val('pics'),330),interview:source}}
  const data={'角色.json':strToU8(JSON.stringify(detail,null,2)),'角色资料.txt':strToU8(description()),
    '使用说明.txt':strToU8(['大余中学 · 校园角色卡',consent[use],'在 3D 校园打开「同学」并选择这个 ZIP，就能在本地试放。游戏只读取角色设置，不读取参考图。','角色包可能含私人文字和照片。请勿公开压缩包、原图和私人备注。',use===2?'只授权项目作者用公开版形象、昵称和台词加入校园，原图和私人说明不公开。':'没有授予公开发布许可。','参考图 '+photos.length+' 张。'].join('\n'))}
  if($('picOK').checked)photos.forEach((p,i)=>{data['参考图/0'+(i+1)+'.jpg']=[Uint8Array.from(atob(p.split(',')[1]),q=>q.charCodeAt(0)),{level:0}]})
  download(stem+'.zip',new Blob([zipSync(data,{level:5})],{type:'application/zip'}))
  notice('角色包已生成，带 '+photos.length+' 张参考图。'+(use?'请私发给制作人。':'目前是仅供本人预览。'))
 }catch(e){notice(e.message||'请检查昵称、校区和位置。')}
}
on('send',()=>save(true));on('json',()=>save(false))
on('readBtn',()=>$('read').click())
$('read').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  const {profile:q,doc}=await readRole(file)
  const r=doc.references||{}
  for(let [k,v]of Object.entries({name:q.name,when:q.when,place:q.place.detail,say1:q.words[0],say2:q.words[1],detail:r.description,pics:r.notes,avoid:r.avoid,more:r.extra}))$(k).value=usable(v,$(k).maxLength)
  id=q.id;notes(r.interview);pasteBase({...q,...q.place});photos=[];$('picOK').checked=false;showImages()
  go(0);notice('已读回人物设置。为了避免误发，参考图和使用范围需要重新选择。')
 }catch{notice('没有读到可用的校园角色，请选本站生成的 JSON 或 ZIP。')}
}
go(0,false)

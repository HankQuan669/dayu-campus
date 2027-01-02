import {choices,appearance,kitOrder,colors} from './profile.js'
import {shells,cards,cropPhoto,printCard,renderCase} from './passart.js'
import {personal} from './vault.js'
import {mailArt} from './mailArt.js'
import {mailFlow,allowedYear,yearOf} from './mailFlow.js'
import {notify} from './storyMode.js'
import {withPhoto} from './album.js'
// 录取通知书、人物、场景依次就绪。签收无需等待人物和场景。
let supply
const studioReady=new Promise(resolve=>{supply=resolve})
export function mountStudio(views){supply(views)}

const el=id=>document.getElementById(id)
const range=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const clean=(n,m)=>Array.from(String(n||'').trim().replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,m).join('')
const tidy=(v)=>v.normalize('NFKC').replace(/\s+/g,'')
function valid(q){
 return q&&q.schema==='dayu.student.1'&&clean(q.name,8)===q.name&&q.name&&/^\d{4}$/.test(q.year)&&q.grade&&clean(q.grade,6)===q.grade&&range(q.shell,3)&&range(q.kind,4)&&q.look&&typeof q.look==='object'
}
const mark=(n,i)=>n.setAttribute('aria-pressed',String(i))
function template(){
 return '<section id="idDesk"><div id="stageBox"><div id="studioTop"><svg class="badge"><use href="#badge"/></svg><b><em class="schoolInk">江西省大余中学</em></b><span>返校纪念</span></div><div id="stageMount"><canvas id="personView" aria-label="校服与发型预览"></canvas><canvas id="picView" width="540" height="720" aria-label="证件照预览" hidden></canvas><canvas id="passView" aria-label="纪念校牌预览" hidden></canvas></div><div id="turnHint"><span id="showPerson">拖动看看侧面　<button id="faceClose" type="button">看正脸</button></span><span id="showPass" hidden>先看看校牌上的照片和班级</span></div></div>'+
 '<form id="makeID" autocomplete="off" novalidate><div id="steps"><span>01　形象</span><span>02　校牌</span><span>03　核对</span><button type="button" id="idCancel" hidden>取消</button></div><h1 id="idTitle"></h1>'+
 '<div id="appearance" class="fitPanel"><div id="fitQuick"><div class="idGroup" id="earlyPhoto"><b>照片</b><div><button type="button" id="faceMode">捏脸头像</button><button type="button" id="portraitFile">选证件照</button></div><p>证件照只在本机裁剪和保存，不会上传。</p></div><div class="idGroup" id="looks"><b>人物</b><div id="styleSet"></div></div>'+
 '<label class="idField">体型<div id="buildWrap"><small>偏瘦</small><input id="slim" type="range" min="0" max="100" value="50"><small>结实</small></div></label>'+
 '<div class="idPair"><label class="idField">发型<select id="idHair"></select></label><label class="idField">眼镜<select id="idGlasses"></select></label></div>'+
 '<div class="idGroup"><b>校服</b><div id="kitSet"></div></div>'+
 '<div class="idGroup" id="skinWrap"><b>肤色</b><div class="swatch" id="skinSet"></div></div></div></div>'+
 '<div id="information" hidden><div class="idPair infoFields"><label class="idField">昵称<input placeholder="怎么称呼你" name="nickname" maxlength="8"></label>'+
 '<label class="idField">哪一级<div class="affix"><input placeholder="入学年" name="entry" inputmode="numeric" maxlength="5"><span>级</span></div></label>'+
 '<label class="idField">班级<div class="affix"><input placeholder="几" name="group" maxlength="7"><span>班</span></div></label></div>'+
 '<div class="idGroup"><b>卡面</b><div id="boardSet"></div><div id="warmSet" hidden></div></div>'+
 '<div class="idGroup"><b>外壳</b><div id="shellSet" class="swatch"></div></div>'+
 '<div id="photoBlock" class="idGroup"><b>照片</b><div id="pictureSet"><button type="button" id="illustrate">捏脸头像</button><button type="button" id="choosePic">选证件照</button></div><input id="passport" type="file" hidden accept="image/png,image/jpeg,image/webp,image/avif,image/heic,image/heif"></div>'+
 '<div id="crop" hidden><div class="idPair"><label>缩放<input type="range" id="magnify" min="100" max="360" value="100"></label><label>左右<input type="range" id="horiz" min="-100" max="100" value="0"></label><label>上下<input type="range" id="vert" min="-100" max="100" value="0"></label></div><div class="idPair"><button type="button" id="rePick">重选照片</button><button type="button" id="forget">移除照片</button></div></div></div>'+
 '<div id="checkPass" hidden><div id="readBack"></div><p>以后可在手机「设置 → 人物与校牌」里修改。原界面点「操作 → 修改个人信息」。</p><p>校牌仅留在本机当前浏览器。换设备或清除网站数据后不会自动找回。</p></div>'+
 '<p id="privatenote"></p><p id="idError" role="alert"></p><div id="confirmBar"><button type="button" id="idBack">上一步</button><button id="idNext" type="submit" class="primary"></button></div></form></section>'
}
export async function prepareCard(q){
 const {portrait,photoStudio,preloadPhoto}=await studioReady
 if(!valid(q))throw Error('这张纪念校牌的数据不完整。')
 const person={...q,look:appearance(q.look)}
 const photo=await preloadPhoto(person.photo).catch(()=>null)
 let shot=photo
 if(!shot){
  const studio=photoStudio(document.createElement('canvas'))
  try{shot=portrait(studio,person.look)}finally{studio.close()}
 }
 return {person,paper:printCard(person,shot)}
}
// 只在确认领取时记入校牌。未签收过的旧校牌带入原有资料，取消普通编辑不改写存档。
export const admissionEdition=1
export function signed(student){return student?.admission===admissionEdition}
// 回访只读校牌。点修改才进入签收表单，取消修改回到本页。
function returnVisit(card,ready,receipt,resume){
 const dlg=el('issue')
 dlg.innerHTML=mailArt()
 dlg.classList.add('mailOpen');dlg.dataset.page='return'
 dlg.setAttribute('aria-labelledby','postHeading')
 el('arrival').hidden=el('returnMail').hidden=false
 el('registerMail').hidden=true
 el('postHeading').textContent='欢迎返校'
 el('returnName').textContent=card.name+'同学'
 el('returnGroup').textContent=card.year+' 级　·　'+card.grade+' 班'
 el('mailFaceYear').textContent=card.year+'年新生录取通知书'
 el('receipt').onsubmit=e=>e.preventDefault()
 notify(true)
 const next=el('continueMail'),edit=el('modifyMail')
 if(resume)next.firstChild.textContent='回到上次位置 '
 return new Promise(done=>{
  let closed=false
  function close(reason){
   if(closed)return
   closed=true;dlg.oncancel=dlg.onclose=null
   dlg.close();dlg.classList.remove('mailOpen','depart')
   dlg.setAttribute('aria-labelledby','idTitle')
   dlg.replaceChildren()
   if(reason!=='edit')notify(false)
   done(reason)
  }
  next.onclick=async()=>{
   if(next.disabled)return
   next.disabled=edit.disabled=true
   const timer=setTimeout(()=>{next.textContent='正在进校…'},260)
   await withPhoto(ready,'正在准备返校');clearTimeout(timer)
   if(closed)return
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    dlg.classList.add('depart')
    await new Promise(ok=>setTimeout(ok,480))
   }
   close('enter')
  }
  edit.onclick=()=>close('edit')
  dlg.oncancel=e=>e.preventDefault()
  dlg.onclose=()=>{if(!dlg.open)close('quit')}
  dlg.showModal()
  dlg.focus({preventScroll:true})
  if(receipt?.action==='continue')next.click()
  if(receipt?.action==='modify')edit.click()
 })
}
export async function startVisit(site,state,replay,ready,receipt,resume){
 const {student,mode}=state
 if(!signed(student))return issueCard(site,mode,student,true,true,receipt)
 if(replay||receipt?.mode==='register'){
  const entry=await issueCard(site,mode,student,true,false,receipt)
  return entry?{...entry,fresh:true}:prepareCard(student)
 }
 while(true){
  const choice=await returnVisit(student,ready||studioReady,receipt,resume)
  receipt=null
  if(choice==='quit')return null
  if(choice==='enter')return prepareCard(student)
  const entry=await issueCard(site,mode,student,true)
  if(entry)return {...entry,fresh:true}
 }
}
export async function issueCard(site,mode,original=null,replay=false,required=false,receipt=null){
 const dlg=el('issue'),existing=!!original,editing=existing&&!required
 const lookOnly=mode==='meet'
 const savedPhoto=existing&&!lookOnly&&original.photo?await studioReady.then(s=>s.preloadPhoto(original.photo)).catch(()=>null):null
 const withMail=!editing||replay
 dlg.innerHTML=template()+(withMail?mailArt():'')
 dlg.classList.toggle('editing',editing)
 const form=el('makeID'),field=form.elements,pm=el('passView'),preview=el('personView')
 let studio=null,photoStudio,portrait,fitting,readPhoto
 const setup=()=>studio||(studio=photoStudio(preview,[480,690]))
 const look=appearance(original?.look||{kit:site==='old'?1:0})
 let p={schema:'dayu.student.1',name:'',year:'',grade:'',kind:0,shell:0,look},step=0,pic=null,using=false,fullPortrait=null,card,doing=false,accept,angle=-.16,captured=false,warm=1,near=false
 let ended=false,wardrobe,playing=0,animation=0,started=0,lastFrame=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function stop(){
  if(animation)cancelAnimationFrame(animation)
  animation=0
 }
 function paint(ms){
  if(ended||step!==0||dlg.dataset.page!=='0'||preview.hidden)return
  const act=wardrobe.page===5?playing:0
  const motion=!reduced.matches&&!studio.software&&!near
  let t=motion?(ms-started)*.001:.79
  const detail=near&&(wardrobe.page===2||wardrobe.page===3)?[.532,1.557]:null
  studio.show(look,t,act,!near,angle,detail)
  lastFrame=ms
  if(motion&&(act||t<5.5)&&!animation)animation=requestAnimationFrame(tick)
 }
 function tick(ms){
  animation=0
  if(ms-lastFrame>=40)paint(ms)
  else animation=requestAnimationFrame(tick)
 }
 function view(tab,key,i){
  near=tab===1||tab===2||tab===3||key==='glasses'
  angle=key==='bag'?(i===2?.56:2.74):key==='nose'?-.63:tab===1?(i===4||i===8?.94:.34):tab===2||tab===3?0:-.16
  started=performance.now()
  if(!key)draw()
 }
 function makeWardrobe(){
  const get=()=>({...look,action:playing})
  const set=q=>{
   Object.assign(look,appearance(q));playing=q.action
   el('idHair').value=look.hair;el('idGlasses').value=look.glasses;el('slim').value=look.build
   draw()
  }
  wardrobe=fitting(el('appearance'),el('fitQuick'),setup().samples,get,set,view)
  started=performance.now()
 }
 if(lookOnly){
  // 共用校牌试衣间和人像预览。访客不经过个人资料、证件照或校牌写入流程。
  el('steps').children[0].textContent='同游形象'
  el('steps').children[1].hidden=el('steps').children[2].hidden=true
  el('earlyPhoto').hidden=true
  el('idCancel').hidden=false
  el('studioTop').querySelector('span').textContent='一起逛校园'
 }else if(existing){
  p={...original,look}
  field.nickname.value=p.name;field.entry.value=p.year;field.group.value=p.grade
  warm=p.kind||1;pic=savedPhoto;using=!!pic
  el('idCancel').hidden=!editing
 }
 const result=new Promise(ok=>accept=ok)
 function finish(value){
  if(ended)return
  ended=true
  if(withMail){mail.close();notify(false)}
  stop();studio?.close();dlg.oncancel=dlg.onclose=null;dlg.close();dlg.replaceChildren()
  accept(value)
 }
 function cancel(){if(editing&&!doing)finish(null)}
 async function startStudio(){
  const views=await withPhoto(studioReady,'正在准备人物')
  if(ended)return false
  photoStudio=views.photoStudio;portrait=views.portrait;fitting=views.fitting;readPhoto=views.readPhoto
  return true
 }
 const mail=withMail?mailFlow({dlg,field,clean,editing,cancel,mode,startStudio,proceed(){show(0)}}):null
 dlg.oncancel=e=>{e.preventDefault();cancel()}
 dlg.onclose=()=>{if(!dlg.open)finish(null)}
 el('idCancel').onclick=cancel
 const warning=s=>el('idError').textContent=s
 const on=(id,fn)=>el(id).onclick=fn
 const note=(s)=>el('privatenote').textContent=mode==='memory'?'当前环境不允许保存。校牌仅在本次打开时有效。':s
 function opt(id,values,fn,swatch){
  const group=el(id)
  for(let [n,k]of values.entries()){
   let b=document.createElement('button');b.type='button';b.setAttribute('aria-label',k);b.title=k
   if(swatch){
    b.style.setProperty('--paint',swatch[n]);b.innerHTML='<i></i><span>'+k+'</span>'
   }else if(id==='kitSet'){
    const [era,detail]=k.split(' · ')
    const tag=document.createElement('small');tag.textContent=detail
    b.append(era,tag)
   }else b.textContent=k
   b.onclick=()=>{fn(n);draw()}
   group.append(b)
  }
 }
 function sync(id,active){[...el(id).children].forEach((btn,i)=>mark(btn,active===i))}
 function update(){
  let name=clean(field.nickname.value,8),year=yearOf(field.entry.value),grade=clean(tidy(field.group.value).replace(/班$/,''),6)
  p.name=name;p.year=year;p.grade=grade
 }
 function draw(){
  warning('')
  sync('styleSet',look.style);sync('kitSet',kitOrder.indexOf(look.kit));sync('skinSet',look.skin)
  sync('boardSet',p.kind?1:0);sync('warmSet',warm-1);sync('shellSet',p.shell);sync('pictureSet',using?1:0)
  el('warmSet').hidden=!p.kind
  el('crop').hidden=!using;el('choosePic').textContent=pic?'证件照':'选证件照'
  const fields=['magnify','horiz','vert'].map(k=>+el(k).value/100)
  el('picView').hidden=true
  if(step===0){
   if(!wardrobe)makeWardrobe()
   wardrobe.sync()
   const photo=using&&wardrobe.page===0
   syncEarly(photo)
   el('picView').hidden=!photo
   el('faceClose').textContent=near?'看全身':'看正脸'
   dlg.classList.toggle('closeUp',near)
   if(photo){stop();el('picView').getContext('2d').drawImage(cropPhoto(pic,fields),0,0)}
   else paint(performance.now())
   return
  }
  update()
  if(!using&&!fullPortrait)fullPortrait=portrait(setup(),look)
  // 仅改年级、昵称或外壳时沿用原有照片，避免反复压缩。
  const keep=using&&pic===savedPhoto&&fields[0]===1&&!fields[1]&&!fields[2]
  const img=using?(keep?pic:cropPhoto(pic,fields)):fullPortrait
  p.photo=keep?original.photo:using?img.toDataURL('image/jpeg',.91):null
  card=printCard(p,img)
  renderCase(pm,card,p.shell)
 }
 function syncEarly(photo){
  mark(el('faceMode'),!using);mark(el('portraitFile'),using)
  el('portraitFile').textContent=pic?'证件照':'选证件照'
  el('showPerson').hidden=preview.hidden=photo
  el('showPass').hidden=!photo
  if(photo)el('showPass').textContent='证件照预览'
  dlg.classList.toggle('earlyCrop',photo)
 }
 function show(n){
  stop();step=n;fullPortrait=null;dlg.dataset.page=String(step)
  for(let [i,k]of ['appearance','information','checkPass'].entries()){
   el(k).hidden=i!==step;el('steps').children[i].classList.toggle('sel',i===n)
  }
  dlg.classList.remove('earlyCrop','closeUp')
  el('showPass').textContent='先看看校牌上的照片和班级'
  el(n===0?'earlyPhoto':'photoBlock').append(el('crop'))
  pm.hidden=el('showPass').hidden=step===0
  preview.hidden=el('showPerson').hidden=step!==0
  el('idBack').hidden=step===0&&!mail
  el('idBack').textContent=n===0?'看通知书':editing&&n===1?'修改形象':'上一步'
  el('idTitle').textContent=editing?['修改人物形象','修改个人信息','确认修改'][n]:['那时的你，什么模样？','做一张自己的校牌','最后核对一次'][n]
  el('idNext').textContent=editing?['回到校牌','预览修改','保存修改'][n]:['下一步，做校牌','预览并核对','确认领取，进入校园'][n]
  note(editing?['确认后回到校牌。保存修改前，原来的形象不会变。','照片只保存在本机。替换照片后，可以重新裁剪。','保存后，新校牌和人物形象会一起生效。'][n]:['人物和校服会用于校园漫游。','照片只在本机裁剪和保存，不会上传。','在校园按 I 举起校牌，按 P 保存合影。'][n])
  if(lookOnly){
   el('idTitle').textContent='捏脸与换装'
   el('idNext').textContent='用这个形象'
   note('同学只能看见选好的造型。这里不会修改校牌，也不用上传照片。')
  }
  draw()
  if(studio?.software)note('当前使用简易预览。无法打开三维画面时，仍可在校园地图里读信和写信。')
  if(n===2){
   el('readBack').replaceChildren()
   for(let [k,v] of [['昵称',p.name],['人物',choices.style[look.style]],['班级',p.year+'级'+p.grade+'班'],['校服',choices.kit[look.kit]],['配色',p.kind?'住校 · '+cards[p.kind][0]+' / '+shells[p.shell][0]:'走读 · 蓝色 / '+shells[p.shell][0]],['照片',using?'本机证件照':'捏脸头像']]){
    let row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong')
    label.textContent=k;value.textContent=v;row.append(label,value);el('readBack').append(row)
   }
  }
  dlg.scrollTop=0;form.scrollTop=0
  dlg.focus({preventScroll:true})
 }
 opt('styleSet',choices.style,n=>{
  if(look.style!==n&&[0,4].includes(look.hair))look.hair=n?4:0
  look.style=n;el('idHair').value=look.hair
 })
 opt('kitSet',kitOrder.map(i=>choices.kit[i]),n=>look.kit=kitOrder[n])
 opt('skinSet',choices.skin,n=>look.skin=n,colors.skin)
 opt('shellSet',shells.map(o=>o[0]),n=>p.shell=n,shells.map(o=>o[1]))
 opt('boardSet',['走读生 · 蓝','住校生 · 暖色'],n=>p.kind=n?warm:0)
 opt('warmSet',cards.slice(1).map(o=>o[0]),n=>p.kind=warm=n+1)
 el('slim').value=look.build
 el('slim').oninput=e=>{look.build=Number(e.target.value);near=false;draw()}
 for(let [k,id]of [['hair','idHair'],['glasses','idGlasses']]){
  for(let [n,v]of choices[k].entries())el(id).append(new Option(v,n))
  el(id).value=look[k]
  el(id).onchange=()=>{look[k]=+el(id).value;near=true;angle=k==='hair'?.3:0;draw()}
 }
 on('faceClose',()=>{near=!near;angle=0;el('faceClose').textContent=near?'看全身':'看正脸';draw()})
 preview.onpointerdown=e=>{preview.setPointerCapture(e.pointerId);captured={x:e.clientX,a:angle}}
 preview.onpointermove=e=>{if(captured){angle=captured.a+(e.clientX-captured.x)*.022;paint(performance.now())}}
 preview.onlostpointercapture=()=>captured=null
 for(let k of [field.nickname,field.entry,field.group,el('magnify'),el('horiz'),el('vert')])k.oninput=draw
 el('faceMode').onclick=el('illustrate').onclick=()=>{using=false;draw()}
 el('portraitFile').onclick=el('choosePic').onclick=()=>{if(pic){using=true;draw()}else el('passport').click()}
 on('rePick',()=>el('passport').click())
 on('forget',()=>{using=false;pic=null;el('passport').value='';draw()})
 el('passport').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file||doing)return
  el('idNext').disabled=true
  try{
   const loaded=await readPhoto(file)
   if(ended)return
   pic=loaded;using=true;el('magnify').value=100;el('horiz').value=0;el('vert').value=0;draw()
  }catch(e){if(!ended)warning(e.message)}
  finally{if(!ended)el('idNext').disabled=false}
 }
 on('idBack',()=>{if(!doing){if(step>0)show(step-1);else{stop();mail?.read(true)}}})
 form.onsubmit=async e=>{
  e.preventDefault()
  if(doing||el('idNext').disabled)return
  if(lookOnly){finish(appearance(look));return}
  if(step===0){show(1);return}
  update()
  if(!p.name){warning('请填一个昵称。');field.nickname.focus();return}
  if(!allowedYear(p.year)){warning('请用四位数字写入学年份，例如 2020。');field.entry.focus();return}
  if(!p.grade||p.grade==='0'){warning('请填写班级，例如 6 或 理科2。');field.group.focus();return}
  if(step===1){show(2);return}
  doing=true;el('idNext').disabled=true;el('idBack').disabled=true
  const q=JSON.parse(JSON.stringify(p))
  const useOnce=()=>finish({person:q,paper:card,fresh:!editing,temporary:true})
  try{
   q.admission=admissionEdition
   if(existing)q.updated=Math.max(Date.now(),(original.updated||0)+1)
   else q.created=Date.now()
   if(mode==='memory'){useOnce();return}
   const {item}=await personal(existing?'revise':'seal',q)
   if(!valid(item))throw Error('未能取回校牌')
   const same=JSON.stringify(item)===JSON.stringify(q)
   const bundle=same?{person:item,paper:card}:await prepareCard(item)
   finish({...bundle,fresh:!editing&&same})
  }catch{
   doing=false;el('idNext').disabled=false;el('idBack').disabled=false
   warning('浏览器未能保存校牌。可以重试，也可以只在本次使用，关闭网页后本次修改会消失。')
   const once=document.createElement('button')
   once.id='idTemporary';once.type='button'
   once.textContent=editing?'仅本次使用':'仅本次进入校园'
   once.onclick=useOnce
   el('idError').append(' ',once)
   once.scrollIntoView({block:'nearest'})
  }
 }
 if(mail){
  notify(true);mail.present()
  // 只接收外壳里刚填的两项，仍由正式签收表单校验。
  if(receipt?.mode==='register'){
   const year=el('mailYearInput'),name=el('mailName')
   year.value=String(receipt.year||'').slice(0,5);name.value=String(receipt.name||'').slice(0,8)
   year.oninput()
   if(receipt.page==='notice'&&allowedYear(yearOf(year.value))&&clean(name.value,8)){
    field.entry.value=yearOf(year.value);field.nickname.value=clean(name.value,8)
    mail.read(receipt.back===true,true)
    if(receipt.action==='studio'&&receipt.back)el('makePortrait').click()
   }else if(receipt.action==='sign')el('signMail').click()
   else{
    const input=receipt.focus==='year'?year:receipt.focus==='name'?name:null
    input?.focus({preventScroll:true})
    if(input&&Number.isInteger(receipt.tail))input.setSelectionRange(receipt.head,receipt.tail)
   }
  }
 }
 else if(await startStudio()){dlg.showModal();show(lookOnly?0:1)}
 return result
}

import {saveLetter} from './keepsake.js'
import {album} from '../camera/album.js'
import {fileOf} from '../camera/media.js'
import {decode,types} from '../camera/negative.cjs'
import {letters,measure} from './grid.cjs'
import {localDay} from './day.cjs'
import {deviceDraft} from './draft.js'
import {readContent,titleLimit} from './mail.cjs'
import {committedInput} from './ime.js'
import {attachPrint} from './picture.js'
import {peel} from './peel.js'

// 纸色写进可读的题目。正文原样经过密封、审核、回执和公开流程。
export const shades={红:'#ffc6bd',橙:'#ffdbad',黄:'#fff1a7',绿:'#d2ecb4',青:'#b8e8dd',蓝:'#c3def9',紫:'#e3d4fa'}
const titleOf=tone=>'〔'+tone+'色便签〕'
const savedTone=title=>Object.keys(shades).find(k=>title?.endsWith(titleOf(k)))
export function unpack(note){
 let {title='',body}=note
 let tone=savedTone(title)
 if(tone)title=title.slice(0,-titleOf(tone).length)
 else{
  const last=body.lastIndexOf('\n')
  if(last>=0){
   const mark=body.slice(last+1),candidate=savedTone(mark)
   if(candidate&&titleOf(candidate)===mark){body=body.slice(0,last);tone=candidate}
  }
 }
 // 只有原本能写入便签或按规则转成便签的文字才识别纸色，长信的同名题目不动。
 if(tone&&!short(body)&&!fit(body).fits)return note
 return {title,body,tone}
}
function short(body){return body.length<=1024&&measure(body).words<70&&fit(body,16,10).fits}
function markSlip(note,tone){
 if(!tone||!short(note.body))return note
 const title=note.title||'',mark=titleOf(tone)
 // 旧信箱只接受固定的文本字段。题目占满时将纸色另起一行保留，阅读时还原题目和正文。
 return title.length+mark.length<=titleLimit?{...note,title:title+mark}:{...note,body:note.body+'\n'+mark}
}
const columns=12,lines=6
export function fit(value,cols=columns,rows=lines){
 let count=0,x=0,y=1
 if(value.length>1024)return {fits:false}
 for(const g of letters(value)){
  if(g==='\n'){y++;x=0;continue}
  if(x>=cols){x=0;y++}
  count++;x++
 }
 return {count,remaining:(rows-y)*cols+cols-x,fits:y<=rows}
}
function element(type,cl,text){
 const el=document.createElement(type)
 if(cl)el.className=cl
 if(text)el.textContent=text
 if(type==='button')el.type='button'
 return el
}
// 只替换短笺和文选的信纸，不改旧档。保留分段较多、需要折叠的原件。
export function showSlip(host,note,memoir=false){
 if(note.folds)return false
 const {tone,title,body}=memoir?note:unpack(note)
 if(!memoir&&!tone&&!short(body)||!fit(body,16,10).fits)return false
 const frame=element('div','slipPage')
 const page=element('div','slipFace')
 const ink=element('div','slipWords',body)
 if(tone)page.style.setProperty('--slip',shades[tone])
 if(!memoir&&title)frame.append(element('b','slipSubject',title))
 const compact=fit(body,10,5).fits
 page.dataset.density=compact?'loose':fit(body,13,7).fits?'normal':'close'
 page.append(ink)
 frame.append(page)
 host.classList.remove('manuscript','examPaper')
 host.style.removeProperty('--sheetFit')
 host.replaceChildren(frame)
 return true
}

export function paperChoices(form,terms,editor){
 const toggle=element('div','paperChoice')
 const sheet=element('button','','答题卡 · 写长信'),slip=element('button','','便签 · 写几句')
 toggle.setAttribute('role','group');toggle.setAttribute('aria-label','选择信纸')
 toggle.append(sheet,slip)
 form.prepend(toggle)
 const area=element('div','slipArea')
 area.hidden=true
 area.innerHTML=`<div class="slipWork">
  <div class="slipPad">
   <div class="slipFront"><textarea class="slipInput" aria-label="便签正文" rows="6" spellcheck="false" placeholder="有句话，想留在余中……"></textarea></div>
   <div class="slipShade" aria-hidden="true"></div><div class="slipBack" aria-hidden="true"></div>
   <button type="button" class="slipCorner" aria-label="从右下角往上撕下整张便签投递，或按住空格键撕到底再松开"></button>
  </div>
  <div class="slipTools">
   <div class="slipTones" role="group" aria-label="选择便签颜色"></div>
   <output class="slipCount"></output>
   <label>昵称<input maxlength="16" placeholder="选填" class="slipAlias"></label>
   <label>届别等<input maxlength="32" placeholder="选填" class="slipYear"></label>
   <div class="slipState" role="status"></div>
   <div class="slipHint">点「投递」会自动撕下。也可以从右下角向上撕到底，松手投递。中途松手会贴回去。</div>
   <div class="slipProgress"><i></i></div>
  </div>
 </div><div class="slipMessage" role="alert"></div>`
 form.querySelector('#writingBody,.writingGrid').before(area)
 const get=cl=>area.querySelector('.slip'+cl)
 const input=get('Input'),alias=get('Alias'),year=get('Year'),pad=get('Pad'),state=get('State')
 const access=deviceDraft()
 let tone='黄',current='',selected=false,enabled=false,loaded=false
 let revision=0,permitted=false,sending=false
 const active=()=>enabled&&selected
 const paperTint=element('section','answerTint'),caption=element('div','tintCaption')
 const info=element('span','','不足 70 字的寄语，审核通过后可能转为便签。默认用浅黄色。')
 const swatches=element('div','slipTones'),preview=element('details','slipPreview'),sample=element('div')
 const grey=element('summary','','预览便签')
 preview.append(grey,sample)
 swatches.setAttribute('role','group');swatches.setAttribute('aria-label','短寄语的便签颜色')
 caption.append(info,preview)
 paperTint.append(caption,swatches)
 const sealLine=document.getElementById(terms)
 sealLine.before(paperTint)
 const actions=element('div','letterArt'),savePicture=element('button','savePaper','保存图片'),attach=element('button','attachPaper','附漫游照片')
 const image=element('img'),drop=element('button','dropPaper','移除照片'),desc=element('span'),status=element('small')
 image.alt='已选的本机照片'
 const attached=element('div','letterPhoto')
 attached.append(image,desc,drop)
 actions.append(savePicture,attach,attached,status)
 sealLine.before(actions)
 const choices=[null,null]
 let thumb=''
 function selectedPhoto(){return choices[Number(selected)]}
 function selectPhoto(meta){
  choices[Number(selected)]=meta
  if(thumb)URL.revokeObjectURL(thumb)
  image.removeAttribute('src');thumb=''
  const q=meta&&decode(meta.code)
  status.textContent=''
  attached.hidden=!q
  if(q){
   image.src=thumb=URL.createObjectURL(meta.thumb)
   desc.textContent=(q.site==='old'?'老校区':'新校区')+' · '+types[q.model]+'。公开时只按参数重绘风景，不附原图、人物、昵称或手写内容。'
  }
  attach.textContent=q?'换张照片':'附漫游照片'
 }
 attach.onclick=()=>album().open({pick:selectPhoto})
 drop.onclick=()=>selectPhoto(null)
 savePicture.onclick=async()=>{
  if(sending||!(active()?ime.ready():editor.ready()))return
  const photo=selectedPhoto(),isSlip=active()
  const row=isSlip?{...snapshot(),writtenOn:localDay(Date.now())}:
   {body:editor.text.value,title:editor.title.value,alias:editor.autograph.alias.value,year:editor.autograph.year.value,writtenOn:editor.writtenOn.value}
  savePicture.disabled=true
  status.textContent='正在生成…'
  try{
   const pic=photo?await fileOf(photo.id):null
   const small=fit(row.body).fits
   const tone=isSlip?shades[row.tone]:small||short(row.body)?shades[choice]||'#fff8d7':null
   if(photo&&!pic)throw Error('没有读到已选照片，请重新选择。')
   await saveLetter({...row,dense:!small,localShot:photo?.code},tone,pic)
   status.textContent='已生成图片。'+(photo?'下载版含本机原片。':'')+'没有投递。'
  }catch(e){status.textContent=e.message||'未能生成，请稍后重试。'}
  finally{savePicture.disabled=false}
 }
 function withShot(note){
  const shot=enabled&&selectedPhoto()?.code
  return shot?{...note,shot}:note
 }
 let choice='',overflowText=''
 const samples=Object.entries({'': '#fff8d7',...shades}).map(([k,color])=>{
  const b=element('button')
  b.style.setProperty('--tint',color)
  b.title=k?k+'色':'浅黄（默认）';b.setAttribute('aria-label',b.title)
  b.onclick=()=>{setStyle(k);editor.saveTone(k);form.dispatchEvent(new Event('input',{bubbles:true}))}
  swatches.append(b)
  return [b,k]
 })
 function setStyle(k){
  choice=k
  editor.text.dataset.paperTone=k
  for(const [b,key]of samples)b.setAttribute('aria-pressed',String(k===key))
  syncStyle()
 }
 function syncStyle(){
  const body=editor.text.value.trimEnd(),has=!!body.trim()
  const ok=enabled&&!selected&&short(body)
  paperTint.hidden=!ok
  preview.hidden=!has
  if(ok&&has&&preview.open){
   const m=markSlip({body,title:editor.title.value.trim()},choice)
   showSlip(sample,m)
  }
 }
 preview.ontoggle=syncStyle
 form.addEventListener('input',()=>queueMicrotask(syncStyle))
 // 撤销、恢复草稿和另一页写入不会总是产生 input 事件。
 editor.text.addEventListener('manuscriptchange',syncStyle)
 const refreshTint=()=>setStyle(editor.text.dataset.paperTone||'')
 editor.text.addEventListener('papertint',refreshTint)
 refreshTint()
 const transfer=element('div','slipTransfer')
 const toSheet=element('button','','转到答题卡'),deliver=element('button','slipDeliver','投递')
 const options=element('div','slipOptions')
 const combine=element('button','','另起一段追加'),back=element('button','','暂不转入')
 const keep=element('span','','答题卡上已有文字。追加会保留原有的内容和署名。')
 options.append(keep,combine,back)
 options.hidden=true
 deliver.setAttribute('aria-describedby',terms)
 transfer.append(deliver,toSheet,options)
 area.append(transfer)
 function move(confirmed=false){
  if(sending||!ime.ready()||!editor.ready()||!active())return
  const prior=editor.text.value,whole=overflowText||current
  if(!whole.trim()){message('请先写几句话。');return}
  if(prior.trim()&&prior!==whole&&!confirmed){options.hidden=false;return}
  const next=prior.trim()&&prior!==whole?prior+'\n'+whole:whole
  if(!measure(next,editor.title.value).fits){
   message('原稿剩下的格子不够。两份草稿都保留了，可以先整理原稿。');return
  }
  const before=snapshot()
  if(choices[1]&&!choices[0]){choices[0]=choices[1];choices[1]=null}
  select(false)
  // 和正常键入共用排版、光标及长信草稿，先确认接收成功才清掉短笺。
  if(!prior.trim()){
   for(const k of ['alias','year'])if(!editor.autograph[k].value)editor.autograph[k].value=before[k]
   setStyle(before.tone)
  }
  editor.text.value=next
  editor.text.dispatchEvent(new Event('input',{bubbles:true}))
  if(editor.text.value!==next){select(true);message('没有转入，便签已保留。');return}
  ++revision
  overflowText=current=input.value=alias.value=year.value=''
  state.textContent='便签内容已转到答题卡';count();options.hidden=true
  access('slipSent',before,()=>{})
  editor.focus()
  form.querySelector('.writingGrid').scrollIntoView({block:'nearest'})
 }
 toSheet.onclick=()=>move()
 combine.onclick=()=>move(true)
 back.onclick=()=>{options.hidden=true;input.focus()}
 const buttons=Object.entries(shades).map(([k,color])=>{
  const b=element('button')
  b.style.setProperty('--tint',color)
  b.title=k+'色';b.setAttribute('aria-label',b.title)
  b.onclick=()=>{if(!sending){lift.cancel();tint(k);save()}}
  get('Tones').append(b)
  return [b,k]
 })
 function tint(k){
  tone=k
  pad.style.setProperty('--slip',shades[k])
  for(const [b,key]of buttons)b.setAttribute('aria-pressed',String(k===key))
 }
 function message(value=''){get('Message').textContent=value}
 function count(){
  const stats=fit(current)
  get('Count').textContent=stats.remaining?stats.count+' / 72 字 · 还可写 '+stats.remaining+' 字':'已达上限 · 可投递或转到答题卡'
  options.hidden=true
  toSheet.hidden=!current.trim()&&!overflowText
  toSheet.textContent=overflowText?'把粘贴的全文转到答题卡':'转到答题卡'
 }
 function snapshot(){return {tone,alias:alias.value,year:year.value,body:current}}
 function save(){
  const seq=++revision
  access('slipSave',snapshot(),r=>{
   if(revision===seq)state.textContent=r.ok?'草稿已留在本机':'此页暂存，离开前请复制留存'
  })
 }
 function load(){
  if(loaded)return
  loaded=true
  const seq=++revision
  access('slipRead',null,r=>{
   if(revision!==seq)return
   const d=r.value
   if(d&&Object.hasOwn(shades,d.tone)&&fit(d.body).fits){
    input.value=current=d.body;alias.value=d.alias;year.value=d.year;tint(d.tone);count()
    state.textContent='已找回本机便签'
   }else state.textContent=r.ok?'便签草稿单独保存在本机':'此页暂存，离开前请复制留存'
  })
 }
 function accept(){
  input.scrollTop=0
  const next=input.value.replace(/\t/g,'　')
  if(!fit(next).fits||(input.clientWidth>0&&(input.scrollHeight>input.clientHeight+2||input.scrollWidth>input.clientWidth+2))){
   const pos=Math.max(0,input.selectionStart-Math.max(0,next.length-current.length))
   input.value=current;input.setSelectionRange(pos,pos)
   message('这一笔放不下了。便签最多 6 行、72 字，手动换行也占行。')
   return
  }
  message()
  if(input.value!==next)input.value=next
  if(current!==next){overflowText='';current=next;count();save()}
 }
 const ime=committedInput(input,accept,()=>{revision++})
 input.onpaste=e=>{
  if(!e.clipboardData||!ime.ready())return
  e.preventDefault()
  const [a,b]=[input.selectionStart,input.selectionEnd],delta=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').replace(/\t/g,'　')
  const large=delta.length>16384
  const whole=large?'':current.slice(0,a)+delta+current.slice(b)
  let piece=''
  for(const ch of letters(delta.slice(0,2048))){
   if(!fit(current.slice(0,a)+piece+ch+current.slice(b)).fits)break
   piece+=ch
  }
  if(piece){input.setRangeText(piece,a,b,'end');input.dispatchEvent(new Event('input',{bubbles:true}))}
  if(piece!==delta){
   overflowText=(!large&&measure(whole,editor.title.value).fits)?whole:''
   count()
   message(overflowText?'便签上只放得下前面这部分。撕下会只投递纸上的字，选「把粘贴的全文转到答题卡」可保留全文，请在下一次改字前转入。':
    '只粘贴了能放下的部分，全文也超出了答题卡容量。请分段粘贴。')
  }
 }
 alias.oninput=year.oninput=()=>{message();save()}
 function compose(){
  if(!ime.ready()||input.value!==current||!fit(current).fits)throw Error('请先完成输入，再撕下便签。')
  return readContent(withShot({schema:'dayu.mail.1',type:'note',title:titleOf(tone),body:current,
   alias:alias.value,year:year.value,writtenOn:localDay(Date.now()),allow:true,evidence:'',guess:false}))
 }
 const lift=peel(pad,get('Corner'),get('Progress').firstElementChild,{
  button:deliver,
  verify(){
   if(sending||!active())return false
   try{compose();message();return true}
   catch(e){message(e.message);return false}
  },
  send(){
   if(sending||!active()||!form.isConnected||!form.getClientRects().length)return
   permitted=true
   try{form.requestSubmit()}finally{permitted=false}
  }
 })
 form.addEventListener('input',()=>{if(pad.classList.contains('peeling'))lift.cancel()})
 get('Corner').setAttribute('aria-describedby',terms)
 function sync(on){
  enabled=on
  const use=active()
  lift.cancel()
  area.hidden=!use;toggle.hidden=actions.hidden=!on
  if(on)selectPhoto(selectedPhoto())
  form.classList.toggle('useSlip',use)
  sheet.setAttribute('aria-pressed',String(!selected));slip.setAttribute('aria-pressed',String(selected))
  syncStyle()
  if(use)load()
 }
 function select(value){
  if(sending||!ime.ready()||!editor.ready())return
  selected=value
  message()
  form.dispatchEvent(new Event('input',{bubbles:true}))
  sync(enabled)
 }
 sheet.onclick=()=>select(false);slip.onclick=()=>select(true)
 tint(tone);count()
 form.addEventListener('submit',e=>{
  if(!active()){
   if(enabled&&!editor.ready()){e.preventDefault();e.stopImmediatePropagation()}
   return
  }
  if(!permitted||sending){
   e.preventDefault();e.stopImmediatePropagation()
   if(!sending)message('请点「投递」，也可以从右下角向上撕到底再松手。')
   return
  }
  sending=true;permitted=false
  deliver.disabled=true;deliver.textContent='投递中…'
  for(const el of [input,alias,year])el.readOnly=true
 },true)
 return {sync,active,compose,cancel:lift.cancel,
  attach(host,m){
   const photo=selectedPhoto()
   if(m.shot&&photo?.thumb&&photo.code===m.shot)attachPrint(host,m.shot,photo.thumb)
  },
  style:note=>enabled?withShot(markSlip(note,choice)):note,
  resetStyle(){preview.open=false;setStyle('');selectPhoto(null)},
  focus(){input.focus({preventScroll:true})},
  ready(){
   if(!sending)return
   sending=false;lift.cancel()
   deliver.disabled=false;deliver.textContent='投递'
   for(const el of [input,alias,year])el.readOnly=false
  },
  sent(){
   selectPhoto(null)
   ++revision;access('slipSent',snapshot(),()=>{})
   ime.reset()
   overflowText=current=input.value=alias.value=year.value=''
   state.textContent='已投递';message();count()
  }
 }
}

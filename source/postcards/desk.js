import {selection,bySite,stock} from './rack.js'
import {reader} from '../people/reader.js'
import {localSlides} from '../people/album.js'
import {asPng,download,linesOf,sheet} from './paper.js'

const $=id=>document.getElementById(id)
const gallery='https://dayucampus.github.io/dayu-campus/postcards/'
const artLink=card=>gallery+'#'+card.id
export function mountCards(desk){
 const section=document.createElement('section')
 section.id='letterCards';section.hidden=true
 section.setAttribute('aria-label','余中明信片')
 desk.append(section)
 section.innerHTML=`<div class="postIntro">
   <h2>寄一张余中</h2>
   <div class="postSite" role="group" aria-label="切换明信片校区"><button id="postOld">老校区</button><button id="postNew">新校区</button></div>
  </div>
  <div class="postLight"><button id="postPage" title="翻面"></button></div>
  <div class="postControl"><button id="postPrev" aria-label="上一张">‹</button><span id="postNumber" aria-live="polite"></span><button id="postNext" aria-label="下一张">›</button>
   <button id="postTurn">翻到背面</button><button id="postKeep" class="primary">保存正面</button></div>
  <div id="postWriting" hidden><label for="postWords">写给想念的人</label>
   <textarea id="postWords" rows="2" maxlength="100" placeholder="留空用原句，最多写满纸上的五行。" spellcheck="false"></textarea>
   <span id="postHint">文字只留在本页。保存图片后，可以自己分享。</span>
  </div>
  <div id="postReport" role="status"></div>
  <p class="postOrigin">据漫游画面创作的插画，景物细节待考。<a id="postGallery" target="_blank" rel="noopener noreferrer">看全套画稿 ↗</a>
   <a id="postRead" href="${gallery}#read" target="_blank" rel="noopener noreferrer">读等候小笺 ›</a></p>`
 const leaves=reader(()=>localSlides()?.reading)
 $('postRead').onclick=e=>{if(leaves.open())e.preventDefault()}
 desk.addEventListener('close',leaves.close)
 let card=selection[0],back=false,saving=false,lastSite=''
 const notes=new Map()
 const message=()=>notes.get(card.id)||''
 const markup=()=>sheet(card,{back,src:stock(card.id),message:message()})
 const currentSite=()=>card.id[0]==='O'?'old':'new'
 const valid=()=>!back||linesOf(message()).length<=5
 function draw(reveal){
  const old=currentSite()==='old',page=$('postPage')
  section.dataset.site=old?'old':'new'
  $('postOld').setAttribute('aria-pressed',String(old))
  $('postNew').setAttribute('aria-pressed',String(!old))
  const num=bySite(currentSite()).indexOf(card)+1
  $('postNumber').textContent='0'+num+' / 03'
  $('postNumber').setAttribute('aria-label',card.title+'，第 '+num+' 张，共 3 张')
  $('postGallery').href=artLink(card)
  $('postWriting').hidden=!back
  $('postTurn').textContent=back?'看正面':'翻到背面'
  $('postKeep').textContent=back?'保存背面':'保存正面'
  $('postKeep').disabled=saving||!valid()
  $('postWords').setAttribute('aria-invalid',String(!valid()))
  $('postReport').textContent=valid()?'':'写到第六行了，请删短一些再保存。'
  page.setAttribute('aria-label',card.title+'，'+(back?'背面，点按看画':'正面，点按翻面写字'))
  page.innerHTML=markup()
  if(!reveal)return
  $('postWords').value=message()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)page.firstElementChild.animate?.([{opacity:.24,transform:'perspective(860px) rotateY(-23deg) translateX(2%)'}, {opacity:1,transform:'none'}],{duration:290,easing:'ease-out'})
 }
 function pick(id){
  card=selection.find(p=>p.id===id)||card
  lastSite=currentSite();back=false;draw(true)
 }
 function step(d){
  const prints=bySite(currentSite())
  pick(prints[(prints.indexOf(card)+d+prints.length)%prints.length].id)
 }
 $('postPrev').onclick=()=>step(-1)
 $('postNext').onclick=()=>step(1)
 $('postOld').onclick=()=>pick(bySite('old')[0].id)
 $('postNew').onclick=()=>pick(bySite('new')[0].id)
 $('postTurn').onclick=$('postPage').onclick=()=>{back=!back;draw(true)}
 $('postWords').oninput=()=>{notes.set(card.id,$('postWords').value);draw(false)}
 $('postKeep').onclick=async()=>{
  if(!valid()||saving)return
  const name='余中画笺·'+card.id+'·'+card.title+(back?'·背面':'·正面')+'.png'
  saving=true;$('postKeep').disabled=true
  try{download(await asPng(markup()),name)}
  catch{$('postReport').textContent='这次没能存图，请在浏览器中重新打开。'}
  finally{saving=false;$('postKeep').disabled=!valid()}
 }
 section.addEventListener('keydown',e=>{
  if(e.target===$('postWords')||e.metaKey||e.ctrlKey||e.altKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();e.stopPropagation();step(e.key==='ArrowLeft'?-1:1)
  }
 })
 return (site,id)=>{
  if(id||lastSite!==site)pick(id||bySite(site)[0].id)
  else draw(false)
 }
}

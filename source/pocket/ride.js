import {scooter,turnWheels} from './scooter.js'

// 建桂街和庾岭大道之间的漫游示意。两条线路按各自的出发方向绘制，不调用定位或外部地图。
const outward='M101 331 L124 326 Q132 324 135 315 L146 283 Q149 276 154 272 L159 225 Q160 217 168 214 L208 199 Q214 196 214 190 L214 170 Q215 164 224 161 L237 156 Q244 153 249 146 L276 99 Q280 92 290 86 L314 70'
const inward='M314 70 L314 80 Q314 84 305 88 L292 94 Q284 98 281 105 L251 151 Q246 157 239 160 L223 166 Q217 168 218 176 L218 195 Q218 201 211 204 L167 219 Q161 221 161 226 L157 276 Q155 286 147 286 L137 286 Q126 286 124 298 L122 323 Q121 330 101 331'
// 两个方向沿用提供的参考图的预计用时。只作为漫游提示，不改变校园时钟。
const minutes=target=>target==='new'?22:24
function town(up){
 const d=up?outward:inward
 const trees=Array.from({length:64},(_,i)=>{
  const x=13+(i*89)%381,y=14+(i*89*13)%373
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(4+i%5)+'"/>'
 }).join('')
 const marker=(x,y,start,label)=>'<g transform="translate('+x+' '+y+')">'+
  '<circle r="6" fill="#fff" stroke="'+(start?'#149a73':'#e2524a')+'" stroke-width="3"/>'+
  '<g transform="translate(-17 -22)"><path d="M-5 8L5 8 0 18Z" fill="'+(start?'#149a73':'#e2524a')+'"/>'+
  '<circle r="14" fill="'+(start?'#149a73':'#e2524a')+'" stroke="white" stroke-width="2"/>'+
  '<text y="5" font-size="14" font-weight="700" text-anchor="middle" fill="white">'+(start?'起':'终')+'</text></g>'+
  '<text class="pxMapType" text-anchor="middle" font-size="15" font-weight="700" y="24">'+label+'</text></g>'
 return '<div class="pxCounty"><svg viewBox="0 0 410 392" role="img" aria-label="'+(up?'从老校区沿胜利路、庾岭大道到新校区':'从新校区沿庾岭大道、胜利路到老校区')+'">'+
 '<rect x="-240" y="-240" width="900" height="900" fill="#d8f1d6"/>'+
 '<g fill="#bddfb8" opacity=".29">'+trees+'</g>'+
 '<path fill="#eef3ee" d="M-20 262Q53 235 93 239L131 193L191 183L194 147L260 133L272 89L343 39L422 45L423 89L330 108L284 149L205 228L215 259L280 320L242 361L165 363L102 408H-40Z"/>'+
 '<g fill="none" stroke="#f9fafa" stroke-width="4"><path d="M-15 58 77 131 86 212 115 248 122 317 177 367 292 398 M66 428 104 378 100 334 68 270 106 176 164 146 253 128 337 46 440 12 M-22 310 45 279 115 282 175 261 259 257 323 218 362 158 461 146 M231 426 302 336 296 249 311 215 423 211 M62 130 104 153 128 192 227 215 237 256 290 269 420 231 M165 420 187 339 183 300 143 265 127 199 101 175 63 167 16 147"/></g>'+
 '<g fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"><path d="M-30 244 51 249 137 251 214 250 301 185 373 139 475 85M63 400 97 314 145 286 191 284 215 269 213 178 166 175 138 128 M-15 373 55 354 87 344 179 343 240 321 286 302 313 278 385 278 M195 410 171 369 215 340 211 262 M77 42 144 163 214 161 271 78 332 49 453 0 M-55 292 146 283M165 251 167 357 M14 203 300 203"/></g>'+
 '<g fill="none" stroke="#8ecfdf" stroke-linejoin="round"><path d="M-26 293Q16 277 48 305T103 314L125 310Q135 279 155 285L214 274 214 294 242 301Q260 303 265 321L266 358Q270 370 287 369L297 351Q317 345 330 364L336 377Q349 396 372 385T449 374" stroke-width="7"/>'+
 '<path d="M153 220 149 199 160 194 160 176 174 174 173 145 196 136 209 105 232 84 268 79 279 68 279 53 311 53 325 31 382 17 393 -30" stroke-width="5"/></g>'+
 '<path fill="none" stroke="#89bd97" stroke-width="2" d="M-20 243 155 251 210 250 285 193 414 113 M-19 219 49 256 85 371 147 404M232 405 215 346 216 228 M212 218 282 150 413 94"/>'+
 '<path d="'+d+'" stroke="#fff" fill="none" stroke-linejoin="round" stroke-width="13"/>'+
 '<path id="pxWay" d="'+d+'" stroke="#078cde" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="9"/>'+
 '<path id="pxDone" d="'+d+'" stroke="#128263" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="9" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" visibility="hidden"/>'+
 '<g class="pxMapType" fill="#617b72" font-size="12.5"><text x="34" y="256">大余县</text><text x="213" y="92" transform="rotate(-56 213 92)">环城路</text>'+
 '<text x="198" y="309">南安镇</text><text x="242" y="136" transform="rotate(-57 242 136)" fill="#123f58" font-weight="700">庾岭大道</text>'+
 '<text x="144" y="229" transform="rotate(6 144 229)" writing-mode="tb" fill="#123f58" font-weight="700">胜利路</text>'+
 '<text x="205" y="216" writing-mode="tb">伯坚大道</text><text x="325" y="159" transform="rotate(-33 325 159)">庾岭大道</text><text x="48" y="298" fill="#157798" transform="rotate(23 48 298)">章水</text></g>'+
 '<g transform="translate(21 36)"><path d="M0-13 7 6 0 3-7 6Z" fill="#275955"/><text y="19" font-size="12" fill="#245955" text-anchor="middle">北</text></g>'+
 marker(101,331,up,'老校区')+marker(314,70,!up,'新校区')+
 '<g id="pxDot" visibility="hidden"><circle r="18" fill="#188ce82d"/><circle r="12" fill="#007ad6" stroke="#fff" stroke-width="2.7"/>'+
 '<g transform="translate(-8.4 -8.4) scale(.7)" fill="none" stroke="white" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="5" cy="17" r="3.2"/><circle cx="19" cy="17" r="3.2"/><path d="M2 13Q8 9 10 16H14L17 12 15 5H19M4 9H9"/></g></g>'+
 '</svg></div>'
}

export function journey({api,scr,leave,minimal}){
 let frame=0,trip=null
 const find=id=>scr.querySelector('#'+id)
 function cancel(){
  trip=null
  cancelAnimationFrame(frame);frame=0
  delete scr.dataset.riding
  delete scr.dataset.quiet
 }
 function finish(){
  if(!trip||!scr.open)return
  trip.skip=true
  trip.depart()
 }
 function start(target){
  if(trip||!scr.open||!api.ready()||api.site()===target)return
  const ride=trip={stage:0,ready:false,skip:minimal(),part:0,progress(n,part=0){ride.stage=n;ride.part=part}}
  scr.dataset.riding='departing'
  if(ride.skip)scr.dataset.quiet=''
  find('pxStart').hidden=true
  const skip=find('pxSkip')
  skip.hidden=ride.skip
  if(!ride.skip)skip.focus({preventScroll:true})
  find('pxRiding').hidden=false
  // 起步时可返回地图。切换渲染器后保留同一张导航，直到校门首帧画好。
  ride.depart=()=>{
   if(trip!==ride||!scr.open)return
   if(ride.skip)skip.hidden=true
   if(ride.loading)return
   ride.loading=true
   scr.dataset.riding='loading'
   api.travel(target,ride).then(()=>{
    if(trip===ride)ride.ready=true
   },()=>{
    if(trip!==ride)return
    cancel();leave();api.toast('骑行中断，请重新打开地图。')
   })
  }
  const way=find('pxWay'),length=way.getTotalLength(),bike=find('pxDot'),line=find('pxDone')
  const track=find('pxTrack'),meter=scr.querySelector('.pxMeter i'),wheels=scr.querySelectorAll('.pxSpokes'),say=find('pxRideLine')
  const up=target==='new',startAt=performance.now()
  const left=find('pxRemaining'),estimate=minutes(target)
  let last=startAt,elapsed=0,position=0
  function update(now){
   if(trip!==ride||!scr.open)return
   if(now!==startAt&&now-last<30){frame=requestAnimationFrame(update);return}
   const dt=Math.max(0,now-last)
   // 低帧率下准备楼栋可能占用整帧，让用户仍有机会在发车前返回。
   elapsed+=ride.loading?dt:Math.min(dt,100)
   last=now
   if(!ride.loading){
    if(ride.skip||elapsed>1450)ride.depart()
    else if(!ride.world&&elapsed>=150){
     try{ride.world=api.prepareRide(target)}
     catch{ride.depart()}
    }
   }
   const limit=ride.ready?1:[.29,.43,.58,.70+.22*ride.part,.92,.98][ride.stage]
   const pace=ride.skip?limit:Math.min(limit,Math.max(0,(elapsed-550)/3450))
   position=ride.skip?pace:Math.min(pace,position+Math.min(dt,180)/1350)
   const t=position
   const p=way.getPointAtLength(t*length)
   bike.setAttribute('visibility','visible')
   bike.setAttribute('transform','translate('+p.x+' '+p.y+')')
   if(t>0)line.setAttribute('visibility','visible')
   line.setAttribute('stroke-dashoffset',100*(1-t))
   meter.style.transform='scaleX('+t+')'
   turnWheels(wheels,t)
   const message=t<.43?'骑车记得戴好头盔哟':t<.82?(up?'沿庾岭大道，向山那边去。':'拐进胜利路，快到东门了。'):(up?'前面就是新校门啦！':'老校区的红塔到了！')
   const status=ride.skip?(ride.stage<4?'正在准备校园':'快到校门了'):message
   if(say.textContent!==status)say.textContent=status
   const text=t<.03?'准备出发':t>=1?'到达校门':t>=.92?'正在进校门':'还剩 '+(4.9*(1-t)).toFixed(1)+' 公里'
   const time=t>=.92?'':('约 '+Math.ceil(estimate*(1-t))+' 分钟')
   if(left.textContent!==time)left.textContent=time
   if(track.textContent!==text)track.textContent=text
   if(t>=1){cancel();leave();return}
   frame=requestAnimationFrame(update)
  }
  update(startAt)
 }
 return {map:town,minutes,scooter,start,cancel,finish}
}

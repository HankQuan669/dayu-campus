// 画幅 140 × 96 毫米。印刷、信箱预览和本地存图共用一个矢量版心。
const green='#195949',rust='#9e422c',ink='#253f39'
export function clean(value){
 return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
}
export function linesOf(raw){
 const lines=[]
 for(const paragraph of raw.replace(/\r\n?/g,'\n').split('\n')){
  let line='',width=0
  for(const char of Array.from(paragraph)){
   const n=char.charCodeAt(0)<128?.63:1
   if(width+n>15){
    // 标点尽量不落在下一行行首。
    if('，。！？；、）》”’…'.includes(char)){line+=char;lines.push(line);line='';width=0;continue}
    lines.push(line);line='';width=0
   }
   line+=char;width+=n
  }
  if(line||!paragraph)lines.push(line)
 }
 return lines
}
function postage(old,c){
 const icon=old
  ?'<path fill="#b74c36" d="M62 158V87h46v71zM59 80V50h52v30Z"/><path d="M68 85h6m21 0h6" stroke="#793624" stroke-width="10"/><circle cx="85" cy="46" r="9" fill="#ce9c4d"/><path stroke="#9e763d" stroke-width="3" d="M85 20V45"/><path d="M19 151V132H51V151M118 150V121H151V150" stroke="#e0bb79" stroke-width="6" fill="none"/>'
  :'<path d="m22 144 62-41 67 41Z" fill="#e4bf80"/><path stroke="#884531" stroke-width="6" d="M45 124V79m19 32V78m45 35V78m19 47V79"/><path d="M24 64Q60 73 70 49H103Q110 71 147 64L132 81H39ZM52 40Q78 42 81 28H95Q100 41 121 40L111 49H60Z" fill="#324f46"/><path d="M68 176V163h9V148H86V135H95V119" stroke="#fff6dc" stroke-width="4" fill="none"/>'
 return '<g transform="translate(1117 83)"><rect width="188" height="219" fill="none" stroke="'+c+'" stroke-width="3" stroke-dasharray="6 6"/><g transform="translate(9 9)"><rect width="170" height="201" fill="#e0e8d2"/><circle cx="36" cy="40" r="20" fill="#e6b065"/><path d="M0 114Q48 54 85 107T170 97V164H0" fill="#99b6a2"/><path d="M0 135Q32 107 95 127T170 111V164H0" fill="'+c+'"/>'+icon+'<rect fill="'+c+'" width="170" height="37" y="164"/><text x="85" y="191" font-size="23" fill="white" text-anchor="middle" letter-spacing="5">'+(old?'建桂街':'庾岭大道')+'</text></g></g>'+
 '<g transform="translate(1053 241) rotate(-17)" fill="none" stroke="'+c+'" opacity=".73"><circle r="88" stroke-width="3"/><circle r="78" stroke-width="1.4"/><path d="M-99-19H99M-99 19H99" stroke-width="2"/><g fill="'+c+'" stroke="none" text-anchor="middle"><text y="-35" font-size="24" letter-spacing="5">余 中</text><text y="10" font-size="27" letter-spacing="3">校园画笺</text><text y="57" font-size="21" letter-spacing="2">留 念</text></g></g>'
}
export function sheet(card,{back=false,src='',message='',blank=false}={}){
 const old=card.id[0]==='O',school=old?'老校区':'新校区',road=old?'建桂街':'庾岭大道',c=old?green:rust
 const serif="Songti SC,SimSun,STSong,Noto Serif CJK SC,serif"
 const body=['<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="960" viewBox="0 0 1400 960" role="img" aria-label="'+clean(school+' '+card.title+(back?' 背面':' 正面'))+'" font-family="'+serif+'" fill="'+ink+'"><rect width="1400" height="960" fill="#fffdf3"/>']
 const put=(x,y,t,size,att='')=>body.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" '+att+'>'+clean(t)+'</text>')
 const line=(x,y,w,h=0,v=1.5)=>body.push('<path d="M'+x+' '+y+'l'+w+' '+h+'" fill="none" stroke="'+c+'" stroke-width="'+v+'" opacity=".5"/>')
 if(!back){
  body.push('<image x="48" y="44" width="1304" height="813" href="'+clean(src)+'" preserveAspectRatio="xMidYMid meet"/>')
  put(51,918,card.title,39,'font-weight="700" letter-spacing="6" fill="'+c+'"')
  put(1348,916,'大余中学   ·   '+road+'     /     '+card.id+'    漫游插画',25,'text-anchor="end" fill="'+c+'" letter-spacing="2" xml:space="preserve"')
 }else{
  line(721,100,0,753)
  put(77,126,'回家',56,'font-weight="bold" letter-spacing="14" fill="'+c+'"')
  put(253,121,'HUIJIA'+'   /   '+school,25,'letter-spacing="4" fill="'+c+'" xml:space="preserve"')
  line(76,162,562)
  put(80,233,card.title,38,'font-weight="bold" letter-spacing="5"')
  for(let i=0;i<5;i++)line(78,362+i*90,565,0,1)
  if(!blank)linesOf(message||card.line).slice(0,5).forEach((s,i)=>put(83,343+i*90,s,34,'font-family="Kaiti SC,KaiTi,STKaiti,'+serif+'" xml:space="preserve"'))
  put(80,836,card.id+'   /   '+card.place,24,'fill="'+c+'" letter-spacing="1.3"')
  put(80,885,'大余中学数字计划   ·   漫游插画',23,'fill="'+c+'" letter-spacing="2.3"')
  body.push(postage(old,c))
  for(let i=0;i<6;i++)body.push('<rect x="'+(793+45*i)+'" y="105" width="35" height="43" fill="none" stroke="#b4543e" stroke-width="2"/>')
  put(795,397,'寄给',29,'fill="'+c+'" letter-spacing="6"')
  for(const y of [476,575,674])line(793,y,514)
  put(797,814,'年       月       日',26,'xml:space="preserve" fill="'+c+'" letter-spacing="4"')
  line(789,857,518)
 }
 return body.join('')+'</svg>'
}
export async function asPng(svg){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  const panel=document.createElement('canvas')
  panel.width=1400;panel.height=960
  panel.getContext('2d').drawImage(image,0,0)
  return await new Promise((resolve,reject)=>panel.toBlob(b=>b?resolve(b):reject(Error('画笺未能保存')),'image/png'))
 }finally{URL.revokeObjectURL(url)}
}
export {saveMedia as download} from '../save-media.js'

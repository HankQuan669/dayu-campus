// 同一组校门题字、校徽和校训分别用于信封、封面和内页。所有手写信息由运行时填入。
import {outlines} from '../art/letters.js'
import {motto} from '../art/motto.js'

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const pathData=shapes=>shapes.map(shape=>'<path d="'+shape.map(ring=>'M'+ring.map(p=>p.join(' ')).join('L')+'Z').join('')+'"/>').join('')
function lettering(){
 const ends=[0,3,5,6,8,10,12,14],widths=[225,211,177,201,213,169,184]
 return repeat(7,i=>{
  const strokes=outlines.slice(ends[i],ends[i+1])
  const xs=strokes.flat(2).map(p=>p[0]),min=Math.min(...xs),max=Math.max(...xs)
  return '<g transform="translate('+(122+240*i)+' 129) scale('+widths[i]/(max-min)+' -.244) translate('+(-.5*(min+max))+' 0)">'+pathData(strokes)+'</g>'
 })
}
function gate(){
 return `<g id="mailGate" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
  <path d="M-30 414Q159 382 298 394Q460 410 608 389Q735 375 830 412"/>
  <path d="M256 399V52H544V399M258 58H542M272 46H528L544 52H256ZM296 44L302 37H498L505 44M357 390V266A43 39 0 0 1 443 266V390"/>
  <path d="M325 395V263A75 71 0 1 1 475 263V391M330 392V264A70 66 0 1 1 470 264V390M338 395V265A62 60 0 1 1 462 265V390"/>
  <path d="M339 269H461M338 275H462M339 290H462M339 342H462M339 371H462M339 381H462M400 206V389"/>
  ${repeat(15,i=>'<path d="M400 264l'+((59*Math.cos(i*Math.PI/14)).toFixed(1))+' '+(-(58*Math.sin(i*Math.PI/14)).toFixed(1))+'"/>')}
  ${repeat(14,i=>'<path d="M'+(342+9*i)+' 275v114"/>')}
  ${repeat(2,i=>`<g transform="${i?'translate(800) scale(-1 1)':''}">
   <path d="M0 226Q108 221 160 148H255M0 234Q109 229 165 156H255M7 241Q120 233 169 165H256M8 252Q117 245 174 175H256M5 381V244M11 379V249M0 387L253 380M0 378L253 373M5 352L256 350M10 357L255 354"/>
   <path d="M226 393V340H190V390M191 339V166M200 340V173M219 340V171M188 170V145H225V170ZM184 146L190 140H221L230 146ZM187 340H229V346H187Z"/>
   <path d="M222 383V60H304V390M223 61L213 50H309L301 60ZM213 50L220 43H303L309 50M251 43L259 37H294L299 43M211 393V331H312V395M208 331L215 325H307L315 331ZM211 340H310M211 380H310"/>
   <g stroke="none" fill="currentColor" opacity=".66">
    <path d="M222 62H230V323H222ZM296 62H303V323H296ZM211 380H311V390H211ZM190 376H228V388H190Z"/>
    ${repeat(5,j=>'<path d="M'+(230+14*j)+' 61h8v264h-8zM'+(221+j*18)+' 340h10v47h-10z" />')}
   </g>
  </g>`)}
  <g text-anchor="middle" fill="currentColor" stroke="none">
   <text x="400" y="105" font-size="21" letter-spacing="4">江西省</text>
   <use href="#mailGateName" x="316" y="110" width="168" height="48"/>
  </g>
 </g>`
}
function bamboo(){
 return `<g id="mailBamboo" fill="currentColor">
  <path d="M1 -1Q-11 -149 -66 -267Q-15 -176 6 -2ZM-17 -111L-84 -213Q-51 -175 -16 -116M-15 -78L13 -146L-13 -69M-23 -148L-4 -213L-22 -141M-49 -233Q-2 -287 36 -290Q-9 -279 -49 -229M-36 -189Q-89 -267 -148 -258Q-72 -265 -35 -184"/>
  ${[[-66,-267,-55],[-84,-213,4],[-21,-107,8],[9,-146,55],[-3,-212,-105],[-90,-248,-7],[-119,-257,-26],[2,-279,67],[-44,-229,0]].map(([x,y,a],i)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${.66+i%4*.12})">
   ${[-64,-39,-14,24,44,81].map((r,j)=>'<path transform="rotate('+r+')" opacity="'+(.51+j%3*.2)+'" d="M0 0Q-39 -5 -58 39Q-39 21 0 0"/>').join('')}
  </g>`).join('')}
 </g>`
}
function flourishes(){
 return `<g id="mailFlower" fill="url(#mailIvory)">
  ${repeat(3,j=>`<g transform="rotate(${120*j})">
   <path transform="rotate(60)" d="M0 -2Q-43 -41 -23 -78Q-20 -86 0 -100Q20 -86 23 -78Q43 -41 0 -2"/>
   <path d="M0 -4C-11 -16 -53 -53 0 -100C53 -53 11 -16 0 -4Z" stroke="currentColor" stroke-width="1.85" fill="none"/>
   ${[.35,.57,.78,1].map(n=>'<path stroke="currentColor" stroke-width=".85" d="M0 -7C-'+(12*n)+' -18 -'+(34*n)+' -52 0 -85C'+(34*n)+' -52 '+(12*n)+' -18 0 -7Z"/>').join('')}
   <path d="M0 -7V-84M0 0L14 -23M0 0L-14 -23" stroke="currentColor" stroke-width="1.5"/>
   <circle cx="-14" cy="-23" r="2.4"/><circle cx="14" cy="-23" r="2.4"/>
  </g>`)}
  <path d="M0 -9L2 -3L8 -3L3 1L5 7L0 3L-5 7L-3 1L-8 -3L-2 -3Z" fill="currentColor"/>
 </g>
 <g id="mailFloret">${repeat(8,j=>'<path transform="rotate('+45*j+')" d="M0 0C-4 -6 -12 -21 0 -31C12 -21 4 -6 0 0" fill="url(#mailLilac)"/>')}</g>
 <g id="mailTrim" stroke-width="1.25" stroke="currentColor">
  <path d="M0 0C2 -13 7 -13 7 -5C6 -2 2 -3 4 -7M0 0C-2 13 -7 13 -7 5C-6 2 -2 3 -4 7M0 0C-15 -13 -19 13 -30 0C-18 5 -14 -8 -3 -3M0 0C15 13 19 -13 30 0C18 -5 14 8 3 3" fill="none"/>
  <path fill="currentColor" stroke="none" d="M0 -4L3 0L0 4L-3 0ZM-26 0L-23 -3L-20 0L-23 3ZM26 0L23 -3L20 0L23 3Z"/>
 </g>
 <g id="mailLotus" fill="currentColor">
  <path d="M0 0Q-5 -8 0 -14Q5 -8 0 0M-1 0Q-11 -2 -8 -12Q-2 -10 -1 0M1 0Q11 -2 8 -12Q2 -10 1 0M0 0Q-12 2 -15 -7Q-9 -7 -8 -5M0 0Q12 2 15 -7Q9 -7 8 -5"/>
 </g>`
}
function plants(){
 const bud=`<g id="mailBud" fill="#009c91" stroke="currentColor" stroke-width="2">
  <path d="M4 5Q-45 -6 -38 -40Q-27 -36 -18 -27Q-12 -49 2 -58Q15 -51 20 -28Q28 -36 36 -39Q45 -10 4 5Z"/>
  <path d="M0 5Q-22 -9 -21 -34Q-3 -26 1 -12Q8 -33 25 -37Q22 -6 0 5ZM0 -11Q-6 -29 2 -54Q14 -31 0 -11Z"/>
  <path d="M-4 5Q-39 9 -43 -14Q-22 -21 -4 5ZM5 7Q33 -23 42 -22Q51 1 5 7Z"/>
 </g>`
 return bud+`<g id="mailBranch" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M0 4Q-6 -86 -75 -167M-1 4Q-14 -93 19 -147M-25 -91Q-92 -88 -112 -134M-8 -35Q-57 -74 -99 -52M-5 -86Q13 -107 52 -95M-56 -140Q-40 -162 -48 -202"/>
  ${[[-76,-159,-28,.91],[-111,-132,-57,.6],[-96,-53,-79,.52],[21,-151,16,.78],[-46,-201,4,.52],[49,-96,50,.42],[-31,-89,-15,.59]].map(([x,y,r,s])=>'<use href="#mailBud" transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"/>').join('')}
  ${[[-5,-25,-3],[-32,-61,92],[-23,-88,-23],[-24,-88,63],[-47,-132,-120],[6,-110,83],[-73,-104,12],[-13,-62,23],[-63,-56,-31],[0,-31,56]].map(([x,y,r])=>'<path transform="translate('+x+' '+y+') rotate('+r+')" d="M0 0Q-16 -45 -64 -30Q-36 1 0 0L-43 -24"/>').join('')}
 </g>`
}
function defs(){
 return `<svg class="mailDefs" aria-hidden="true" width="0" height="0">
 <defs>
  <linearGradient id="mailIvory" x1="0" y1=".07" x2=".18" y2="1"><stop stop-color="#fff"/><stop offset=".47" stop-color="#fff" stop-opacity=".9"/><stop offset=".99" stop-color="#fff" stop-opacity=".1"/></linearGradient>
  <linearGradient id="mailLilac" x1="0" y1="0" x2=".77" y2="1"><stop stop-color="#49ccd4" stop-opacity=".12"/><stop offset=".5" stop-color="#97d2ff" stop-opacity=".52"/><stop offset="1" stop-color="#eecaf6" stop-opacity=".62"/></linearGradient>
  <linearGradient id="mailYear" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d4fffc" stop-opacity=".37"/><stop offset=".94" stop-color="#cfffff" stop-opacity=".012"/></linearGradient>
  <linearGradient id="mailAqua" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#4fc7c4"/><stop offset=".45" stop-color="#43bdbb"/><stop offset="1" stop-color="#37adac"/></linearGradient>
  <linearGradient id="mailPaper" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f6fcff"/><stop offset=".919" stop-color="#f3f9fc"/><stop offset="1" stop-color="#bde8ff"/></linearGradient>
  <linearGradient id="mailJade" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#04b09f"/><stop offset=".35" stop-color="#00a292"/><stop offset="1" stop-color="#008c85"/></linearGradient>
  <linearGradient id="mailBackJade" x1=".5" y1=".9" x2=".1" y2="0"><stop stop-color="#49baba"/><stop offset=".85" stop-color="#129e99"/><stop offset="1" stop-color="#0b827f"/></linearGradient>
  <g id="mailScript" fill="currentColor" stroke="currentColor" fill-rule="evenodd" stroke-width="3" stroke-linejoin="round">${lettering()}</g>
  <symbol id="mailSchool" viewBox="0 0 1686 291"><use href="#mailScript"/></symbol>
  <symbol id="mailGateName" viewBox="717 0 969 291"><use href="#mailScript"/></symbol>
  <symbol id="mailWords" viewBox="-5000 -514 10000 1028"><g fill="currentColor" transform="scale(1 -1)" fill-rule="evenodd">${pathData(motto)}</g></symbol>
  ${gate()}${bamboo()}${flourishes()}${plants()}
  <g id="mailExpress">
   <path d="M7 11H56L41 48Z" fill="#fae254"/>
   <g fill="#fff">
    <path d="M61 8H105L100 18H70L67 24H97L93 33H63L60 39H90L86 49H43Z"/>
    <path d="M111 8H132L128 33L146 8H167L149 49H136L148 22L128 49H116L119 22L108 49H94Z"/>
    <path d="M173 8H216L212 18H182L180 23L201 24Q210 24 206 33L199 49H155L159 39H190L192 34L171 33Q161 32 166 25Z"/>
   </g>
   <path d="M224 10H932M221 17H929M218 24H926M214 31H922" fill="none" stroke="#ebef60" stroke-width="3.6"/>
   <text x="212" y="52" font-size="15.2" font-weight="700" fill="#e9ffff" letter-spacing="3.5">全球邮政特快专递</text>
  </g>
  <g id="mailTree" fill="currentColor">
   <path d="M0 0Q-67 -44 -154 -192Q-76 -44 0 13ZM-44 -36L-214 -129L-38 -22M-98 -100L-145 -273L-91 -95M-115 -119L-280 -250L-116 -136"/>
   ${Array.from({length:25},(_,j)=>{
    const a=(j*121)%244-43,x=-30-(j*97)%307,y=-(j*227)%178-56
    return '<path transform="translate('+x+' '+y+') rotate('+a+') scale('+(j%5/5+.58)+')" d="M0 0Q42 -73 119 -50Q85 25 0 0"/>'
   }).join('')}
  </g>
 </defs></svg>`
}
const art=(w,h,content,cls='')=>`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" class="${cls}" text-anchor="middle">${content}</svg>`
function front(){
 return art(1000,640,`<rect fill="url(#mailJade)" width="1000" height="640" rx="4"/>
 <g text-anchor="start"><use href="#mailExpress" x="35" y="24"/></g>
 <g fill="#e6fffb" font-size="69" font-weight="900" letter-spacing="9">
  <text x="233" y="211">怀朴寻道</text><text x="775" y="211">守正出新</text>
 </g>
 <use href="#badge" x="423" y="106" width="154" height="154" opacity=".88" style="mix-blend-mode:screen"/>
 <text id="mailFaceYear" x="500" y="314" fill="#ffe66b" font-size="43" font-weight="800" letter-spacing="4"></text>
 <g color="#e5ffff"><use href="#mailGate" transform="translate(227 312) scale(.682)"/></g>
 <g color="#b6eee5" opacity=".83"><use href="#mailBamboo" transform="translate(153 585) scale(.76)"/><use href="#mailBamboo" transform="translate(173 579) scale(-.47 .57)"/></g>
 <use href="#mailBranch" transform="translate(906 568) scale(.88)" color="#ecf6ad"/>
 <text x="510" y="611" fill="#fdf3ae" font-size="14.6" letter-spacing="2.1" font-weight="600">江西省大余中学　·　江西省赣州市大余县</text>
 <path d="M981 10V631" fill="none" stroke="#9cfff2" opacity=".53" stroke-width="1.65" stroke-dasharray="4 5"/>
 <path d="M978 61H985L981 71Z" fill="#d5fef6"/>
 <path d="M5 6V631H993" stroke="#ddffef" stroke-width="2" opacity=".16" fill="none"/>`,'mailPrint')
}
function reverse(){
 // 封口在正面右侧。翻转后沿短边撕开，背袋沿长边退出。
 const fiber=repeat(160,i=>'l2 '+(1+(i*19)%4)+'l2 -'+(1+(i*19)%4))
 return `<div class="jadePocket">
 ${art(640,1000,`<defs><clipPath id="ragged"><path d="M0 39${fiber}V1000H0Z"/></clipPath></defs>
 <g clip-path="url(#ragged)">
  <path fill="url(#mailBackJade)" d="M0 35H640V1000H0Z"/>
  <path d="M0 975V38H640V975L592 870V205H48V870Z" fill="#006e69" opacity=".27"/>
  <path d="M0 172H640L628 220V952H12V220Z" fill="url(#mailBackJade)" stroke="#70d5c5" stroke-width="1.5"/>
  <path d="M0 32H640L622 192Q620 212 600 212H40Q20 212 18 192Z" fill="#035955" opacity=".29" transform="translate(0 6)"/>
  <path d="M0 36H640L622 190Q620 210 600 210H40Q20 210 18 190Z" fill="url(#mailJade)" stroke="#99e1d2" stroke-width="1.6"/>
  <path d="M0 40${fiber}" stroke="#dbf4ed" fill="none" stroke-width="4"/>
  <g text-anchor="start"><use href="#mailExpress" transform="translate(40 82) scale(.61)"/></g>
  <g transform="translate(0 7)" fill="none" stroke="#b8e9dc" stroke-opacity=".68" stroke-width="1.4"><path d="M37 147H391"/><rect x="409" y="127" width="80" height="38" rx="2"/><rect x="495" y="127" width="80" height="38" rx="2"/></g>
  <g opacity=".38" color="#eafff2"><use href="#mailBamboo" transform="translate(43 952) scale(1.2)"/><use href="#mailBamboo" transform="translate(115 964) scale(-.77 .8)"/></g>
  <g opacity=".91"><use href="#badge" x="229" y="332" width="182" height="182" style="mix-blend-mode:screen"/>
   <use href="#mailSchool" x="76" y="552" width="488" height="84" color="#fff"/>
   <text x="320" y="664" font-family="Georgia,serif" font-size="19.8" letter-spacing="3.1" fill="#e6fffb">JIANGXI · DAYU HIGH SCHOOL</text>
  </g>
  <path d="M1 1000L12 917Q16 893 47 893H593Q624 893 628 917L639 1000" fill="#0c928b" stroke="#89e1d3" stroke-width="2"/>
  <use href="#mailWords" x="144" y="922" width="352" height="53" color="#e2fff6"/>
  <path d="M4 42V996H636V42" stroke="#004d49" opacity=".19" stroke-width="3" fill="none"/>
 </g>`,'packetStock')}
 <div class="sealCut"><div>${art(640,45,`
  <path d="M0 1H640V45H0Z" fill="#007971"/>
  <path d="M0 5H640V39H0Z" fill="#cdf1db"/>
  <path d="M0 6H75L91 22L75 38H0Z" fill="#ffe479"/>
  <path d="M90 17H640M90 27H640" stroke="#84cbba" stroke-width="1.65" stroke-dasharray="6 5"/>
  <text x="44" y="29" font-size="18" font-weight="700" fill="#0f554d">撕开</text>
  <path d="M98 11L109 22L98 33M111 11L122 22L111 33M124 11L135 22L124 33" fill="none" stroke="#087e73" stroke-width="4"/>`)}
 </div></div>
 <div class="tornRibbon"><i></i></div>
 </div>`
}
function cover(){
 return art(640,1000,`<rect width="640" height="1000" fill="url(#mailAqua)"/>
 <text id="coverYear" x="319" y="167" font-size="226" font-family="Arial,sans-serif" font-weight="900" textLength="640" lengthAdjust="spacingAndGlyphs" fill="url(#mailYear)"></text>
 <use href="#mailFlower" transform="translate(320 304) scale(.742)" color="#fff"/>
 <use href="#mailSchool" x="129" y="400" width="382" height="62" color="#fff"/>
 <text x="320" y="490" fill="#fff" font-size="24" font-family="Georgia,'Times New Roman',serif" letter-spacing="1">JIANGXI · DAYU　HIGH SCHOOL</text>
 <text x="322" y="594" fill="#d7f3ff" font-size="72" font-weight="900" letter-spacing="4">录取通知书</text>
 <rect x="205" y="760" width="230" height="36" fill="#dbf4ff"/>
 <text id="coverAge" x="323" y="786" font-size="21" fill="#148f91" font-weight="800" letter-spacing="5"></text>
 <text id="coverEnglish" x="320" y="827" font-family="Georgia,serif" font-size="16" fill="#eafeff" letter-spacing=".34"></text>
 <use href="#mailWords" x="10" y="896" width="620" height="81" color="#eaffed" opacity=".21"/>`)
}
function inside(){
 return art(640,1000,`<rect width="640" height="1000" fill="url(#mailPaper)"/>
 <g color="#83cbe7" opacity=".68">
  <path d="M26 930V66Q26 39 56 39H586Q616 39 616 66V852" stroke="currentColor" stroke-width="1" fill="none"/>
  ${repeat(2,k=>repeat(15,j=>'<use href="#mailTrim" transform="translate('+(k?616:26)+' '+(96+j*55.6)+') rotate(90) scale(.92)"/>'))}
  ${repeat(10,j=>'<use href="#mailTrim" transform="translate('+(66+j*56.4)+' 39) scale(.94)"/>')}
  ${[26,320,616].map((x,i)=>'<use href="#mailFloret" transform="translate('+x+' '+(i===1?5:39)+') scale('+(i===1?1.45:1)+')"/>').join('')}
 </g>
 <use href="#badge" x="459" y="119" width="90" height="90"/>
 <path d="M471 244H537V551H471ZM476 249H532V546H476Z" stroke="#50bac2" stroke-width="1.45" fill="none"/>
 <g font-size="40" font-family="KaiTi,STKaiti,Kaiti SC,serif" font-weight="700" fill="#2da9ad">
  ${Array.from('录取通知书').map((c,i)=>'<text x="504" y="'+(295+61*i)+'">'+c+'</text>').join('')}
 </g>
 <g id="mailLines" fill="#198e96" color="#92d7eb" font-family="STZhongsong,Songti SC,SimSun,serif" font-size="21.4"></g>
 <g fill="#ed6174" transform="translate(139 709) rotate(-13)">
  <circle r="72.5" stroke="currentColor" color="#ef88a2" stroke-width="1.7" fill="none" opacity=".56"/>
  <path d="M0 -21L5 -7L20 -6L8 3L12 17L0 9L-12 17L-8 3L-20 -6L-5 -7Z"/>
  <text y="50" font-size="12" letter-spacing="2.4" opacity=".76">返校纪念</text>
 </g>
 <use href="#mailGate" transform="translate(137 725) scale(.456 .508)" color="#94d2ef" opacity=".68"/>
 <use href="#mailBamboo" transform="translate(636 965) scale(.79)" color="#98ca7d" opacity=".7"/>
 <use href="#mailBamboo" transform="translate(604 953) scale(.49)" color="#9aca83" opacity=".5"/>`)
}
function stamp(){
 return art(180,128,`<g stroke="currentColor" fill="none" stroke-width="1.55" opacity=".77">
 ${repeat(4,i=>'<path d="M2 '+(48+i*10)+'q17 -9 32 0t30 0"/>')}
 <circle cx="116" cy="64" r="55"/><circle cx="116" cy="64" r="50"/><circle cx="116" cy="64" r="33" stroke-dasharray="2 4"/>
 <path id="mailStampArc" d="M75 64a41 41 0 0 1 82 0" stroke="none"/>
 <path id="mailPostArc" d="M70 64a46 46 0 0 0 92 0" stroke="none"/></g>
 <g fill="currentColor" font-weight="800"><text font-size="13.5" letter-spacing="2"><textPath href="#mailStampArc" startOffset="50%">江西省大余中学</textPath></text>
 <text font-size="11" letter-spacing="2"><textPath href="#mailPostArc" startOffset="50%">建桂街　·　1923</textPath></text>
 <text x="116" y="70" font-size="18" letter-spacing="1">签收</text></g>`)
}
const arrow='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M3 12H20M13 5L20 12L13 19"/></svg>'
export function mailArt(){
 return `<section id="arrival" hidden aria-labelledby="postHeading">
 ${defs()}
 <div class="postShade" aria-hidden="true">${art(1600,980,'<use href="#mailTree" transform="translate(-24 4) rotate(186) scale(1.71)"/><use href="#mailTree" transform="translate(23 9) rotate(132) scale(1.53)"/><use href="#mailTree" transform="translate(1603 951) scale(1.54)"/><use href="#mailTree" transform="translate(1684 962) rotate(36) scale(1.68)"/>')}</div>
 <div id="postLanding">
  <div id="packet" aria-hidden="true">
   <div class="packetMove">
    <div class="packetTurn">
     <div class="packetFront">${front()}</div>
     <div class="packetBack">${reverse()}</div>
    </div>
   </div>
  </div>
  <form id="receipt" autocomplete="off" novalidate>
   <header><span>江西省大余中学</span><span>新生联</span></header>
   <div class="receiptBody">
    <span class="postStamp" aria-hidden="true">${stamp()}</span>
    <h1 id="postHeading">新生签收单</h1>
    <div id="returnMail" hidden>
     <div class="enrolDetails">
      <p id="returnName"></p><p id="returnGroup"></p>
     </div>
     <div class="returnActions">
      <button type="button" id="continueMail">直接继续 ${arrow}</button>
      <button type="button" id="modifyMail">修改信息</button>
     </div>
     <p class="mailPrivate">沿用本机校牌，也可以重新签收</p>
    </div>
    <div id="registerMail">
    <label><span>入学年份</span><input id="mailYearInput" type="text" inputmode="numeric" placeholder="例如 2023" maxlength="5" enterkeyhint="next" required aria-describedby="postError"><span>年</span></label>
    <label><span>签收人</span><input id="mailName" type="text" placeholder="填写姓名" maxlength="8" enterkeyhint="done" required aria-describedby="postError"></label>
    <p id="postError" role="alert"></p>
    <button type="submit" id="signMail">签收并拆信 ${arrow}</button>
    <p class="mailPrivate">姓名与入学年份仅保存在本机</p>
    </div>
   </div>
   <footer aria-hidden="true"><i></i><span>DYHS · 1923</span></footer>
  </form>
 </div>
 <div id="noticeBox" hidden>
  <div id="letterRest">
   <div id="paperTilt">
    <div id="noticePaper" role="group" aria-label="录取通知书封面" aria-describedby="noticeHint">
     <span class="noticeLeaf face">${cover()}</span>
     <span class="noticeLeaf reverse">${inside()}</span>
    </div>
   </div>
   <button type="button" id="turnMail" title="翻到背面" aria-label="翻到背面"><i>${arrow}</i></button>
  </div>
  <p id="noticeText" class="mailSR"></p>
  <div id="noticeButtons">
   <button type="button" id="resign">重新签收</button>
   <span id="noticeHint">点右侧光圈翻面</span>
   <button type="button" id="makePortrait" hidden>下一步<span>选照片或捏脸</span> ${arrow}</button>
  </div>
 </div>
 <button type="button" id="closeMail" hidden aria-label="退出签收" title="退出签收">×</button>
 <small class="postByline">作者@送你一朵小冰花</small>
 </section>`
}

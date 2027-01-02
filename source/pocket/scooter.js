// 车轮绕各自的轴转动，双脚始终落在电瓶车的平踏板上。
export function scooter(){
 const wheel=x=>'<g transform="translate('+x+' 120)">'+
  '<circle r="23" fill="#1a303a"/><circle r="17.5" fill="#b2c2bd" stroke="#3e565d" stroke-width="2"/>'+
  '<g class="pxSpokes" stroke="#4d686d" stroke-width="3.4" stroke-linecap="round">'+
  Array.from({length:5},(_,i)=>'<path d="M0-13 -3-5" transform="rotate('+i*72+')"/>').join('')+
  '</g><circle r="6" fill="#435961"/><circle r="2.5" fill="#fdf7e8"/></g>'
 return '<svg class="pxScooter" aria-hidden="true" viewBox="0 0 294 155">'+
  '<ellipse cx="141" cy="145.5" rx="113" ry="5.3" fill="#c6dcd0"/>'+
  '<g stroke="#77a89e" fill="none" stroke-width="2.4" stroke-linecap="round" class="pxWind"><path d="M30 53H62M11 92H39M39 66H69M20 105H35M237 128H267M231 51H263"/></g>'+
  wheel(83)+wheel(204)+
  '<g stroke-linecap="round" stroke-linejoin="round">'+
  // 后架、轮罩和电池箱
  '<path d="M53 84H95L82 74H54" fill="none" stroke="#405961" stroke-width="4"/>'+
  '<path d="M55 77 49 59Q49 53 54 53H76Q82 53 82 59L78 77Z" fill="#235c59" stroke="#113f45" stroke-width="2"/>'+
  '<path d="M50 61H80" stroke="#a3d4c1" stroke-width="3"/><rect x="55" y="65" width="12" height="4" rx="2" fill="#eb724f"/>'+
  '<path d="M204 120 176 56" fill="none" stroke="#2d474e" stroke-width="7"/>'+
  '<path d="M53 113Q54 91 81 86H130L141 111H167Q175 106 174 95L169 67Q178 57 191 65Q211 81 204 96L187 101 179 120Q177 126 166 126H125L111 115Z" fill="#75bcae" stroke="#174f4d" stroke-width="2.4"/>'+
  '<path d="M55 106Q65 91 89 90H129L139 110H169L163 117H127L113 110Z" fill="#bde5cf"/>'+
  '<path d="M83 119H110L125 111 115 102H86Q75 102 75 112Q75 119 83 119Z" fill="#34565b"/>'+
  '<path d="m84 110 22-1" stroke="#799c98" stroke-width="3"/>'+
  '<path d="M56 104 59 94H70L68 102Z" fill="#e94f37"/><path d="M130 117H170" stroke="#243f49" stroke-width="6"/>'+
  '<path d="M179 106Q191 86 212 94Q226 97 231 111Q203 99 181 112Z" fill="#76b5a6" stroke="#1b554f" stroke-width="2"/>'+
  '<path d="M179 72Q191 75 192 86" fill="none" stroke="#effbea" stroke-width="3"/>'+
  '<rect x="73" y="77" width="61" height="12" rx="6" fill="#263d49"/><path d="M78 82H128" stroke="#516476" stroke-width="2"/>'+
  // 车把、后视镜和车头灯
  '<path d="M166 57 178 54 183 72M182 57 177 34 171 30" fill="none" stroke="#23434a" stroke-width="3.4"/>'+
  '<ellipse cx="171" cy="31" rx="6.5" ry="5" fill="#86aaaf" stroke="#203c47" stroke-width="2.4"/>'+
  '<path d="M180 48Q193 42 200 51L198 64 180 64 174 57Z" fill="#4f988c" stroke="#215651" stroke-width="2"/>'+
  '<ellipse cx="198" cy="55" rx="5.5" ry="8" fill="#fff1b4" stroke="#233e42" stroke-width="2"/>'+
  '<path d="m209 54 9-1m-10 6 6 3" stroke="#dea93e" stroke-width="2.4"/>'+
  // 校服、背包和坐姿
  '<path d="M113 74 145 80Q151 81 152 88L153 108" stroke="#344f65" stroke-width="12" fill="none"/>'+
  '<path d="M145 106H157L164 111 163 115H145Z" fill="#cfdfd8"/>'+
  '<path d="M103 71Q101 79 113 79L140 83 146 108" stroke="#22394d" stroke-width="14" fill="none"/>'+
  '<path d="M108 76 143 81 149 104" fill="none" stroke="#bcded1" stroke-width="2"/>'+
  '<path d="M139 106Q145 109 150 106L161 111Q164 115 160 116H140Z" fill="#fff9ee" stroke="#233e49" stroke-width="1.9"/>'+
  '<path d="m111 30-4 11 11 5 6-14" fill="#dc9a67"/>'+
  '<path d="M111 35Q96 37 96 54L93 73Q103 80 123 74L127 53Q128 42 116 39Z" fill="#1d8b7e" stroke="#156a62" stroke-width="2"/>'+
  '<path d="M110 39 119 46 124 41 121 37Z" fill="#d9efdb"/>'+
  '<path d="M99 45Q89 35 82 44L74 63Q72 70 89 72L96 68 102 46" fill="#b95738" stroke="#8a402f" stroke-width="2"/>'+
  '<path d="M99 45Q116 39 113 59L106 70" fill="none" stroke="#793e2e" stroke-width="3"/>'+
  '<path d="M82 55 91 58 88 65 80 62Z" fill="#f1b359"/>'+
  '<path d="M117 48 137 61 161 57" fill="none" stroke="#14675e" stroke-width="13"/>'+
  '<path d="M116 46 138 59 160 55" stroke="#c3efdc" stroke-width="2.4" fill="none"/>'+
  '<ellipse cx="166" cy="57" rx="6.1" ry="4.9" fill="#ecab74"/>'+
  // 藏青色半盔，与头部一起保持向前的视线。
  '<ellipse cx="119" cy="26" rx="13" ry="14.2" fill="#f6bc85"/>'+
  '<path d="M131 22Q130 10 115 10Q100 13 104 28L108 34 114 32 116 24 125 21Z" fill="#273841"/>'+
  '<circle cx="115" cy="27" r="3" fill="#e8a476"/><circle cx="128" cy="27" r="1.45" fill="#1c3339"/>'+
  '<path d="M125 34q2 1 4-1" stroke="#995234" stroke-width="1.5" fill="none"/>'+
  '<g class="pxHelmet"><path d="M115 23Q116 37 124 39" stroke="#163042" stroke-width="2.3" fill="none"/>'+
  '<path d="M101 26Q99 7 118 6 133 6 135 22L118 21 112 27Z" fill="#192e52" stroke="#0f203c" stroke-width="2"/>'+
  '<path d="M106 18Q109 10 119 10" fill="none" stroke="#455e83" stroke-width="3.3"/>'+
  '<path d="m119 21 18 1" stroke="#10233d" stroke-width="3.3"/><circle cx="114" cy="22" r="2.2" fill="#9cb3c8"/></g></g></svg>'
}
export function turnWheels(wheels,t){
 const rotate='rotate('+t*1820+')'
 for(const wheel of wheels)wheel.setAttribute('transform',rotate)
}

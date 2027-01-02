import {handheld} from '../save-media.js'
const svg=shapes=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shapes+'</svg>'
const icons={
 flip:svg('<path d="M20 9a8.6 8.6 0 0 0-15-3L3 9m0-5v5h5m-4 6a8.6 8.6 0 0 0 15 3l2-3m0 5v-5h-5"/><circle cx="12" cy="12" r="2.5"/>'),
 back:svg('<path d="M20 12H4m7-7-7 7 7 7"/>'),
 weather:svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5m11 0L19 19"/>'),
 album:svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m3 17 4-4 4 3 5-6 5 6"/>'),
 tripod:svg('<rect x="5" y="3" width="14" height="8" rx="2"/><circle cx="12" cy="7" r="2"/><path d="m5 21 7-10 7 10m-7-10v9"/>'),
 tune:svg('<path d="M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>')
}
const guides={
 Stop:['全景清晰','f/5.6','f/1.4 大光圈'],
 Exposure:['−2 压暗','0','+2 提亮'],
 Warmth:['偏冷','自然','偏暖'],
 Contrast:['柔和','原景','鲜明'],
 Color:['淡雅','原色','浓郁'],
 Minute:['0','6','12','18','24 时']
}
const slider=(k,title,m,M,value)=>'<label class="fcScale" data-dial="'+k+'"><b>'+title+'</b><output id="mlVal'+k+'"></output><input type="range" id="ml'+k+'" aria-label="'+title+'" min="'+m+'" max="'+M+'" value="'+value+'">'+
 '<span aria-hidden="true" class="fcEnds">'+guides[k].map(label=>'<span>'+label+'</span>').join('')+'</span></label>'
const tab=(id,title)=>'<header><h2>'+title+'</h2><button type="button" class="fcClose" aria-label="收起'+title+'">×</button></header>'
export const panel=`<section id="meetLens" aria-label="校园相机" hidden>
 <div id="mlStage" aria-label="取景画面">
  <div id="mlBounds"><span id="mlGrid" hidden></span><i id="mlFocus" hidden></i></div>
 </div>
 <div id="mlTop">
  <button id="mlExit" aria-label="返回漫游">${icons.back}<span>漫游</span></button>
  <div id="mlCameras" role="group" aria-label="选择相机"><button data-camera="ccd">CCD</button><button data-camera="phone">手机</button><button data-camera="slr">单反</button></div>
  <div id="mlChips">
   <button id="mlWeather" title="仅改变相机里的光线" aria-label="时间和天气" aria-expanded="false">${icons.weather}<span>天气</span></button>
   <button id="mlPro" aria-expanded="false" title="调整曝光、白平衡和景深">${icons.tune}<span>专业</span></button>
  </div>
 </div>
 <div id="mlLabels">
  <select id="mlNames" aria-label="照片中的昵称"><option value="none">隐藏昵称</option><option value="all">全部昵称</option><option value="self">仅我的昵称</option><option value="others">仅同伴昵称</option></select>
  <button id="mlNpc" type="button" aria-pressed="false" aria-keyshortcuts="Shift+N" title="隐藏所有 NPC，保留自己和联机同学"><span>隐藏 NPC</span></button>
  <button id="mlInvite" hidden>邀请同学</button><button id="mlBreak" hidden>离开合影</button>
  <span id="mlStatus" aria-live="off"></span>
 </div>
 <div id="mlCount" hidden></div>
 <div id="mlWait" hidden role="status" aria-live="polite"><i class="littlePrint" aria-hidden="true"></i><span id="mlWaitText"></span></div>
 <div id="mlNavigate"><canvas id="mlMap" hidden width="288" height="288" role="img" aria-label="固定机位示意图，扇形是取景范围，箭头是你的位置和朝向"></canvas>
 <div id="mlStick" hidden aria-label="移动人物"><i></i></div></div>
   <div id="mlPose" hidden role="group" aria-label="调整自己的朝向">
   <button id="mlTurnLeft" title="向左转 15°" aria-keyshortcuts="Z">左转<kbd>Z</kbd></button>
   <button id="mlFace" title="让自己面向相机" aria-keyshortcuts="Y">面向镜头<kbd>Y</kbd></button>
   <button id="mlTurnRight" title="向右转 15°" aria-keyshortcuts="X">右转<kbd>X</kbd></button>
  </div>
  <div id="mlBottom">
  <div id="mlHint" role="status"></div>
  <div id="mlSaved" hidden><span id="mlSavedText"></span><button id="mlDownload">${handheld()?'保存':'下载'}</button></div>
  <div id="mlLine">
   <button id="mlFlip" hidden aria-pressed="false" aria-label="翻转到自拍">${icons.flip}<span>自拍</span></button>
   <div id="mlAdjust"><button id="mlFar" aria-label="拉远">−</button><button id="mlReset">1×</button><button id="mlNear" aria-label="拉近">＋</button></div>
   <select id="mlTimer" aria-label="倒计时"><option value="0">即拍</option><option value="3">3 秒</option><option value="5">5 秒</option><option value="10">10 秒</option></select>
  </div>
  <nav id="mlTools" aria-label="拍摄">
   <button id="mlShelf" title="${handheld()?'轻点打开图库，长按保存最近一张照片':'只保存在这台设备'}"><i>${icons.album}</i><span>图库</span></button>
   <button id="mlTripod" aria-pressed="false">${icons.tripod}<span>固定</span></button>
   <button id="mlSnap" aria-label="拍照" title="按 P 拍照"><i></i></button>
   <button id="mlMovie" aria-pressed="false"><i></i><span>录像</span></button>
   <button id="mlOptions" aria-expanded="false">${icons.tune}<span>取景</span></button>
  </nav>
 </div>
 <section id="mlTune" class="fcPanel" hidden aria-label="专业设置">
  ${tab('Tune','专业模式')}
  <div class="fcPair"><button id="mlSimple">切回简单</button><button id="mlDefaults">参数复位</button></div>
  <div class="fcPair" id="mlRecipes" role="group" aria-label="专业参数参考"><button data-shot="scene">风景</button><button data-shot="portrait">人像</button><button data-shot="group">合影</button><button data-shot="dusk">夕照</button></div>
  <p id="mlAdvice"></p>
  ${slider('Stop','光圈',0,7,0)}
  <div class="fcPair"><button id="mlAutoFocus">中心对焦</button><button id="mlLock" aria-pressed="false">锁定焦点</button></div>
  <p id="mlDistance"></p>
  ${slider('Exposure','曝光补偿',-20,20,0)}
  ${slider('Warmth','冷暖',-50,50,0)}
  ${slider('Contrast','对比度',-50,50,0)}
  ${slider('Color','饱和度',-50,50,0)}
  <p>点画面选焦点。光圈越大，焦点前后越虚。锁定后，移动取景框也会保持对焦距离。</p>
 </section>
 <section id="mlSky" class="fcPanel" hidden aria-label="时间和天气">
  ${tab('Sky','取景时光')}
  <div id="mlVista"><span id="mlLight"></span></div>
  <div class="fcPair"><input id="mlDate" type="date" min="1900-01-01" max="2100-12-31" aria-label="拍摄日期"><input id="mlTime" type="time" aria-label="时刻"></div>
  ${slider('Minute','时刻',0,1439,720)}
  <div id="mlHours" class="fcPair"><button data-hour="rise">日出</button><button data-hour="noon">正午</button><button data-hour="dusk">黄昏</button><button data-hour="set">日落</button><button data-hour="1320">夜晚</button></div>
  <div id="mlSeasons" class="fcPair"><button data-season="03-20">春</button><button data-season="06-21">夏</button><button data-season="09-22">秋</button><button data-season="12-22">冬</button></div>
  <div id="mlClimate" class="fcPair" role="group" aria-label="天气"></div>
  <div class="fcPair fcTwilight"><b>晚霞</b><span id="mlSunset"></span><button id="mlSkyAuto">自动</button></div>
  <div id="mlPalette" role="group" aria-label="晚霞色样"></div>
  <label>显示星空<input type="checkbox" id="mlStars"></label>
  <button id="mlOriginal">还原进相机时的光线</button>
  <p>只改变取景器里的光线，退出相机即恢复。</p>
 </section>
 <section id="mlSetup" class="fcPanel" hidden aria-label="取景设置">
  ${tab('Setup','取景设置')}
  <label id="mlPosition">手机镜头<select id="mlMode"><option value="walk">后置镜头</option><option value="front">自拍合影</option><option value="behind">第三人称</option><option value="peer">同伴视角</option></select></label>
  <label id="mlPerson" hidden>同伴<select id="mlPeer" aria-label="从谁的视角看"></select></label>
  <label>画幅<select id="mlRatio"><option value="auto">随屏幕</option><option value="1.3333333">4 ∶ 3</option><option value="1.5">3 ∶ 2</option><option value="1.7777778">16 ∶ 9</option><option value="1">正方形</option><option value=".75">3 ∶ 4</option><option value=".5625">9 ∶ 16</option></select></label>
  <label>九宫格<input id="mlThirds" type="checkbox"></label>
  <label>${handheld()?'拍完打开保存页':'同时下载照片'}<input id="mlDirect" type="checkbox"></label>
  <button id="mlCenter" hidden>让镜头对准我</button>
  <p id="mlSpec"></p>
  <p>照片和无声录像只存入当前浏览器的网页图库。换设备或清除数据前，请先保存到手机或电脑。</p>
 </section>
 <section id="mlGroup" class="fcPanel" hidden aria-label="邀请同学合影">
  ${tab('Group','请同学入镜')}
  <div id="mlFriends"></div>
  <button id="mlSend">发送邀请</button>
  <p>接受后共用机位和画幅。每人可以走动、按快门、录制和退出。成片只进自己的图库。</p>
 </section>
</section>
<aside id="mlRequest" hidden role="status"><span></span><button id="mlJoin">一起拍</button><button id="mlDecline">这次不了</button></aside>`

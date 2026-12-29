const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core')
const url=file=>pathToFileURL(path.resolve(file)).href
;(async()=>{
 let b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  const page=await b.newPage({viewport:{width:1840,height:1154},deviceScaleFactor:1,offline:true})
  const piece=(id,text)=>'<figure><img src="vp_'+id+'.jpg"><figcaption>'+text+'</figcaption></figure>'
  const head=fs.readFileSync('index.html','utf8').match(/<symbol id="badge"[\s\S]*?<\/symbol>/)[0]
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>江西省大余中学 · 双校区三维漫游</title><style>'+
    '*{box-sizing:border-box}body{width:1840px;margin:0;padding:42px 48px 38px;background:#f5f5ee;color:#153e37;font:24px "Microsoft YaHei",sans-serif}header{height:81px;display:flex;align-items:center;gap:23px}header svg{width:66px;height:66px}header .schoolInk{width:325px}header b{font:700 50px "STZhongsong","SimSun",serif;letter-spacing:6px}header span{font-weight:500;letter-spacing:4px;line-height:35px;border-left:2px solid #88a097;padding-left:24px}header small{margin-left:auto;color:#49675c;letter-spacing:.085em;font-size:22px}main,aside{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-top:26px}aside{margin-top:16px;grid-template-columns:repeat(4,1fr)}figure{margin:0;position:relative;border-radius:14px;overflow:hidden;height:481px;background:#093028}aside figure{height:247px}img{width:100%;height:100%;object-fit:cover}figcaption{position:absolute;bottom:0;left:0;right:0;font-weight:500;color:white;letter-spacing:.06em;font-size:26px;background:linear-gradient(transparent,#061d19d8);padding:58px 23px 18px}aside figcaption{font-size:22px;padding:37px 17px 14px}footer{margin-top:27px;padding-top:20px;border-top:1px solid #b8c6b7;color:#486057;display:flex;align-items:center;justify-content:space-between;font-size:21px}footer b{color:#1b5149}footer strong{letter-spacing:.18em;font-size:19px;color:#915738}</style>'+
    '<svg width="0" height="0" style="position:absolute">'+head+'</svg><header><svg><use href="#badge"/></svg><b><em class="schoolInk">江西省大余中学</em></b><span>双校区三维漫游</span><small>建桂街老校区　 /　庾岭大道新校区</small></header>'+
    '<main>'+piece('avenue','光华楼与第二实验楼')+piece('lesson','光华楼三层 · 303 教室')+'</main>'+
    '<aside>'+piece('congratulations','光华楼 · 校庆贺幅')+piece('reunion','百年校庆 · 东门')+piece('corridor','三楼外廊')+piece('archway','丽泽楼 · 穿堂与双梯')+'</aside>'+
    '<aside>'+piece('gateway','东大门')+piece('southcourt','图书馆与小亭')+piece('comingofage','新校区 · 成人礼')+piece('atgate','新校区 · 正门')+'</aside>'+
    '<footer><span><b>老校区</b>　进教学楼　→　光华楼 303　→　从楼下走起</span><strong>三维模型画面</strong><span><b>J</b>　影像视点　　 <b>C</b>　校庆布置　　 <b>E</b>　坐下或起身</span></footer></html>'
  fs.mkdirSync('captures',{recursive:true});fs.writeFileSync('captures/cover.html',require('./art/brand.cjs')(html))
  await page.goto(url('captures/cover.html'))
  await page.evaluate(async()=>{await document.fonts.ready;for(let img of document.images)await img.decode()})
  console.log(await page.evaluate(()=>[document.images.length,document.body.offsetWidth,document.body.offsetHeight]))
  await page.screenshot({path:'../outputs/大余中学·校园画面3.0.jpg',type:'jpeg',quality:94,fullPage:true})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

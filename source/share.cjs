const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),qrcode=require('qrcode-generator'),{pathToFileURL}=require('node:url')
const config=require('./release/channel.json'),link='https://'+(config.siteOwner||config.owner).toLowerCase()+'.github.io/'+config.repo+'/'
const dir=path.resolve('../outputs')
function code(path){
 const q=qrcode(0,'M');q.addData(link+path);q.make()
 return q.createSvgTag(6,24)
}
async function layout(){
 let b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
  let p=await b.newPage({viewport:{width:1440,height:1870},deviceScaleFactor:1,offline:true})
  await p.goto(pathToFileURL(path.join(dir,'大余中学·双校区漫游3.0.html')).href)
  await p.waitForSelector('#issue[open]',{timeout:60000})
  await p.setViewportSize({width:1440,height:1000})
  const click=s=>p.locator(s).click()
  await require('./people/sign.cjs')(p,'同学',2021)
  await click('#idNext');await p.fill('[name=nickname]','同学');await p.fill('[name=entry]','2021');await p.fill('[name=group]','6')
  await click('#idNext');await click('#idNext');await p.waitForSelector('#holding');await p.waitForTimeout(800)
  let down=p.waitForEvent('download')
  await click('#captureID');const saved=await down
  const photo=fs.readFileSync(await saved.path())
  if(Math.abs(photo.readUInt32BE(16)/photo.readUInt32BE(20)-1.44)>.003)throw Error('转屏后照片宽高比有误')
  const src='data:image/png;base64,'+photo.toString('base64')
  await saved.saveAs(path.join(dir,'校牌合影·老校区东大门.png'))
  await p.close()
  p=await b.newPage({viewport:{width:1260,height:1730},deviceScaleFactor:1,offline:true})
  const piece=(where,name,sub)=>'<div class="item">'+code(where)+'<b>'+name+'</b><span>'+sub+'</span></div>'
  await p.setContent(require('./art/brand.cjs')('<!doctype html><html lang="zh"><meta charset="utf-8"><title>江西省大余中学 · 校友共绘</title><style>header .schoolInk{width:272px}*{box-sizing:border-box}body{margin:0;background:#f4f2e7;color:#163e37;font-family:"Microsoft YaHei UI","PingFang SC",sans-serif}section{padding:58px 60px 52px}.label{display:flex;align-items:center;gap:16px;font-size:25px;letter-spacing:.17em;color:#a0432c;font-weight:700}h1{font:900 84px/1.24 STZhongsong,SimSun,serif;letter-spacing:.035em;margin:19px 0 29px}img{width:100%;display:block;border-radius:16px}h2{font-size:32px;margin:34px 0 9px}p{font-size:27px;color:#4a665d;line-height:1.7;margin:0}article{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin:33px 0 0}.item{padding:12px 8px 22px;background:#fff;text-align:center;border-radius:14px}.item svg{width:212px;height:212px;display:block;margin:auto}.item b{display:block;font-size:30px;color:#154d42;margin:2px 0 8px}.item span{color:#627269;font-size:22px}footer{font-size:22px;margin-top:31px;color:#65766d;letter-spacing:.03em}</style><body><section><header class="label"><em class="schoolInk">江西省大余中学</em> /　校友共绘</header><h1>带上校牌，回学校走走</h1><img src="'+src+'"><h2>从东大门进来，还记得教室在哪一层吗？</h2><p>领一张纪念校牌，收起后就能走。左手推摇杆，右手滑动看四周。<br>想留张合影，点校牌图标。右上角的「操作」随时能看。</p><article>'+piece('?play=3','进 3D 校园','老校区和新校区')+piece('rooms.html?v=6#A','老校区标房间','找楼、写下当年的班级')+piece('new-rooms.html?v=4','新校区标房间','点编号、填用途、存图')+piece('join.html#board','校友留言板','给老同学留几句话')+'</article><footer>校友制作 · 非官方校园复原　　保留在本机的纪念校牌，请用同一个浏览器打开。</footer></section></body></html>'))
  await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
  await p.locator('section').screenshot({path:path.join(dir,'手机扫码进校园.png')})
 }finally{await b.close()}
}
layout().catch(e=>{console.error(e);process.exitCode=1})

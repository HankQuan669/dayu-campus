const fs=require('node:fs'),esp=require('esbuild'),path=require('node:path'),{pathToFileURL}=require('node:url'),pw=require('playwright-core')
const mock=fs.readFileSync('app.js','utf8')+`
window.art={
 viewset:()=>shots, position:k=>positionShot(k,false),
 fortVisit:()=>fortVisit,
 jump:(id,f,unit,pitch=null)=>{let b=w.buildings.find(q=>q.id===id);if(b&&f){let r=b.levels[f-1].rooms.find(o=>o.index+1===unit);jump(r?roomPose(b,f-1,r):hallPose(b,f-1),false)}else jump(points.get(id),false);if(pitch!==null)foot.pitch=pitch;markDirty()},
 view:(x,z,yaw,pitch=0,y=null,fov=68)=>{if(!walk())jump(c.points[0],false);let h=y??floorY(w,x,z);Object.assign(foot,{x,z,level:h,y:h+eye,yaw,pitch,fov});current=null;guide=null;refresh()},
 look:(yaw,pitch=0,fov=68)=>{Object.assign(foot,{yaw,pitch,fov});markDirty()},
 fly:(x,z,yaw,pitch,d)=>{if(walk())overhead();focusMotion=null;Object.assign(air,{x,z,yaw,pitch,d});markDirty()},
 pose:()=>({...foot,loc:el('locationText').textContent,draw:viewer.r.info.render,air,travel:!!guide,guide:guide?.p?.name,sw:viewer.software}),
 route:(id)=>routeTo(null,points.get(id)),
 ensure:()=>({c:c.id,n:w.buildings.length,points:c.points.map(p=>p.id),err:!viewer}),
 still:()=>{viewer.frame(camera(),performance.now()/1000);drawHUD();dirty=false},
 time:i=>{clock.setPreset(i);refresh()},
 site:id=>loadSite(id),
 access:style=>roleAccess(w,{style}),
 session:()=>({c,w,viewer,foot,story:activeStory,points,guide,routeTo,washApproach,wrongSide,stallAt,stallSeat,buildings:w.buildings,moveBy,route3,enterPath,pose,jump,tickTrip,tickManual,advanceGait,drawHUD,stepY,roomPose,hallPose,inspectFloor,syncLevel,markDirty,camera,refresh})
}
`
function write(layout='classic'){
 if(!['classic','quick'].includes(layout))throw Error('请选择 classic 或 quick')
 // 只在本地预览的入口副本里放开默认快捷布局。正式构建不导入本文件。
 const quick=layout==='quick'
 const source=quick?mock.replace('review:!usePersonal','review:false'):mock
 if(quick&&source===mock)throw Error('预览入口的布局配置已变更')
 const file=quick?'captures/dev-quick.html':'captures/dev.html'
 const bundle=esp.buildSync({define:{__CAMPUS_BOARD__:JSON.stringify(require('./bulletin/content.cjs')())},loader:{'.svg':'text'},stdin:{contents:source,resolveDir:__dirname,loader:'js'},bundle:true,minify:false,legalComments:'none',charset:'utf8',write:false,format:'iife',target:['es2020']}).outputFiles[0].text
 // 手动从同一开发服务器打开两个布局时，测试偏好也分开保存。
 const js=bundle.replaceAll('dayu.control.v1','dayu.preview.'+layout+'.control.v1')
 if(js===bundle)throw Error('未识别漫游设置，停止生成调试页')
 const title=quick?'快捷布局':'经典布局'
 const code=fs.readFileSync('index.html','utf8').replace('<title>','<title>本地测试 · '+title+' · ').replace('<html ', '<html data-local-review ').replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8')+fs.readFileSync('floor.css','utf8')+fs.readFileSync('people/issue.css','utf8')+fs.readFileSync('people/fitting.css','utf8')+fs.readFileSync('people/mail.css','utf8')+fs.readFileSync('people/leaf.css','utf8')+fs.readFileSync('controls.css','utf8')+fs.readFileSync('afterClass/story.css','utf8')+fs.readFileSync('people/club.css','utf8')+fs.readFileSync('community/desk.css','utf8')+fs.readFileSync('bulletin/desk.css','utf8')+fs.readFileSync('bulletin/history.css','utf8')+['reply','grid-latin','grid-fang','manuscript'].map(k=>fs.readFileSync('community/'+k+'.css','utf8')).join('\n')).replace('/*APP*/',()=>js.replace(/<\/script/gi,'<\\/script'))
 fs.mkdirSync('captures',{recursive:true});fs.writeFileSync(file,require('./art/brand.cjs')(code.replace('</body>',()=>require('./bulletin/pictures.cjs').embed()+'</body>').replace('</head>',()=>'<style>'+require('./pocket/styles.cjs')+'</style></head>')))
 return file
}
async function run(fn,opt={}){
 let file=write(opt.layout)
 // 独立临时页面走签收和领牌，便于验证需要实际校牌的应用。任何调试入口都不参加发布。
 if(opt.enrol){
  const css=['meet/style','camera/style','camera/album','meet/note','pen/editor','people/album','community/leaflet','people/reader','postcards/desk'].map(k=>fs.readFileSync(k+'.css','utf8')).join('\n')
  const code=fs.readFileSync(file,'utf8').replace(' data-local-review','').replace('<head>',()=>'<head><style>'+css+'</style>')
  file='captures/dev-signed.html'
  fs.writeFileSync(file,require('./people/preface.cjs')(code))
 }
 let browser=await pw.chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:opt.width||1080,height:opt.height||661},deviceScaleFactor:1,offline:true,...opt.settings})
 if(opt.clock)await page.clock.setFixedTime(opt.clock)
 page.on('pageerror',e=>console.error('ERROR',e.stack));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,800))})
 const call=(k,...args)=>page.evaluate(([k,a])=>window.art[k](...a),[k,args])
 const wait=ms=>page.waitForTimeout(ms)
 const ready=()=>page.waitForSelector('#loading[hidden]',{state:'attached',timeout:45000})
 const shot=async (id,ms=86)=>{await call('still');await wait(ms);await page.screenshot({path:'captures/'+id+'.jpg',quality:92});console.log(id)}
 const click=id=>page.locator('#'+id).click()
 await page.goto(pathToFileURL(path.resolve(file)).href+(opt.hash||''))
 if(opt.enrol)await opt.enrol(page)
 await ready()
 if(!opt.liveClock)await call('time',0)
 console.log(await call('ensure'))
 await fn({browser,page,call,click,shot,wait,ready})
 }finally{await browser.close()}
}
module.exports={run,write}
if(require.main===module&&process.argv.includes('--quick')){
 run(async({page,shot,click})=>{
  await page.waitForSelector('body[data-pk="quick"] #pkPhone')
  await shot('quick')
  await click('pkOpenMap')
  await page.waitForSelector('#atlas[open]')
  await shot('quick-map',320)
  // 在这次隔离的浏览器里保存一次偏好，确认不写正式页和经典测试页的设置。
  await page.selectOption('#graphicsQuality','medium',{force:true})
  const isolated=await page.evaluate(()=>
   JSON.parse(localStorage.getItem('dayu.preview.quick.control.v1'))?.graphicsQuality==='medium'&&
   localStorage.getItem('dayu.control.v1')===null&&localStorage.getItem('dayu.preview.classic.control.v1')===null)
  if(!isolated)throw Error('快捷布局测试设置未隔离')
  console.log('PASS 快捷测试页设置独立保存')
 },{layout:'quick',hash:'#old/east'}).catch(e=>{console.error(e);process.exitCode=1})
}else if(require.main===module)run(async({page,shot,call,click,wait,ready})=>{
 await shot('air')
 await click('floors');await shot('levels');await click('visitNow');await shot('class',460)
 console.log(await call('pose'))
 await page.keyboard.press('h')
 for(let name of ['guang','li','ying','mei','library','east','sculpt','south','dining','class']){
  await call('jump',name);await shot(name)
 }
 await call('jump','li',4,3);await shot('classLi')
 await call('jump','ying',1,3);await shot('readingHall')
 await call('jump','mei',4);await shot('hall')
 let s=await page.evaluate(()=>{let b=art.session().buildings[0];return [b.stairs[0].x-1.06,b.hall]})
 await call('view',...s,0,.093);await shot('stairs')
 await call('site','new');await ready();await call('jump','westclass',3,2);await shot('modern')
}).catch(e=>{console.error(e);process.exitCode=1})

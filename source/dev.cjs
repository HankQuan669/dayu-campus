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
 time:i=>{time=i;viewer.setTime(i);refresh()},
 site:id=>loadSite(id),
 access:style=>roleAccess(w,{style}),
 session:()=>({c,w,viewer,foot,story:activeStory,points,guide,routeTo,washApproach,wrongSide,buildings:w.buildings,moveBy,route3,enterPath,pose,jump,tickTrip,tickManual,advanceGait,drawHUD,stepY,roomPose,hallPose,inspectFloor,syncLevel,markDirty,camera,refresh})
}
`
function write(){
 const js=esp.buildSync({stdin:{contents:mock,resolveDir:__dirname,loader:'js'},bundle:true,minify:false,legalComments:'none',charset:'utf8',write:false,format:'iife',target:['es2020']}).outputFiles[0].text
 const code=fs.readFileSync('index.html','utf8').replace('<html ', '<html data-local-review ').replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8')+fs.readFileSync('floor.css','utf8')+fs.readFileSync('people/issue.css','utf8')+fs.readFileSync('people/mail.css','utf8')+fs.readFileSync('controls.css','utf8')+fs.readFileSync('people/club.css','utf8')).replace('/*APP*/',()=>js.replace(/<\/script/gi,'<\\/script'))
 fs.mkdirSync('captures',{recursive:true});fs.writeFileSync('captures/dev.html',require('./art/brand.cjs')(code))
}
async function run(fn,opt={}){
 write()
 let browser=await pw.chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:opt.width||1080,height:opt.height||661},deviceScaleFactor:1,offline:true,...opt.settings})
 page.on('pageerror',e=>console.error('ERROR',e.stack));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,800))})
 const call=(k,...args)=>page.evaluate(([k,a])=>window.art[k](...a),[k,args])
 const wait=ms=>page.waitForTimeout(ms)
 const ready=()=>page.waitForSelector('#loading[hidden]',{state:'attached',timeout:45000})
 const shot=async (id,ms=86)=>{await call('still');await wait(ms);await page.screenshot({path:'captures/'+id+'.jpg',quality:92});console.log(id)}
 const click=id=>page.locator('#'+id).click()
 await page.goto(pathToFileURL(path.resolve('captures/dev.html')).href+(opt.hash||''));await ready()
 console.log(await call('ensure'))
 await fn({browser,page,call,click,shot,wait,ready})
 }finally{await browser.close()}
}
module.exports={run,write}
if(require.main===module)run(async({page,shot,call,click,wait,ready})=>{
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
 await call('site','new');await ready();await call('jump','westclass',3,4);await shot('modern')
}).catch(e=>{console.error(e);process.exitCode=1})

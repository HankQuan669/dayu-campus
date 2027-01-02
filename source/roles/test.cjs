const {chromium}=require('playwright-core'),p=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict'),{unzipSync,strFromU8}=require('fflate')
const base=process.env.ROLE_URL||pathToFileURL(p.resolve('../outputs/大余中学·校园角色卡.html')).href
const {get}=require('../rooms/build.cjs')
const {parseInterview,hints,normalize}=get('../roles/profile.js')
for(const [label,kit] of [['青色',0],['最新款 · 薄荷青',0],['白色藏青领',1],['老款 · 藏青领',1],['中间款 · 藏青袖',2],['白身藏青插肩袖',2],['白色红白条纹领',2]]){
 assert.equal(hints(parseInterview('校服：'+label).result).look.kit,kit,label)
}
const ai='【校园角色卡】\n昵称=青禾\n时期=高二\n校区=老校区\n地点=光华楼\n房号=A303\n站位=教室后排\n朝向=面向同学\n外形=女生，偏瘦\n发型=高马尾\n眼镜=圆框\n衣着=老校服\n随身物品=书包\n平时动作=看书\n靠近动作=挥手\n台词一=去操场吗？\n台词二=我先去拿书。\n补充=跳过\n公开范围=同意公开\n【结束】'
const cases=[['校区：新校区\n**位置**：丽泽楼北楼\n房间编号=XD502\n校服：薄荷青','new','eclass','XD502'],['| 昵称 | 某同学 |\n| 地点 | 古香樟 |','old','tree',''],['昵称=树\n地点：萤竹楼\n房号：C101','old','ying','C101'],['{"昵称":"梅","校区":"新校区","具体地点":"篮球场"}','new','court','']]
for(let [t,site,point,room]of cases){
 let a=hints(parseInterview(t).result)
 assert.deepEqual([a.site,a.point,a.room],[site,point,room])
}
async function test(){
 let b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'}),errors=[]
 fs.mkdirSync('../test-images',{recursive:true});fs.mkdirSync('../tmp',{recursive:true})
 try{
 for(let w of [390,320,1080]){
  let page=await b.newPage({viewport:{width:w,height:895},hasTouch:w<600,isMobile:w<600,offline:base.startsWith('file:')})
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  page.on('request',r=>{if(r.url()!==base&&/^https?:/.test(r.url()))errors.push('unexpected '+r.url().slice(0,90))})
  const $=id=>page.locator(id),hit=s=>w<600?$(s).tap():$(s).click(),val=s=>$(s).inputValue(),pic=async s=>{await page.waitForTimeout(220);await page.screenshot({path:'../test-images/role-'+w+'-'+s+'.jpg',quality:90,fullPage:true})}
  const fits=async()=>{let m=await page.evaluate(()=>document.body.scrollWidth-innerWidth);assert(m<=1,'overflow '+w+' '+m)}
  await page.goto(base)
  await hit('#next');assert((await $('#alert').textContent()).includes('昵称'))
  await hit('#askAI');await $('#reply').fill(ai);await hit('#useAI')
  assert.equal(await val('#name'),'青禾');assert.equal(await val('#kit'),'1');assert.equal(await val('#scope'),'0')
  assert.deepEqual(await $('#kit option').allTextContents(),['老款 · 藏青领','中间款 · 藏青袖','最新款 · 薄荷青'])
  const kit=w===1080?1:w===390?0:2
  await $('#kit').selectOption(String(kit))
  await fits();await pic('a')
  await hit('#next');await fits()
  assert.equal(await val('#room'),'A303');assert.equal(await val('#spot'),'2')
  await $('#unit').fill('xa303');await hit('#find');assert.equal(await val('#site'),'new');assert.equal(await val('#room'),'XA303')
  await hit('.frontCell[data-id=XA502]');assert.equal(await val('#room'),'XA502')
  await $('#unit').fill('A303');await hit('#find');await pic('b')
  await hit('#next');await fits()
  assert.equal(await val('#greet'),'4');assert.equal(await val('#idle'),'1')
  await hit('#meet');await pic('c')
  await hit('#next');await fits();await hit('#extras summary');await hit('#picOK')
  let data0=await page.evaluate(()=>{let c=document.createElement('canvas');c.width=1800;c.height=1200;c.getContext('2d').fillRect(0,0,880,515);return c.toDataURL().split(',')[1]})
  await $('#files').setInputFiles({name:'SYNTHETIC-test.png',mimeType:'image/png',buffer:Buffer.from(data0,'base64')})
  await $('#thumbs img').waitFor()
  assert.equal(await $('#thumbs img').evaluate(i=>i.naturalWidth),1440)
  await pic('d')
  const down=page.waitForEvent('download');await hit('#send')
  const zip=await down;const data=unzipSync(fs.readFileSync(await zip.path()))
  assert.equal(Object.keys(data).length,4)
  const role=JSON.parse(strFromU8(data['角色.json']))
  assert.equal(role.look.kit,kit)
  assert.throws(()=>normalize({...role,look:{kit:3}},true),/校服/)
  assert.equal(role.scope,0);assert.equal(role.look.glasses,2);assert.equal(role.place.room,'A303')
  assert(data['参考图/01.jpg'][0]===255)
  assert(!JSON.stringify(role).includes('同意公开'))
  const dir='../tmp/role-demo.zip';await zip.saveAs(dir)
  await page.reload();await $('#read').setInputFiles(dir)
  await page.waitForFunction(()=>document.querySelector('#name').value==='青禾')
  assert.equal(await val('#kit'),String(kit))
  assert.equal(await val('#room'),'A303');assert.equal(await val('#scope'),'0')
  console.log('PASS role',w,'ZIP image and private setting, AI, steps and reload')
  await page.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
test().catch(e=>{console.error(e.stack);process.exitCode=1})

const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const target=pathToFileURL(path.resolve('../outputs/大余中学·双校区漫游3.0.html')).href
const samples=require('./people/samples.json')
const source=require('esbuild').buildSync({entryPoints:['people/profile.js'],bundle:true,write:false,format:'cjs'})
const check={exports:{}}
new Function('module',source.outputFiles[0].text)(check)
const {appearance,choices}=check.exports
const order=Object.keys(samples.index)
let cells=0
for(const k of order){assert.equal(samples.index[k],cells);cells+=choices[k].length}
assert(cells<=samples.rows*samples.cols)
assert(Buffer.from(samples.image.split(',')[1],'base64').length<65536)
assert.equal(choices.hair[2],'寸头');assert.equal(choices.hair[9],'平头短发')
assert.equal(appearance({hair:131}).hair,9);assert.equal(appearance({}).width,50)
assert.equal(appearance({hair:1,kit:1,style:1,build:20,skin:2}).build,20)
async function main(){
 fs.mkdirSync('test-images',{recursive:true})
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:800},reducedMotion:'reduce'})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(target)
  await require('./people/sign.cjs')(p,'初一',2019)
  const click=s=>p.locator(s).click()
  const tab=i=>click('.fitTabs button:nth-child('+(i+1)+')')
  const change=(k,i)=>click('[data-look="'+k+'"][data-n="'+i+'"]')
  const selected=(k,i)=>p.locator('[data-look="'+k+'"][data-n="'+i+'"][aria-pressed=true]').count()
  const pixels=()=>p.locator('#personView').evaluate(e=>e.toDataURL('image/jpeg',.7))
  await tab(1);await change('hair',2);const short=await pixels();await change('hair',9)
  assert.notEqual(await pixels(),short)
  await click('.fitTools button:first-of-type');assert.equal(await selected('hair',2),1)
  await change('hair',9);await tab(0);assert.equal(await p.inputValue('#idHair'),'9')
  await tab(2)
  for(const [k,i] of Object.entries({shape:2,brow:3,eyes:2,nose:1,mouth:3})){
   const before=await pixels()
   await change(k,i);assert.notEqual(before,await pixels(),k)
  }
  await tab(3)
  for(const k of ['spacing','width','eyeSize','chin'])await p.fill('[data-look="'+k+'"]','60')
  await tab(4);await change('bag',1);await change('glasses',5)
  await tab(5);await change('action',7)
  for(const [width,height] of [[1280,800],[390,670],[320,526],[736,351],[873,460]]){
   await p.setViewportSize({width,height})
   for(const i of [0,1,2,3,4,5]){
    await tab(i)
    const check=await p.evaluate(()=>{
     const $=s=>document.querySelector(s)
     const good=s=>{const r=$(s).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.width>30&&r.height>25}
     return [good('#idNext'),good('#personView'),good('#faceClose'),$('.fitBody').scrollWidth<=$('.fitBody').clientWidth+1,$('#issue').scrollHeight<=$('#issue').clientHeight+1]
    })
    assert(check.every(Boolean),width+' tab '+i+' '+check)
    if(width===390||width===1280||width===320&&i===4||width===736&&i===2)await p.screenshot({path:'test-images/fit-'+width+'-'+i+'.jpg',quality:95})
   }
  }
  await p.setViewportSize({width:1024,height:770})
  await click('#idNext');await click('#idBack')
  await tab(3);assert.equal(await p.inputValue('[data-look=width]'),'60')
  await tab(2);assert.equal(await selected('mouth',3),1)
  await click('.fitTools button:last-child');assert.equal(await selected('mouth',0),1)
  await tab(0);assert.equal(await p.inputValue('#idHair'),'0')
  assert.deepEqual(errors,[])
  console.log('PASS 52 个实景小样、五官微调、撤销还原、上一步、五种窗口与固定预览')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

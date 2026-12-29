const assert=require('node:assert/strict')
const fs=require('node:fs')
const {run}=require('./dev.cjs')
run(async({page,click,call})=>{
 await call('jump','track')
 await click('perspective')
 const frames=await page.evaluate(()=>{
  const {foot,tickManual,advanceGait,camera,viewer}=art.session()
  const key=(code,down)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
  const frames={}
  function frame(name,n){
   for(let i=0;i<n;i++){
    const {x,z}=foot
    tickManual(.01,performance.now())
    advanceGait(.01,foot,x,z)
   }
   const view=camera()
   viewer.frame(view,1)
   const {weight,run,flight,landing,phase}=view.follow
   viewer.avatar.root.traverse(o=>{
    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(name+' invalid transform')
   })
   const image=viewer.r.domElement.toDataURL('image/jpeg',.92)
   frames[name]={weight,run,flight,landing,phase,image}
  }
  frame('idle',2)
  key('KeyW',true);frame('walk',17)
  key('ShiftLeft',true);frame('run',19)
  key('Space',true);key('Space',false)
  frame('rise',12);frame('peak',15);frame('fall',15)
  key('KeyW',false);key('ShiftLeft',false)
  frame('land',21);frame('rest',45)
  return frames
 })
 for(const [name,f] of Object.entries(frames)){
  fs.writeFileSync('captures/gait-'+name+'.jpg',Buffer.from(f.image.split(',')[1],'base64'))
  delete f.image
  console.log(name,...Object.values(f).map(x=>x.toFixed(2)))
 }
 const {idle,walk,run,rise,peak,fall,land,rest}=frames
 assert.equal(idle.weight,0)
 assert(land.landing>.6&&land.landing<.85)
 assert(walk.weight>.8&&walk.run===0&&run.run>.9&&run.phase>walk.phase)
 assert(rise.flight>0&&rise.flight<peak.flight&&Math.abs(peak.flight-.5)<.02&&fall.flight>peak.flight)
 assert(rest.landing===0&&rest.weight===0)
})

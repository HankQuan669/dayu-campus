const {run}=require('./dev.cjs'),assert=require('node:assert/strict')
run(async({page,call,ready,wait,shot})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const site of ['old','new']){
  if(site==='new'){await call('site','new');await ready();await call('time',0)}
  const seats=await page.evaluate(()=>{
   const {w,viewer}=art.session()
   let data=Object.entries(w.repeats).filter(([k,v])=>v.books?.length)
   let q=data.find(([key,v])=>key.startsWith(w.data.id==='old'?'@li-':'@新校区-')&&v.o[1]<1&&v.books.some(r=>r.up))||data[0]
   let ids=new Set(data.flatMap(([k,v])=>v.books.map(r=>r.id)))
   let b=q[1].books.find(r=>r.up)
   return [q[0],data.length,ids.size,b,viewer.context.materials.books.map.image.width]
  })
  console.log(site,seats)
  const [key,n,count,{at:[x,y,z],a},size]=seats
  assert.equal(count,16)
  let yaw=Math.PI/2+a
  await call('view',x+.385*Math.cos(a),z-.385*Math.sin(a),yaw,-.807,y-1.25,47)
  if(site==='old')await page.keyboard.press('h')
  await shot('books-'+site+'-near',330)
  await call('view',x+.37*Math.cos(a),z-.37*Math.sin(a),yaw,-.953,y-1.018,64)
  await shot('books-'+site+'-desk',230)
  await call('view',x+.25*Math.cos(a),z-.25*Math.sin(a),yaw,-.27,y-.914,74)
  await shot('books-'+site+'-class',210)
 }
 assert.deepEqual(errors,[])
 console.log('PASS desktop old+new volumes')
},{width:1080,height:690})

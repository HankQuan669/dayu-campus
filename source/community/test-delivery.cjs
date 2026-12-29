// Test traffic, including smoke checks on Pages, must never deliver an actual letter.
const assert=require('node:assert/strict')
const {receiptFor}=require('./reader.cjs')
const {origin,formId}=require('./service.json')
module.exports=function mockDelivery(page){
 const state={sent:[],relayed:[],acceptSpare:false,candidates:[],entries:[],fail:'',errors:[]}
 const backup=page.route('https://formspree.io/**',async route=>{
  try{
   const req=route.request()
   assert.equal(req.url(),'https://formspree.io/f/'+formId)
   assert.equal(req.method(),'POST')
   for(const k of ['authorization','cookie','referer'])assert(!req.headers()[k])
   const form=new URLSearchParams(req.postData())
   assert.deepEqual([...form.keys()],['message'])
   const token=form.get('message')
   receiptFor(token)
   state.relayed.push(token)
   await route.fulfill({json:{ok:state.acceptSpare},headers:{'Access-Control-Allow-Origin':'*'}})
  }catch(e){state.errors.push(e.message);await route.abort()}
 })
 const primary=page.route(origin+'/**',async route=>{
  try{
   const req=route.request()
   if(req.url()===origin+'/api/board'&&req.method()==='GET'){
    return route.fulfill({json:{schema:'dayu.board.1',entries:state.entries,more:false},headers:{'Access-Control-Allow-Origin':'*'}})
   }
   const packet=req.url()===origin+'/api/submit'?JSON.parse(req.postData()):null
   const token=packet?packet.envelope:req.postData()
   if(packet){assert.equal(packet.allow,true);assert(!('contact' in packet.note));state.candidates.push(packet.note)}
   else assert.equal(req.url(),origin+'/api/deliver')
   assert.equal(req.method(),'POST')
   for(const k of ['authorization','cookie','referer'])assert(!req.headers()[k])
   assert.match(req.headers()['content-type'],/^text\/plain/i)
   const receipt=receiptFor(token)
   state.sent.push(token)
   if(state.fail==='offline')return route.abort()
   if(state.fail==='timeout')await new Promise(resolve=>setTimeout(resolve,8500))
   if(state.fail==='blocked')return route.fulfill({status:403,headers:{'Access-Control-Allow-Origin':'*'}})
   const json={schema:'dayu.received.1',published:!!packet&&state.publish===true,receipt:state.fail==='wrong'?'DY-0000000000000000':receipt,received:Date.now()}
   await route.fulfill({status:state.fail==='busy'?429:200,json,headers:{'Access-Control-Allow-Origin':'*'}})
  }catch(e){state.errors.push(e.message);await route.abort()}
 })
 state.ready=Promise.all([backup,primary])
 state.check=async (token,receipt)=>{
  assert.deepEqual(state.errors,[])
  assert.equal(await receipt.innerText(),receiptFor(token))
 }
 return state
}

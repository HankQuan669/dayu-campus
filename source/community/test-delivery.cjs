// Test traffic, including smoke checks on Pages, must never deliver an actual letter.
const assert=require('node:assert/strict')
const {receiptFor}=require('./reader.cjs')
const {origin}=require('./service.json')
module.exports=function mockDelivery(page){
 const state={sent:[],candidates:[],entries:[],fail:'',errors:[]}
 state.ready=page.route(origin+'/**',async route=>{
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
   const json={schema:'dayu.received.1',published:!!packet&&state.publish===true,receipt:state.fail==='wrong'?'DY-0000000000000000':receipt,received:Date.now()}
   await route.fulfill({status:state.fail==='busy'?429:200,json,headers:{'Access-Control-Allow-Origin':'*'}})
  }catch(e){state.errors.push(e.message);await route.abort()}
 })
 state.check=async (token,receipt)=>{
  assert.deepEqual(state.errors,[])
  assert.equal(await receipt.innerText(),receiptFor(token))
 }
 return state
}

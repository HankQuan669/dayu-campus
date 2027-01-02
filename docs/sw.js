// On Pages, only cache this project's own standalone shell. Never cache third-party tiles or personal files.
const id="dy-campus-4245a719ecab64483627e45c-df4fb51deca129dc4431f1529091e4088b3871430f29b36d93c84426970b3a03"
const revision=Number('1798808279136')
const prefix=id.slice(0,id.lastIndexOf('-')+1)
const index=new URL('index.html',self.registration.scope).href
const parts=[["standard-00.bin","14e8d8c7f371375db27131e0231d0f06d61e72fba26f5a563409f71354b4d9f5"],["standard-01.bin","4db72cf5385c163f5f5981423127ff0c28b7922ed6e927f5b29c2ed121ac09bd"],["standard-02.bin","0889b99b5e0f71e5663c6d90ef0dc5e7483a5c6d73b29de345d3f2d24ff7c737"],["standard-03.bin","ffdbe19b5e26bb39d2c4eb74008038dd71deb417a6786aea92b941c74f271b62"],["standard-04.bin","ead09e110dc6b86878165175ac538eb84ef9500bc9e825a9027fd634e3858d20"],["standard-05.bin","d067a8ef4fae5724ec84855396be190a6d13222ffeda23f10b30fc33027fed2b"],["standard-06.bin","596eab84677770fb1964791d9127c7acf5089110e9e371bf4f0c1baea857b76c"],["standard-07.bin","53c01161bf1e1ee1ae40f1578f237f26686bee03f5adc232eb5a1bee1f30948e"],["standard-08.bin","67f1ca563e9bed6f295faa9fc76f8cbab021617a94972812a4b9b7012e282157"],["standard-09.bin","787f9a2b0742e9dcf378377294ef11b2cef9c392ed88ba5113f2e0ee70b0c231"],["standard-10.bin","faef559e4a67e1c05908534282bbcf887f8980d5420558cdf3f8d0bddeddb0c0"],["standard-11.bin","eaf825bfd19a5736fbf72c04a73e436801bf60336fa5bb639a16f092c4a1ae53"],["standard-12.bin","1fe83ca81a915c5f59fd38707e7d60832492a0f914ae64333782d70e025468ef"],["standard-13.bin","9343bf9553f2152c8879d669501f5561f43500107e69faf91e46f9c86db9730d"],["standard-14.bin","58bead53c705d380e91521bf27c3a7d5527d5b905aae059fbb0960ee2871e0bf"],["standard-15.bin","f5927f381d2081e2e0420d97d870c760f4608a7c1800be4380adb5d48fc7e354"],["standard-16.bin","5f81ebe8501b068689bd2ef4dccf0cb670f5b7481b17f93f63b71a32b739398b"],["standard-17.bin","cba4fe24f97cf4eedbd66fadd125216f452da2ef83a867fd1dd89870d94e7864"],["standard-18.bin","16cfb5c050bce73d14282900c5cb037c603f450d6654dc0a5e779e61d73bc613"],["standard-19.bin","57544075d2d2fe7f097b7cb7789beff0488362a3f3896f178040b30b4090fa06"],["standard-20.bin","82ff9235e66249c1a8620604ebfd6eb95ef81ee1d1075d78e29f17c8dff7712c"],["standard-21.bin","0b8b34aea132ff3141155b7ec742a0405f5441b95ea0b82b49400a6d43288efb"],["standard-22.bin","ed05f6624a4257e3e440278d4cb82079f760d37d3a2cf492412bdf90d2d2ba26"],["standard-23.bin","68acd4746255de279388c4f3df276b952efbca36677357c346bac9945e1ca6c6"],["standard-24.bin","5c4622d678d0d6dd86f92c1530718238f3cf4524e150026c056e75046014ad63"],["standard-25.bin","3bf6706bef1e83cc8bbfc0cde480f8765e8163c8489bb17a3f561ad973d0bec3"],["standard-26.bin","d89913acadb5cd04903b6716c6b475cd5e7d6a55f4a716fbaaff077134b61f5f"],["standard-27.bin","948289292872effe1fa02b4946d6f712b0278d199d513e00425acf643e4d2bb1"],["standard-28.bin","d76f16afbad6798c2bbfd87bec08db018bb72680715c404e2e46eb8499a6c922"],["standard-29.bin","79c11d87b9a37fc0e1b25921ea272e79be4de4c54cf4e993f4976ec8c1d685cb"],["standard-30.bin","aa80e199aea2d724e39a48741f73b2c2946e90fd11070d351a31fc54a3db7a54"],["standard-31.bin","2f525064612332cfa2d9887f8208bd5a28f3716ab366a1d330618dd5e5b55ff8"],["standard-32.bin","1aa27b2b02971de6f7fa57843a5137d39e02fc1e89afe7c4a30e9f9ca090eaf8"],["standard-33.bin","9fec1ac6d1887167f65cd8e91cc346695b48e5105b2b36afae4c76218cfebfde"],["standard-34.bin","9fb6027812cb7169ae3ca3382be3b8d61062af7114e950ad2aa41f9a81ccd651"],["standard-35.bin","11be27c14110804fc8763f644aee3cc6a916a95f9cafea767af581d045b7c410"],["standard-36.bin","69f4826b7a3352c3807f9fabb6c21b98f4ba868e51a2925946f7cd05bc2c3037"],["standard-37.bin","c617db5218a3fbcab2f363f2555d884ed0f910f751bf6a920ce45c8bb159a140"],["standard-38.bin","9587f63c08ec0e7ce41885f8bd73caf1fae9f7a7a0cbdd1fd1c47cfb0b9f03bd"],["standard-39.bin","9531621ecbd541d3840eb2d137f17db32eee3b37798712e83d5eccad785aa09f"],["standard-40.bin","b085c2df32314749f61ce9ef4ea70366b91c6b1fad3223e6973d67dffc155563"],["standard-41.bin","83fe62e408e99a45999daa0cb96784fd93b7bc36b594334f54e155559bbac0a1"],["standard-42.bin","9c756c96f9f4b5eea57b4153c1909f6ed7bbe30b04021f1fd5cdfc0187a285c2"],["standard-43.bin","f8d230583d0029a731725ec345bfd78e9f38853434ab440f6c65c3e5c89e6a33"],["standard-44.bin","853893fa425397401cbc0ed06cd51fee5f69f94d78086e63e8588cb2ebd3973d"],["standard-45.bin","a9ca490a13abdaa9e91849fd9c1a8db7484e8a9a288e1fff5f3622d4b5102497"],["standard-46.bin","ab231ff881770da6ff24cba938edf17f29d79feefdca0c2362b0500c0a784f02"],["standard-47.bin","5f6427fecef868372b8c6e2d7919816bc668d58bc332fe53b3a3cd95970279c6"],["standard-48.bin","749947a378174d85b56e57e62f72c54d9b6daf66b481621694813c5249d1535c"],["standard-49.bin","dad6d8a9469b24dace820ef86db05aee0798927adb683107d9e02f3e5c8e405c"],["standard-50.bin","db9e472101a50a32990ef830dd85e924cdf4e76bb2e3f01ef2572d4d9bdff4cb"],["standard-51.bin","de29e4bd4bf68215c71f562b0daacf368dc84fa6d0d5be29d35468bdd7c87a7a"],["standard-52.bin","283cdabd627304702c2bdbe3716a080980b6cfe2464ca2cadea0e7eca5dcc714"],["standard-53.bin","b4f95bb9052e82d75ac0182c59f1867dac46da59eeab79ef885376ac2ea2af43"],["standard-54.bin","2ae8589bdcbe6a3d8075359ee03d7c3277de0c95738b21b75fa4584f4c5d5545"],["standard-55.bin","398b7150714cad7a002667fcc8545581c67023c1c8009c8699a529ddcfa95b21"],["standard-56.bin","cd4a257507d39b66081662a9faf68568afdae8e590018fca6eef47da42d34944"],["standard-57.bin","5950a5a659346511ecaece281ec25653498e44778904fccf028bd12766be3855"],["standard-58.bin","c766984680921ad6e00697ed1f959f1b121a3e090437a860738ddef0eae19b85"],["standard-59.bin","6f1755408f26f1f4806c6e6fcd3a645c36b771a4f3e05478c90baf571d0510ca"],["standard-60.bin","25cae6dd97b3d4a034d0df73462b5b24077ee2da4357d45d9469f542e0ef6b56"],["standard-61.bin","c461bb51e77b2c930cf8f9cd58896b4a3303393588d672a77dce595c8ce505a0"],["standard-62.bin","892c4770e62a0ace5eda991f2011ed14bfbb5456c967f4edbc349a2e860bc237"],["standard-63.bin","f08f22cd009cf93f858b88b6e7a5ad9498993a6957b555f58a67246e74d5649a"],["standard-64.bin","fb8cb1be9847f39f5ac35514d858fc74cb81e6a5a0f76b3b59daed23db2a33c5"],["standard-65.bin","fbaae82a0dc4fae6e98311184c400e2b0111735189ca76affb49cbbce64829d1"],["standard-66.bin","d9d6b04c5b790f9e9bba40913a0f103147f44060f33cb42f67bed27559d1a0c0"],["standard-67.bin","00f86c4798cc8d1caaa1d69c50840dc155ac79f9b95721ccbaf50574812c6029"],["standard-68.bin","62dea5b62d0c5107a7bf9f8172a0cd3b1686e8bfb14f65d9de4936e8566a17d8"],["standard-69.bin","58b245bf66ec8099e287b5f9b2f181c57a2bde8c89de0a6a295adbcdb9b7dc80"],["standard-70.bin","899593b98ba8285c607515b3817f20197b2eefbfea8539f5832b80df25a1a819"],["standard-71.bin","f31262652aee362d0271d0cfdc49ea4766b14757848f69f56fd5db0bcf5a023f"],["standard-72.bin","76cf4b45eb10352737143fcb55699003d6d5602b7489037a225276108ebd8454"],["standard-73.bin","405b7654400d271296c735e1c1971ae2f58f1671e1dcc6ec7aa410f8f0615d7b"],["standard-74.bin","2dc0511f6c870fc3f6bc2ef49d240105575994f09cb9dbb84d420897d9dbd98c"],["standard-75.bin","6e8e894c276e19faf94d0d932d75614e909022a780eb4011c30f3733ef9d8b58"],["standard-76.bin","5faa7dbc01ea03c624057ba3abcf3df07e4dd2b3fd895b5e52c6ba8564a9dbb4"],["standard-77.bin","fc5bf62ecd3dbc2c9f32ad7b52441912df42b11d874fd0eb821f7cd5aee867ff"],["standard-78.bin","ecccebe8b93caf857610e43f6b9d1c0cf0d20525915cbb7d09a7ae363c09e827"],["standard-79.bin","7d2e966b832b8b9ef2781a7714712b5ccda0bb200507d6823131eb50194c44bd"],["standard-80.bin","52259320ad18e397cbaecb64732005f55a52c8b0051734c009d8b78af1fa7c8b"],["standard-81.bin","96089aa25923056dcbf13aec9d1331dc11ab94bc2ca482040b3cd3b4ad8891b4"],["standard-82.bin","9b3c5f1fd1c5658eec9d90327d2052e4870fa5ab63795c01d65735277cf909c5"],["standard-83.bin","1fea84e540f4c5c3f0121c23321a570c2d6580c9e7e7b85b65d294bb4a5644df"],["standard-84.bin","de9e880db27af44bf32b96be87a452958421b829096a6da012db2148f3375311"],["standard-85.bin","cd33721e8bc85ea5af94e8d6eda0b49b74157651e3c8daa1cff95a7b691bd845"]]
const trust={"origin":"JelsonWang/dayu-campus/main","key":"MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE744cDmFUY10Q6HQJMSLlcDOLieLKs/R4W5Tr/o/U+Yha5j55UzS762wvV4TR16lq/V2fO9JhmQOh0dAiQj8yLA==","hash":"ce6b8819e5ee6644165d57f75104f3aa2b3afc98fbf93120a3492c28e064b655"}
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
let publicKey
async function verifiedNext(ticket){
 const {payload,signature,entry}=ticket
 if(!trust||typeof payload!=='string'||payload.length>16000||typeof signature!=='string'||signature.length>256||
    !Number.isSafeInteger(entry?.bytes)||entry.bytes<1||entry.bytes>48*1024*1024||!/^[a-f0-9]{64}$/.test(entry.sha256)||
    typeof entry.signature!=='string'||entry.signature.length>256)return
 if(!publicKey)publicKey=await crypto.subtle.importKey('spki',raw(trust.key),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 const valid=(signature,data)=>crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,raw(signature),data)
 const data=raw(payload)
 if(!await valid(signature,data))return
 const m=JSON.parse(new TextDecoder().decode(data))
 if(m.schema!=='dycampus.1'||m.origin!==trust.origin||!Number.isSafeInteger(m.revision)||m.revision<=revision)return
 const proof=new TextEncoder().encode(['dycampus.entry.1',payload,entry.bytes,entry.sha256].join('\n'))
 if(await valid(entry.signature,proof))return {...entry,revision:m.revision}
}
const isCampus=k=>k.startsWith(prefix)&&k!==id&&/^[a-f0-9]{64}$/.test(k.slice(prefix.length))
async function previous(){
 for(const key of (await caches.keys()).reverse().filter(isCampus)){
  const res=await caches.match(index,{cacheName:key})
  if(res&&await matches(res,key.slice(-64)))return res
 }
}
async function matches(res,hash,size){
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return false
 const bytes=await res.clone().arrayBuffer()
 return (!size||bytes.byteLength===size)&&await digest(bytes)===hash
}
async function verify(res){
 if(!await matches(res,id.slice(-64)))throw Error('页面和缓存脚本版本不同')
}
let checked=false
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(id),saved=await cache.match(index)
 if(saved){
  await verify(saved)
  checked=true
 }else if(!await previous()){
  // 直接访问单文件时没有分段预存。已有旧版时等用户自行补齐，避免浏览器更新脚本就下载整包。
  const portable=new URL('dayu-campus.html',self.registration.scope)
  portable.searchParams.set('v',id.slice(-16))
  const res=await fetch(portable,{cache:'reload',credentials:'omit'})
  await verify(res)
  await cache.put(index,res)
  checked=true
 }
 await self.skipWaiting()
})()))
async function compact(){
 const saved=await caches.match(index,{cacheName:id})
 if(!saved)return
 if(!checked)await verify(saved)
 checked=true
 const keys=await caches.keys()
 await Promise.all(keys.filter(isCampus).map(k=>caches.delete(k)))
 const bucket='dayu-verified-parts-v1'
 if(!keys.includes(bucket))return
 // 只释放已经由完整离线页取代的同一版标准分段。保留轻量版、未完成的新版与其他站点的缓存。
 const cache=await caches.open(bucket)
 await Promise.all(parts.map(async ([file,hash])=>{
  const key=new URL('mobile/'+file,index).href
  const res=await cache.match(key)
  if(res?.headers.get('X-Dayu-Hash')===hash)await cache.delete(key)
 }))
}
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await compact().catch(()=>{})
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data?.type==='dy:offline-ready'&&e.data.revision===revision)e.waitUntil(compact().catch(()=>{}))
})
// 只在重新进入时查版本。慢网、离线和发布不同步时仍可打开已核验的校园。
// 校验清单、所属频道和与清单绑定的网页签名。CDN 尚未同步时继续用本地校园。
async function enter(request,saved){
 if(!revision||!trust)return saved||fetch(request)
 if(!self.navigator.onLine)return saved
 const controller=new AbortController()
 let timer=setTimeout(()=>controller.abort(),1400)
 const get=url=>fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'})
 try{
  const channel=new URL('channel.json',index)
  channel.searchParams.set('t',Math.floor(Date.now()/30000))
  const res=await get(channel)
  if(!res.ok)return saved
  const text=await res.text()
  if(text.length>20000)return saved
  const next=await verifiedNext(JSON.parse(text))
  if(!next)return saved
  clearTimeout(timer)
  timer=setTimeout(()=>controller.abort(),4500)
  const fresh=new URL(index)
  fresh.searchParams.set('rev',next.revision)
  const page=await get(fresh)
  return await matches(page,next.sha256,next.bytes)?page:saved
 }catch{return saved}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const r=e.request,url=new URL(r.url)
 url.search='';url.hash=''
 if(r.mode!=='navigate'||r.method!=='GET'||![self.registration.scope,index].includes(url.href))return
 e.respondWith((async()=>{
  const saved=await caches.match(index,{cacheName:id})
  if(saved&&await matches(saved,id.slice(-64)))return enter(r,saved)
  const last=await previous()
  if(last&&!self.navigator.onLine)return last
  try{
   const res=await fetch(r)
   if(!trust||await matches(res,trust.hash))return res
  }catch(error){if(last)return last;throw error}
  // 首次分段尚未存完，或浏览器刚好在换版。只接收与脚本同版或已签名的新入口。
  return await enter(r,last)||new Response('校园正在更新，请稍后重试。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})
 })())
})

// 浏览器对同一来源的缓存和个人数据合计限额。优先留给校牌、草稿和已有作品。
export async function space(){
 try{
  const store=navigator.storage
  if(!store?.estimate)return null
  const {quota,usage}=await store.estimate()
  if(Number.isFinite(quota)&&quota>0&&Number.isFinite(usage)&&usage>=0)return {quota,usage}
 }catch{}
 return null
}
export async function roomFor(bytes,personal=false){
 const stats=await space()
 if(!stats)return true
 const {quota,usage}=stats
 const reserve=Math.min((personal?1:20)*1024*1024,quota*(personal ? .02 : .1))
 return quota-usage>=bytes+reserve
}

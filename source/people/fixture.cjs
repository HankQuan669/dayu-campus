// 仅供回归测试。在全新的 Playwright 浏览器环境中准备一张虚构校牌。
module.exports=async context=>context.addInitScript(()=>{
 // 校园路径测试以已有校牌继续，完整的首次、回访和取消用例见 verify-admission。
 const resume=new MutationObserver(()=>{
  const btn=document.querySelector('#issue[open] #returnMail:not([hidden]) #continueMail')
  if(btn){resume.disconnect();btn.click()}
 })
 resume.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
 if(!location.href.startsWith('file:'))return
 const req=indexedDB.open('dayu-personal',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('saved')
 req.onsuccess=()=>{
  const db=req.result,tx=db.transaction('saved','readwrite'),s=tx.objectStore('saved')
  const q=s.get('student')
  q.onsuccess=()=>{if(!q.result)s.add({schema:'dayu.student.1',admission:1,name:'同学',year:'2020',grade:'8',kind:0,shell:0,look:{kit:1,skin:1}},'student')}
  tx.oncomplete=()=>db.close()
 }
})

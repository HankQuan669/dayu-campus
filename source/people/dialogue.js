// 从整段对白中抽签。每段的分句说完后留一点安静的时间，再抽下一段。
export function shuffleLines(count){
 let bag=[],last=-1
 return ()=>{
  if(!bag.length)bag=Array.from({length:count},(_,i)=>i)
  let i=Math.floor(Math.random()*bag.length)
  if(bag.length>1&&bag[i]===last)i=(i+1+Math.floor(Math.random()*(bag.length-1)))%bag.length
  return last=bag.splice(i,1)[0]
 }
}

// 计时与渲染帧率解耦。低动态、静止镜头下也继续说话，离开时取消尚未播放的句子。
export function conversation(name,lines,line,onStart,{onPart,remember=false}={}){
 let timer,active=false,draw
 const prefix=name+'：'
 function clear(){
  if(line?.textContent.startsWith(prefix)){line.hidden=true;line.textContent=''}
 }
 function later(fn,delay){
  timer=setTimeout(()=>{
   if(!active)return
   if(document.hidden||document.querySelector('dialog[open]')){later(fn,700);return}
   fn()
  },delay)
 }
 function next(){
  const choice=lines[draw()],parts=Array.isArray(choice)?choice:[choice]
  onStart()
  function show(i){
   line.textContent=prefix+parts[i];line.hidden=false
   onPart?.(parts[i])
   if(i+1<parts.length)later(()=>show(i+1),Math.max(1450,parts[i].length*195))
   else later(()=>{
    clear()
    later(next,(lines.length===1?6600:2800)+Math.random()*1700)
   },parts.length>1?Math.max(2400,parts[i].length*215):3680)
  }
  show(0)
 }
 return {
  enter(){
   if(active||!line)return
   active=true
   if(!remember||!draw)draw=shuffleLines(lines.length)
   next()
  },
  leave(){
   if(!active)return
   active=false;clearTimeout(timer);clear()
  }
 }
}

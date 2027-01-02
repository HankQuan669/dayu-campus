const lines='今天值日，我和同学把垃圾倒完，没把空桶送回教室，就想着先去球场转一圈。路上看见主任，还提着桶东躲西藏，差点撞翻了路边花盆。让等着关门的同学多等了这么久，是我们不对。以后一定先做好值日，把桶放回墙角，再约同学堂堂正正地去打球。'
// 句读挤在右下角，一个方格落一个字。
export const words=lines.match(/[\u4e00-\u9fff][，。]?/g)
export function writeOut(mount,finish){
 mount.innerHTML='<article class="reviewPaper"><h2>检讨</h2><div class="penGrid"></div><footer><span>值日生</span><span data-count></span></footer></article>'+
 '<div class="writeEdge"><button type="button" aria-label="写一个字"><i></i></button><span>点光圈<br>写一个字</span></div>'
 const grid=mount.querySelector('.penGrid'),write=mount.querySelector('button'),status=mount.querySelector('[data-count]')
 let n=0,delay=0
 status.textContent='0 / '+words.length
 grid.setAttribute('aria-label','检讨正文')
 for(let i=0;i<words.length;i++)grid.append(document.createElement('span'))
 write.onclick=()=>{
  if(n===words.length)return
  const el=grid.children[n],w=words[n++]
  el.textContent=w[0]
  if(w.length>1){const mark=document.createElement('small');mark.textContent=w[1];el.append(mark)}
  el.style.setProperty('--tilt',(3*Math.sin(n*9.6)).toFixed(2)+'deg')
  el.classList.add('inked')
  status.textContent=n+' / '+words.length
  if(n===words.length){
   write.disabled=true
   write.nextElementSibling.textContent='写完了'
  }
 }
 write.focus({preventScroll:true})
 return {frame(dt){if(n===words.length&&(delay+=dt)>1.85)finish()}}
}

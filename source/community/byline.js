import {foldedName} from './surname.cjs'
export const signatureHint='<p class="signatureHint"><b>自由署名</b><span>署名由投稿人填写，未核实是否为本人。灰框可点开，完整署名随信公开。</span></p>'
export function byline(node,r,separator='　·　'){
 const mask=foldedName(r.alias)
 node.replaceChildren()
 if(!mask)node.textContent=r.alias||'一位校友'
 else{
  const grey=document.createElement('button')
  grey.className='nameMask'
  grey.type='button'
  function render(open){
   grey.replaceChildren()
   const text=open?'收起署名':'展开署名'
   grey.title=text
   grey.setAttribute('aria-label',open?mask.given+'，'+text:text)
   grey.setAttribute('aria-expanded',String(open))
   if(open)grey.textContent=mask.given
   else for(let j=0;j<mask.size;j++)grey.append(document.createElement('i'))
  }
  grey.onclick=e=>{e.stopPropagation();render(grey.getAttribute('aria-expanded')!=='true')}
  render(false)
  node.append(mask.surname,grey)
 }
 if(r.year)node.append(separator+r.year)
 return node
}

// srcdoc 隔离了子页的来源。核对当前父窗口以及启动页的地址，旧启动页取继承的基准地址。
export function hostOrigin(){
 try{
  const base=new URL(document.baseURI).origin
  const expected=document.querySelector('meta[name="dayu-origin"]')?.content
  if(expected&&expected!==base)return ''
  return base==='file://'?'null':base
 }catch{return ''}
}
export function fromHost(e){
 return parent!==window&&e.source===parent&&e.origin===hostOrigin()
}

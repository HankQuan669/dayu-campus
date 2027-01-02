// 输入法组词时浏览器会把临时拼音放进 DOM。计数、草稿和排版校验只读已确认的内容。
// WebKit 的最后一次 input 可能在 compositionend 之后；安卓键盘还可能只标记 InputEvent。
export function committedInput(field,accept,begin=()=>{}){
 let state='',timer=0
 function reset(){
  clearTimeout(timer)
  state=''
  field.removeAttribute('data-preedit')
 }
 function finish(){
  if(!state)return
  reset()
  accept()
 }
 function start(explicit=false){
  if(state==='ending'&&explicit)finish()
  if(!state){
   begin()
   field.setAttribute('data-preedit','')
   state='implicit'
  }
  if(explicit)state='writing'
 }
 function defer(){
  clearTimeout(timer)
  state='ending'
  timer=setTimeout(finish,0)
 }
 function interim(e){
  return e.isComposing||['insertCompositionText','deleteCompositionText','deleteByComposition'].includes(e.inputType)
 }
 field.addEventListener('compositionstart',()=>start(true))
 field.addEventListener('compositionupdate',()=>start(true))
 field.addEventListener('compositionend',defer)
 field.addEventListener('beforeinput',e=>{
  if(interim(e)||e.inputType==='insertFromComposition')start()
 })
 field.addEventListener('input',e=>{
  if(e.inputType==='insertFromComposition'||(state==='ending'&&!interim(e))){
   reset()
  }else if(interim(e)||state==='writing'){
   start()
   // 外层表单的自动保存和投递状态也不能收到临时拼音。
   e.stopPropagation()
   return
  }else if(state)reset()
  accept()
 })
 field.addEventListener('blur',()=>{if(state)defer()})
 return {
  get active(){return !!state},
  ready(){
   if(state==='ending')finish()
   return !state
  },
  reset
 }
}

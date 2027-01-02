import {sheet} from './paper.js'
// A4 横放，短边翻页后左右栏互换，第一行仍在上方。
export const pageCSS=`
@page{size:297mm 210mm;margin:0}
#sheets{display:none}
@media print{
 html,body{margin:0!important;padding:0!important;width:297mm;background:white!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}
 body>*:not(#sheets){display:none!important}
 #sheets:not(:empty){display:block}
 #sheets .side{position:relative;width:297mm;height:209.95mm;box-sizing:border-box;padding:9mm 8.5mm 8.95mm;break-after:page;display:grid;grid-template-columns:140mm 140mm;grid-template-rows:96mm 96mm;overflow:hidden;gap:0}
 #sheets .side:last-child{break-after:auto}
 #sheets .slot,#sheets .slot svg{display:block;position:relative;margin:0;width:140mm;height:96mm;max-width:none;box-shadow:none;border:none}
 #sheets .cut{position:absolute;inset:0;display:block;width:297mm;height:210mm;max-width:none}
}`
const marks=()=>'<svg class="cut" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210"><path fill="none" stroke="#696d65" stroke-width=".16" d="'+
 [8.5,148.5,288.5].map(x=>'M'+x+' 4v4M'+x+' 202v4').join('')+
 [9,105,201].map(y=>'M4 '+y+'h3.5M289.5 '+y+'h3.5').join('')+'"/></svg>'
export function pages(cards){
 let html=''
 for(let k=0;k<cards.length;k+=4){
  for(const back of [false,true]){
   html+='<div class="side">'+marks()
   for(const offset of back?[1,0,3,2]:[0,1,2,3]){
    const item=cards[k+offset]
    html+='<div class="slot">'+(item?sheet(item,{back,src:item.src,blank:!item.message,message:item.message}):'')+'</div>'
   }
   html+='</div>'
  }
 }
 return html
}

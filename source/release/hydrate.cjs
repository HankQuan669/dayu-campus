// 分段版和标准版复用同一个场景。标准包先到时，只用与本次轻量入口摘要匹配的代码。
function segment(html,index){
 const marker='<script id="dayu-'+(index?'campus':'studio')+'">'
 const at=html.indexOf(marker),end=html.indexOf('</script>',at)
 if(at<0||end<at)throw Error('找不到场景模块')
 const code=html.slice(at+marker.length,end)
 if(!index)return code
 const start=html.indexOf('<main id="scene"'),stop=html.indexOf('<noscript>',start)
 const style=html.match(/<style>(:root\{[\s\S]*?)<\/style>/)
 if(!style||start<1||stop<start)throw Error('检查直达页结构')
 return 'document.getElementById("admitStyle").textContent='+JSON.stringify(style[1])+
  ';document.body.insertAdjacentHTML("beforeend",'+JSON.stringify(html.slice(start,stop))+');'+code
}
module.exports={segment}

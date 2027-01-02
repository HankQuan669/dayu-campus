// 公告、玩法和不运行脚本的独立页共用图与图注。保留固有尺寸，加载时不挪动阅读位置。
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
module.exports=function figures(photos,inline){
 if(!photos?.length)return ''
 return '<div class="dyPhotos">'+photos.map(({key,w,h,caption})=>
  '<figure style="--ratio:'+w/h+'"><button type="button" class="dyEnlarge" aria-label="放大查看 · '+esc(caption)+'">'+
  '<img width="'+w+'" height="'+h+'" loading="lazy" decoding="async" data-photo="'+esc(key)+'" alt="'+esc(caption)+'"'+
  (inline?' src="'+inline(key)+'"':'')+'></button><figcaption>'+esc(caption)+'</figcaption></figure>'
 ).join('')+'</div>'
}

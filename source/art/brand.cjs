// 校徽来自校友提供的图样，独立于代码和原创模型的开源许可。
const fs=require('node:fs'),path=require('node:path')
const uri=(f,t)=>'data:image/'+t+';base64,'+fs.readFileSync(path.join(__dirname,f)).toString('base64')
const choices=fs.readFileSync(path.join(__dirname,'choices.css'),'utf8')
const badge=uri('school.webp','webp')
const icon=uri('favicon.png','png')
// 固定校名图只随使用它的页面打包。保留文字供复制、读屏及高对比度模式使用。
module.exports=html=>{
 const ink=html.includes('schoolInk')?`<style>
 em.schoolInk{display:block;box-sizing:border-box;max-width:100%;aspect-ratio:562/97;white-space:nowrap;letter-spacing:normal;text-indent:0;color:transparent;font:normal 1px/1 sans-serif;background:url("${uri('school-name.png','png')}") center/contain no-repeat}
 @media(forced-colors:active),print{em.schoolInk{background:none;color:CanvasText;font:700 clamp(14px,4.4vw,21px)/1.3 SimSun,serif;aspect-ratio:auto;width:auto!important}}
 </style>`:''
 return html.replaceAll('__SCHOOL_EMBLEM__',badge).replace('</title>','</title>\n<link rel="icon" type="image/png" sizes="64x64" href="'+icon+'">'+ink+'<style>'+choices+'</style>')
}

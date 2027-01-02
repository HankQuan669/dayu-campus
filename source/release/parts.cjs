'use strict'
const esbuild=require('esbuild'),path=require('node:path')
const source=path.resolve(__dirname,'..')
const options={target:['es2020'],minify:true,charset:'utf8',legalComments:'none'}

// 两个入口复用同一份 Three.js。先让办卡界面使用它，校园模型单独初始化。
// 输出保留为普通内联脚本，离线双击打开时无需模块服务器。
function createParts(){
 const result=esbuild.buildSync({...options,loader:{'.svg':'text'},absWorkingDir:source,
  define:{__CAMPUS_BOARD__:JSON.stringify(require('../bulletin/content.cjs')())},entryPoints:['app.js','people/studio.js'],
  write:false,bundle:true,metafile:true,format:'esm',splitting:true,outdir:'parts'})
 const outputs=Object.entries(result.metafile.outputs)
 const common=outputs.filter(([,info])=>!info.entryPoint)
 if(common.length!==1||common[0][1].imports.length)throw Error('请检查三维共享模块的依赖')
 function body(name){
  const item=outputs.find(([,info])=>info.entryPoint===name)
  if(!item||item[1].imports.some(d=>d.path!==common[0][0]))throw Error('请检查入口依赖 '+name)
  const raw=result.outputFiles.find(x=>path.resolve(source,item[0])===x.path)
  const code=esbuild.transformSync(raw.text,{...options,format:'cjs'}).code
  return '((require)=>{const module={exports:{}};'+code+';return module.exports})(()=>shared)'
 }
 const studio='(()=>{const shared='+body(undefined)+';window.dayuEngine=shared;window.mountDayuStudio?.('+body('people/studio.js')+')})()'
 const campus='(()=>{const shared=window.dayuEngine;delete window.dayuEngine;'+body('app.js')+'})()'
 return {studio,campus}
}
module.exports={createParts}

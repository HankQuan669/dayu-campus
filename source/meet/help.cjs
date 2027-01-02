'use strict'
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../../docs/together')
const name='一起逛校园·联机与合影.html'
function guide(output=path.resolve(__dirname,'../../outputs/distribution')){
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(
  /<img ([^>]*?)src="([\w-]+\.jpg)"/g,
  (_,attr,file)=>'<img '+attr+'src="data:image/jpeg;base64,'+fs.readFileSync(path.join(root,file)).toString('base64')+'"')
 if(page.split('src="data:image/jpeg;base64,').length!==10||page.includes('.jpg"'))throw Error('请核对教程配图')
 fs.mkdirSync(output,{recursive:true})
 fs.writeFileSync(path.join(output,name),page)
 return {[name]:Buffer.from(page)}
}
module.exports={guide}
if(require.main===module)guide()

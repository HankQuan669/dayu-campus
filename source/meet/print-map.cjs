// 给纪念照里的两幅小地图取同版底图。另一校区未加载时也能放准图钉。
const path=require('path')
const root=path.resolve(__dirname,'..')
const fs=require('node:fs')
const src=`import {campuses} from './data.js'
import {use} from './world.js'
import {groundBase} from './landscape.js'
import {oldSite} from './old.js'
import {newSite} from './new.js'
const floors={}
for(const id of ['old','new']){
const c=campuses[id],w=use(c);groundBase(c);
(id==='old'?oldSite:newSite)()
const list=w.plan.map(({layer,pts,x,r,w,d,paint,round})=>({layer,pts,x,r,w,d,paint,round})).filter(p=>p.pts||p.w&&p.d)
const json=JSON.stringify(list,(k,v)=>typeof v==='number'?+v.toFixed(2):v)

floors[id]=JSON.parse(json)
}
export default floors`
const buf=require('esbuild').buildSync({stdin:{contents:src,resolveDir:root},bundle:true,format:'cjs',platform:'node',write:false})
const game={exports:{}}
new Function('require','module',buf.outputFiles[0].text)(require,game)
const output=path.join(__dirname,'floors.json')
const next=JSON.stringify(game.exports.default)+'\n'
if(!fs.existsSync(output)||next!==fs.readFileSync(output,'utf8')){
 if(process.argv.includes('--check'))throw Error('纪念图底图与场景不一致，请在 source 运行 npm run build')
 fs.writeFileSync(output,next)
 console.log('已同步老、新校区的纪念图底图')
}

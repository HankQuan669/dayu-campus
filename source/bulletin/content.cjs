// 只编入《回家》的点位文字与路线。插画复用漫游等候相册，离线也能查全部文字。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
module.exports=function content(){
 const html=read('docs/field/index.html'),marker=html.indexOf('id="data"')
 assert(marker>0,'缺少《回家》点位表')
 const start=html.indexOf('>',marker)+1
 const {index,routes,links}=JSON.parse(html.slice(start,html.indexOf('</script>',start)))
 const keys='id site bld floor priority rank name why note one two scale loc area zone page'.split(' ')
 const places=Object.values(index).map(p=>{
  assert(/^[ON]\d{2,3}$/.test(p.id)&&routes[p.zone].ids.includes(p.id)&&p.loc&&p.one,'请核对点位 '+p.id)
  return Object.fromEntries(keys.map(k=>[k,p[k]]))
 })
 const walks=Object.fromEntries(Object.entries(routes).map(([zone,{name,lead,ids}])=>[zone,{name,lead,ids}]))
 assert(places.length&&Object.keys(walks).length&&/^\d+$/.test(links.id))
 const updates=require('../release/updates.cjs').parse(read('UPDATES.md')).flatMap(group=>group.items)
 assert.equal(updates[0].version,require('../package.json').version)
 const {last,profiles}=require('../release/credits.cjs').compile(JSON.parse(read('docs/contributions.json')))
 const people=profiles.map(({login,intro,count,work})=>({login,intro,count,
  work:work.map(({title,body,version,refs,pr})=>({title,body,version,pr,ids:refs.map(r=>r.sha.slice(0,7))})).reverse()}))
 const gates={}
 for(const id of ['O01','N01'])gates[id[0]]='data:image/webp;base64,'+fs.readFileSync(path.resolve(__dirname,'../art/album',id+'.webp')).toString('base64')
 const {lessons}=require('./pictures.cjs')
 assert.equal(new Set(lessons.map(p=>p.id)).size,lessons.length)
 for(const p of lessons)assert(/^[a-z]+$/.test(p.id)&&p.photos.length===2&&p.steps.length>=3,p.id)
 return {lessons,places,walks,qq:links.id,updates,people,thanks:require('../release/thanks.json'),through:last.sha.slice(0,7),gates}
}

import {campuses} from '../data.js'
import {sections,roomIndex,byCode} from '../rooms/catalog.js'
import {appearance,choices} from '../people/figure.js'
import {unzipSync,strFromU8} from 'fflate'
export const fields='昵称 时期 校区 地点 楼层 房号 站位 朝向 外形 发型 眼镜 衣着 随身物品 平时动作 靠近动作 台词一 台词二 图片说明 不要保留 补充'.split(' ')
export const behavior=['保持原动作',...choices.action]
export const facing=['看向来人','朝北','朝东','朝南','朝西']
export const spots=['地标附近','外廊门边','教室后排','讲台附近']
export const consent=['仅本人本机预览','仅交给项目作者私下制作','同意公开昵称、模型和台词']
export const usable=(v,n=100)=>typeof v==='string'||typeof v==='number'?Array.from(String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join(''):''
const tidy=s=>s.normalize('NFKC').toUpperCase().replace(/[\s*_#＞>【】\x60]/g,'')
const out=(s)=>/^(无|未定|没有|不填|未指定|跳过|略|待补充|不说话|暂无|未提供|[—-]+|N\/A|null|none)$/i.test(s)?'':s
const ali={'绰号':'昵称','姓名':'昵称','外号':'昵称','时间':'时期','学校':'校区','位置':'地点','放置地点':'地点','具体地点':'地点','位置编号':'房号','房间编号':'房号','班级号':'房号','门牌号':'房号','编号':'房号','房间':'房号','房间号':'房号','面向':'朝向','站姿':'站位','服装':'衣着','校服':'衣着','体形':'外形','体型':'外形','性别':'外形','道具':'随身物品','动作':'平时动作','动作1':'平时动作','动作一':'平时动作','动作2':'靠近动作','动作二':'靠近动作','遇见动作':'靠近动作','台词':'台词一','台词1':'台词一','台词2':'台词二','对话1':'台词一','对话2':'台词二','对话一':'台词一','对话二':'台词二','照片说明':'图片说明','补充说明':'补充','备注':'补充'}
export function parseInterview(raw){
 let s=String(raw).slice(0,40000).replace(/\*\*|[\x60]/g,''),pairs=[],result={},missed=[]
 try{
  const o=JSON.parse(s.replace(/^json\s*/i,''))
  if(typeof o==='object'&&!Array.isArray(o))pairs=Object.entries(o.card||o)
 }catch{}
 if(!pairs.length)for(let v of s.split(/[\r\n；;]+/)){
  let row=v.trim().replace(/^[\s•\-|｜]*(?:\d{1,2}[、.)）．]\s*)?/,'').replace(/[|｜]\s*$/,'').trim()
  let m=row.match(/^(.{2,8}?)[ \t]*(?:[:：=＝|｜]|\s{2,})[ \t]*(.*)$/)
  if(m)pairs.push([m[1],m[2]])
  else if(row&&!/^(【|#|校园角色卡|结束|字段|---)/.test(row))missed.push(usable(row,84))
 }
 for(let [k,v]of pairs){
  k=tidy(k);let key=ali[k]||k
  if(!fields.includes(key)){if(!/公开|范围|同意|授权|头像|肖像|字段/.test(k))missed.push(usable(k,15));continue}
  let text=out(usable(v,330))
  if(key==='外形'&&result[key])result[key]+=' '+text
  else result[key]=text
 }
 return {result,missed}
}
const numeric=(v,f=0,m=12)=>Number.isInteger(v)&&v>=0&&v<=m?v:f
function match(s,tests,f=0){
 let i=tests.findIndex(r=>r.test(s))
 return i<0?f:i
}
export function numericFloor(t){
 const m=tidy(t||'').match(/([1-9一二三四五六七八九])(?:楼|层|F|$)/)
 return m?+m[1]||'零一二三四五六七八九'.indexOf(m[1]):0
}
export function hints(input){
 const q=k=>usable(input[k]),loc=tidy(q('地点')+' '+q('楼层')+' '+q('房号')+' '+q('站位'))
 let v=loc.match(/[A-Z]{1,2}-?\d{3}/g)?.map(byCode).find(Boolean)
 const modern=/新|黄龙|庾岭/.test(q('校区'))||(!/老|旧/.test(q('校区'))&&/新校区|正大门|道源书院/.test(loc))
 let site=v?.building.site||(modern?'new':'old'),items=campuses[site].points
 let pt=items.slice().sort((a,b)=>b.name.length-a.name.length).find(p=>loc.includes(p.name))
 if(!pt)pt=items.find(p=>({tree:/樟树|香樟/,track:/操场|田径/,sports:/操场|田径/,court:/打球|篮球/,east:/东门|校门/,south:/南门/,main:/大门|校门/,sculpt:/雕像|金球/,li:/丽泽/,guang:/光华/,ying:/萤竹|莹竹/,mei:/梅国/,westclass:/萤竹|莹竹/,eclass:/丽泽/,emei:/梅国/,west:/光华/,dining:/食堂/,food:/食堂/,dorm:/宿舍/,res:/宿舍/})[p.id]?.test(loc))
 const b=sections.find(b=>b.site===site&&b.point===pt?.id&&b.wing&&(site==='old'||b.wing.endsWith('N')===/北楼|北栋|北排/.test(loc)))
 const digits=tidy(q('房号')||q('地点')).match(/(?:^|[^\d])(\d{3})(?:号|室|班|教室|$|[^\d])/)
 const floor=numericFloor(q('楼层')),slot=tidy(q('房号')).match(/^(\d{1,2})$/)
 if(b&&!v&&digits&&(site==='old'||/北楼|南楼|北栋|南栋/.test(loc)))v=byCode(b.code+digits[1])
 if(b&&!v&&floor&&slot&&(site==='old'||/北楼|南楼|北栋|南栋/.test(loc)))v=byCode(b.code+floor+slot[1].padStart(2,'0'))
 let desc=q('外形'),hair=q('发型')+' '+desc,style=match(desc,[/男/,/女/],/马尾|丸子|披肩/.test(hair)?1:0)
 const look=appearance({
  style,build:/瘦|纤细|苗条/.test(desc)?24:/胖|壮|结实/.test(desc)?80:50,
  hair:/低马尾/.test(hair)?8:match(hair,[/碎发|短碎/,/偏分|侧分|三七|中分(?!长发)/,/寸|极短/,/齐耳|波波头/,/马尾/,/丸子|盘发/,/齐肩/,/长发|披肩/,/低马尾/,/平头/],style?4:0),
  ...Object.fromEntries(['shape','brow','eyes','nose','mouth'].map(k=>[k,Math.max(0,choices[k].findIndex(v=>desc.includes(v)))])),
  glasses:/玫瑰金/.test(q('眼镜')||desc)?5:match(q('眼镜')+' '+desc,[/不戴|无眼镜|没戴/,/黑框|方框|方形/,/圆框|圆形/,/半框/,/金丝|浅色|椭圆|透明框/],q('眼镜')?1:0),
  kit:/中间[款宽]|中期|红白.*领|条纹领|插肩|(?:藏青|深蓝|蓝|海军蓝)色?短?袖/.test(q('衣着'))?2:
   match(q('衣着'),[/新|青绿|薄荷|浅绿|^青色/,/老|旧|藏青|白衣|白色/],site==='new'?0:1),
  skin:match(desc,[/白皙|白净/,/自然/,/日晒/,/小麦|偏黑|深肤/],1),
  bag:match(q('随身物品'),[/没带|不背|无包/,/双肩|书包|背包/,/斜挎|单肩/])
 })
 let acts=[/站|发呆|不动|静止/,/书|看报|阅读/,/球|运球/,/挥|摆手/,/点头|鞠躬/,/招手|招呼/,/眺望|远望|看天空/,/伸懒腰|伸展/]
 const idle=match(q('平时动作'),acts,0),greet=match(q('靠近动作'),acts,-1)+1
 const point=v?.building.point||pt?.id||items[0].id
 const spot=v?.building.wing?match(loc,[/楼下|楼前|楼外/,/走廊|外廊|门口|门边|穿堂/,/后排|座位/,/讲台|黑板/],v.slot?2:1):0
 return {site,point,look,idle,greet,room:v?.id||'',spot,face:match(q('朝向'),[/面向同学|来人/,/北/,/东/,/南/,/西/]),ambiguous:!!(q('地点')||q('房号'))&&!v&&(!pt||!!q('房号'))}
}
export function normalize(incoming,strict=false){
 let a=incoming||{},q=a.place||{},b=a.words
 if(strict&&a.schema!=='dayu.role.1')throw Error('未找到可用的校园角色卡')
 const id=usable(a.id,45)
 const name=usable(a.name,12),room=byCode(q.room),spot=room?.building.wing?numeric(q.spot,1,3):0
 const site=room?.building.site||q.site
 if(!name||!['old','new'].includes(site))throw Error('请写昵称，选择校区。')
 if(strict&&(!/^[a-zA-Z0-9_-]{3,45}$/.test(id)||q.room&&!room))throw Error('角色或房间编号不正确')
 const point=room?.building.point||q.point,f=campuses[site].points.find(w=>w.id===point)
 if(!f)throw Error('请选择校园里能找到的地点。')
 let out={schema:'dayu.role.1',id,name,when:usable(a.when,32),
  look:appearance(a.look&&typeof a.look==='object'?a.look:{}),
  place:{site,point:f.id,room:room?.id||'',spot,face:numeric(q.face,0,4),detail:usable(q.detail,150)},
  idle:numeric(a.idle,0,choices.action.length-1),greet:numeric(a.greet,0,behavior.length-1),words:Array.isArray(b)?b.slice(0,2).map(w=>usable(w,65)).filter(Boolean):[]}
 if(strict&&(!Number.isInteger(a.look?.kit)||!choices.kit[a.look.kit]))throw Error('请选择一种校服款式。')
 return out
}
export function key(){
 let bytes=crypto.getRandomValues(new Uint8Array(9))
 return 'dy_'+Array.from(bytes,q=>q.toString(16).padStart(2,'0')).join('')
}
export function address(q){
 const b=byCode(q.room),p=campuses[q.site].points.find(o=>o.id===q.point)
 return (q.site==='new'?'新校区':'老校区')+' · '+(b?b.building.name+' '+b.id+(q.spot?' '+spots[q.spot]:' 附近'):p?.name||'校门')
}
export async function readRole(file){
 if(file.size>15500000)throw Error('角色包过大')
 let s
 if(/\.zip$/i.test(file.name)){
  let count=0,entries=0,total=0
  const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:entry=>{
   if(++entries>32||entry.name.length>256||!Number.isSafeInteger(entry.originalSize)||entry.originalSize<0||
      (total+=entry.originalSize)>24*1024**2)throw Error('角色包里的文件过多或过大，请重新导出角色卡。')
   if(entry.name!=='角色.json')return false
   if(++count!==1||entry.originalSize>70000||entry.size>70000)throw Error('角色文件不符合格式')
   return true
  }})['角色.json']
  if(!data||data.length>70000)throw Error('压缩包里没有可用的角色.json')
  s=strFromU8(data)
 }else{
  if(file.size>70000)throw Error('角色资料太长')
  s=await file.text()
 }
 const doc=JSON.parse(s.replace(/^\uFEFF/,''))
 const profile=normalize(doc,true)
 return {profile,doc}
}

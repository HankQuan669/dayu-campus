// 只将明确列出的网页、模型和使用说明打包。无需联网或读取发布私钥。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {zipSync,unzipSync}=require('fflate')
const {sha256,readManifest}=require('./stage.cjs')
const src=path.resolve(__dirname,'..'),root=process.argv[2]?path.resolve(process.argv[2]):path.dirname(src)
const out=path.resolve(src,'../outputs/distribution'),docs=path.resolve(root,'docs')
const config=require('./channel.json'),owner=config.siteOwner||config.owner
const stamp=readManifest(docs,config)
const version=require('../package.json').version
assert.equal(stamp.version,version,'请使用与源码版本相同的静态网站')
fs.mkdirSync(out,{recursive:true})
const read=(...args)=>fs.readFileSync(path.join(...args))
const save=(file,body)=>fs.writeFileSync(path.join(out,file),body)
const collect=(...files)=>Object.fromEntries(files.map(f=>[f,read(root,f)]))
const common=collect('LICENSE','LICENSE-ASSETS.md','licenses/three.txt','licenses/fflate.txt')
const site='https://'+owner.toLowerCase()+'.github.io/'+config.repo+'/'
const link='https://github.com/'+owner+'/'+config.repo
const entry=require('../art/brand.cjs')(read(__dirname,'offline.html').toString().replace('{{VERSION}}',version)
 .replaceAll('https://jelsonwang.github.io/dayu-campus/',site)
 .replaceAll('https://github.com/JelsonWang/dayu-campus',link))
const intro='江西省大余中学 · 双校区漫游 '+version+'\r\n'
const use=intro+
'建桂街老校区　 /　庾岭大道新校区\r\n\r\n'+
'先把整个 ZIP 解压到一个文件夹，用 Chrome 或 Edge 打开“从这里开始.html”。第一次进校园填写入学年份、姓名并签收。点通知书旁的光圈翻面，选择捏脸或在本机裁剪证件照，填班级领校牌。旧校牌可沿用原有资料补签，以后可直接继续或修改信息。\r\n\r\n'+
'想安静地看校园，可以打开“光华楼与双校区影像对照3.0.html”，在“影像视点”看 151 张场景图。从离线首页选择“定点看景”会停在原地，按需移动或转向，自动导览也改为逐站查看。随时可在“操作”里切换。\r\n\r\n'+
'电脑用 WASD 或 ↑↓←→ 移动，按住 Shift 快走，按 Z / X 向左或向右转身。按 Y 或点右上角的视角按钮切换第一、第三人称。按 Q 切换自由步行，点击画面后转动鼠标看四周，Esc 释放鼠标。按 J 选视点，C 切换百年校庆或新校区成人礼，T 切换时间，I 举起或收起校牌，P 拍照，自由步行时按空格跳跃，长按连跳，M 打开或关闭地图。在教室座位或室外长椅旁按 E 坐下或起身。手机左手推摇杆，右手拖动画面转向，点按「跳跃」跳一次，长按连续跳跃。手机浏览器不方便打开多个本地 HTML 时，可扫海报上的码打开线上版。\r\n\r\n'+
'在“进教学楼”中选楼、层和房间，可以直接到达，也可以从楼下走起。在老校区萤竹楼五楼的楼梯口，按 K 或点提示可以看跨年烟花，按 M 静音，按 Esc 退出。三个校门口共用一本校友留言册。点信箱可以写一封约 800 字的寄语。短笺也欢迎。第 1001 字起显示淡红色，作文格写满为止，倒计时结束仍可写。草稿含选填项，保存在当前浏览器，收到回执后自动清除。联网点“投信”，看到回执号就已提交，无需注册登录。也可以发密封附件到 jelson@qq.com。审核通过后可在两个校区随机抽信或查看全部来信。无法启动三维画面时，可从平面地图右上角进入“校友寄语”。丽泽楼的三拱穿堂两边是中梯。萤竹楼和梅国楼后面的三处楼梯口，从自行车场朝楼看，左手是梯段，右手可以直通主干道。面对图书馆正面，水池在左，小亭在右。\r\n\r\n'+
'“2019 级”指 2019 年入学、2022 年毕业的一届。入学时和分班后的班级分别记录。图书馆、实验楼、生活区及新校区仍有按立面估计的分格。门牌和位置用来找房间，请按自己的年份补充回忆。在标注页保存 JSON，再从漫游的“同学 → 回忆门牌”里导入。角色卡可单独制作，保存后也从“同学”导入。校牌、角色、照片和标注保存在当前设备，不会自动上传。清除浏览器数据前请备份可导出的内容。\r\n\r\n'+
'随包各页可单独打开。自动更新版内置漫游、楼距图和角色卡，联网会检查并核验新版本，通常在下次打开时切换。首次从自动更新版查看影像册需要联网，完全离线时请打开同目录的影像对照文件。外部地图、视频和资料链接需要联网。网页、本地文件及不同浏览器的校牌存档可能彼此独立。\r\n\r\n'+
'项目由校友制作，尺寸按影像与记忆估计。原始影像和个人档案未随包提供。原创模型及渲染图的署名与例外见 LICENSE-ASSETS.md。\r\n'+
'在线校园　'+site+'\r\n源码和版本　'+link+'\r\n'
function zip(name,parts,prefix){
 const z={},check={}
 for(const [item,data]of Object.entries(parts)){
  const key=prefix+'/'+item,bytes=Buffer.from(data)
  assert(!item.includes('..')&&!path.isAbsolute(item)&&!Object.hasOwn(z,key))
  assert(bytes.length,item)
  z[key]=[bytes,{level:/\.(?:jpg|png|webp|zip|pdf)$/i.test(item)?0:6,mtime:new Date('2026-01-01T12:00:00Z')}]
  check[key]=sha256(bytes)
 }
 const file=zipSync(z)
 save(name,file)
 // 逐项解压并比对，校验中文文件名与内容。
 const results=unzipSync(read(out,name))
 assert.equal(Object.keys(results).length,Object.keys(check).length)
 for(const [key,data]of Object.entries(results))assert.equal(sha256(data),check[key],key)
 console.log(name,file.length,Object.keys(check).length,sha256(file))
}
function offline(){
 const files={...common,...collect('licenses/dejavu.txt','licenses/zhuque.txt','licenses/jose.txt'),'从这里开始.html':entry,'使用说明.txt':use,'画面/校徽.webp':read(src,'art/school.webp')}
 const web={
  'dayu-campus.html':'大余中学·自动更新版.html',
  'scene.html':'大余中学·双校区漫游3.0.html',
  'guide.html':'光华楼与双校区影像对照3.0.html',
  'role.html':'大余中学·校园角色卡.html',
  'rooms.html':'大余中学·房间回忆标注.html',
  'new-rooms.html':'新校区·点房间填名称.html',
  'atlas.html':'建桂街·逐栋楼与高德对照3.0.html',
  'building-distances.csv':'建桂街·楼距表.csv',
  'print/play.png':'手机扫码进校园.png',
  'prompt.txt':'校园角色·AI 访谈提示词.txt',
  'prompt-short.txt':'校园角色·简短提示词.txt'
 }
 for(const [k,dest]of Object.entries(web)){
  const bytes=read(docs,k)
  const part=stamp.files[k.split('.')[0]]
  if(part)assert.equal(sha256(bytes),part.sha256,k)
  files[dest]=bytes
 }
 for(const [caption,photo]of Object.entries({'校门':'atgate','主路':'avenue','石桌':'stonebench','夜景':'reunion'})){
  files['画面/'+caption+'.webp']=read(src,'captures/vp_'+photo+'.webp')
 }
 for(const [,tag]of entry.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(!tag.startsWith('https:')&&!tag.startsWith('data:image/png;base64,'))assert(Object.hasOwn(files,tag.split(/[?#]/)[0]),tag)
 }
 save('dayu-campus.html',files[web['dayu-campus.html']]);save('play.png',files[web['print/play.png']]);save('使用说明.txt',use)
 zip('dayu-offline.zip',files,'大余中学·离线校园')
}
function models(){
 const intro3d=intro+
 '两份模型都是带内嵌纹理的二进制 glTF 2.0 文件，按米建模，Y 轴向上。可以在 Blender 中选择“文件 → 导入 → glTF 2.0”打开，也可以使用支持 GLB 的三维查看器。为观察教室内部，可在层级中隐藏上层和屋顶。桌椅等重复物件共享网格。\r\n\r\n'+
 'GLB 是日常校园的静态模型。自动导览、校友角色、行走碰撞、校庆布置和动态水景在 HTML 漫游中运行。两校区为相互独立的局部坐标系，建筑范围与内部陈设含影像推算。校徽和实物题字的权利说明见 LICENSE-ASSETS.md。\r\n\r\n'+
 '原创模型署名　JelsonWang　CC BY 4.0\r\n'+link+'\r\n'
 const files={'模型说明.txt':intro3d,...common}
 for(const [site,title]of [['old','老校区'],['new','新校区']]){
  const file='大余中学·'+title+'.glb',data=read(src,'models',file)
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(4),2)
  assert.equal(data.readUInt32LE(8),data.length)
  const metadata=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  assert(metadata.images?.length>0&&!metadata.images.some(o=>o.uri))
  assert(!metadata.buffers.some(o=>o.uri))
  files[file]=data
  files[title+'·导入预览.jpg']=read(src,'models',site+'.jpg')
 }
 save('模型说明.txt',intro3d)
 zip('dayu-models.zip',files,'大余中学·独立模型')
}
offline()
models()

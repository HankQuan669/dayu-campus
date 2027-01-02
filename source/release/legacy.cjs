'use strict'
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const {readManifest,sha256}=require('./stage.cjs')
const {legacy,destination,redirect}=require('./move.cjs')
const root=path.resolve(__dirname,'../..')
const repoId=1513808898
const publicRoot=path.join(root,'docs')
const pages=['atlas','cooperate','guide','index','join','new-rooms','role','rooms','scene','watch'].map(n=>n+'.html')
function git(...args){
  return execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trimEnd()
}
function gh(route){
  return JSON.parse(execFileSync('gh',['api','--hostname','github.com','repositories/'+repoId+route],
    {cwd:root,encoding:'utf8',windowsHide:true,timeout:30000}))
}
function ensure(ok,message){if(!ok) throw Error(message)}
function manuals(config,sha,organization=false){
  const owner=config.siteOwner||config.owner
  const full=owner+'/'+config.repo
  const web='https://github.com/'+full
  const site=destination(config)||legacy
  const title=organization?'# 江西省大余中学 · 校友共创':'# 江西省大余中学 · 旧网址与共创指南'
  const intro=organization
   ?'这里是校友共同完善两座校园的组织主页。学校场景、漫游程序、模型和授权说明集中在下方主仓库。'
   :'这里为以前发给同学的网页、二维码、模型资料和离线更新保留入口。此仓库仅用于维护旧网址。校园本体的修改与合并请求统一提交到下方主仓库。'
  const text=fs.readFileSync(path.join(root,'README.md'),'utf8')
  const start=text.indexOf('<a name="agent-sop"></a>')
  ensure(start>0 && text.includes('<a name="workflow"></a>'),'主仓库缺少协作协议')
  // 复用同一份指南。兼容站没有项目源码，目录和文件必须指回主仓库。
  // 仅改写现行地址，原个人仓库和旧网址留作迁移对照。
  const current=require('./channel.json')
  const guide=text.slice(start)
    .replaceAll((current.siteOwner||current.owner)+'/'+current.repo,full)
    .replaceAll(destination(current)||legacy,site)
    .replace(/\]\((?!https?:|mailto:|#)([^)]+)\)/g,(_,ref)=>{
      const [file,hash]=ref.split('#')
      const source=path.resolve(root,file)
      ensure(source.startsWith(root+path.sep)&&fs.existsSync(source),'协作指南链接缺失 '+ref)
      const type=fs.statSync(source).isDirectory()?'tree':'blob'
      return ']('+web+'/'+type+'/main/'+file+(hash?'#'+hash:'')+')'
    })
  const links='**[校园主仓库]('+web+') · [在线漫游]('+site+') · [校园共创]('+site+'cooperate.html) · [最新协议]('+web+'#workflow) · [代码审阅]('+web+'/pulls)**'
  const readme=[title,intro,links,
    '[历次更新]('+site+'updates.html) · [贡献记录]('+site+'contributors.html) · [校园开放素材]('+site+'resources/) · [余中画笺]('+site+'postcards/) · [联机与合影]('+site+'together/) · [采影纪念册]('+site+'field/) · [换浏览器取图]('+site+'save/)\n\n下载双校区地图、取景插画、独立模型和场景数据。',
    '本页同步自[项目提交 '+sha.slice(0,8)+']('+web+'/commit/'+sha+')。动手前查阅[固定仓库记录](https://api.github.com/repositories/'+repoId+')并核对最新主线。若本页与主仓库规则不同，使用主仓库最新版本。',
    '[开工和素材](#agent-sop) · [跨设备](#agent-connect) · [旧版资料](#workflow-legacy) · [合并](#workflow-merge) · [撤回](#workflow-recovery) · [地址变更](#workflow-move)',
    guide].join('\n\n')
  const agent=['# 校园共创入口',intro,links,
    '本仓库与校园主仓库用途不同。先读取[最新协作约定]('+web+'/blob/main/AGENTS.md)和[校园共创协作协议]('+web+'#workflow)，核对主仓库编号 '+repoId+'。进入校园源码的独立克隆后，再运行主线检查与模块测试。不要向本仓库提交校园源码、凭据、校牌或待审信件。',
    organization?'组织简介通过主仓库的共创指南生成。成员权限以 GitHub 当前记录为准。':
    '旧网址的网页和更新文件由主仓库 source/release/legacy.cjs 生成。只更新 docs/dayu-campus/ 和配套说明，保留个人站点其他目录。先验证新站可用，再测试旧网址能否到达相同页面。禁止改写已签名的更新文件。'].join('\n\n')+'\n'
  return {readme,agent}
}
function stub(c,name){
  const target=destination(c)+(name==='index.html'?'':name)
  return [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">',
    '<title>江西省大余中学 · 双校区漫游</title>',
    '<link rel="canonical" href="'+target+'">',
    redirect(c,name),
    '<noscript><meta http-equiv="refresh" content="0;url='+target+'"></noscript>',
    '<style>body{color:#164540;background:#f4f6ee;margin:12vh auto;max-width:34em;padding:20px;font:17px/1.7 system-ui,sans-serif}a{color:#06604e}</style>',
    '</head><body><h1>江西省大余中学</h1><p>正在前往校园新址。</p>',
    '<a href="'+target+'">打开原来的页面 →</a></body></html>'
  ].join('\n')
}
// 原离线壳只缓存首页。退出这个作用域，保留已打开的页面和本机个人资料。
const retire=[
  "self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))",
  "self.addEventListener('activate',e=>e.waitUntil((async()=>{",
  " if(new URL(self.registration.scope).pathname!=='/dayu-campus/')return",
  " await self.clients.claim()",
  " await self.registration.unregister()",
  "})()))"
].join('\n')+'\n'
function checkSource(dir,c,mode){
  const stamp=readManifest(dir,c)
  ensure(stamp,'没有可核验的签名清单')
  for(const name of ['scene','atlas','role','guide']){
    const file=name+'.html', tag=stamp.files[name], b=fs.readFileSync(path.join(dir,file))
    ensure(tag && tag.bytes===b.length && tag.sha256===sha256(b),'签名文件与清单不一致 '+file)
    if(mode==='--redirect'){
      ensure(b.subarray(0,2048).includes(redirect(c,file)),'请先把旧站跳转写入发布源码并正式签名 '+file)
    }
  }
  return stamp
}
function makeFiles({config,mode,out,source=publicRoot,sha}){
  const moving=mode==='--redirect'
  const target=destination(config)
  ensure(['--standby','--redirect'].includes(mode)&&moving===!!target,'站点阶段与频道归属不一致')
  ensure(/^[a-f0-9]{40}$/.test(sha),'请指定完整的主线提交号')
  const dest=path.join(fs.realpathSync(path.dirname(path.resolve(out))),path.basename(path.resolve(out)))
  const rel=path.relative(fs.realpathSync(root),dest)
  ensure((rel.startsWith('..'+path.sep)||path.isAbsolute(rel))&&!fs.existsSync(dest),'在主仓库外指定一个尚不存在的目录')
  const stamp=checkSource(source,config,mode)
  // 迁移后新增的独立入口只在主站提供。相纸和取图页使用主站绝对地址，旧站不另存。
  const currentOnly=new Set(['sitemap.xml','updates.html','contributors.html','contributions.json','save/index.html','save/get/index.html','print/scenery.html'])
  const tracked=git('ls-tree','-r','--name-only','-z',sha,'docs/').split('\0').filter(Boolean)
    .map(f=>f.slice(5)).filter(name=>!currentOnly.has(name)&&
      !/^(?:resources|postcards|together|field)\//.test(name)&&
      !/^print\/c1(?:\.-?[a-z0-9]{1,6}){20}\.webp$/.test(name))
  // 轻量入口、单文件下载、分段文件和信纸补充字库只发布在主站。
  const html=tracked.filter(f=>f.endsWith('.html')&&!['play.html','dayu-campus.html'].includes(f)).sort()
  ensure(JSON.stringify(html)===JSON.stringify([...pages].sort()),'网页入口有变，请逐页更新兼容范围')
  const website=path.join(dest,'personal','docs','dayu-campus')
  const signed=new Set(Object.keys(stamp.files).map(k=>k+'.html'))
  const info=manuals(config,sha)
  fs.mkdirSync(dest)
  fs.mkdirSync(website,{recursive:true})
  fs.writeFileSync(path.join(dest,'personal','README.md'),info.readme)
  fs.writeFileSync(path.join(dest,'personal','AGENTS.md'),info.agent)
  fs.writeFileSync(path.join(dest,'personal','docs','.nojekyll'),'')
  if(moving){
    const profile=manuals(config,sha,true)
    const org=path.join(dest,'organization')
    fs.mkdirSync(path.join(org,'profile'),{recursive:true})
    fs.writeFileSync(path.join(org,'profile','README.md'),profile.readme)
    fs.writeFileSync(path.join(org,'AGENTS.md'),profile.agent)
  }
  for(const name of tracked){
    if(['play.html','dayu-campus.html','fonts/dayu-fang-2d55eb51.woff2'].includes(name)||
       /^fonts\/dayu-ink-[0-9a-f]{8}\.woff2?$/.test(name)||name.startsWith('mobile/'))continue
    ensure(/^(?:\.nojekyll|(?:film\/|print\/|class19\/)?[\w.-]+\.(?:html|csv|js|json|jpg|mp4|pdf|png|txt|webp))$/.test(name),'请核对额外公开文件 '+name)
    const src=path.join(source,name), dst=path.join(website,name)
    ensure(fs.lstatSync(src).isFile()&&fs.realpathSync(src).startsWith(fs.realpathSync(source)+path.sep),'文件目录异常 '+name)
    fs.mkdirSync(path.dirname(dst),{recursive:true})
    if(moving&&name==='sw.js')fs.writeFileSync(dst,retire)
    else if(moving&&name.endsWith('.html')&&!signed.has(name))fs.writeFileSync(dst,stub(config,name))
    else fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL)
  }
  checkSource(website,config,mode)
  return {sha,mode,website,pages:html.length,files:tracked.length,version:stamp.version,site:target||legacy}
}
async function main(){
  const [mode,out,...other]=process.argv.slice(2)
  ensure(out&&!other.length&&['--standby','--redirect'].includes(mode),'用法 node source/release/legacy.cjs --standby 或 --redirect，后接仓库外的新目录')
  const config=require('./channel.json')
  const sha=git('rev-parse','HEAD')
  const owner=config.siteOwner||config.owner
  const site=destination(config)||legacy
  ensure(!git('status','--porcelain'),'请先确认主仓库干净，再导出旧站目录')
  const repo=gh(''),pagesInfo=gh('/pages'),build=gh('/pages/builds/latest')
  ensure(repo.id===repoId&&repo.full_name===owner+'/dayu-campus'&&repo.default_branch==='main'&&!repo.private,'项目归属不符')
  ensure(repo.owner.type===(mode==='--redirect'?'Organization':'User'),'请先核对实际的仓库所有者')
  ensure(gh('/commits/main').sha===sha && build.commit===sha && build.status==='built','主线或 Pages 未同步到本地版本')
  ensure(pagesInfo.html_url===site&&pagesInfo.source?.path==='/docs'&&pagesInfo.source?.branch==='main','Pages 地址或来源不符')
  for (const name of ['channel.json','cooperate.html','community.json','community-folded.json','community-camera.json','index.html']){
    const res=await fetch(site+name+'?verify='+sha,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(45000)})
    ensure(res.ok&&sha256(Buffer.from(await res.arrayBuffer()))===sha256(fs.readFileSync(path.join(publicRoot,name))),'新版网页尚未验证 '+name)
  }
  console.log(makeFiles({config,mode,out,sha}))
}
if(require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={manuals,checkSource,makeFiles,pages,retire}

// 旧版外壳与独立 HTML 保留直接链接。新版外壳确认支持手机菜单后才接管页签。
import {fromHost} from '../host.js'
import {version as builtVersion} from '../package.json'

const site='https://dayucampus.github.io/dayu-campus/'
const pages={atlas:'#atlas',role:'#role',guide:'#guide',rooms:'rooms.html',join:'join.html',version:'updates.html'}
export function campusShelf({scr,api}){
 const hosted=window!==parent&&(document.querySelector('meta[name="dayu-host"]')?.content==='launcher'||document.documentElement.hasAttribute('data-light-campus'))
 let connected=false,last='',version='',message=''
 const hand=()=>document.getElementById('pkPhone')
 function sync(){
  if(!hosted)return
  const layout=document.body.dataset.pk
  const fallback=document.body.classList.contains('no3d')
  if(!fallback&&!api.ready())return
  // 原界面也能从 O 键和操作面板进入设置。弹窗期间沿用旧启动页的手机通道。
  const on=!fallback&&!!layout&&(layout!=='classic'||scr.open)
  const key=on?'phone':'classic'
  if(last===key)return
  last=key
  parent.postMessage({type:'dy:pocket',on,bulletin:!fallback},'*')
 }
 if(hosted)window.addEventListener('message',e=>{
  if(!fromHost(e))return
  if(e.data?.type==='dy:bulletin'&&['updates','credits'].includes(e.data.page)){
   const back=()=>parent.postMessage({type:'dy:bulletin-back'},'*')
   if(!api.ready()||!api.bulletin(e.data.page,back))back()
   return
  }
  if(e.data?.type==='dy:pocket-query'){last='';sync();return}
  if(e.data?.type!=='dy:books')return
  connected=true
  const newer=e.data.newer===true
  version=typeof e.data.version==='string'&&/^v?[.0-9]{1,18}$/.test(e.data.version)?e.data.version:''
  const states=new Map([['pin','已保留所选版本'],['auto','联网自动更新'],['idle','新版已就绪，空闲时自动切换'],['loading','正在自动收取新版'],['retry','等待自动重试']])
  message=states.get(e.data.update)||(newer?'新版状态见版本页，默认重开后启用':'版本、更新和下载')
  const hint=newer?'资料馆 · '+message:'资料馆'
  for(const b of [scr.querySelector('#pkShelf'),hand()]){
   b.classList.toggle('pkNewer',newer)
   if(b.id==='pkShelf')b.setAttribute('aria-label',hint)
  }
  scr.querySelector('#pkApps [data-run=help]').classList.toggle('pkNewer',newer)
  for(const v of scr.querySelectorAll('[data-run="page-version"] small'))v.textContent=caption()
 })
 function caption(){
  return connected?[version,message].filter(Boolean).join(' · '):'v'+builtVersion+' · 查看更新记录'
 }
 function open(k){
  if(!Object.prototype.hasOwnProperty.call(pages,k))return
  if(k==='version'&&!connected)return api.bulletin('updates')
  if(connected&&!['rooms','join'].includes(k)){
   parent.postMessage({type:'dy:book',page:k},'*')
  }else window.open(site+pages[k],'_blank','noopener,noreferrer')
 }
 return {sync,open,caption}
}

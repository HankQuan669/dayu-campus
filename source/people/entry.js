// 先启动信纸。只把场景需要的入口交给稍后到达的三维脚本。
import {readPoint} from '../returnPoint.js'
import {personal} from './vault.js'
import {startVisit,issueCard,mountStudio,signed,prepareCard} from './issue.js'
import {prepareAlbum} from './album.js'

const meta=name=>document.querySelector('meta[name="'+name+'"]')?.content
const replay=new URLSearchParams(location.search).get('mail')==='1'||meta('dayu-letter')==='1'
const route=location.hash.slice(1)||meta('campus-route')||''
const site=/^(?:new(?:\/|$)|X[A-Z]\d)/i.test(route)?'new':'old'
const enabled=!document.documentElement.hasAttribute('data-local-review')
const album=prepareAlbum(site)
const light=document.documentElement.hasAttribute('data-light-campus')
let gate
if(light&&parent!==window)try{gate=parent.dayuLoading}catch{}
const opening=enabled?personal().then(async state=>{
 if(gate)state.receipt=await gate.resume(window)
 const resume=readPoint(state.student,route)
 if(resume)album.select(resume.site)
 const invited=!replay&&/^(?:old|new)\/meet(?:\/[a-f0-9]{48})?$/.test(route)
 const guest=()=>({person:{name:'',look:{}},guest:true})
 // 更新时只续接同一张已签收校牌的当前位置。正常回访仍保留签收单。
 const updating=resume&&signed(state.student)&&meta('dayu-handoff')==='1'
 const ticket=updating?prepareCard(state.student):invited?(signed(state.student)?prepareCard(state.student).catch(guest):Promise.resolve(guest())):
  startVisit(resume?.site||site,state,replay,undefined,state.receipt,resume)
 ticket.then(()=>{
  performance.mark('admission-issued')
  if(!performance.getEntriesByName('campus').length)album.step('正在打开校园')
 },()=>{})
 delete state.receipt
 gate?.visible(window)
 performance.mark('admission')
 return {state,ticket,first:!signed(state.student),resume}
}).catch(e=>{
 console.warn('稍后重试校牌',e.message)
 return null
}):null
window.mountDayuStudio=views=>{
 mountStudio(views)
 performance.mark('portrait-ready')
 delete window.mountDayuStudio
}
window.takeAdmission=views=>{
 delete window.takeAdmission
 window.mountDayuStudio?.(views)
 return {opening,issueCard,startVisit,personal}
}

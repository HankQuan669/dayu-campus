import {campuses} from '../data.js'
import {shots} from '../viewpoints.js'
import {campusWalks} from '../walks.js'
import {locationOf} from '../rooms/replies.js'
export const sites={old:'老校区',new:'新校区'}
export const locations=new Map()
for(const site of ['old','new']){
 const entries=new Map([['',{name:'全校',hash:site,group:'校区'}]])
 for(const p of campuses[site].points)entries.set(p.id,{name:p.name,hash:site+'/'+p.id,group:'校园地点'})
 if(site==='old')for(const [id,list] of Object.entries(campusWalks)){
  for(const p of list)entries.set(p.id,{name:p.name,hash:'old/walk/'+id+'/'+(list.indexOf(p)+1),group:id==='axis'?'南门中轴':'去老食堂'})
 }
 for(const v of shots)if(site===v.site)entries.set('view-'+v.id,{name:v.name,hash:site+'/view/'+v.id,group:'影像视点'})
 locations.set(site,entries)
}
export function locate({site,spot='',room=''}){
 const cell=room?locationOf(room):null,point=locations.get(site)?.get(spot)
 if(!point)throw Error('地点和校区不符。')
 if(room&&!cell)throw Error('找不到这个编号，请对照房间图填写。')
 if(cell&&site!==cell.building.site)throw Error('这个房间属于'+sites[cell.building.site]+'，请切换校区。')
 return cell?{site,spot:'',room:cell.id,name:cell.building.name+' '+cell.id,hash:cell.extra?site+'/'+(cell.building.point||''):cell.id.replace(/[a-z]$/,'')}:
 {site,spot,room:'',name:point.name,hash:point.hash}
}
export function caption(data){
 const p=locate(data)
 return sites[p.site]+(p.name==='全校'?'':' · '+p.name)
}

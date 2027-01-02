import {cssColor} from './atmosphere.js'

// 时钟与相机使用同一幅校园剪影和同一组光照数据，各自维护时间与天气。
export function paintVista(el,light,stars,localGlow=0){
 const {minute,sky,fog,sun,set,rise}=light
 el.style.setProperty('--zenith',cssColor(sky));el.style.setProperty('--horizon',cssColor(fog))
 const past=minute>set,night=past||minute<rise
 const fraction=night?((past?minute:minute+1440)-set)/(1440+rise-set):(minute-rise)/(set-rise)
 const [pin,orb]=el.querySelectorAll('svg>g')
 pin.setAttribute('opacity',stars?light.stars*(1-.83*localGlow):0)
 orb.setAttribute('transform','translate('+(167+113*fraction)+' '+(60-36*Math.abs(sun[1]))+') scale('+(night?.64:1)+')')
}

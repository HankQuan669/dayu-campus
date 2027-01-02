// 田径场中线沿东西方向。所有尺寸用米，草坪中心为 (-191.2,-62)。
export const fieldZ=-62,stageX=-232.4,archX=-156.5
export function ceremonyTitle(entry){
 // 未办校牌的取景和静态导出保留实拍的届别。
 const year=/^\d{4}$/.test(entry)&&+entry>=1923&&+entry<=9996?Number(entry)+3:2026
 return year+' 届高三成人礼'
}
export const ceremonySeats=[]
const obstacles=[]
function obstacle(x,z,w,d){obstacles.push({x,z,a:w/2,b:d/2})}
function section(x,z,rows,cols,step=.963,pitch=.697,desk=false){
 const dx=(rows-1)*step,dz=(cols-1)*pitch
 ceremonySeats.push({x,z,rows,cols,step,pitch,desk})
 obstacle(x+dx/2,z+dz/2,dx+(desk?.54:.438),dz+(desk?.639:.46))
}
for(let s of [-1,1]){
 for(let j=0;j<6;j++){
  const z=fieldZ+s*(4.096+6.7*j)-(s===1?0:.697*6)
  for(let i=0;i<5;i++)section(-218+i*10.25,z,8,7)
 }
 // 前排中部的短列和主席台前的两排课桌
 section(-218,fieldZ+(s===1?.81:-2.204),11,3)
 section(-222.6,fieldZ+(s===1?.61:-2.69),2,4,1.2,.692,true)
 obstacle(archX,fieldZ+9.11*s,1.77,2.19)
 obstacle(-147.1,fieldZ+s*21.05,.91,20.3)
 for(let j=0;j<9;j++)obstacle(-230.6,fieldZ+s*(10.45+4.2*j),.38,.38)
}
obstacle(stageX+1.35,fieldZ,3.32,16.6)
export function ceremonyBlocked(x,z,r){
 if(x< -234.2||x> -145.2||z< -109||z> -15)return false
 for(const o of obstacles){
  const a=Math.abs(x-o.x)-o.a,b=Math.abs(z-o.z)-o.b
  if(a<r&&b<r&&(a<=0||b<=0||a*a+b*b<r*r))return true
 }
 return false
}

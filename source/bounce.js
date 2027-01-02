import * as T from 'three'
// 按楼层绘制一组室内遮蔽图。每格的红通道是桌椅、讲台和墙脚的接触阴影，绿通道近似两侧采光。
// 跨楼层时按世界位置选格，避免把楼下的树影和课桌投到楼上的走廊。
export function indoor(w){
 const cv=document.createElement('canvas'),g=cv.getContext('2d',{alpha:false}),sw=512,sh=128
 // 按可进入楼层分格，第一实验楼和最后加入的独立空间也要有自己的格子。
 const decks=w.decks||[],old=w.data.id==='old'
 const floors=decks.reduce((n,{b})=>n+b.n+(b.roundOffice?1:0),old?1:0)
 cv.width=4*sw;cv.height=Math.max(1,Math.ceil(floors/4))*sh;g.fillStyle='black';g.fillRect(0,0,cv.width,cv.height)
 let j=0,terms=[]
 const bounds=[]
 function area({left:l,right:u,N:n,F:d,y:level,n:count},obs){
  const width=u-l,depth=d-n,base=level(0)-.032,roof=level(count)-.032
  // 食堂和萤竹楼的一楼比标准层高，实验楼台基也更高。
  const first=level(1)-level(0),H=count>1?(level(count)-level(1))/(count-1):first
  const extra=first-H
  bounds.push({l,u,n,d,base,roof})
  let add=(x,z,dx,dz,red)=>{
   let intensity=red*.16
   for(let [a,t] of [[.059,2.67],[.144,1.74],[.25,1.1],[.366,.76],[.51,.45],[.71,.27]]){
     g.fillStyle='rgb('+Math.round(intensity*t)+',0,0)'
     g.fillRect(x-dx-a,z-dz-a,2*(dx+a),2*(dz+a))
   }
  }
  let a=j
  for(let f=0;f<count;f++,j++){
    let x=j%4*sw,y=Math.floor(j/4)*sh
    g.save();g.translate(x+2,y+2);g.beginPath();g.rect(0,0,sw-4,sh-4);g.clip()
    g.scale((sw-4)/width,(sh-4)/depth);g.translate(-l,-n)
    let gr=g.createLinearGradient(0,n,0,d)
    for(let [t,k] of [[0,212],[.14,188],[.32,102],[.49,81],[.72,153],[.8,174],[1,255]])gr.addColorStop(t,'rgb(0,'+k+',0)')
    g.fillStyle=gr;g.fillRect(l,n,width,depth)
    g.globalCompositeOperation='lighter'
    for(let o of obs(f)){
      let inside=o.x>=l-.5&&o.x<=u+.5&&o.z>n-.5&&o.z<d+.5
      if(!inside||o.w>width*.35&&o.d>depth*.32)continue
      add(o.x,o.z,o.w,o.d,o.w>.28&&o.d>.3?232:191)
    }
    g.restore()
  }
  let num=n=>n.toFixed(4)
  terms.push(`if(vField.x>${num(l)} && vField.x<${num(u)} && vField.z>${num(n)} && vField.z<${num(d)} && vField.y>${num(base)} && vField.y<${num(roof)}){
    float dy=vField.y-${num(base)};
    float which=clamp(floor((dy-(${num(extra)}))/${num(H)}),0.,${num(count-1)});
    float ix=which+${num(a)};
    float shY=dy-which*${num(H)}-(which<0.5?0.0:${num(extra)});
    float storyHeight=which<0.5?${num(first)}:${num(H)};
    vec2 uvXZ=(vField.xz-vec2(${num(l)},${num(n)}))/vec2(${num(width)},${num(depth)});
    vec2 xy = vec2(mod(ix,4.),floor(ix/4.))*vec2(512.,128.)+vec2(2.)+uvXZ*vec2(508.,124.);
    vec2 indoors=texture2D(deskMap,xy/vec2(${cv.width}.,${cv.height}.)).rg;
    float rim=smoothstep(0.0,0.023,min(min(uvXZ.x,1.0-uvXZ.x),min(uvXZ.y,1.0-uvXZ.y)));
    float halo=0.78+0.22*indoors.g;
    float sideLight = 0.068+indoors.g*0.153;
    float distAway = max(max(max(${num(l)}-cameraPosition.x,cameraPosition.x-(${num(u)})),max(cameraPosition.z-(${num(d)}),${num(n)}-cameraPosition.z)),max(0.,cameraPosition.y-${num(roof)}));
    float outside = smoothstep(.13,7.71,distAway);
    float rafter = 0.64+0.36*smoothstep(0.,1.06,storyHeight-shY);
    float shadeLevel = clamp((.63+.173*indoors.g)*rafter,.47,.98);
    vec3 localLamp=lampColor*nightFactor*halo;
    outgoingLight *= mix(vec3(1.),vec3(.896,.971,1.04)*shadeLevel,rim*(.41+.59*outside));
    outgoingLight += diffuseColor.rgb*(vec3(sideLight)*vec3(.96,1.,1.11)*(1.-.68*outside)+localLamp)*rim;
    float contact=(1.0-smoothstep(0.11,0.86,shY))*indoors.r;
    outgoingLight*=1.0-contact*0.72;
   }`)
 }
 for(const {b,levels} of decks){
  area(b,f=>b.dining&&!f?w.obs:levels[f].obs)
  if(b.roundOffice){
   const r=b.roundOffice.w/2
   area({left:b.x-r,right:b.x+r,N:b.F,F:b.lobby.porch.front,n:1,y:f=>b.y(1+f)},()=>levels[1].obs)
  }
 }
 if(old)area({left:-36.42,right:-24.32,N:23.386,F:38.67,n:1,y:f=>.173+f*3.737},()=>w.obs)
 // 人物以身体中心取样，进出门洞时柔和过渡。相机在窗外也不改变屋内人物的受光。
 function strength({x,y,z}){
  const mid=y+1
  for(const b of bounds){
   if(mid<=b.base||mid>=b.roof||x<=b.l||x>=b.u||z<=b.n||z>=b.d)continue
   const t=Math.min(1,Math.min(x-b.l,b.u-x,z-b.n,b.d-z,b.roof-mid)/.68)
   return t*t*(3-2*t)
  }
  return 0
 }
 const texture=new T.CanvasTexture(cv);texture.flipY=false;texture.colorSpace=T.NoColorSpace
 texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 return {texture,strength,terms:terms.join(' else ')}
}

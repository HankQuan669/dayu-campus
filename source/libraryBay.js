import {W,box,cyl,beam,face,block,seg,shadow,mark,zone} from './world.js'

// 北侧樟树下仰拍。转角窗沿三段折线转到端墙，窗上横披和下层压檐连续相接。
export function libraryBay(side){
 const warm='#efe9d8',sill='#eee7d7',aluminium='#e2e2da',glass='#6c97a4'
 const poly=[[-2.526,-.241],[-2.526,.458],[-1.161,1.736],[1.161,1.736],[2.526,.458],[2.526,-.241]]
 const list=[1,2,2,2,1]
 W.part='图书馆北 · 折角窗'
 zone('libraryBay'+side,0,.729,5.246,2.19,16.513)
 mark(0,.659,5.15,1.855,'#baa98a',4,.68)
 shadow(0,.626,7.41,4.9,.354,.177)
 block(0,.14,5.095,.831,16.518)
 block(0,1.087,2.45,1.364,16.518)
 for(let j=0;j<5;j++){
  const a=poly[j],b=poly[j+1]
  seg(a,b,d=>{
   if(j===1||j===3)block(0,-.181,d,.458,16.46)
   for(let f=0;f<4;f++){
    const y=f*3.83+.169,v=y+2.042,k=list[j]
    box(0,v,-.071,d+.046,2.367,.163,glass,'glass')
    for(let i=0;i<k;i++){
     const u=d*((i+.5)/k-.5)
     box(u,v+.953,.019,d/k-.043,.375,.04,'#557c8e','glass')
     box(u,v-.188,.054,d/k-.047,1.89,.018,(f+j+i)%3===0?'#8aafad':'#7fa0aa','glass')
     if(i)box(u-d/(2*k),v,.057,.066,2.346,.09,aluminium,'metal')
    }
    for(const x of [-d/2,d/2])box(x,v,.061,.086,2.349,.143,aluminium,'metal')
    for(const h of [-1.151,.662,.727,1.15])box(0,v+h,.068,d+.033,.048,.094,aluminium,'metal')
    box(0,v-1.196,.006,d+.082,.082,.23,'#cec8b6','stone')
    box(0,v+1.192,-.036,d+.083,.063,.438,'#aaa699')
   }
   for(let f=0;f<=4;f++){
    const H=f===0?.997:f===4?1.719:1.446
    const top=.999+3.83*f+(f===4?.273:0)
    box(0,top-H/2,-.051,d+.143,H,.405,warm)
    box(0,top-.041,.028,d+.164,.074,.326,sill,'stone')
    box(0,top-H+.029,.052,d+.174,.063,.255,'#d4d0c6')
   }
  })
 }
 face(poly.map(([x,z])=>[x,16.596,z]),'#b4afa6','stone')
 // 立管沿两翼靠窗的接缝下引，绕过窗台。
 const x=-side*2.689
 cyl(x,8.018,.232,.068,15.794,'#d7d7cc','metal')
 for(let i=0;i<4;i++)cyl(x,.789+3.83*i,.232,.081,.071,'#b6b8ae','metal')
 beam([x,15.865,.232],[x,16.001,-.225],.071,aluminium,'metal')
 beam([x,.742,.233],[x,.42,.564],.072,aluminium,'metal')
 cyl(x,.31,.564,.072,.253,aluminium,'metal')
}

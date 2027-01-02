// 发布验证只用本机生成的、自带所有纹理的 GLB。
export function checkModel(glb){
 const bad=()=>{throw Error('请使用完整、自带纹理的校园 GLB 模型。')}
 if(glb.byteLength<28||glb.byteLength>256*1024**2)bad()
 const v=new DataView(glb),get=i=>v.getUint32(i,true)
 if(get(0)!==0x46546c67||get(4)!==2||get(8)!==v.byteLength||get(16)!==0x4e4f534a)bad()
 const n=get(12),bin=20+n
 if(n>32*1024**2||n%4||bin+8>v.byteLength||get(bin+4)!==0x004e4942||bin+8+get(bin)!==v.byteLength)bad()
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,n)))
 if(doc.asset?.version!=='2.0'||doc.buffers?.length!==1||doc.buffers[0].uri!==undefined||
    doc.buffers[0].byteLength>get(bin)||!Array.isArray(doc.bufferViews))bad()
 for(const image of doc.images||[]){
  if(image.uri!==undefined||!doc.bufferViews[image.bufferView]||!['image/png','image/jpeg','image/webp'].includes(image.mimeType))bad()
 }
 for(const view of doc.bufferViews){
  const start=view.byteOffset??0
  if(view.buffer!==0||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(view.byteLength)||
     view.byteLength<1||start+view.byteLength>get(bin))bad()
 }
}

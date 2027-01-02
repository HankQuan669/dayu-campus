'use strict'
// 保留纸张和夹具的所有坐标。只重写各画心所用的纹理、图片尺寸和出处。
// 移除旧图字节，再按 glTF 的四字节边界重排，避免换图后仍在文件里藏着旧图。
const utf8=new TextEncoder(),decoder=new TextDecoder()
const pad=n=>(n+3)&~3
function parse(bytes){
 const r=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const u=i=>r.getUint32(i,true)
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==r.byteLength||u(16)!==0x4e4f534a)throw Error('无法读取明信片模型')
 const i=20+u(12),doc=JSON.parse(decoder.decode(bytes.subarray(20,i)))
 if(u(i+4)!==0x004e4942||i+8+u(i)!==bytes.length||doc.buffers.length!==1)throw Error('画心需要内嵌图像')
 return {doc,bin:bytes.subarray(i+8)}
}
function assemble(doc,bin,updates){
 const chunks=[]
 let total=0
 for(const [i,v] of doc.bufferViews.entries()){
  const old=v.byteOffset||0,data=updates.get(i)||bin.subarray(old,old+v.byteLength)
  chunks.push([total,data])
  v.byteLength=data.length;v.byteOffset=total;total+=pad(data.length)
 }
 doc.buffers[0].byteLength=total
 const header=utf8.encode(JSON.stringify(doc)),n=pad(header.length),offset=20+n,out=new Uint8Array(offset+8+total)
 const v=new DataView(out.buffer)
 const u=(start,a)=>a.forEach((x,i)=>v.setUint32(start+i*4,x,true))
 u(0,[0x46546c67,2,out.length,n,0x4e4f534a])
 out.set(header,20);out.fill(32,20+header.length,offset)
 u(offset,[total,0x004e4942])
 for(const [i,chunk] of chunks)out.set(chunk,offset+8+i)
 return out
}
function slots(doc){
 return doc.nodes.filter(n=>Number.isInteger(n.extras?.slot)).sort((a,b)=>a.extras.slot-b.extras.slot)
}
function index(doc,node){
 const {material}=doc.meshes[node.mesh].primitives[0]
 const texture=doc.textures[doc.materials[material].pbrMetallicRoughness.baseColorTexture.index]
 return {texture,image:doc.images[texture.source]}
}
function fill(template,items){
 const {doc,bin}=parse(template),changes=new Map(),frames=slots(doc)
 if(frames.length!==items.length||!frames.length)throw Error('这款模型需要 '+frames.length+' 张画')
 for(const [k,node] of frames.entries()){
  const art=items[k],{texture,image}=index(doc,node)
  if(!['image/jpeg','image/png'].includes(art.type)||!art.data?.length||!art.id)throw Error('请选择 JPG 或 PNG')
  if(changes.has(image.bufferView))throw Error('请为每张画单独保留画心')
  image.mimeType=art.type;image.name=texture.name=art.id
  const mat=doc.materials[doc.meshes[node.mesh].primitives[0].material]
  if(art.type==='image/png')mat.alphaMode='BLEND'
  else delete mat.alphaMode
  node.name='画心 '+(k+1)+' · '+art.id
  node.extras={slot:k,artwork:art.id,medium:art.local?'local-image':'illustration',title:art.title||art.id}
  if(art.revision)node.extras.revision=art.revision
  if(art.ref)node.extras.reference=art.ref
  // 按图片比例留出纸白。只调整正面的画心网格，不改变原图字节及卡纸尺寸。
  const ratio=art.width/art.height/(130/81)
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('图片尺寸无效')
  node.scale=[Math.min(1,ratio),Math.min(1,1/ratio),1]
  changes.set(image.bufferView,art.data)
 }
 doc.asset.copyright='Dayu Campus · JelsonWang, HankQuan669, Simuluv & contributors · CC BY 4.0 (original paper models and project art only) · https://github.com/DayuCampus/dayu-campus'
 return assemble(doc,bin,changes)
}
module.exports={parse,slots,fill,index}

import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {classBin} from '../art/classBin.js'
import {observatory} from '../art/observatory.js'
import {campusLight} from '../sunlight.js'
import {figure} from '../people/figure.js'
import {feline} from '../art/feline.js'
import {specimens,examples} from './modelData.js'
import {waterStation} from '../art/waterStation.js'
import {books} from '../bookList.js'
import {single,lineOfPrints,rack,stockPrint,bySite} from '../postcards/rack.js'
import {bookGeometry,bookMaterial} from '../art/textbooks.js'
import {drainCovers} from '../coverScene.js'
import {collectible,findNames} from '../art/finds.js'

function shelf(){
 const group=new T.Group(),mat=bookMaterial()
 group.name='高中课本与教辅'
 books.forEach((q,id)=>{
  const g=bookGeometry([{id,at:[0,q.thickness/2,0],a:0,up:false}])
  const m=new T.Mesh(g,mat)
  m.name=q.title;m.position.set((Math.floor(id/4)-1.5)*.33,0,(1.5-id%4)*.23)
  group.add(m)
 })
 return group
}
function cover(){
 const root=new T.Group()
 drainCovers(root,'old')
 const model=root.children[0].children[0]
 model.position.set(0,0,0);model.removeFromParent();model.name='雨水井'
 return model
}
async function pack(o){
 const scene=new T.Scene()
 scene.add(o)
 const buffer=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true,maxTextureSize:2048})
 const model=await new GLTFLoader().parseAsync(buffer,'')
 let triangles=0
 model.scene.traverse(obj=>{if(obj.isMesh)triangles+=(obj.geometry.index?.count||obj.geometry.attributes.position.count)/3})
 if(!triangles||new T.Box3().setFromObject(model.scene).isEmpty())throw Error(o.name+' 导出异常')
 const url=await new Promise(ok=>{
  const file=new FileReader()
  file.onload=()=>ok(file.result);file.readAsDataURL(new Blob([buffer]))
 })
 return {data:url.split(',')[1],triangles}
}
window.models=async()=>{
 const files={},bookcase=shelf()
 files['books.png']={data:bookcase.children[0].material.map.image.toDataURL('image/png').split(',')[1]}
 files['books.glb']=await pack(bookcase)
 files['cover.glb']=await pack(cover())
 files['water-pair.glb']=await pack(waterStation())
 files['water-single.glb']=await pack(waterStation({count:1}))
 files['class-bin.glb']=await pack(classBin())
 for(const site of ['old','new']){
  const station=observatory(site)
  station.update(campusLight(1035,80),0,true)
  files['station-'+site+'.glb']=await pack(station.root)
 }
 const old=await Promise.all(bySite('old').map(stockPrint)),recent=await Promise.all(bySite('new').map(stockPrint))
 files['postcard.glb']=await pack(single(old[0]))
 files['photopair.glb']=await pack(lineOfPrints([old[2],recent[1]]))
 files['photoline.glb']=await pack(lineOfPrints([old[1],old[2],recent[0],recent[1]]))
 files['rack-old.glb']=await pack(rack(old))
 files['rack-new.glb']=await pack(rack(recent))
 const cats=new T.Group(),students=new T.Group()
 for(const {id,x,z,pose} of specimens){
  const cat=feline(id,pose)
  cat.root.name=id;cat.root.position.set(x,0,z);cats.add(cat.root)
 }
 files['cats.glb']=await pack(cats)
 for(const o of examples){
  const person=figure(o)
  person.pose(0,0,true);person.root.name=o.id;person.root.position.x=o.x
  students.add(person.root)
 }
 files['students.glb']=await pack(students)
 for(const id of Object.keys(findNames)){
  const item=collectible(id)
  item.scale.multiplyScalar(.065)
  files[id+'.glb']=await pack(item)
 }
 return files
}

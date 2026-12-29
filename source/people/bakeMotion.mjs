// Quaternius, Universal Animation Library (Standard), CC0 1.0
// https://quaternius.com/packs/universalanimationlibrary.html
// node people/bakeMotion.mjs captures/ual.glb  (Unreal-Godot/UAL1_Standard.glb)
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const data=fs.readFileSync(process.argv[2])
if(createHash('sha256').update(data).digest('hex')!=='69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997')throw Error('Expected UAL1_Standard.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'')
const mixer=new T.AnimationMixer(scene)
const pos=name=>scene.getObjectByName(name).getWorldPosition(new T.Vector3())
const dir=(a,b)=>pos(b).sub(pos(a)).normalize()
function sample(){
 const torso=dir('pelvis','neck_01'),shoulders=dir('upperarm_r','upperarm_l')
 const row=[pos('pelvis').x,Math.atan2(torso.z,torso.y),-Math.atan2(shoulders.z,shoulders.x),shoulders.y]
 for(const s of ['r','l']){
  const limb=(a,b)=>dir(a+'_'+s,b+'_'+s)
  const foot=limb('foot','ball')
  row.push(...limb('thigh','calf').toArray(),...limb('calf','foot').toArray(),
   Math.atan2(-foot.y,foot.z)-.07,...limb('upperarm','lowerarm').toArray(),
   ...limb('lowerarm','hand').toArray())
 }
 row.push(pos("pelvis").y)
 return row.map(x=>Math.round(x*1000))
}
const tracks={}
for(const name of ['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Jump_Start','Jump_Loop','Jump_Land']){
 const clip=animations.find(c=>c.name===name)
 mixer.stopAllAction()
 const act=mixer.clipAction(clip)
 act.clampWhenFinished=true
 act.setLoop(T.LoopOnce,1).play()
 const count=Math.round(clip.duration*(name==='Jump_Loop'?6:24))
 tracks[name]=Array.from({length:count+1},(_,i)=>{
  mixer.setTime(clip.duration*i/count)
  return sample()
 })
}
fs.writeFileSync(new URL('./motion.json',import.meta.url),JSON.stringify(tracks).replaceAll('],[','],\n[')+'\n')

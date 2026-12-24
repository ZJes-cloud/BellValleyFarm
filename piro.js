import {T} from './models.js'
import {customPet} from './packs.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

const source=[]
export async function loadPals(){
 const loader=new GLTFLoader()
 await Promise.all(window.PLUSH.map(async (text,id)=>{
  const data=atob(text),bytes=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
  const {scene,animations}=await loader.parseAsync(bytes.buffer,'')
  scene.traverse(o=>{
   if(!o.isMesh)return
   o.frustumCulled=false
   o.material.roughness=.93
   o.material.map.anisotropy=4
  })
  source[id]={scene,animations}
 }))
 delete window.PLUSH
}

export function makePet(three,id=0){
 if(id>=100){const extra=customPet(id);if(extra)return extra}
 const {scene,animations}=source[id]||source[0]
 const root=new T.Group(),model=clone(scene),mixer=new T.AnimationMixer(model)
 root.add(model)
 const actions=Object.fromEntries(animations.map(c=>[c.name,mixer.clipAction(c)]))
 let current=actions.Idle
 current.play()
 current.time=(id*.539)%3
 root.userData.animate=(dt,key='Idle')=>{
  const next=actions[key]||actions.Idle
  if(next!==current){
   current.fadeOut(.14)
   next.reset().fadeIn(.14).play()
   current=next
  }
  mixer.update(dt)
 }
 root.userData.release=()=>{
  mixer.stopAllAction()
  mixer.uncacheRoot(model)
  model.traverse(obj=>obj.skeleton?.dispose())
 }
 return root
}

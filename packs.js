import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import * as T from 'three'
import {pals,series,skills,items} from './catalog.js'
const imported=new Map()
export const customPet=id=>imported.has(id)?clone(imported.get(id)):null
// Pack data is bundled at build time so file:// play works without a server.
export async function install(packs=[]){
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{if(/^(?:data:|blob:)/.test(url))return url;throw Error('只支持内嵌贴图的 GLB')})
 const loader=new GLTFLoader(manager)
 for(let pack of packs){
 if(pack.series)series.push(pack.series)
 for(let entry of pack.characters){
 const {glb,...a}=entry
 if(!series.some(x=>x.id===a.set)||pals.some(p=>p.id===a.id||p.model===a.model)||!skills[a.skill]||!items[a.fav])throw Error('无效的角色清单 '+a.id)
 const buffer=Uint8Array.from(atob(glb),c=>c.charCodeAt(0)).buffer
 const {scene}=await loader.parseAsync(buffer,'')
 const bounds=new T.Box3().setFromObject(scene,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 if(!(size.y>0&&Number.isFinite(size.y)))throw Error('空模型 '+a.id)
 const group=new T.Group(),k=(a.height||2.44)/size.y
 const anchor=new T.Group();group.add(anchor);anchor.add(scene);anchor.scale.setScalar(k)
 anchor.position.set(-center.x*k,-bounds.min.y*k,-center.z*k)
 scene.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}})
 imported.set(a.model,group);pals.push(a)
 }
 }
}

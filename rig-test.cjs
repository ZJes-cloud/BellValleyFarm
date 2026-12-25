// Sample the exported animation tracks with the same three.js skinning code used in the game.
const assert=require('node:assert/strict'),fs=require('fs'),sharp=require('sharp')
;(async()=>{
 const T=await import('three')
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 let vertices=0,clips=0,maxMotion=0,low=0
 global.self=globalThis
 // No browser or GPU required. Verify the JPEG below, then substitute a bitmap of the same size.
 global.createImageBitmap=async blob=>{const meta=await sharp(Buffer.from(await blob.arrayBuffer())).metadata();assert.equal(meta.width,1024);assert.equal(meta.height,1024);return {width:meta.width,height:meta.height,close(){}}}
 for(let id=0;id<23;id++){
  const bytes=fs.readFileSync('models/'+id+'.glb')
  const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  let mesh
  scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
  assert(mesh&&mesh.material.map.image.width===1024)
  assert.deepEqual(animations.map(c=>c.name),['Idle','Walk','Joy'])
  const mixer=new T.AnimationMixer(scene),a=mesh.geometry.attributes
  vertices+=a.position.count
  const w=new T.Vector4()
  for(let i=0;i<a.position.count;i++){
   w.fromBufferAttribute(a.skinWeight,i)
   assert(Math.abs(w.x+w.y+w.z+w.w-1)<1e-5)
  }
  for(const clip of animations){
   clips++
   const action=mixer.clipAction(clip).play()
   const samples=[],v=new T.Vector3()
   let distance=0
   for(let t=0;t<=24;t++){
    mixer.setTime(clip.duration*t/24)
    scene.updateMatrixWorld(true);mesh.skeleton.update()
    for(let i=0;i<a.position.count;i+=4){
     mesh.getVertexPosition(i,v)
     assert(Number.isFinite(v.y)&&v.y>-.01&&v.y<1.32)
     low=Math.min(low,v.y)
     if(!t)samples.push(v.clone())
     else distance=Math.max(distance,v.distanceTo(samples[i/4]))
    }
   }
   assert(distance>.01&&distance<.55)
   maxMotion=Math.max(maxMotion,distance)
   action.stop()
  }
 }
 console.log('PASS 23 packed 1024px colour maps, '+vertices+' weighted vertices and '+clips+' animated clips', {maxMotion,low})
})()

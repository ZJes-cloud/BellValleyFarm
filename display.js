import {T} from './models.js'
import {makePet} from './piro.js'
let render,canvas
export function showroom(mount,size=400){
 if(!render){
 canvas=document.createElement('canvas')
 render=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
 }
 render.setSize(size,size,false);canvas.className='spinModel';mount.appendChild(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.45,1.45,1.45,-1.45,.1,30)
 camera.position.set(0,1.15,9.72);camera.lookAt(0,0,0)
 const sun=new T.DirectionalLight(0xfff4e7,2.02);sun.position.set(-5,8,5)
 const back=new T.DirectionalLight(0xffecd9,2.48);back.position.set(5,4,-5)
 scene.add(sun,back,new T.HemisphereLight(0xfffaff,0xffeadf,2.08))
 let current,theta=0,held=false,last=0,frame,sc=1
 function update(id,angle=0){
 if(current){current.userData.release?.();scene.remove(current)}
 current=makePet(T,id);scene.add(current)
 const bounds=new T.Box3().setFromObject(current,true),length=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const framing=mount.id==='showroom'
 sc=(framing?2.25:2.49)/Math.max(length.y,length.x)
 current.position.y=-center.y*sc-(framing?.105:0);current.scale.setScalar(sc);theta=angle
 draw()
 }
 function draw(){current.rotation.y=theta;render.render(scene,camera)}
 let previous=0,joy=0,choice='Idle'
 function loop(t){
 if(!canvas.isConnected)return
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 current.userData.animate?.(Math.min((t-previous)/1000,.095),t<joy?'Joy':choice);previous=t
 }
 if(!held&&t-last>1700&&!matchMedia('(prefers-reduced-motion: reduce)').matches){if(sway)theta=.21*Math.sin(t*.00132);else theta+=.005}draw()
 frame=requestAnimationFrame(loop)
 }
 function selectMotion(key){
  choice=key;joy=0;theta=0;sway=true
  for(const b of mount.parentElement.querySelectorAll('[data-motion]'))b.setAttribute('aria-pressed',String(b.dataset.motion===key))
 }
 let sway=false
 function interactive(id,opening=false,celebrate=false){
 if(celebrate)joy=performance.now()+1490
 sway=opening
 for(const b of mount.parentElement.querySelectorAll('[data-motion]'))b.onclick=()=>selectMotion(b.dataset.motion)
 update(id,-.09)
 canvas.setAttribute('aria-label','拖动旋转 3D 伙伴')
 let x=0
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);held=true;sway=false;x=e.clientX}
 canvas.onpointermove=e=>{if(held){theta+=(e.clientX-x)*.022;x=e.clientX;draw()}}
 canvas.onlostpointercapture=canvas.onpointerup=()=>{held=false;last=performance.now()}
 canvas.ondblclick=()=>{theta=0;draw()}
 frame=requestAnimationFrame(loop)
 return ()=>{cancelAnimationFrame(frame);current.userData.release?.();canvas.remove()}
 }
 return {canvas,interactive,update}
}

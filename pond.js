import {T,pi,sin,cos,put,group,ball,cyl,tor,rod,rock,leaf,flower,bake} from './models.js'
import {makePet} from './piro.js'
import {pals} from './catalog.js'
import {calendar} from './logic.js'
import shore from './riverbank.json'

// The Blender collections use the same world coordinates and colour space as the farm.
function collection(key){
 const [p,n,colors,i]=shore[key],geo=new T.BufferGeometry(),vc=new Float32Array(p.length)
 let index=0
 for(const [count,r,g,b] of colors)for(let j=0;j<count;j++){vc[index++]=r;vc[index++]=g;vc[index++]=b}
 geo.setAttribute('position',new T.Float32BufferAttribute(p.map(x=>x/1000),3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(n.map(x=>x/1000),3))
 geo.setAttribute('color',new T.BufferAttribute(vc,3))
 geo.setIndex(i)
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}))
 o.castShadow=o.receiveShadow=true
 return o
}
function forest(){
 const g=new T.Group()
 let seed=74
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function tree(x,z,h){
  const base=group(g,x,0,z),tint=[0x81bc2f,0x489f54,0xffa345,0x9fcb37][Math.floor(rand()*4)]
  cyl(base,0x955230,0,h*.44,0,.14,.22,h*.96)
  for(let i=0;i<6;i++){
   let a=2*pi*i/5,r=i===5?0:h*.205,y=h*(i===5?1.14:.88+rand()*.1)
   ball(base,i===5?0xc0db44:tint,r*cos(a),y,r*sin(a),h*.29,h*.3,h*.28)
  }
  for(let k=0;k<8;k++){
   let a=pi*k/4
   ball(base,k%2?0xf57f39:0xffcc40,.415*h*cos(a),h*(.73+rand()*.28),.42*h*sin(a),.11)
  }
 }
 for(let i=0;i<22;i++){
  let x=i-10,z=-6.6+rand()*.91
  ball(g,0x84c446,x,.03,z,1.67,.54+rand()*.45,2.12)
  if(i%2===0)tree(x,z+.45,1.67+rand()*2.4)
 }
 for(let i=0;i<54;i++){
  let x=(i-26)*.42,z=-4.83+rand()*.78
  if(x>1&&x<5.5)z-=1.34
  rock(g,i%2?0xabc0a2:0xaab2a2,x,.07,z,.31+rand()*.37,.25+rand()*.4,.5)
  ball(g,[0x519d47,0x96ca32,0x62ad32][i%3],x,.44,z-.36,.65,.32+rand()*.4,.61)
  if(i%2===1)flower(g,x,.64,z+.09,.16,i%3?0xfff9ce:0xff8f96)
 }
 for(let dir of [-1,1])for(let j=0;j<7;j++){
  const x=dir*(7.5+rand()),z=j-3.9
  ball(g,0x8dca45,x,.05,z,1.75,.46,1.75)
  if(j<5&&j%2===0)tree(x,z,1.9+rand()*1.7)
  for(let k=0;k<3;k++){
   const a=x-dir*(.77+rand()*.7),b=z+rand()-.5
   rock(g,k%2?0x9da795:0xc1c2a5,a,.17,b,.55,.35,.58)
   for(let i=0;i<5;i++)leaf(g,a,.38,b,2*pi*i/5,.48,.147,.62,i%2?0xaec91f:0x589e28)
   flower(g,a,.73,b+.17,.18,[0xff958c,0xfff4d9,0xffd944][k])
  }
 }
 for(const [x,z] of [[-5,-2],[-2.7,-3.4],[.8,-3.8],[6.3,1.82],[5.4,-1.74],[-5.8,3.6]]){
  for(let j=0;j<9;j++){
   const a=x+rand()-.5,b=z+rand()-.5
   leaf(g,a,.01,b,j,.42+rand()*.49,.087,1.04,j%2?0x659e26:0xa8ce33)
   if(j%3===1){
    const h=.83+rand()*.42
    rod(g,0x81a829,[a,0,b],[a+.05,h,b],.02)
    ball(g,0xb36237,a+.05,h,b,.065,.21,.065)
   }
  }
 }
 return bake(g)
}
function lotus(){
 const g=new T.Group()
 for(const [x,z,k] of [[-1,-2.8,.75],[4.85,2.1,1.1],[5.87,-1.35,.9],[-4,3.15,.8],[.03,3.32,.8],[.1,-2.3,.4],[3.83,2.7,.5],[-4,-1.65,.9],[-.6,2.84,.48],[3.7,-2,.51]]){
  const stem=group(g,x,.027,z);stem.scale.setScalar(k)
  for(let j=0;j<3;j++){
   const a=(j*2+x),r=j===0?0:.66
   cyl(stem,j?0x85c53f:0x55ad47,cos(a)*r,.017*j,sin(a)*r,j?.29:.49,j?.31:.51,.04)
  }
  if(k<.62)continue
  for(let j=0;j<12;j++){
   const a=j*pi/3+(j>5?.4:0),r=j>5?.09:.155
   const o=ball(stem,j>5?0xffd4cf:0xff809f,cos(a)*r,j>5?.278:.143,sin(a)*r,.088,.17,.102)
   o.rotation.set(j>5?.45:1.08,pi/2-a,0,'YXZ')
  }
  ball(stem,0xffb529,0,.28,0,.105)
 }
 return bake(g)
}
function swimmer(color){
 const g=new T.Group()
 ball(g,color,0,0,0,.38,.131,.168)
 ball(g,color,-.375,0,.083,.17,.06,.065).rotation.y=.45
 ball(g,color,-.375,0,-.083,.17,.06,.065).rotation.y=-.45
 for(const k of [-1,1]){
  ball(g,color,.025,0,k*.15,.124,.045,.083).rotation.y=.54*k
  ball(g,0x164e56,.206,.075,k*.106,.028)
 }
 return bake(g)
}
function water(){
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},tint:{value:new T.Color(0x3ccadb)},night:{value:0}},
  vertexShader:`varying vec2 river;
    void main(){river=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 river;
   uniform vec3 tint;
   uniform float clock,night;
   void main(){
     float t=clock*.7;
     vec2 p=river*vec2(1.,2.);
     float w=sin(p.x*1.5+t)*.19+cos(p.x*2.2-p.y*.8-t)*.14;
     float v=sin((p.y+w)*4.0+t)+cos((p.y+w)*1.7-t)+sin(p.x*6.0+t*.91);
     float coast=smoothstep(3.1,5.7,abs(river.x)*.45+river.y*.87+w);
     float shadow=1.-smoothstep(0.,.42,max(river.x+1.18,abs(river.y+1.16)-1.18)+.05*v);
     vec3 color=mix(tint,vec3(.061,.748,.525),.5+.38*sin(.94*river.x+.54*river.y+t*.1)+.08*v);
     color=mix(color,vec3(.013,.31,.27),max(coast,shadow*.72));
     color+=vec3(.023,.044,.035)*smoothstep(1.4,1.5,v);
     color+=vec3(.36,.31,.16)*smoothstep(2.64,2.71,v);
     color=mix(color,color*vec3(.16,.28,.54),night);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(44,38),mat)
 mesh.rotation.x=-pi/2
 return mesh
}

let instance
function create(){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-7,7,2.4,-2.4,.1,60)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
 renderer.setClearColor(0xb7dda2)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const sun=put(scene,new T.DirectionalLight(0xffedc7,2.02),-6,12,6)
 const sky=put(scene,new T.HemisphereLight(0xfff8f3,0xffd8bc,1.75))
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.4,far:32})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018
 const river=put(scene,water()),beds=put(scene,lotus())
 put(scene,forest());put(scene,collection('pier'))
 const bridge=put(scene,collection('bridge'),3.34,0,-3.95)
 const mill=put(scene,collection('mill'),4.72,0,-3.9)
 const wheel=put(scene,collection('wheel'),3.17,1,-2.44)
 const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(13*3),3)),new T.LineBasicMaterial({color:0xfffbe2}))
 line.frustumCulled=false;scene.add(line)
 const bob=group(scene)
 cyl(bob,0xff5024,0,.097,0,.028,.028,.31)
 ball(bob,0xfffcdd,0,.029,0,.095,.109,.095)
 ball(bob,0xfd4922,0,.275,0,.063,.079,.063)
 const rings=[0,1,2].map(()=>{const o=tor(scene,0xc7ffff,0,.04,0,.51,.012);o.rotation.x=pi/2;return o})
 const spray=Array.from({length:11},()=>ball(scene,0xc7faff,0,0,0,.04))
 const pole=group(scene,-2.07,1.11,1.43)
 for(let i=0;i<5;i++){
  const r=.049-i*.006
  rod(pole,i?0xe29a39:0x7a3b2d,[i*.55-.11,0,0],[i*.55+.44,0,0],r,r-.006)
  rod(pole,i?0x853c29:0xffdb77,[i*.55+.28,0,0],[i*.55+.35,0,0],r+.007)
 }
 tor(pole,0xdd7032,.22,-.077,0,.095,.032)
 const tip=new T.Vector3()
 const shadows=Array.from({length:7},(_,i)=>{
  const o=put(scene,swimmer([0x218980,0x26898b,0x2d9d9d][i%3]))
  o.castShadow=false;o.scale.setScalar(.55+.42*(i%3)/2)
  o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.57
  return o
 })
 const leap=put(scene,swimmer(0xff9b44))
 const insects=Array.from({length:24},()=>ball(scene,0xfff294,0,0,0,.023))
 const rain=Array.from({length:64},(_,i)=>{
  const d=ball(scene,0xf2faff,0,0,0,.008,.086,.008,5);d.rotation.z=-.2;return d
 })
 const hands=[null,null]
 let pet=null,model=-1,stamp,refresh=0,previous=0
 const shade=ball(scene,0x9c562b,-2.46,.563,1.08,.52,.012,.32)
 function mount(host,s){
  host.replaceChildren(renderer.domElement)
  const desired=pals.find(p=>p.id===s.lake.angler)?.model??-1
  if(model!==desired){
   if(pet){scene.remove(pet);pet.userData.release?.();pet=null}
   if(desired>=0){
    pet=put(scene,makePet(T,desired),-2.46,.56,1.08)
    pet.scale.setScalar(desired>=100?.76:2.02)
    pet.traverse(c=>{if(c.isMesh)c.castShadow=c.receiveShadow=true})
   }
   model=desired
  }
  // Dock hands tend the tackle. Only the front companion ever gets the rod.
  for(let i=0;i<2;i++){
   const id=pals.find(p=>p.id===s.teams.fish[i])?.model
   if(hands[i]?.userData.worker===id)continue
   if(hands[i]){scene.remove(hands[i]);hands[i].userData.release?.();hands[i]=null}
   if(id===undefined)continue
   const worker=put(scene,makePet(T,id),i?-5.58:-3.61,.56,i?1.57:1.33)
   worker.scale.setScalar(id>=100?.54:1.37)
   worker.userData.worker=id
   worker.rotation.y=i?.58:-.36
   hands[i]=worker
  }
  shade.visible=!!pet
  const fast=!!s.lake.spot
  bridge.visible=!fast;wheel.visible=mill.visible=fast
  river.material.uniforms.tint.value.set(fast?0x2679de:0x28b2de)
  renderer.shadowMap.enabled=s.options.quality
  function resize(){
   const W=Math.max(1,host.clientWidth),H=Math.max(1,host.clientHeight),ratio=W/H
   const w=Math.max(7.9,Math.min(16.1,4.88*ratio)),height=Math.max(3.74,w/ratio)
   const center=w<10?-.34:0
   const focus=height<3.8?.78:.91
   cam.position.set(center,8+focus,15);cam.lookAt(center,focus,0)
   Object.assign(cam,{left:-height*ratio/2,right:height*ratio/2,top:height/2,bottom:-height/2})
   cam.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,s.options.quality?2:1))
   renderer.setSize(W,H,false)
   renderer.shadowMap.needsUpdate=true
  }
  const watcher=new ResizeObserver(resize)
  watcher.observe(host);resize()
  let jump=0
  function draw(now,cast,gauging){
   const d=calendar(s),night=d.night,wet=d.sky==='rain'
   if(stamp!==d.sky+night){
    stamp=d.sky+night
    sun.color.set(night?0x95aeff:0xffedc7)
    sun.intensity=night?1.25:wet?1.34:2.02
    sky.color.set(night?0xbcc4ff:0xfff8f3)
    sky.intensity=night?1.17:1.75
    river.material.uniforms.night.value=Number(night)
   }
   const t=performance.now()/1000,delta=Math.min(.08,t-previous)
   previous=t
   const bite=gauging?.phase==='bite',shown=gauging?.shown||0
   const joy=jump-t>0,arc=joy?sin((jump-t)*pi/1.45):0
   if(pet){
    pet.userData.animate?.(delta,joy?'Joy':'Idle')
    pet.rotation.y=.44+.07*sin(t*1.31)+(bite?.19:0)
    pet.rotation.z=.025*sin(t*2.2)+.065*arc
   }
   for(const hand of hands)if(hand)hand.userData.animate?.(delta,joy?'Joy':'Idle')
   river.material.uniforms.clock.value=t*(fast?1.5:1)
   beds.position.y=.015+.012*sin(t*1.76)
   wheel.rotation.z=-t*.54
   for(let j=0;j<shadows.length;j++){
    const o=shadows[j],a=t*.45+j*1.6
    o.position.set(2.21+sin(a)*(j%2?2.31:2.94),.011,-1.34+.48*j+.413*cos(a*2))
    o.rotation.y=(cos(a)>0?0:pi)+sin(t*6+j)*.18
    o.visible=!cast||j%2===0
   }
   for(let j=0;j<rain.length;j++){
    const o=rain[j];o.visible=wet
    if(wet)o.position.set((j*13.14)%16-8,4-(t*5+j*.29)%4,cos(j*5.8)*4)
   }
   for(let j=0;j<insects.length;j++){
    const o=insects[j]
    o.visible=!wet
    o.position.set(sin(j*1.4)*7+.23*sin(t+j),.35+.32*sin(j*5+t*1.1),cos(j*1.72)*3)
    o.scale.setScalar((night?.049:.032)*(.5+.5*sin(t*2+j)))
   }
   pole.visible=!!pet
   const spooling=cast?Math.min(1,(now-cast.line.start)/650):0
   pole.rotation.z=joy?.55+arc*.57:cast?.42+.65*(1-spooling)-(bite?.17+.047*sin(t*19):shown?.085*cast.aim[0]+.06*sin(t*9):.025*sin(t*2)):.61+.025*sin(t*2)
   line.visible=!!cast;bob.visible=!!cast
   if(cast){
    const jitter=bite?.164:shown?.074:.017
    bob.position.set(-.3+spooling*2.04+sin(t*7)*jitter+(shown>=2&&cast.aim[1]?.34*sin(t*3):0),.048+1.47*(1-spooling)+sin(t*8)*jitter-(bite?.098:0),1.25+.12*sin(t*2))
    pole.localToWorld(tip.set(2.64,0,0))
    const v=line.geometry.attributes.position
    for(let j=0;j<=12;j++){
     const f=j/12
     v.setXYZ(j,tip.x+(bob.position.x-tip.x)*f,tip.y+(bob.position.y+.26-tip.y)*f-.21*sin(pi*f),tip.z+(bob.position.z-tip.z)*f)
    }
    v.needsUpdate=true
   }
   leap.visible=joy
   if(joy){leap.position.set(-.85+(jump-t)*1.73,.14+1.64*arc,1.14);leap.rotation.z=pi-.77*cos((jump-t)*pi/1.45)}
   rings.forEach((o,i)=>{
    const f=(t*(bite?1.56:.58)+i/3)%1
    o.visible=f<.91
    o.position.x=cast?bob.position.x:1.84;o.position.z=cast?bob.position.z:1.2
    o.scale.setScalar((.065+f*.92)*(bite?1.76:1))
   })
   spray.forEach((o,i)=>{
    o.visible=bite||joy&&jump-t>1.05
    if(o.visible){
     const k=(t*2.6+.178*i)%1
     o.position.set(bob.position.x+cos(i*3)*.68*k,.03+.47*sin(k*pi),bob.position.z+sin(i*3)*.68*k)
    }
   })
   if(!(refresh++%12))renderer.shadowMap.needsUpdate=true
   renderer.render(scene,cam)
  }
  return {draw,celebrate(){jump=performance.now()/1000+1.45},dispose(){watcher.disconnect();renderer.domElement.remove()}}
 }
 return {mount}
}
function pond(host,s){
 instance??=create()
 return instance.mount(host,s)
}

export {pond}

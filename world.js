import {landscapeColors} from './season-art.js'
import {waterfront} from './harbor.js'
import {T,group,put,ball,cyl,box,rod,rock,flower,leaf,bake,cos,sin,pi,tor,decor,soil,plant} from './models.js'
import {landscape,spots} from './land.js'
import {makePet} from './piro.js'
export const coord=index=>{const i=[5,6,1,2,9,10,4,7,0,3,8,11][index]??index;return [i<12?(i%4-1.5)*2.55:i<15?6.375:-6.375,0,1+((i<12?Math.floor(i/4):i%3)-1)*2.55]}
const XZ=[[8.74,4.84],[-3.34,-5.4],[3.06,-5.46],[-7.4,7.3],[7.73,7.3],[-8.74,-1.8],[8.28,-2.39],[-2.29,8.24]]
const clamp=x=>Math.min(1,Math.max(0,x))
export function makeWorld(canvas,arch,fx,ready){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.setClearColor(0xabc658);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-13,13,7.32,-7.32,.2,95)
 camera.position.set(0,20,21.02);camera.lookAt(0,0,-.98);camera.updateMatrixWorld()
 const sun=put(scene,new T.DirectionalLight(0xffebca,2.02),-9,16,6)
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:.1,far:41});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.00021;sun.shadow.radius=3
 const fill=put(scene,new T.HemisphereLight(0xfff8f3,0xffd8bc,1.75))
 const {rotor,ground,water,shore,all,roofs}=landscape(scene,arch)
 const forest=new T.Group()
 for(let side of [-1,1])for(let k=0;k<5;k++)for(let i=-4;i<=4;i++){
 let x=i*3.14+.65*sin(k*4),z=side*(14.8+k*3.45+1.35*cos(x*.76))
 for(let j=0;j<6;j++)ball(forest,[0x417d37,0x599836,0x78b844,0x7da435,0x9cc940,0xafd14a][j],x+1.19*sin(j*2),.62+j*.49+sin(i*7+k),z+.95*cos(j*2),2.2-j*.123,1.74-j*.057,1.97-j*.11,8)
 }
 const canopy=bake(forest);canopy.castShadow=false;scene.add(canopy)
 const recolor=landscapeColors(scene,[all,canopy],[
  [-2.65,0,-4.88,1.04,.22],[2.64,0,-4.88,.82,-.32],[-5.6,0,6.38,.93,.24],[5.55,0,6.32,1.11,-.23],
  [-8.68,0,-.59,1.19,.4],[9.43,0,3.85,1.1,-.54]
 ],ground,roofs)
 let current=0
 let W,H,D,scale=1,zoom=1,ratio=0,sleep=false
 const ctx=fx.getContext('2d'),pos=new T.Vector3()
 function screen(x,y,z){pos.set(x,y,z).project(camera);return [(pos.x+1)*W*.5,(1-pos.y)*H*.5]}
 function resize(zoomIn=zoom){
 zoom=zoomIn;W=innerWidth;H=innerHeight
 const ar=W/H,sw=Math.max(ar<1.05?16.65:22.5,Math.min(38,ar*14.65))/(zoom===1?1:ar<1.05?.85:1.12),sh=sw/ar
 const lift=zoom===1?0:ar<1.05?0:1.5
 camera.position.set(0,20,21.02+lift);camera.lookAt(0,0,-.98+lift);camera.updateMatrixWorld()
 canopy.visible=ar<1.22;camera.left=-sw/2;camera.right=sw/2;camera.top=sh/2;camera.bottom=-sh/2;camera.updateProjectionMatrix()
 scale=W/sw;D=Math.min(devicePixelRatio||1,Math.max(1,1850/W),1.7);renderer.setPixelRatio(D);renderer.setSize(W,H,false);fx.width=W*D;fx.height=H*D;ctx.setTransform(D,0,0,D,0,0)
 renderer.shadowMap.needsUpdate=true
 }
 resize()
 function shadows(){
 let cv=document.createElement('canvas');cv.width=cv.height=64
 let x=cv.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(61,35,8,.59)');g.addColorStop(1,'rgba(50,25,9,0)');x.fillStyle=g;x.fillRect(0,0,64,64)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})
 }
 const shad=shadows(),plane=new T.PlaneGeometry(1,1)
 function contact(g,x,z,w,l,y=.016){let o=put(g,new T.Mesh(plane,shad),x,y,z);o.rotation.x=-pi/2;o.scale.set(w,l,1);return o}
 for(let p of Object.values(spots))contact(scene,p[0],p[1],6.62,4.38)
 const dirt=[soil(),soil(true)],greens={},lands=[],furniture=[],props={},sparkles=[]
 for(let i=0;i<18;i++){
 let [x,_,z]=coord(i),g=group(scene,x,0,z)
 contact(g,0,.013,3.68,3.78)
 let o=dirt[0].clone();g.add(o)
 let shade=contact(g,0,0,2.8,2.76,.341)
 lands.push({g,o,shade,kind:null,obj:null,pop:0})
 }
 const hover=box(scene,new T.MeshBasicMaterial({color:0xfffbb8,transparent:true,opacity:.28,depthWrite:false}),0,.352,0,2.44,.01,2.41)
 hover.visible=false
 function highlight(i){hover.visible=i>=0;if(i>=0){let [x,y,z]=coord(i);hover.position.set(x,.355,z)}}
 let dim=0,weather='sun',graph=true
 const friends=[],harbor=waterfront(scene)
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 function sync({tiles,decos,night,sky,quality,season,walkers=[],walkSeed=0,town=[0,0,0],route=0}){
 let update=harbor.sync(town,route)
 if(graph!==quality){graph=quality;renderer.shadowMap.enabled=quality;update=true;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
 for(let i=0;i<18;i++){
 let l=lands[i],tile=tiles[i]
 if(l.g.visible!==!!tile)update=true
 l.g.visible=!!tile;if(!tile)continue
 let {wet,id,stage}=tile
 const d=dirt[wet?1:0];if(l.o.geometry!==d.geometry){l.o.geometry=d.geometry;update=true}
 let key=id==null?'':id+'-'+stage
 if(key===l.kind)continue
 l.kind=key;update=true;if(l.obj)l.g.remove(l.obj);l.obj=null;l.shade.visible=!!key
 if(key){let t=greens[key]??=plant(id,stage);l.obj=put(l.g,t.clone(),0,.34,0);l.pop=performance.now()}
 }
 // Give the walking paths back to new plots as the page fills up.
 const n=tiles.length,narrow=n>15&&W/scale<18.9
 const paths=[
   n<=15?[[-6,1.8],[-6.2,-.45],[-5.9,2.93],[-6.39,1.55]]:[[-8.27,1.61],[-8.31,-.45],[-8.22,2.55]],
   n<=12?[[5.99,2.44],[6.15,-.52],[6.25,1.6],[6.03,3.1]]:[[3.17,-3.6],[1.66,-3.68],[4.55,-3.62]],
   n<=12?[[.1,-3.69],[2.92,-3.78],[-2.8,-3.63]]:[[-3.1,-3.69],[-4.55,-3.78],[-1.45,-3.63]]
 ]
 if(narrow){
  paths[0]=[[0,-3.71],[-1.1,-3.77],[1.1,-3.69]]
  paths[1]=[[3.71,-3.62],[2.95,-3.75],[4.79,-3.66]]
  paths[2]=[[-3.71,-3.66],[-4.79,-3.78],[-2.95,-3.63]]
 }
 if(n<=8){
  paths[0]=[[-5.86,2.31],[-3.86,1.6],[-4.6,-.9],[-6.04,.6],[-5.15,2.97]]
  paths[1]=[[5.74,2.78],[4.2,.99],[5.16,-1.23],[6.57,1.43],[4.54,2.61]]
  if(n>6)paths[0]=[[-5.99,1.56],[-6,-1.06],[-6.17,2.8]]
  if(n>7)paths[1]=[[6,2.5],[6.11,-.63],[6.05,1.67]]
 }
 for(let k=friends.length-1;k>=0;k--){
  const prev=friends[k]
  if(prev.id===walkers[k]?.id&&prev.n===n&&prev.narrow===narrow&&prev.seed===walkSeed)continue
  scene.remove(prev.mesh,prev.shade);prev.mesh.userData.release?.()
  friends[k]=null;update=true
 }
 friends.length=walkers.length
 walkers.forEach(({id,model},k)=>{
  if(friends[k])return
  const path=paths[k],height=(k===0?2.66:2.34)*(n>12?.84:1)
  const [x,z]=path[0],mesh=put(scene,makePet(T,model),x,0,z)
  mesh.scale.setScalar(height/(model>=100?2.44:1))
  mesh.rotation.order='YXZ';mesh.rotation.x=-.26
  friends[k]={id,n,narrow,seed:walkSeed,mesh,path,height,idx:1+Math.floor(Math.random()*(path.length-1)),wait:1.45+k*.69,joy:0,
   shade:contact(scene,x,z,height*.87,height*.47)}
  update=true
 })
 for(let k=0;k<XZ.length;k++){
 const id=decos[k],old=furniture[k]
 if(old?.id===id)continue;if(old)scene.remove(old.mesh)
 if(id==null){furniture[k]=null;update=true;continue}
 const mesh=put(scene,(props[id]??=decor(id)).clone(),XZ[k][0],0,XZ[k][1]);mesh.rotation.y=XZ[k][0]>0?-.33:.33;furniture[k]={mesh,id};update=true
 }
 weather=sky;dim=night
 current=season
 if(recolor(season,water.material.color))update=true
 sun.intensity=(weather==='rain'?1.02:weather==='cloud'||weather==='snow'?1.51:2.04)-.8*dim;sun.color.set(dim?0xaaaaff:weather==='rain'||season===3?0xd1eeff:0xffefda)
 fill.intensity=1.84-dim*.41;fill.color.set(dim?0xa3beff:0xfffbff)
 if(update)renderer.shadowMap.needsUpdate=true
 }
 function react(i,id){
  const f=id?friends.find(f=>f.id===id):friends[0]
  if(f){f.joy=1.5;f.wait=1.6}
 }
 function bindSpots(nodes){
  friends.forEach((f,i)=>{f.button=nodes[i];pin(f)})
 }
 function pin(f){
  if(!f.button)return
  const p=f.mesh.position,[x,y]=screen(p.x,f.height*.54,p.z-f.height*.13)
  f.button.style.left=x+'px';f.button.style.top=y+'px'
 }
 const wind=Array.from({length:62},()=>[Math.random(),Math.random(),Math.random()])
 const rain=Array.from({length:140},()=>[Math.random(),Math.random()])
 function burst(i,hue='#ffefa4',n=21){
 let [x,y,z]=coord(i)
 for(let a=0;a<n;a++)sparkles.push({x:x+Math.random()*1.5-.75,z:z+Math.random()*1.5-.75,y:.42+Math.random(),t:performance.now(),v:Math.random(),hue})
 }
 function overlay(t){
 ctx.clearRect(0,0,W,H)
 if(dim||weather==='rain'){ctx.fillStyle=dim?'#2b236340':'#5385aa28';ctx.fillRect(0,0,W,H)}
 for(let i=0;i<7;i++){
 let n=(t*.36+i*.37)%1,[x,y]=screen(-10.7+Math.sin(i*11.3)*.82,-.131,5.15+Math.sin(i*19)*.4)
 ctx.beginPath();ctx.ellipse(x,y,(.57*n+.12)*scale,(.28*n+.07)*scale,0,0,pi*2);ctx.strokeStyle='rgba(217,255,248,'+(1-n)*.75+')';ctx.lineWidth=1.5;ctx.stroke()
 }
 if(!quiet.matches&&weather==='rain'){
 ctx.beginPath();for(let [x,y] of rain){let q=(x-t*.09%1+1)%1*W,b=(y+t*.75)%1*H;ctx.moveTo(q,b);ctx.lineTo(q+4,b-14)}ctx.strokeStyle='#d9faf790';ctx.lineWidth=1.55;ctx.stroke()
 }
 if(!quiet.matches&&weather==='snow'){
 ctx.fillStyle='#fffffff0';ctx.beginPath()
 for(const [x,y] of rain){const a=(x+t*.014)%1*W+9*sin(t+y*29),b=(y+t*(.04+.045*x))%1*H;ctx.moveTo(a+2,b);ctx.arc(a,b,1+2*x,0,2*pi)}
 ctx.fill()
 }
 if(!quiet.matches)for(let [x,y,v] of wind){
 let a=((x+t*(.004+v*.008)*(weather==='wind'?4:1))%1)*W,b=((y+t*.017)%1)*H+sin(t*.8+v*46)*22
 ctx.fillStyle=[v>.32?'#ffaccdeb':'#fff8eecc','#fff277dd',v>.42?'#ff7c19e0':'#ffca30cd','#ffffff96'][current]
 const leaf=current===0||current===2
 ctx.beginPath();ctx.ellipse(a,b,leaf?3+v*2:2,leaf?1+1.6*v:2,t*1.5+x*31,0,6.29);ctx.fill()
 }
 for(let j=sparkles.length-1;j>=0;j--){
 let s=sparkles[j],u=(t-s.t/1000)*1.15
 if(u>=1){sparkles.splice(j,1);continue}
 let [x,y]=screen(s.x+u*sin(s.v*32),s.y+u*(2+s.v)-1.23*u*u,s.z)
 ctx.fillStyle=s.hue;ctx.beginPath();ctx.arc(x,y,Math.max(.1,(1-u)*4.8),0,pi*2);ctx.fill()
 }
 }
 let last=0,step=0,first=true
 function frame(ms){
 requestAnimationFrame(frame)
 if(document.hidden||ms-last<(sleep?180:graph?26:42)&&!first)return
 let dt=Math.min(.15,(ms-last)*.001),t=ms*.001;last=ms
 harbor.frame(t)
 if(rotor)rotor.rotation.z=.76-(weather==='wind'?.63:.23)*t
 friends.forEach((f,k)=>{
  const {mesh,path,shade}=f,p=mesh.position
  const [x,z]=path[f.idx],dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz)
  const idle=quiet.matches||f.wait>0||f.joy>0||f.button?.matches(':hover,:focus-visible,:active')
  if(!idle&&len<.025){
   f.idx=(f.idx+1+Math.floor(Math.random()*(path.length-1)))%path.length
   f.wait=1.9+Math.random()*3.9
  }
  const moving=!idle&&len>=.025
  if(moving){
   const r=Math.min(1,dt*(1.19+.12*k)/len)
   p.x+=dx*r;p.z+=dz*r
  }
  const angle=moving?Math.atan2(dx,dz):.14*sin(t*.92+k)+.09
  const diff=angle-mesh.rotation.y
  mesh.rotation.y+=Math.atan2(sin(diff),cos(diff))*Math.min(1,dt*6.2)
  mesh.rotation.x+=((moving?-.075:-.26)-mesh.rotation.x)*Math.min(1,dt*4)
  if(!quiet.matches)mesh.userData.animate?.(dt,f.joy>0?'Joy':moving?'Walk':'Idle')
  f.wait-=dt;f.joy-=dt
  shade.position.x=p.x;shade.position.z=p.z;pin(f)
 })
 for(let l of lands)if(l.obj&&l.pop){
 let a=clamp((ms-l.pop)/397);l.obj.scale.setScalar(.5+a*.5+.32*sin(a*pi))
 if(a===1){l.pop=0;renderer.shadowMap.needsUpdate=true}
 }
 if(++step%14===0)renderer.shadowMap.needsUpdate=true
 renderer.render(scene,camera);overlay(t)
 if(first){first=false;ready()}
 }
 requestAnimationFrame(frame)
 return {screen,resize,get scale(){return scale},get zoom(){return zoom},react,burst,sync,highlight,sleep:v=>sleep=v,
 bindSpots,get info(){return renderer.info.render}}
}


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
 const {rotor,ground,water,shore}=landscape(scene,arch)
 const forest=new T.Group()
 for(let side of [-1,1])for(let k=0;k<5;k++)for(let i=-4;i<=4;i++){
 let x=i*3.14+.65*sin(k*4),z=side*(14.8+k*3.45+1.35*cos(x*.76))
 for(let j=0;j<6;j++)ball(forest,[0x417d37,0x599836,0x78b844,0x7da435,0x9cc940,0xafd14a][j],x+1.19*sin(j*2),.62+j*.49+sin(i*7+k),z+.95*cos(j*2),2.2-j*.123,1.74-j*.057,1.97-j*.11,8)
 }
 const canopy=bake(forest);canopy.castShadow=false;scene.add(canopy)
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
 let pet,petId,petShadow=contact(scene,-6.32,1.63,2.38,1.22),wave=0,baseX,baseZ,targetX,targetZ,changed=0,dim=0,weather='sun',graph=true
 const friends=[],harbor=waterfront(scene)
 function sync({tiles,model,decos,night,sky,quality,season,visitors=[],town=[0,0,0],route=0}){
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
 const bx=tiles.length<16?-6.34:-8.16,bz=tiles.length<16?1.86:1.15
 if(petId!==model||baseX!==bx){if(pet)scene.remove(pet)
 baseX=targetX=bx;baseZ=targetZ=bz;petId=model;pet=put(scene,makePet(T,model),bx,0,bz);pet.scale.setScalar(1.21);update=true}
 for(let k=0;k<visitors.length;k++){
 const {model,x,z}=visitors[k],previous=friends[k]
 if(previous&&previous.model===model&&previous.x===x&&previous.z===z)continue
 if(previous){scene.remove(previous.mesh);scene.remove(previous.shade)}
 let mesh=put(scene,makePet(T,model),x,0,z);mesh.scale.setScalar(k?1.03:.87)
 friends[k]={model,x,z,mesh,shade:contact(scene,x,z,1.9,1.16)}
 update=true
 }
 for(let k=0;k<XZ.length;k++){
 const id=decos[k],old=furniture[k]
 if(old?.id===id)continue;if(old)scene.remove(old.mesh)
 if(id==null){furniture[k]=null;update=true;continue}
 const mesh=put(scene,(props[id]??=decor(id)).clone(),XZ[k][0],0,XZ[k][1]);mesh.rotation.y=XZ[k][0]>0?-.33:.33;furniture[k]={mesh,id};update=true
 }
 weather=sky;dim=night
 ground.material.color.set([0xffffff,0xd9ffcb,0xffcd85,0xe5efff][season]);sun.intensity=(weather==='rain'?1.02:weather==='cloud'?1.51:2.04)-.8*dim;sun.color.set(dim?0xaaaaff:weather==='rain'?0xd1eeff:0xffefda)
 fill.intensity=1.84-dim*.41;fill.color.set(dim?0xa3beff:0xfffbff)
 if(update)renderer.shadowMap.needsUpdate=true
 }
 function react(i){
 wave=performance.now()
 if(i!=null){let [x,y,z]=coord(i);targetX=baseX+.48;targetZ=z}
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
 if(weather==='rain'){
 ctx.beginPath();for(let [x,y] of rain){let q=(x-t*.09%1+1)%1*W,b=(y+t*.75)%1*H;ctx.moveTo(q,b);ctx.lineTo(q+4,b-14)}ctx.strokeStyle='#d9faf790';ctx.lineWidth=1.55;ctx.stroke()
 }
 for(let [x,y,v] of wind){
 let a=((x+t*(.004+v*.008)*(weather==='wind'?4:1))%1)*W,b=((y+t*.017)%1)*H+sin(t*.8+v*46)*22
 ctx.fillStyle=dim?'#fff68bca':v>.78?'#ffbfd0bb':'#fffad7be'
 ctx.beginPath();ctx.ellipse(a,b,v>.78?4:1.8,v>.78?2:1.7,t*1.5+x*31,0,6.29);ctx.fill()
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
 friends.forEach(({mesh,x,z},k)=>{
 mesh.position.x=x+.14*sin(t*1.18+k*7)
 mesh.position.z=z+.083*cos(t*1.18+k*7)
 mesh.rotation.y=(k?-.3:.15)+.14*cos(t*1.18+k)
 mesh.position.y=.052*Math.abs(sin(t*1.98+k*3))
 if(mesh.userData.head)mesh.userData.head.rotation.z=.094*sin(t*1.72+4*k)
 })
 if(pet){
 if(ms-wave>1860){targetX=baseX;targetZ=baseZ}
 let dx=targetX-pet.position.x,dz=targetZ-pet.position.z,len=Math.hypot(dx,dz),move=len>.07,fr=Math.min(1,dt*4.7/(len||1))
 if(move){pet.position.x+=dx*fr;pet.position.z+=dz*fr;renderer.shadowMap.needsUpdate=true}
 pet.position.y=move?Math.abs(sin(t*12))*.15:.024*sin(t*2.9)+Math.max(0,1-(ms-wave)/650)*Math.abs(sin((ms-wave)*.008))*.49
 pet.rotation.y=.13+sin(t*1.24)*.083+(move?.31:.03)
 petShadow.position.x=pet.position.x;petShadow.position.z=pet.position.z
 let {head,feet}=pet.userData;if(head)head.rotation.z=.063*sin(t*2.14)+(ms-wave<620?.15:0)
 feet?.forEach((o,i)=>{o.rotation.x=move?(i?-1:1)*.6*sin(t*12):0})
 }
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
 get petpos(){return [baseX,0,baseZ]},get info(){return renderer.info.render}}
}


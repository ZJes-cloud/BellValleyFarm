import {T,group,put,ball,cyl,box,rod,rock,flower,leaf,bake,cos,sin,pi,tor} from './models.js'
import {makeBuilding} from './buildings.js'
let s=903920
const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),rr=(a,b)=>a+(b-a)*rand(),one=a=>a[Math.floor(a.length*rand())]
const shore=z=>-11.1+Math.cos(z*.65)*.68+2.8*Math.exp(-Math.pow((z-6)/3,2))
function grassTex(){
 const c=document.createElement('canvas');c.width=c.height=2048
 const ctx=c.getContext('2d');ctx.scale(2048/40,2048/40);ctx.translate(20,20)
 ctx.fillStyle='#a4cd57';ctx.fillRect(-20,-20,40,40)
 function dot(x,z,r,clr){let g=ctx.createRadialGradient(x,z,.02,x,z,r);g.addColorStop(0,clr);g.addColorStop(1,clr.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2)}
 for(let i=0;i<1600;i++)dot(rr(-20,20),rr(-20,20),rr(.22,2.9),one(['#ffd94159','#40984750','#68b54669','#fff08357']))
 let roads=[[[0,-16],[0,-4.2],1.66],[[-7,-4.3],[8,-4.3],1.48],[[8,-4.3],[8.45,5.6],1.35],[[-7.3,-4.3],[-8.65,2.7],1.28],[[-8.65,2.7],[-6.6,5.9],1.26],[[-6.6,5.9],[8.45,5.6],1.36],[[0,5.9],[1,13],1.92]]
 for(let i=0;i<3;i++)for(let [a,b,w] of roads){
 ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo((a[0]+b[0])*.5+.72,(a[1]+b[1])*.5+.46,...b);ctx.lineWidth=w+[.36,.18,0][i];ctx.lineCap='round';ctx.strokeStyle=['#bbcb58','#d4c36a','#f1cc84'][i];ctx.stroke()
 }
 for(let [a,b,w] of roads)for(let i=0;i<160;i++){
 let k=rand(),x=a[0]*(1-k)+b[0]*k+1.44*k*(1-k)+rr(-w*.5,w*.5),z=a[1]*(1-k)+b[1]*k+.92*k*(1-k)+rr(-w*.5,w*.5)
 dot(x,z,.39,one(['#ffeca333','#dd944226']))
 ctx.fillStyle=one(['#c68c4044','#fff8ae88']);ctx.beginPath();ctx.ellipse(x,z,rr(.02,.128),rr(.023,.066),rand()*pi,0,6.29);ctx.fill()
 }
 for(let i=0;i<26000;i++){
 let x=rr(-19,19),z=rr(-19,19);ctx.fillStyle=one(['#527e2526','#fff59655','#fff0a35a','#ffffb02a'])
 ctx.beginPath();ctx.ellipse(x,z,.014+rand()*.066,.012+rand()*.027,rand()*pi,0,6.29);ctx.fill()
 }
 for(let i=-19;i<20;i+=.18)dot(shore(i)-.2,i,.64,'#669f3833')
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function bush(g,x,z,h=1,type=0){
 const cols=type===1?[0xff86a2,0xffaaba,0xffc3c1]:[0x469544,0x7bb638,0xa8cb40]
 for(let i=0;i<6;i++){
 let a=i*2.4,r=i===5?0:h*.49
 ball(g,cols[i%3],x+cos(a)*r,h*(i===5?.6:.29),z+sin(a)*r,h*.59,h*.59,h*.59,8)
 }
}
function tree(g,x,z,k=1,blossom=false){
 const t=group(g,x,0,z);t.scale.setScalar(k);t.rotation.y=rr(-.26,.26)
 cyl(t,0x8b4823,0,1.2,0,.25,.46,2.5,9)
 for(let i=0;i<5;i++){
 let a=i*1.257,u=sin(a),v=cos(a)
 rod(t,0x894624,[u*.72,.03,v*.72],[0,.74,0],.13,.25)
 rod(t,0x864424,[0,1,0],[u*1.13,2.7,v*1.13],.21,.113)
 }
 const colors=blossom?[0xea668e,0xff94a9,0xffb5bf,0xffc8c7]:one([[0x378a3b,0x57a53a,0x87bf3d,0xacd446],[0x338447,0x48a449,0x6dbe42,0x96cd4c],[0x6c9e20,0x8aba21,0xacca2d,0xd3de40]])
 for(let i=0;i<16;i++){
 let a=i*2.4,h=i<7?0:i<12?1:2,r=[1.29,1.04,.53][h],w=rr(.84,1.16)
 let y=2.46+h*.72+rr(-.23,.23)
 ball(t,colors[h+Number(i%3===0)],r*sin(a),y,r*cos(a),w,w*.9,w,11)
 for(let j=0;j<3;j++){let th=rr(0,6.28),u=r*sin(a)+w*.77*sin(th),v=r*cos(a)+w*.77*cos(th)
 ball(t,colors[Math.min(3,h+1)],u,y+.41*w,v,w*.39,w*.41,w*.37,7)
 }
 }
 for(let i=0;i<14;i++){
 let a=i*2.4,x=2.16*sin(a),z=2.16*cos(a)
 if(blossom)flower(t,x,2.86,z,.16,0xffebea)
 else if(i%3===0){ball(t,0xff4424,x,2.65,z,.18);leaf(t,x,2.83,z,a,.18,.09)}
 }
}
function fence(g,x,z,n,angle=0,step=1.38){
 let f=group(g,x,0,z);f.rotation.y=angle
 for(let i=0;i<=n;i++){
 let h=rr(.99,1.19)
 box(f,0xb87443,i*step,h*.5,0,.26,h,.25,.037)
 box(f,0xf4c67f,i*step,h,0,.31,.12,.31,.048)
 for(let y of [.35,.78]){
 if(i<n)box(f,0xde9956,(i+.5)*step,y,-.087,step,.207,.142)
 ball(f,0x794224,i*step,y,.134,.042,.042,.027,6)
 }}
}
function flag(g,x,z,w){
 for(let j=0;j<2;j++){let l=x+j*w;cyl(g,0x9e5c33,l,1.17,z,.061,.081,2.34);ball(g,0xffba2a,l,2.39,z,.115)}
 let prev=[x,2.3,z]
 for(let j=1;j<=9;j++){
 let p=[x+w*j/9,2.3-.54*sin(pi*j/9),z]
 rod(g,0x9d7040,prev,p,.014)
 let o=cyl(g,[0xff6947,0xffcb36,0x49bcab,0xffefbe][j%4],(p[0]+prev[0])*.5,(p[1]+prev[1])*.5-.167,z,.19,.018,.38,3)
 o.rotation.y=.1;prev=p
 }
}
export const spots={house:[-6.52,-5.61,.32],mill:[6.52,-5.83,-.41],market:[9.64,1.09,-.56],dock:[-9.38,3.37,-.9],gate:[0,-6.5,0]}
export function landscape(scene,arch){
 s=903920
 const land=new T.PlaneGeometry(40,40,1,240),p=land.attributes.position,uv=land.attributes.uv
 for(let i=0;i<p.count;i+=2){let x=shore(-p.getY(i));p.setX(i,x);uv.setX(i,(x+20)/40)}
 const ground=new T.Mesh(land,new T.MeshStandardMaterial({map:grassTex(),roughness:1}));ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground)
 const water=new T.Mesh(new T.PlaneGeometry(48,48),new T.MeshStandardMaterial({color:0x44d9e1,roughness:.37}));water.receiveShadow=true;water.rotation.x=-pi/2;water.position.y=-.18;scene.add(water)
 const g=new T.Group()
 const roofs=[]
 let rotor
 for(let [kind,[x,z,a]] of Object.entries(spots)){
 let f=group(scene,x,kind==='dock'?-.145:0,z);f.rotation.y=a
 if(kind==='gate'){
 if(arch?.p){
 let b=new T.BufferGeometry();for(let [k,key] of [['position','p'],['normal','n'],['color','c']])b.setAttribute(k,new T.Float32BufferAttribute(arch[key],3));b.setIndex(arch.i);let o=new T.Mesh(b,new T.MeshStandardMaterial({vertexColors:true}));o.castShadow=o.receiveShadow=true;f.add(o)
 } continue}
 let m=makeBuilding(T,kind),r=m.userData.rotor;const house=bake(m,r);f.add(house)
 if(kind!=='dock')roofs.push(house)
 if(r){rotor=group(f,r.position.x,r.position.y,r.position.z);rotor.add(bake(r))}
 }
 for(let i=-16;i<=17;i+=.34){
 let a=shore(i)
 ball(g,0x8d9142,a+.18,-.12,i,.32,.141,.38,8)
 if(rand()<.74)rock(g,one([0xaaa591,0xd9cca2,0x7e867b]),a-.146,rr(-.23,-.15),i,rr(.21,.52),rr(.22,.49),.38)
 if(rand()<.45)for(let j=0;j<5;j++)leaf(g,a+.24,0,i,1.25*j,rr(.18,.43),.068,.91,0x70a332)
 }
 for(let i=0;i<103;i++){
 let z=rr(-13,14),x=shore(z)-rr(.72,6)
 if(Math.abs(x+9.38)<1.7&&Math.abs(z-3.37)<1.6)continue
 if(i%3){cyl(g,one([0x63a844,0x7acb4c,0x8cba34]),x,-.156,z,.239,.239,.032,12);if(i%4===0)flower(g,x,-.085,z,.166,0xff89b8,0)}
 else ball(g,0x91fcf0,x,-.177,z,.221,.012,.054,6)
 }
 for(let i=0;i<11;i++){tree(g,i*2.55-11.8,-11+rand(),rr(.91,1.22),i%4===0)}
 for(let [x,z,k,b] of [[-10,-6.11,1.05],[-3.99,-8.09,.96,1],[3.89,-8.74,1.01],[10.4,-6.31,1.23,1],[12.74,-3.42,1],[13.26,.62,1],[13.2,5.6,1.18],[12.76,10.65,1.17,1],[8.41,10.31,1,1],[5.62,12.4,1],[-7.86,13.13,1],[-11.05,13.13,1.09,1],[-14,0,1],[-14.6,-6.7,1]])tree(g,x,z,k,b)
 for(let x of [-17,16,19])for(let k=-3;k<=3;k++)tree(g,x,4*k,1.37,k%3===0)
 fence(g,-4.88,-5.24,2);fence(g,2.15,-5.24,2);fence(g,-7.05,6.83,4,.054);fence(g,1.69,6.76,4,.04);fence(g,8.67,6.6,2,1.19);fence(g,-9.4,.3,2,1.4)
 flag(g,2.87,6.7,3.95);flag(g,-6.65,6.8,4.16)
 for(let x=-10;x<12;x+=1.27)bush(g,x,-8.84,rr(.69,1.39))
 for(let i=0;i<112;i++){
 let x=rr(-15,16),z=rr(-13,14)
 if(x<shore(z)+.31||Math.abs(x)<10&&z<7.42&&z>-8.2||x<11&&z<3&&z>-2||Math.abs(x)<1.55)continue
 bush(g,x,z,rr(.36,1.16),rand()<.17)
 }
 for(let [x,z] of [[-8.72,-3.7],[-4.2,-5.21],[4.04,-5.33],[10,-2.32],[10.98,3.04],[-8.69,1.36],[-7.64,6.27],[7.76,7.04]])bush(g,x,z,.91)
 for(let i=0;i<670;i++){
 let x=rr(-11,13),z=rr(-9,11)
 if(Math.abs(z+3.1)<.42||Math.abs(z+5.61)<2.21&&Math.abs(Math.abs(x)-6.52)<2.36||x<shore(z)+.11||Math.abs(x)<7.76&&z>-3&&z<5.12||Math.abs(x)<1.35&&z<-3||Math.abs(z+4.11)<.81||Math.abs(z-5.94)<.63)continue
 let h=rr(.096,.27)
 if(i%8===0){
 for(let j=0;j<4;j++){
 const u=x+rr(-.35,.35),v=z+rr(-.35,.35)
 rod(g,0x609129,[u,0,v],[u,h,v],.019)
 flower(g,u,h,v,h*.69,one([0xfffbee,0xfffbeb,0xffb823,0xff88a0]))
 }
 }else if(i%19===0){
 cyl(g,0xffedcd,x,h,z,h*.62,h*.7,2*h);ball(g,0xf03526,x,h*2,z,h*1.55,h,h*1.55);ball(g,0xfff1d6,x,h*2.96,z,h*.44,h*.12,h*.44,7)
 }else for(let j=0;j<3;j++)leaf(g,x,0,z,j*2.16,h,.056,rr(.55,1.1),one([0x89b434,0x70a644,0xb7da3d]))
 }
 for(let i=0;i<75;i++){
 let x=rr(-7.6,7.6),z=rr(-2.93,4.9);if(Math.abs(x)<5.17)continue
 for(let j=0;j<3;j++)leaf(g,x,0,z,2*j,.123,.055,.5,0x89b738)
 }
 for(let z=-12;z<-4;z+=.55)rock(g,0xffdf9d,rr(-.36,.36),.032,z,.55,.043,.275)
 let all=bake(g);all.name='山谷与溪流';scene.add(all)
 return {rotor,ground,water,shore,all,roofs}
}

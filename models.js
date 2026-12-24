import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {T}
export const pi=Math.PI,cos=Math.cos,sin=Math.sin;
const cache=new Map(), mats=new Map()
function geo(key,make){ if(!cache.has(key))cache.set(key,make());return cache.get(key) }
export function mat(color){if(color?.isMaterial)return color;if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.89}));return mats.get(color)}
export function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
export function group(g,x,y,z){return put(g,new T.Group(),x,y,z)}
function mesh(g,shape,c,x,y,z){return put(g,new T.Mesh(shape,mat(c)),x,y,z)}
export function ball(g,c,x,y,z,a,b=a,d=a,detail=10){
 const o=mesh(g,geo('s'+detail,()=>new T.SphereGeometry(1,detail,Math.max(4,Math.floor(detail*.65)))),c,x,y,z);o.scale.set(a,b,d);return o
}
export function rock(g,c,x,y,z,a,b=a,d=a){
 const o=mesh(g,geo('rock',()=>new T.DodecahedronGeometry(1)),c,x,y,z);o.scale.set(a,b,d);o.rotation.y=x*234;return o
}
export function box(g,c,x,y,z,w,h,d,r=0){
 if(r)return mesh(g,geo([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r)),c,x,y,z)
 let o=mesh(g,geo('box',()=>new T.BoxGeometry(1,1,1)),c,x,y,z);o.scale.set(w,h,d);return o
}
export function cyl(g,c,x,y,z,rt,rb,h,n=12){
 const o=mesh(g,geo('c'+[rt/rb,n],()=>new T.CylinderGeometry(rt/rb,1,1,n)),c,x,y,z);o.scale.set(rb,h,rb);return o
}
export function rod(g,c,p,q,r,s=r,n=8){
 let a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a),m=a.lerp(b,.5),o=cyl(g,c,m.x,m.y,m.z,s,r,v.length(),n)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}
export function tor(g,c,x,y,z,r,t){
 const o=mesh(g,geo('t'+t/r,()=>new T.TorusGeometry(1,t/r,6,24)),c,x,y,z);o.scale.setScalar(r);return o
}
const worldmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93})
// Bake model transforms and albedo into one indexed mesh. Children may be excluded for animation.
export function bake(g,skip=null){
 g.updateWorldMatrix(true,true)
 const rev=g.matrixWorld.clone().invert(),list=[];let n=0,j=0
 function visit(o){if(o===skip||!o.visible)return;if(o.isMesh){let b=o.geometry;n+=b.attributes.position.count;j+=b.index?b.index.count:b.attributes.position.count;list.push(o)}for(let a of o.children)visit(a)}
 visit(g)
 const positions=new Float32Array(n*3),normals=new Float32Array(n*3),colors=new Float32Array(n*3),indices=n>65535?new Uint32Array(j):new Uint16Array(j)
 const a=new T.Vector3(),mx=new T.Matrix4(),nx=new T.Matrix3()
 let f=0,e=0
 for(let o of list){
 const b=o.geometry,{position:p,normal:nor,color:vc}=b.attributes,m=o.material,c=m.color||new T.Color(0xffffff)
 mx.multiplyMatrices(rev,o.matrixWorld);nx.getNormalMatrix(mx)
 const inverted=mx.determinant()<0
 for(let i=0;i<p.count;i++){
 const off=(f+i)*3
 a.fromBufferAttribute(p,i).applyMatrix4(mx).toArray(positions,off)
 if(nor)a.fromBufferAttribute(nor,i).applyNormalMatrix(nx).toArray(normals,off)
 else normals[off+1]=1
 colors[off]=c.r*(vc?vc.getX(i):1);colors[off+1]=c.g*(vc?vc.getY(i):1);colors[off+2]=c.b*(vc?vc.getZ(i):1)
 }
 for(let i=0;i<(b.index?.count||p.count);i++){
 let k=inverted?i-i%3+2-i%3:i;indices[e++]=f+(b.index?b.index.array[k]:k)
 }f+=p.count
 }
 const b=new T.BufferGeometry()
 for(let [k,v] of Object.entries({position:positions,normal:normals,color:colors}))b.setAttribute(k,new T.BufferAttribute(v,3))
 b.setIndex(new T.BufferAttribute(indices,1));let o=new T.Mesh(b,worldmat);o.castShadow=o.receiveShadow=true;return o
}
export function leaf(g,x,y,z,angle,l,w,tilt=.5,color=0x62a832){
 let o=ball(g,color,x+sin(angle)*l*.72,y+tilt*l*.65,z+cos(angle)*l*.72,w,l*.15,l*.86,8)
 o.rotation.order='YXZ';o.rotation.set(-tilt,angle,0,'YXZ');return o
}
export function flower(g,x,y,z,r,c=0xfff6da,up=.4){
 const t=group(g,x,y,z);t.rotation.x=up
 for(let i=0;i<5;i++){let a=i*2*pi/5;ball(t,c,cos(a)*r*.66,0,sin(a)*r*.66,r*.5,r*.27,r*.5,7)}
 ball(t,0xffb323,0,.035,0,r*.43,r*.33,r*.43,7)
}
const green=[0x3f963e,0x72b734,0x94c73a,0x53a939]
function whorl(g,x,y,z,w=1,n=6,tilt=.38){
 for(let i=0;i<n;i++)leaf(g,x,y,z,i*2*pi/n+x,.44*w,.21*w,tilt+.2*(i%2),green[i%4])
}
function berry(g,x,y,z,tomato=false){
 let h=tomato?.35:.4
 ball(g,tomato?0xf04420:0xf42840,x,y,z,.37,h,.36,14)
 if(!tomato){
 for(let i=0;i<11;i++){
 let a=i*2.4,b=.92+i*.13
 ball(g,0xffdd82,x+.37*sin(b)*cos(a),y+.399*cos(b),z+.36*sin(b)*sin(a),.021,.032,.021,6)
 }}
 whorl(g,x,y+h*.92,z,.46,5,-.32)
 rod(g,0x568b29,[x,y+h,z],[x+.05,y+h+.14,z-.04],.035)
}
export function plant(id,stage){
 const g=new T.Group()
 if(!stage){for(let x of [-.45,.45])for(let z of [-.4,.4])whorl(g,x,0,z,.65,3,.65);return bake(g)}
 if(stage===1){for(let x of [-.44,.44])for(let z of [-.43,.43]){whorl(g,x,0,z,.87,5,.54);whorl(g,x,.13,z,.59,3,1.05)}return bake(g)}
 switch(id){
 case 0:
 for(let x of [-.47,.47])for(let z of [-.43,.43]){
 let h=.34+(x+z)*.06,o=group(g,x,0,z);o.rotation.z=x*.25
 cyl(o,0xfa741c,0,h*.46,0,.305,.215,h,14)
 ball(o,0xff8422,0,h,0,.31,.22,.31,14)
 for(let j=0;j<6;j++){let a=j*1.06+x,u=sin(a),v=cos(a),l=.5+.24*sin(j*2+x)
 rod(o,0x619934,[0,h+.13,0],[u*.28,h+.22+l,v*.28],.035)
 for(let k=0;k<3;k++)ball(o,green[(j+k)%4],u*(.15+.07*k),h+.2+l*(.4+k*.28),v*(.15+.07*k),.12+.023*k,.17,.12,8)
 }
 }break
 case 1:case 3:
 for(let x of [-.46,.46])for(let z of [-.35,.36])whorl(g,x,.08,z,1.04,7,.51)
 for(let [x,z,h] of [[-.45,-.29,.6],[.39,-.34,.65],[0,.24,.67],[-.55,.51,.41],[.55,.5,.4]])berry(g,x,h,z,id===3)
 flower(g,.71,.83,.05,.148);flower(g,-.17,.79,-.4,.14);break
 case 2:case 4:
 for(let i=0;i<16;i++){
 let x=i%4*.47-.7,z=Math.floor(i/4)*.42-.66,m=group(g,x,0,z),h=1.13+sin(i*17)*.13
 m.rotation.z=.14*sin(i*9);m.rotation.x=.13*cos(i*7)
 rod(m,id===2?0xe9ae31:0x4a9741,[0,0,0],[0,h,0],.039)
 for(let j=0;j<6;j++){
 let o=ball(m,id===2?[0xffba27,0xffdc50,0xffcf3b][(j+i)%3]:[0x9856c7,0xb66ee3,0x7142b5][(j+i)%3],j%2?.068:-.068,h-.4+j*.098,0,.099,.175,.102,8);o.rotation.z=j%2?-.56:.56
 }
 leaf(m,0,.17,0,Math.PI*.5*(i%2?1:-1),.37,.09,.93,id===2?0xc7ae37:0x609832)
 }break
 case 5:
 whorl(g,0,.03,0,1.54,8)
 for(let i=0;i<9;i++){let a=i*pi*2/9;ball(g,i%2?0xff9221:0xff8224,cos(a)*.39,.46,sin(a)*.39,.42,.52,.42,12)}
 rod(g,0x587829,[0,.81,0],[.13,1.2,0],.14,.092);leaf(g,0,1,0,-1,.44,.24,.32);break
 case 6:case 9:case 10:
 whorl(g,0,.05,0,1.68,9,.53)
 whorl(g,0,.5,-.1,1.12,6,.39)
 for(let i=0;i<(id===9?4:17);i++){
 let a=i*2.4,r=id===9?.52:.66*Math.sqrt(i/17),h=id===9?.67:1.02-r*.65
 let x=sin(a)*r,z=cos(a)*r
 ball(g,id===9?0xff927b:id===10?[0x864ab5,0x5e36a0][i%2]:[0x4156b7,0x667be2][i%2],x,h,z,id===9?.415:.238)
 if(id===9)leaf(g,x,h+.37,z,a,.26,.12);else ball(g,0x39296b,x,h+.2,z+.08,.06,.03,.06,6)
 }break
 case 7:
 for(let x of [-.52,.49])for(let z of [-.4,.37]){
 whorl(g,x,.01,z,.92,5,1.12)
 ball(g,0xffaf14,x,.75,z,.27,.53,.27)
 for(let j=0;j<7;j++)for(let i=0;i<6;i++)ball(g,i%2?0xffcd28:0xffe35c,x+.223*sin(j*.9),.41+.13*i,z+.223*cos(j*.9),.107,.097,.11,6)
 }break
 case 8:case 11:
 for(let [x,z,h] of [[-.47,-.34,1.32],[.49,-.23,1.25],[0,.49,.91]]){
 rod(g,0x5e9830,[x,0,z],[x,h,z],.053)
 whorl(g,x,.13,z,.95,5,.75)
 const t=group(g,x,h,z);t.rotation.x=.69
 for(let i=0;i<11;i++)leaf(t,0,0,0,i*pi*2/11,.34,.118,-.12,id===8?i%2?0xffae0c:0xffda26:i%2?0x8ffff8:0xefffff)
 ball(t,id===8?0x81401b:0x59c6fc,0,.02,0,.316,.14,.316)
 for(let i=0;i<7;i++)ball(t,id===8?0xc8762b:0xffffff,.167*sin(i*2.4),.143,.167*cos(i*2.4),.038,.027,.038,6)
 }break
 }
 return bake(g)
}
export function soil(wet=false){
 let g=new T.Group(),c=wet?0x884932:0xc7854e
 box(g,wet?0x67392e:0x95562e,0,.077,0,2.43,.29,2.43,.138)
 box(g,c,0,.16,0,2.37,.235,2.36,.115)
 for(let j=0;j<4;j++)ball(g,c,0,.252,(j-1.5)*.56,1.13,.086,.275,12)
 for(let i=0;i<46;i++)rock(g,wet?[0x6e3a25,0xa76139][i%2]:[0xaa6234,0xe29b5c,0xba7138][i%3],sin(871*i)*1.03,.32+.013*sin(i),sin(78*i)*1.06,.04+.043*sin(i*32)**2,.029,.054)
 return bake(g)
}
export function decor(id){
 let o=new T.Group()
 if(id===0){
 rod(o,0x864623,[0,0,0],[0,1.9,0],.11);rod(o,0x996339,[-.82,1.37,0],[.82,1.37,0],.09);cyl(o,0x4596af,0,1.12,0,.29,.48,.73)
 ball(o,0xffd680,0,1.85,0,.42);cyl(o,0xd69c34,0,2.19,0,.84,.84,.087);cyl(o,0xe5b458,0,2.35,0,.31,.48,.39);cyl(o,0xd93029,0,2.25,0,.44,.47,.12)
 for(let x of [-.14,.14])ball(o,0x56371d,x,1.88,.39,.047)
 ball(o,0xe73e24,0,1.46,0,.42,.13,.4)
 }else if(id===1){
 box(o,0xad582d,0,.56,0,1.78,.51,1.1,.08)
 for(let x of [-.53,.53])tor(o,0x884721,x,.34,.59,.27,.063)
 for(let i=0;i<23;i++){let x=.71*sin(i*932),z=.4*cos(i*32),h=.9+.21*sin(i);ball(o,0x548c30,x,h-.16,z,.23);flower(o,x,h,z,.222,[0xff8db4,0xfff1d4,0xef4f76][i%3])}
 }else if(id===2){
 cyl(o,0xa7b6b9,0,.24,0,1,.86,.42,24);cyl(o,0x62dfea,0,.456,0,.91,.91,.02,24);ball(o,0xeee6d5,0,.77,0,.44,.56,.44);ball(o,0xf5edde,0,1.37,0,.47)
 for(let x of [-.2,.2]){ball(o,0xede4ce,x,1.94,0,.14,.43,.13).rotation.z=-x*1.6;ball(o,0x515360,x,1.41,.41,.057)}
 }else if(id===3){
 for(let [x,z,r] of [[-.26,-.26,.74],[.39,.3,.47],[-.51,.47,.3]]){
 cyl(o,0xffecc8,x,r*.48,z,.35*r,.46*r,r);ball(o,0xe94134,x,r,z,r,r*.73,r,16)
 for(let i=0;i<7;i++)ball(o,0xfff1dc,x+.64*r*sin(i),1.525*r,z+.64*r*cos(i),r*.14,.072,r*.14,8)
 }
 }else if(id===4){
 for(let i=0;i<5;i++)box(o,i%2?0xe7953d:0xffbf57,0,.2+i*.245,0,1.26,.258,1.14,.05)
 for(let x of [-1,1])box(o,0x9d4c21,x*.38,1.56,0,1.03,.14,1.5,.06).rotation.z=-x*.52
 box(o,0x713119,0,.43,.585,.56,.14,.03)
 }else if(id===5){
 cyl(o,0xffe4ae,0,.83,0,.47,.77,1.66);cyl(o,0x257689,0,1.98,0,.08,.77,.88)
 for(let i=0;i<4;i++){let arm=group(o,0,1.56,.8);arm.rotation.z=i*1.571+.79;box(arm,0xffda91,0,.61,0,.25,.99,.09);box(arm,0x934419,.13,.57,0,.08,1.13,.11)}
 ball(o,0x915124,0,1.56,.82,.16)
 }else if(id===6){
 cyl(o,0x5c4641,0,1.3,0,.07,.12,2.6);cyl(o,0x5c4641,0,.2,0,.18,.35,.42);rod(o,0x5c4641,[0,2.6,0],[.72,2.6,0],.058)
 cyl(o,0x754230,.68,2.49,0,.05,.48,.34);cyl(o,0xffdf6a,.68,2.04,0,.37,.26,.62);cyl(o,0x754230,.68,1.7,0,.33,.25,.14)
 }else{
 box(o,0xb45a27,0,.42,0,.84,.65,.78,.073);for(let x of [-.4,.4])for(let z of [-.38,.38])rod(o,0x925528,[x,.5,z],[x*1.3,1.88,z*1.3],.036)
 for(let i=0;i<10;i++){let a=i*.628;ball(o,i%2?0xff7095:0xffeeb3,.51*cos(a),2.4,.51*sin(a),.49,1.24,.49)}
 }
 return bake(o)
}

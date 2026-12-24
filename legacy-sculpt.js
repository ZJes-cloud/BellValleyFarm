// Static geometry for the original farm.py scene exporter only.
import {T,group,put,ball,cyl,box,rod,rock,flower,leaf,bake,cos,sin,pi,tor,mat} from './models.js'
import {customPet} from './packs.js'
import {dressDream} from './dream.js'
import {dressGift} from './gifts.js'
const dreams=[
 [0xffecd7,0x693830,0x205353,0xeddee0,0xbf2539],
 [0xe3d2a4,0xffcf2c,0x523025,0xe3d6af,0x856135],
 [0xc9ad90,0x2c2031,0x512c46,0xbbb0a7,0x7595ae],
 [0xbbc5d2,0x8097ca,0x6d3215,0xb7bfc3,0x283045],
 [0xf6c5be,0x92ddcd,0x843121,0xffc6c3,0x9da9e5],
 [0xd5caba,0xe96f25,0x374958,0x5f362b,0x7c91a2],
 [0xb8a1d5,0x95512a,0x875e19,0xf9e1c8,0x954a31]]
const gifts=[
 [0x7c9f42,0xae412d,0x135285],[0xe8dbb7,0x693628,0x114a87],[0xffdf93,0xba8365,0x80512a],
 [0xfff3ec,0xf1868f,0x166631],[0xf3d8b7,0x654236,0x833a16],[0xca8b57,0xffefa0,0x621c10],
 [0xe4f4ff,0xfdf4ed,0x0a688d],[0xf4b9cc,0x88412f,0x12528a],[0xedceef,0xacf592,0x68438c]]
const cache=new Map()
function arc(g,col,pts,r){
 const crv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 g.add(new T.Mesh(new T.TubeGeometry(crv,Math.max(8,pts.length*2),r,6,false),mat(col)))
}
const tint=(c,f)=>new T.Color(c).multiplyScalar(f)
function face(g,palette,gift){
 const [hood,hair,iris]=palette
 const rx=gift?.70:.79,ry=gift?.64:.685,rz=gift?.57:.61
 ball(g,hood,0,0,0,rx,ry,rz,30)
 let seed=23930
 function rnd(){seed=Math.imul(seed,16807)&0x7fffffff;return seed/2147483648}
 for(let i=0;i<186;i++){
 let y=rnd()*1.85-.94,a=i*2.4,r=Math.sqrt(1-y*y),u=r*sin(a),v=r*cos(a)
 if(v>.57||y>.63)continue
 let sz=.064+.061*rnd()
 ball(g,tint(hood,.92+rnd()*.15),u*(rx-sz*.73),y*(ry-sz*.71),v*(rz-sz*.75),sz,sz,sz,7)
 }
 for(let j=0;j<38;j++){
 let a=j*2*pi/38,rad=.074+rnd()*.025
 ball(g,tint(hood,1.055),.515*cos(a),.465*sin(a),.365,rad,.082,.084,9)
 }
 ball(g,0xffc4a0,0,0,.32,.516,.47,.451,40)
 const skin=(x,y)=>.32+.451*Math.sqrt(Math.max(0,1-x*x/.516**2-y*y/.47**2))
 for(let side of [-1,1]){
 let x=side*.221,y=.029,m=group(g,x,y,skin(x,y)-.012)
 m.rotation.y=side*.378
 ball(m,0x492128,0,0,0,.153,.189,.049,24)
 ball(m,0xfff9f1,0,-.006,.017,.14,.171,.052,22)
 ball(m,0x341724,-side*.009,.005,.034,.127,.162,.052,24)
 ball(m,iris,-side*.009,0,.046,.114,.148,.049,24)
 ball(m,0x2d1722,-side*.009,.042,.057,.104,.101,.043,18)
 ball(m,tint(iris,1.97),-side*.008,-.076,.073,.085,.067,.028,16)
 ball(m,0xfffefe,-.024,.077,.104,.052,.054,.016,16)
 ball(m,0xfffdfd,.019,-.064,.107,.061,.05,.017,16)
 ball(m,0xfffaeb,-.076,-.014,.092,.019,.021,.011,10)
 for(let k=0;k<2;k++)rod(m,0x58252b,[side*(.039+.042*k),.162-.012*k,.017],[side*(.073+.055*k),.207-.025*k,.008],.015,.007,7)
 let cheek=group(g,side*.321,-.155,skin(.321,-.155))
 cheek.rotation.set(.39,side*.61,0,'YXZ')
 ball(cheek,0xff927c,0,0,0,.118,.069,.014,16)
 for(let j=-1;j<=1;j++)ball(cheek,0xffb28b,j*.042,0,.015,.006,.025,.007,6).rotation.z=-.5
 }
 ball(g,0xee3b2b,0,-.06,.772,.063,.062,.052,22);ball(g,0xff9163,-.014,-.04,.818,.018,.012,.007)
 const smile=[[-.071,-.159],[-.036,-.188],[.002,-.181],[.03,-.166],[.066,-.166],[.079,-.15]]
 arc(g,0x7c3327,smile.map(([x,y])=>[x,y,skin(x,y)+.004]),.008)
 ball(g,0xfffced,.029,-.188,skin(.029,-.188)+.002,.022,.025,.009,10)
 const curls=[[-.422,.225,.115],[-.31,.322,.142],[-.132,.366,.161],[.074,.36,.161],[.284,.337,.151],[.422,.243,.122]]
 for(let [i,[x,y,r]] of curls.entries()){
 let z=skin(x,y)+.01
 let lock=group(g,x,y,z);lock.rotation.y=x*.92;lock.rotation.z=x*.65-.28
 ball(lock,hair,0,0,0,r,r*.9,r*.82,17)
 if(i===0||i===4||i===2){
 let points=[]
 for(let k=0;k<12;k++){
 let t=k/11*5.6,rad=r*(.16+.046*k)
 points.push([cos(t)*rad,sin(t)*rad,r*.82*Math.sqrt(1-(cos(t)*rad/r)**2-(sin(t)*rad/(.9*r))**2)+.002])
 }
 arc(lock,tint(hair,.55),points,.006)
 }
 }
}
function sculpt(id){
 const gift=id>=7,i=gift?id-7:id,pal=(gift?gifts:dreams)[i]
 const scene=new T.Group(),h=new T.Group(),b=new T.Group()
 face(h,pal,gift)
 if(!gift){
 ball(b,pal[3],0,.53,0,.47,.47,.4,21)
 for(let side of [-1,1]){
 ball(b,0xffcbac,side*.465,.58,.11,.119,.076,.086,14).rotation.z=side*-.5
 let f=group(scene,side*.17,.119,0);f.name=side===1?'right':'left'
 let ft=new T.Group();ball(ft,0xfff1d6,0,.018,.056,.113,.096,.18,12)
 ball(ft,pal[4],0,-.047,.064,.124,.054,.19,12)
 f.add(bake(ft));f.rotation.y=side*.27
 }
 dressDream(i,h,b)
 }else dressGift(i,h,b)
 const head=group(scene,0,1.34,0);head.name='head';head.rotation.x=-.38
 head.add(bake(h));let body=group(scene);body.name='body';body.add(bake(b))
 return scene
}
export function makePet(three,id=0){
 if(id>=100){const extra=customPet(id);if(extra)return extra}
 if(!Number.isInteger(id)||id<0||id>15)id=0
 if(!cache.has(id))cache.set(id,sculpt(id))
 let o=cache.get(id).clone(true)
 o.userData.head=o.getObjectByName('head');o.userData.feet=o.children.filter(c=>c.name==='left'||c.name==='right')
 return o
}

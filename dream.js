// Windborne Sweet Dreams. Curved cloth panels and sewn trims stay fully 3D
// and can be combined into the same vertex-colour draw batch as the dolls.
import {T,group,put,ball,cyl,box,rod,rock,flower,leaf,bake,cos,sin,pi,tor} from './models.js'
const tau=2*pi, milk=0xfff4df, white=0xfffdf6, vanilla=0xf7dfb2,
  ivory=0xeee2cb, sky=0x83badf
const v=a=>new T.Vector3(...a)
const unit=x=>x-Math.floor(x)
const paint=new T.MeshStandardMaterial({vertexColors:true})
function line(g,c,coords,r,closed=false,n=6) {
  const curve=new T.CatmullRomCurve3(coords.map(v),closed)
  return put(g,new T.Mesh(new T.TubeGeometry(curve,coords.length*2,r,n,closed),new T.MeshStandardMaterial({color:c})))
}
const loop=(g,c,f,r,count=36,n=6)=>line(g,c,Array.from({length:count},(_,i)=>f(tau*i/count)),r,true,n)
// Duplicate only the colour seams. Shared normals avoid a faceted cloth silhouette.
function fabric(g,fn,shade,m=56,n=14) {
  const points=[],indices=[],colors=[],pal=new Map()
  for(let j=0;j<=n;j++) for(let k=0;k<m;k++) points.push(...fn(tau*k/m,j/n))
  for(let j=0;j<n;j++) for(let k=0;k<m;k++){
    const a=j*m+k,b=j*m+(k+1)%m
    indices.push(a,b,a+m,b,b+m,a+m)
    const c=typeof shade==='function'?shade((k+.5)/m,(j+.5)/n,k,j):shade
    if(!pal.has(c)) pal.set(c,new T.Color(c))
    const rgb=pal.get(c)
    for(let h=0;h<6;h++)colors.push(rgb.r,rgb.g,rgb.b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const baked=geo.toNonIndexed()
  baked.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  put(g,new T.Mesh(baked,paint))
  geo.dispose()
}
function button(p,c,thread,x,y,z,r,angle=0) {
  const b=group(p,x,y,z);b.rotation.y=angle;b.rotation.x=-.25
  cyl(b,c,0,0,0,r,r,.038,20).rotation.x=pi*.5
  tor(b,c,0,0,.022,r*.87,r*.124)
  for(const s of [-1,1])for(const t of [-1,1])ball(b,thread,s*r*.265,t*r*.24,.02,r*.113,r*.113,.008,7)
  return b
}
function star(p,c,x,y,z,r,angle=0) {
  const shape=new T.Shape()
  for(let i=0;i<10;i++) {
    const a=tau*i/10,d=r*(i%2 ? .54 : 1)
    shape[i?'lineTo':'moveTo'](sin(a)*d,cos(a)*d)
  }
  shape.closePath()
  const o=put(p,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.024,bevelSegments:2,bevelSize:r*.065,bevelThickness:.008}),new T.MeshStandardMaterial({color:c})),x,y,z)
  o.rotation.set(-.32,angle,.13)
  return o
}
function puff(g,c,x,y,z,r) {
  ball(g,c,x,y,z,r,r,r,14)
  for(let i=0;i<10;i++) {
    const a=i*2.4,h=i*.18-.8,s=r*Math.sqrt(1-h*h)*.8
    ball(g,c,x+s*sin(a),y+h*r*.77,z+s*cos(a),r*.28,r*.28,r*.28,7)
  }
}
const dog=(u,t,k,j)=>{
  const x=k%6,y=j%6
  const dark=['000100','001110','001111','111100','011100','001000'][y][x]==='1'
  return dark?0x15151b:0x50505c
}
const gingham=(u,t,cap=true)=>{
  const l=unit(u*(cap?15:10)+t*(cap?3.85:1.35)),h=unit(u*(cap?15:10)-t*(cap?3.85:1.35))
  return [0x858964,0xacc5c0,0xa6b9a5,0xe4f0df][+(l>.5)+2*(h>.5)]
}
const crown=(a,t,base=.42,top=.875,w=.844,d=.76)=>{
  const f=Math.max(0,cos(a)),r=cos(t*pi*.5),b=.114+(base-.114)*f*f
  return [w*r*sin(a),b+(top-b)*sin(t*pi*.5),d*r*cos(a)]
}
function bow(p,c,x,y,z,k=1) {
  const g=group(p,x,y,z);g.scale.setScalar(k);g.rotation.x=-.45
  for(const s of [-1,1]) {
    ball(g,c,s*.118,.008,0,.135,.088,.058,10).rotation.z=s*.14
    ball(g,c,s*.095,-.108,-.03,.054,.129,.03).rotation.z=s*.49
  }
  ball(g,c,0,0,.041,.071,.07,.047)
}
function scarf(g,c,y=.68) {
  const f=a=>[.449*sin(a),y-.018*cos(a),.399*cos(a)]
  loop(g,c,f,.064,30,9)
}
// A gathered mushroom underside curves up above the fringe and down by the cheeks.
function nook(h,b) {
  const bell=(a,t)=>{
    const u=sin(a),q=cos(a),base=.09+.557*Math.max(q,0)**2
    const r=cos(t*pi*.5)*(1+.091*sin(t*pi))
    return [u*.953*r+.094*t*t,base+(.969-base)*sin(t*pi*.5),q*.824*r]
  }
  fabric(h,bell,0xb61e2b,64,18)
  // A rolled tip and raised ivory polka dots over the red cap.
  ball(h,0xb61e2b,.153,.906,-.067,.391,.127,.315,20).rotation.z=-.07
  for(const [a,t,r] of [[-.63,.54,.094],[.39,.64,.088],[1.25,.37,.091],[-1.56,.31,.071],[2.45,.51,.091],[.36,.275,.067],[-.41,.22,.047],[2.89,.21,.067]]) {
    const p=v(bell(a,t)),norm=v(bell(a+.002,t)).sub(p).cross(v(bell(a,t+.002)).sub(p)).normalize()
    const o=ball(h,milk,p.x,p.y,p.z,r,r,.017,13)
    o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),norm)
  }
  const rim=(a,t)=>{
    const [x,y,z]=bell(a,0),r=.858+.155*sin((t-.46)*pi)+.022*cos(21*a)*sin(t*pi)
    return [x*r,y-.193*sin(pi*t)+.046*(2*t-1),z*r]
  }
  fabric(h,rim,(u,t)=>t>.91?0xf6ebdd:0xfff8eb,105,10)
  loop(h,milk,a=>rim(a,.814),.032,58)
  for(let j=-3;j<=3;j++){
    const a=j*.43+.12,[x,y,z]=rim(a,.604)
    ball(h,0xd5c5ac,x,y-.006,z,.016,.012,.016,7)
  }
  for(let k=0;k<2;k++) {
    const ruffle=(a,t)=>{
      const w=sin(a*10+.34*k),r=.405+(.113+.054*w)*(1-t)+.044*k
      return [sin(a)*r,.725-.133*k-(1-t)*(.121+.053*cos(a*10)),cos(a)*(r-.049)]
    }
    fabric(b,ruffle,k?0xcbb699:0xe3d1b5,90,6)
    loop(b,milk,a=>ruffle(a,0),.018,70,5)
  }
  const droplet=group(b,-.539,1.037,.543);droplet.rotation.x=-.59;droplet.rotation.z=-.096
  const blob=(a,t)=>{
    const r=.263*Math.pow(Math.max(0,sin(t*pi)),.54+t*.58)*(1.242-.788*t)
    return [sin(a)*r,(t-.404)*.529,cos(a)*r]
  }
  fabric(droplet,blob,0x53afe5,28,17)
  for(const s of [-1,1]) {
    ball(droplet,0x123448,s*.083,.008,.23,.035,.046,.024)
    ball(droplet,white,s*.083-.008,.027,.25,.01,.01,.007,6)
  }
  ball(droplet,0x3a8dbb,0,-.022,.247,.017,.012,.013,7)
  rod(b,0xffc4a0,[-.465,.58,.11],[-.551,.794,.497],.068,.087)
  ball(b,0xffc4a0,-.551,.794,.497,.089,.079,.103)
}
function letter(h,b) {
  const cap=(a,t)=>{
    const p=crown(a,t,.518,.886,.838,.74)
    p[1]-=.041*cos(a)*sin(t*pi)
    p[2]+=.048*sin(t*pi)
    return p
  }
  const check=(u,t)=>{
    const a=unit(u*9+t*2.57),b=unit(u*9-t*2.57)
    if(a<.061||b<.061)return 0xd8c295
    return [0x624635,0x76563b,0x816548,0xa78a64][+(a>.5)+2*(b>.5)]
  }
  fabric(h,cap,check,144,42)
  const peak=(a,t)=>{
    const p=cap(a,0),f=Math.max(0,cos(a))**3
    return [p[0],p[1]+(.057*t-.057)*f,p[2]+(.128*(1-t)-.016)*f]
  }
  fabric(h,peak,check,92,6)
  loop(h,0x614630,a=>peak(a,0),.022,54)
  const badge=group(h,.535,.508,.545);badge.rotation.set(-.462,.67,-.22)
  box(badge,milk,0,0,0,.194,.203,.029,.014)
  box(badge,0x385482,0,0,.018,.152,.163,.027)
  star(badge,0xffec99,0,0,.038,.051)
  button(h,0xe75865,0x862033,.694,.381,.411,.083,.83)
  button(h,0x407cba,0x122547,-.759,-.131,.169,.09,-1.28)
  button(h,0xed8b8c,0x862033,.766,-.147,.166,.074,1.25)
  // Open-front coat, with a triangular reveal of the plush lining.
  const front=(a,t)=>{
    const d=Math.min(a,tau-a),k=Math.max(0,1-d/.355)
    const r=.57-.132*t
    return [sin(a)*r,.35+.359*t+.27*k*(1-t),cos(a)*(r-.058)]
  }
  fabric(b,front,0x8b563b,62,8)
  for(let j=0;j<2;j++) button(b,0x55342d,0x301919,-.161-.029*j,.563-.111*j,.441+j*.039,.041,-.17)
  scarf(b,0x303e68)
  for(let k=0;k<2;k++){
    const c=0x304067
    rod(b,c,[.334,.686,.032],[.662+.117*k,.301+.245*k,.216-.13*k],.068,.127)
    puff(b,0xf3f3fa,.665+.117*k,.301+.245*k,.216-.13*k,.138)
  }
}
function precious(h,b) {
  const cap=(a,t)=>{
    const f=Math.max(cos(a),0),s=cos(a*20),p=crown(a,t,.511,.871,.87,.758)
    const k=1+s*.017*(1-t)
    p[0]*=k;p[2]*=k
    p[1]+=(.068*s*f-.179*(1-f))*(1-t)
    return p
  }
  fabric(h,cap,(u,t)=>sin(20*tau*u+pi*.5)<-.5?0x4b2e23:0x6a4630,120,18)
  loop(h,milk,a=>cap(a,0),.031,120)
  for(const s of [-1,1]){
    const ear=group(h,.537*s,.711,.033);ear.rotation.z=-s*.52
    fabric(ear,(a,t)=>[.239*(1-t*.934)*sin(a),.436*t-.176,.166*(1-t*.86)*cos(a)],
      (u,t)=>[0x483126,0x927356,0xad906c,0xf3ddba][+(unit(u*5)>.5)+2*(unit(t*4)>.5)],40,18)
    ball(b,0x906049,s*.459,.397,-.065,.126,.281,.163).rotation.z=s*.56
  }
  const skirt=(a,t)=>{
    const d=.03*cos(21*a),r=.608-.18*t+d*(1-t)
    return [sin(a)*r,.358+.349*t+d*(1-t)*.59,cos(a)*(r-.065)]
  }
  fabric(b,skirt,(u,t)=>cos(tau*u*21)<-.4?0xc5995a:0xe0bd7f,126,8)
  loop(b,vanilla,a=>skirt(a,0),.014,126,4)
  scarf(b,0xb99059)
  bow(b,0x201a23,0,.649,.506,.95)
}
function justice(h,b) {
  const cap=(a,t)=>crown(a,t,.465,.847,.816,.748)
  fabric(h,cap,dog,120,30)
  loop(h,0x292835,a=>cap(a,0),.027,54)
  button(h,0xd9ba97,0x5e493e,.463,.578,.555,.108,.578)
  button(h,0xcf6568,0x85293a,-.766,-.076,.178,.089,-1.26)
  button(h,0xc3a9e5,0x816697,.76,-.098,.181,.077,1.26)
  const cloak=(a,t)=>{
    const r=.574-.145*t
    return [sin(a)*r,.394+t*.331+.057*Math.max(0,cos(a*2))**8*(1-t),cos(a)*(r-.069)]
  }
  fabric(b,cloak,dog,84,12)
  loop(b,0x383845,a=>cloak(a,0),.031,55)
  line(b,0x363442,[cloak(0,0),cloak(0,.5),cloak(0,1)],.026)
  for(let i=0;i<2;i++)button(b,0x43434e,0x282733,.025,.55+i*.087,.479-.048*i,.026)
}
function voyage(h,b) {
  const cap=(a,t)=>{
    const p=crown(a,t,.485,.943,.813,.741),l=1+.139*Math.max(0,sin(t*pi*1.881))
    p[0]=p[0]*l-.136*t;p[1]+=.096*sin(a)*(1-t);p[2]*=l
    return p
  }
  fabric(h,cap,(u,t)=>gingham(u,t),168,40)
  loop(h,0x9da584,a=>cap(a,0),.02,65)
  loop(h,white,a=>cap(a,.145+.032*cos(23*a)),.021,92)
  puff(h,0xfff3cb,-.173,1.044,-.053,.273)
  button(h,0x693c2d,0x37191a,.485,.573,.715,.102,.52)
  star(h,0xffdda4,.673,.537,.599,.106,.712)
  const cape=(a,t)=>{
    const r=.545-.114*t
    return [sin(a)*r,.415+t*.288-.075*sin(a)*(1-t),cos(a)*(r-.045)]
  }
  fabric(b,cape,(u,t)=>gingham(u,t,false),84,12)
  loop(b,white,a=>cape(a,.192+.053*cos(a*18)),.015,72)
  loop(b,0x909e83,a=>cape(a,0),.014,48)
}
function skybound(h,b) {
  const helmet=(a,t)=>{
    const f=Math.max(cos(a),0),p=crown(a,t,.53,.856,.828,.702)
    p[1]-=.107*(1-f)*(1-t)
    return p
  }
  fabric(h,helmet,(u,t)=>cos(u*tau*54)<-.2?0xe6bf70:0xffda7f,162,16)
  loop(h,ivory,a=>helmet(a,0),.056,52)
  for(const s of [-1,1]){
    ball(h,0xf4cc70,.626*s,-.124,.226,.163,.458,.288,15)
    ball(h,0xab8fb6,.626*s,-.425,.264,.147,.141,.219,14)
    ball(h,ivory,.571*s,-.082,.489,.083,.486,.082,16)
    ball(h,milk,.581*s,-.494,.437,.128,.073,.099)
    button(h,0xa43742,0x712433,s*.668,-.427,.467,.056,s*.4)
    puff(h,0xc59d73,.814*s,-.101,.027,.231)
  }
  const goggles=group(h,0,.596,.634)
  goggles.rotation.x=-.449
  rod(goggles,0x6298dc,[-.196,0,.026],[.196,0,.026],.041)
  for(const s of [-1,1]){
    const frame=group(goggles,s*.274,0,-.023);frame.rotation.y=s*.35;frame.rotation.z=-s*.056
    box(frame,0x5687c7,0,0,0,.417,.258,.082,.04)
    box(frame,0x85bafa,0,.013,.016,.425,.269,.082,.04)
    box(frame,0xb9cee0,0,.012,.063,.334,.182,.027,.012)
    box(frame,0xe8f3f9,-.071,.027,.081,.056,.132,.012).rotation.z=-.551
    box(frame,0xe4eff9,-.013,.033,.08,.018,.112,.012).rotation.z=-.551
    rod(frame,0x608bc7,[.193*s,0,0],[.332*s,-.054,-.081],.038)
  }
  scarf(b,sky,.67)
  for(let k=0;k<2;k++) {
    const strip=box(b,k?0x568ebb:sky,-.384-.065*k,.476-.04*k,.302-.224*k,.164,.501+.115*k,.085,.036)
    strip.rotation.z=k?-.269:-.323
  }
}
function honey(h,b) {
  const cap=(a,t)=>crown(a,t,.471,.871,.801,.725)
  fabric(h,cap,0x92bfef,56,15)
  for(let i=0;i<30;i++){
    const p=cap(i*tau/30,0)
    ball(h,0xfff2fa,...p,.119,.093,.104,9)
  }
  for(const [a,t,r] of [[-.54,.296,.085],[.427,.617,.067],[1.493,.412,.069],[-2.25,.305,.074],[2.661,.432,.067]]){
    const p=v(cap(a,t)),n=v(cap(a+.004,t)).sub(p).cross(v(cap(a,t+.004)).sub(p)).normalize()
    const s=star(h,0xffed9a,p.x,p.y,p.z,r)
    s.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n)
  }
  for(const s of [-1,1]) {
    ball(h,0xf5aac6,s*.769,-.062,.062,.248,.368,.307,18)
    for(let k=0;k<12;k++)ball(h,0xf8b5cf,s*(.779+.155*sin(k*tau/12)),-.064+.255*cos(k*tau/12),.116,.081,.1,.134,7)
  }
  const coat=(a,t)=>{
    const r=.557-.13*t
    return [sin(a)*r,.218+.513*t+.133*Math.max(cos(a),0)**12*(1-t),cos(a)*(r-.06)]
  }
  fabric(b,coat,0xdd343a,54,10)
  for(let i=0;i<32;i++)ball(b,milk,...coat(tau*i/32,0),.059,.054,.059,8)
  for(let i=0;i<8;i++) {
    const a=i*tau/8+.102,[x,y,z]=coat(a,i%2?.66:.315)
    ball(b,ivory,x,y,z,.069,.075,.022,10).rotation.y=a
  }
  const pillow=group(b,0,.892,.688)
  pillow.rotation.set(-.565,0,.764)
  box(pillow,0xb5e4dc,0,0,0,.576,.446,.165,.072)
  ball(pillow,0xe4f9f3,0,0,.051,.283,.207,.091,17)
  for(const s of [-1,1]){
    for(const f of [-1,1])ball(pillow,0xbbdfd8,s*.246,f*.186,0,.062,.059,.059)
    rod(b,0xffc4a0,[s*.43,.584,.098],[s*.209,.743,.573],.06,.069)
    ball(b,0xffd3bf,s*.213,.746,.608,.089,.091,.081)
  }
  loop(pillow,0x8ac6c1,a=>{
    const k=.7/Math.pow(Math.abs(cos(a))**6+Math.abs(sin(a))**6,1/6)
    return [.401*k*sin(a),.304*k*cos(a),.063]
  },.012,32)
}
export function dressDream(i,head,body){
  const style=[nook,letter,precious,justice,voyage,skybound,honey][i]
  if(style)style(head,body)
}

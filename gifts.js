import {T,group,put,ball,cyl,box,rod,rock,flower,leaf,bake,cos,sin,pi,tor} from './models.js'

const milk=0xfff5dc, snow=0xfffdf5, honey=0xffd066, gold=0xffb638, mocha=0x623228,
      pine=0x136e52, rose=0xe7283f, cherry=0xbb1029, green=0x78b255, pink=0xff94ac,
      blue=0x8ad0ed, ice=0xd5f5ff, mint=0xb6f2d7, both=[-1,1]
const bead=(g,c,x,y,z,r)=>ball(g,c,x,y,z,r,r,r,8)
function trim(g,c,x,y,z,w,h,r,t=0,d=2*pi,n=25) {
 for(let i=0;i<n;i++) {
  const a=t+(d-t)*(i+.5)/n
  ball(g,c,x+w*sin(a),y+h*cos(a),z,r,r*.9,r*.88,9)
 }
}
function ribbon(g,c,x,y,z,w,h,d,a=0) {
 const b=box(g,c,x,y,z,w,h,d,Math.min(w,h,d)*.34)
 b.rotation.z=a;return b
}
// Soft, bevelled embroidered patches. All vertices lie in the model's own garment plane.
function patch(g,c,x,y,z,points,depth=.025,bevel=.01){
 const p=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)))
 const geometry=new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel,curveSegments:3})
 return put(g,new T.Mesh(geometry,new T.MeshBasicMaterial({color:c})),x,y,z)
}
function star(g,c,x,y,z,r,n=5,ratio=.54,turn=0) {
 let pts=[]
 for(let i=0;i<n*2;i++){
  let t=i*pi/n+turn,l=i%2?r*ratio:r
  pts.push([sin(t)*l,cos(t)*l])
 }
 return patch(g,c,x,y,z,pts,r*.16,r*.071)
}
function bow(g,x,y,z,k,c,shade,tail=true) {
 const b=group(g,x,y,z);b.scale.setScalar(k)
 for(const s of both){
  if(tail){
   let band=ribbon(b,c,.125*s,-.14,-.045,.142,.344,.066,s*.57)
   ribbon(b,shade,.19*s,-.24,-.004,.135,.025,.016,s*.57)
  }
  ball(b,c,s*.167,.022,0,.153,.135,.081,14).rotation.z=s*.29
  ball(b,shade,s*.129,.011,.061,.086,.046,.023,10).rotation.z=s*.24
  ball(b,c,s*.181,.026,.078,.073,.023,.013,8).rotation.z=s*.23
 }
 ribbon(b,c,0,.002,.064,.151,.157,.126)
}
function holly(g,x,y,z,k=1,c=rose) {
 const b=group(g,x,y,z);b.scale.setScalar(k)
 for(let t of [-1.08,-.11,1.03]){
  let l=group(b);l.rotation.z=t
  patch(l,pine,0,0,0,[[0,0],[-.079,.077],[-.052,.084],[-.083,.166],[-.036,.154],[0,.231],[.034,.154],[.083,.166],[.052,.084],[.079,.077]])
  rod(l,0x90c478,[0,.01,.031],[0,.17,.031],.009)
 }
 for(let i=0;i<3;i++)bead(b,c,.053*cos(i*2.094+.5),.053*sin(i*2.094+.5),.052,.055)
}
function flake(g,x,y,z,r,c=snow) {
 for(let j=0;j<6;j++){
  const t=group(g,x,y,z); t.rotation.z=j*pi/3
  rod(t,c,[0,0,0],[0,r,0],r*.075)
  for(let s of both)rod(t,c,[0,r*.54,0],[s*r*.21,r*.81,0],r*.062)
 }
}
function plaid(g,x,y,z,k,c=cherry,b=0xe8b87f){
 const f=group(g,x,y,z);f.scale.setScalar(k)
 ribbon(f,c,0,0,0,.94,.175,.174)
 for(let i=-2;i<=2;i++){
  const p=box(f,b,i*.177,0,.088,.11,.11,.016)
  p.rotation.z=pi/4
 }
 return f
}
function boots(g,c,dx=.18,d=.29) {
 for(let s of both) {
  ball(g,c,s*dx,.102,d,.129,.105,.179,13).rotation.y=s*.32
  cyl(g,c,s*dx,.209,d-.079,.106,.102,.253,12)
 }
}
function merryTree(h,b) {
 // Smooth scalloped evergreen canopy and its snow-covered tip.
 const shape=[[0,.94],[-.34,.82],[-.69,.55],[-.86,.27],[-.91,.03],[-.86,-.1],[-1.002,-.36],[-1.04,-.54],[-.94,-.64],[-.57,-.65],[0,-.68],[.57,-.65],[.94,-.64],[1.04,-.54],[1.002,-.36],[.86,-.1],[.91,.03],[.86,.27],[.69,.55],[.34,.82]]
 patch(h,0x639534,0,0,-.32,shape,.49,.106)
 for(let s of both){
  ball(h,0x71a637,s*.656,.125,.094,.35,.519,.326,18).rotation.z=s*.45
  ball(h,0x679c36,s*.756,-.395,.105,.37,.344,.35,18)
  ball(h,0x709f31,s*.393,-.569,.19,.47,.205,.23,16)
 }
 for(let i=-2;i<=2;i++) ball(h,milk,i*.188,.718-.045*i*i,.199,.254,.137,.241,14).rotation.z=-i*.342
 star(h,honey,0,1.081,.337,.275,5,.68)
 star(h,0xffefad,0,1.087,.396,.14)
 ball(h,honey,0,.991,.289,.11,.132,.09,11)
 for(let [x,y,c] of [[-.862,.19,rose],[.932,-.415,honey]]){
  bead(h,c,x,y,.441,.139);bead(h,0xfffddd,x-.042,y+.046,.56,.025)
 }
 flake(h,-.638,.405,.432,.108)
 flake(h,.592,.48,.379,.083,honey)
 flake(h,.555,-.54,.471,.088,honey)
 let gift=group(h,-.67,-.408,.461)
 ribbon(gift,0x7faedd,0,0,0,.352,.224,.118)
 ribbon(gift,0xb1dcfc,0,.097,.014,.375,.078,.127)
 ribbon(gift,honey,0,0,.079,.048,.231,.025)
 bow(gift,0,.148,.042,.35,honey,0xdf8d36,false)
 let candy=group(h,.685,-.17,.452);candy.rotation.z=-.52
 for(let j=0;j<4;j++)cyl(candy,j%2?rose:milk,0,-.097+j*.059,0,.037,.037,.062,10)
 for(let i=0;i<5;i++){
  const a=i*pi/5,b=(i+1)*pi/5
  rod(candy,i%2?rose:milk,[.069*(cos(a)-1),.096+.069*sin(a),0],[.069*(cos(b)-1),.096+.069*sin(b),0],.037)
 }
 cyl(b,mocha,0,.468,.147,.438,.385,.47,18)
 ball(b,mocha,0,.708,.15,.374,.27,.312,15)
 for(let j=-3;j<=3;j++)ball(b,0x91492f,j*.107,.448,.562-.16*(j/3)**2,.037,.216,.032,9)
 boots(b,milk)
 for(let s of both)for(let y of [.107,.208])ribbon(b,rose,s*.18,y,.455-.7*(y-.11),.206,.037,.033,s*.46)
 bow(h,0,-.635,.528,1.16,0xffe08d,0xd9a640,false)
}
function stocking(h,b) {
 ball(h,cherry,0,.379,-.086,.789,.54,.501,22)
 trim(h,milk,0,.17,.391,.742,.465,.117,-pi*.48,pi*.48,19)
 for(let s of both){
  star(h,s<0?blue:pink,s*.636,-.131,.422,.131,5,.62,s*.33)
  ball(h,s<0?blue:pink,s*.636,-.131,.359,.063,.063,.088,10)
  rod(h,honey,[s*.636,-.13,.391],[s*.505,-.64,.386],.013)
  for(let i=0;i<3;i++)bead(h,[0xffdb86,0x91c291,0xf8a9a0][i],s*.505,-.413-i*.112,.39,.063)
 }
 ribbon(b,cherry,-.033,.474,.2,1.079,.863,.6)
 ball(b,0xc81831,.154,.254,.29,.731,.249,.389,20)
 ball(b,milk,.634,.249,.329,.312,.218,.367,18).rotation.z=-.23
 ball(b,milk,-.374,.228,.325,.225,.206,.339,18).rotation.z=-.52
 ball(b,0xcb1730,.024,.301,.486,.449,.233,.204,16)
 ball(b,milk,0,.825,.137,.582,.24,.412,18)
 ribbon(b,milk,0,.747,.276,1.18,.327,.67)
 bow(b,0,.706,.644,1.24,0xffe9ad,0xe1ae62)
}
function wreath(h,b) {
 let hoop=tor(h,0x7caa5d,0,-.061,.073,.856,.29);hoop.scale.y*=.982
 for(let j=0;j<18;j++){
  const a=j*pi/9
  ball(h,[0x86b866,0x99c66e,0x8aba62][j%3],.87*sin(a),-.061+.834*cos(a),.125,.267,.284,.295,12).rotation.z=-a
  if(j%3===1)ribbon(h,0xffde99,.875*sin(a),-.061+.819*cos(a),.407,.434,.044,.038,.92-a)
 }
 tor(h,0xefbd5a,0,0,.359,.623,.114)
 trim(h,0xffdd83,0,0,.407,.608,.608,.081,0,pi*2,32)
 for(let s of both){
  holly(h,s*.912,s<0?.091:-.205,.46,1.16,milk)
  star(h,snow,s*.792,s<0?-.577:.407,.428,.105)
  star(h,pink,s*.792,s<0?-.577:.407,.449,.046)
  ribbon(b,honey,s*.161,.223,.288,.198,.347,.222)
  ball(b,0xf6c672,s*.232,.07,.415,.179,.073,.135,12)
 }
 bow(h,0,.799,.404,1.54,milk,0xd9b476)
 bow(h,0,-.77,.462,1.17,0xff8b92,0xde5861)
}
function santa(h,b){
 ball(h,cherry,0,.106,-.147,.845,.732,.56,18)
 const m=cyl(h,0xbd102b,0,.713,-.069,.034,.837,1.194,26);m.scale.z*=.73
 trim(h,snow,0,-.031,.33,.747,.612,.135,0,pi*2,29)
 ribbon(h,honey,-.342,.495,.371,.515,.082,.132,.397)
 star(h,honey,.145,.893,.144,.136,4,.37)
 star(h,honey,.33,.742,.191,.06,4,.37)
 holly(h,.437,.512,.454,.938,blue)
 ball(b,cherry,0,.554,.181,.365,.467,.312,18)
 boots(b,0x3b2734,.151,.476)
 const coat=cyl(b,cherry,0,.461,.218,.28,.538,.345,22)
 coat.scale.z*=.82
 const cuff=tor(b,milk,0,.297,.211,.465,.068);cuff.rotation.x=pi/2;cuff.scale.y*=.83
 for(let s of both)ball(b,milk,s*.189,.657,.496,.281,.121,.148,15).rotation.z=-s*.452
 star(b,0xffcf66,.167,.657,.628,.089)
 bead(b,honey,0,.4,.613,.031)
}
function deer(h,b){
 for(let s of both){
  const ear=group(h,s*.757,.006,.054);ear.rotation.z=s*.65
  ball(ear,0xc18b61,0,-.114,0,.204,.319,.197,15)
  ball(ear,0xf2cead,0,-.125,.122,.144,.216,.083,14)
  flake(ear,0,-.151,.208,.103,blue)
  const ant=group(h,s*.518,.491,-.047);ant.rotation.z=-s*.56
  rod(ant,mocha,[0,-.146,0],[0,.393,0],.084,.111,12)
  bead(ant,mocha,0,.394,0,.11)
  for(let j of both){
   rod(ant,mocha,[0,.161,0],[j*.17,.313,0],.117,.087,10)
   bead(ant,mocha,j*.17,.312,0,.086)
  }
 }
 trim(h,milk,0,.006,.373,.608,.543,.083,0,pi*2,30)
 bead(h,rose,0,.555,.513,.108)
 bead(h,snow,-.033,.601,.597,.02)
 ball(b,0xc78f69,0,.532,.111,.418,.394,.349,16)
 cyl(b,0xd0a17b,0,.556,.14,.306,.498,.376,20)
 const hem=tor(b,milk,0,.369,.151,.47,.089)
 hem.rotation.x=pi/2
 for(let s of both) {
  ball(b,milk,s*.306,.378,.533,.276,.084,.112,12).rotation.z=s*.285
 }
 boots(b,0xfde9d2,.181,.445)
 for(let s of both) for(let a of both) ribbon(b,0xa56c4a,s*.183,.146,.601,.216,.03,.021,a*.484)
 bow(b,0,.752,.531,.934,0xfadd96,0xcf8f59)
}
function cookie(h,b){
 const dough=0xd8925c
 trim(h,milk,0,.026,.13,.724,.651,.073,0,pi*2,32)
 for(let s of both){
  bead(h,0x38ae98,s*.15,.633,.363,.042)
  ball(h,0xfb8676,s*.235,.565,.404,.052,.026,.026,9)
 }
 for(let i=-3;i<=2;i++)rod(h,0xc53724,[i*.027,.542+i*i*.005,.425],[(i+1)*.027,.542+(i+1)**2*.005,.425],.014)
 const cap=group(h,.345,.685,.261);cap.rotation.z=-.324
 bead(h,dough,.341,.522,.203,.128)
 bead(h,0xfef3da,.341,.599,.222,.102)
 cyl(cap,cherry,0,.163,0,.03,.189,.423,17)
 for(let j=0;j<=3;j++){
  const r=.184-.038*j
  cyl(cap,j%2?0x25476d:0x315990,0,-.008+j*.096,0,r-.005,r+.007,.037,16)
 }
 for(let i=-2;i<=2;i++)rod(cap,i%2?0x315990:honey,[.186*sin(i*.555),-.028,.186*cos(i*.555)],[.037*sin(i*.555),.357,.037*cos(i*.555)],.011)
 bead(cap,mint,0,.399,0,.086)
 ball(b,dough,0,.528,.173,.481,.484,.33,18)
 ball(b,dough,0,.734,.361,.31,.174,.194,15)
 for(let s of both){
  ball(b,dough,s*.425,.532,.224,.15,.211,.161,14).rotation.z=s*.359
  ball(b,dough,s*.248,.149,.276,.253,.156,.253,14)
  for(let i=0;i<3;i++){
   ball(b,milk,s*(.462+.026*sin(i*2)),.443+i*.069,.367,.04,.056,.029,8)
   ball(b,milk,s*(.179+.11*i),.246+.031*cos(i*3),.477-.01*i,.075,.031,.03,8).rotation.z=s*(i%2?.38:-.38)
  }
 }
 bead(b,0x30986b,0,.513,.496,.069)
 bead(b,rose,0,.326,.465,.069)
 bow(b,0,.716,.558,1,mocha,0xd98669,false)
 for(let s of both)for(let j of [-1,1])ribbon(b,j===1?0xac4d38:0x769a97,s*.175,.751,.644,.202,.025,.019,j*.65)
}
function snowman(h,b){
 const coal=0x28303a
 const trimRing=tor(h,ice,0,0,.148,.682,.136);trimRing.scale.y*=.97
 for(let s of both){
  bead(h,coal,s*.192,.663,.391,.038)
  star(h,snow,s*.69,-.194,.424,.136,5,.536,s*.54)
  star(h,blue,s*.69,-.194,.456,.063)
 }
 for(let j=-2;j<=2;j++)bead(h,coal,j*.07,.465+j*j*.014,.488,.022)
 const nose=cyl(h,0xf6a133,0,.659,.466,.022,.096,.265,13)
 nose.rotation.x=.76
 const cap=group(h,.447,.748,.162);cap.rotation.z=-.561
 cyl(cap,0xe23038,0,.065,0,.334,.391,.418,19)
 cyl(cap,cherry,0,-.134,0,.462,.453,.074,21)
 cyl(cap,0xfd5550,0,.272,0,.326,.33,.022,21)
 ribbon(cap,pine,0,.061,.346,.422,.221,.039)
 flake(cap,0,.064,.37,.094,milk)
 for(let s of both)star(cap,honey,s*.154,.044,.374,.037)
 ball(b,ice,0,.443,.166,.448,.439,.406,19)
 for(let y of [.287,.467])bead(b,coal,0,y,.56,.057)
 for(let s of both){
  let t=group(b,s*.39,.511,.123)
  rod(t,mocha,[0,0,0],[s*.349,.189,.033],.038,.022)
  rod(t,mocha,[s*.181,.107,.017],[s*.245,.232,.044],.033,.021)
  rod(t,mocha,[s*.201,.11,.013],[s*.346,.101,0],.03,.016)
  ball(b,0xe76f53,s*.303,.099,.352,.194,.099,.179,15).rotation.z=s*.264
  star(b,milk,s*.29,.125,.512,.057)
 }
 plaid(b,0,.66,.539,1.04)
 plaid(b,.323,.495,.654,.591).rotation.z=-1.337
}
function apple(h,b){
 const blush=0xffa7bb
 ball(h,blush,0,-.08,-.04,1.053,.824,.536,23)
 for(let s of both){
  ball(h,blush,s*.381,-.11,.034,.709,.836,.499,21).rotation.z=-s*.224
 }
 let ring=tor(h,blush,0,-.069,.189,.743,.267);ring.scale.y*=.966
 ball(b,blush,0,.269,.059,.351,.244,.257,20)
 rod(h,0x9e7443,[-.037,.578,.033],[.074,.949,.041],.092,.119,14)
 bead(h,0xad814c,.074,.944,.041,.118)
 const tag=group(h,-.343,.753,.483);tag.rotation.z=-.184
 ribbon(tag,milk,0,0,0,.466,.344,.066)
 holly(tag,0,-.041,.031,.59,rose)
 for(let s of both)star(tag,honey,s*.169,.055,.043,.029)
 let lf=group(h,.469,.61,.336);lf.rotation.z=-.258
 ball(lf,0x56bec0,0,0,0,.475,.242,.114,17)
 for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++){
  if((i+j)%2)continue
  let a=i*.08,d=j*.077,f=1-(a/.475)**2-(d/.242)**2
  if(f<.1)continue
  ball(lf,mint,a,d,.114*Math.sqrt(f),.034,.029,.012,7)
 }
 for(let s of both)ball(h,mocha,.788+s*.087,.242,.543,.047,.071,.032)
 bead(h,rose,.788,.161,.57,.059)
 for(let j=-1;j<=1;j++)bead(h,mocha,.787+j*.048,.121+j*j*.012,.572,.021)
 const gleam=star(h,0xffdb5e,.781,-.383,.529,.381,4,.303,-.069);gleam.scale.x=.786
 star(h,0xfff4aa,.781,-.383,.607,.129,4,.295,-.069)
 for(let j=0;j<4;j++)bead(h,milk,-.844+j*.051,-.147-j*.024,.478,.016)
 // This fruit has no legs. Lower the complete shell and face together so the curved base rests on the ground.
 const shell=group(h,0,-.334,-.133)
 for(let part of [...h.children])if(part!==shell)shell.add(part)
 shell.scale.setScalar(1.07)
}
function cottage(h,b){
 const lavender=0xddcff3
 patch(h,lavender,0,0,-.332,[[-.939,-.857],[.939,-.857],[1.004,.107],[0,.969],[-1.004,.107]],.597,.081)
 for(let s of both){
  ribbon(h,0xb7a2df,s*.56,.562,.072,1.525,.269,.827,-s*.771)
  ribbon(h,mint,s*.56,.625,.183,1.534,.269,.787,-s*.771)
  const strut=group(h,s*.82,-.381,.371)
  ribbon(strut,rose,0,0,0,.163,.719,.142)
  for(let j=-1;j<=1;j++)ribbon(strut,milk,0,j*.212,.074,.16,.103,.028,.218)
 }
 bead(h,mint,0,1.083,.173,.173)
 const candy=group(h,0,1.212,.465)
 ball(candy,0xffccdd,0,0,0,.201,.164,.121,15)
 for(let j=0;j<16;j++){
  let p=n=>[(.015+.006*n)*cos(n*.58),(.015+.006*n)*sin(n*.58),.123]
  rod(candy,0xf07a9f,p(j),p(j+1),.017,.017,7)
 }
 ribbon(h,snow,0,-.91,.138,2.148,.261,.755)
 ribbon(h,mint,0,-.99,.476,2.095,.046,.116)
 for(let s of both){
  ribbon(b,lavender,s*.383,.295,.167,.364,.311,.341)
  ball(b,mint,s*.383,.112,.417,.189,.115,.176,15)
  star(b,pink,s*.383,.127,.577,.079,4,.611)
 }
 const tree=group(h,-.414,-.655,.455)
 for(let j=0;j<3;j++)cyl(tree,0x84cfe8,0,-.049+j*.082,0,.04,.184-j*.029,.173)
 star(tree,honey,0,.207,.034,.045)
 bead(h,0xffbdd1,.385,-.657,.422,.181)
 for(let i=0;i<6;i++)bead(h,milk,.385+.138*sin(i*1.256),-.659+.138*cos(i*1.256),.537,.021)
}
const variants=[merryTree,stocking,wreath,santa,deer,cookie,snowman,apple,cottage]
export function dressGift(i,head,body) {variants[i](head,body)}

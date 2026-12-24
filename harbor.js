import {T,put,box,bake,rod,cyl,tor,ball,group,leaf,flower} from './models.js'
// A moored cutter sails away while cargo is in transit. Branch upgrades add scenery.
function cutter(){
 const g=new T.Group(),wood=0x76351b,cream=0xffedb7,red=0xe94425
 for(let i=0;i<4;i++){
  const y=i*.11,h=.92+i*.07,w=.46+.052*i
  ball(g,[wood,0xb0552a,cream,0xaa4720][i],0,y,0,h,.18,w,18)
 }
 ball(g,0xe9a455,0,.393,0,1.04,.13,.53,18)
 for(let j=-2;j<=2;j++)box(g,0xffc572,j*.28,.517,0,.25,.028,.81,.01)
 rod(g,wood,[.11,.48,0],[.11,2.25,0],.057,.038)
 ball(g,0xffbd38,.11,2.27,0,.084)
 for(let i=0;i<6;i++){
  const w=.89-.132*i
  box(g,i%2?cream:red,.01-w*.47,.77+i*.22,.065+.11*Math.sin(i*.62),w,.238,.094,.041)
 }
 for(let k=0;k<5;k++){
  const w=.66-.116*k
  box(g,0xfff6d2,.25+w*.5,.78+.187*k,-.05,w,.22,.09,.04)
 }
 box(g,red,.32,2.12,0,.42,.19,.07,.034)
 tor(g,cream,.13,.34,.64,.16,.047)
 for(let i=0;i<4;i++)ball(g,red,.13+.16*Math.sin(i*1.571),.34+.16*Math.cos(i*1.571),.64,.056)
 return bake(g)
}
export function waterfront(scene){
 const boat=put(scene,cutter(),-11.08,-.09,5.98)
 boat.scale.setScalar(.97)
 const gifts=new T.Group()
 for(let i=0;i<3;i++){
  box(gifts,[0xe9542e,0x55a26d,0xf79433][i],-.65+i*.59,.7,.28,.45,.41,.37,.045)
  box(gifts,0xffecb4,-.65+i*.59,.71,.28,.085,.42,.38)
 }
 const reward=put(boat,bake(gifts))
 let tier='',models=[]
 function upgrade(lv){
  for(let m of models){scene.remove(m);m.geometry.dispose()}
  models=[]
  const dock=new T.Group(),guild=new T.Group(),glass=new T.Group()
  if(lv[0]){
    rod(dock,0x814423,[0,0,0],[0,1.68,0],.09)
    for(let j=0;j<lv[0];j++)ball(dock,[0xffd54c,0xff7651][j%2],0,.62+j*.21,0,.13)
    cyl(dock,0xf37645,0,1.68,0,.06,.42,.33)
    cyl(dock,0xffefab,0,1.4,0,.22,.22,.33)
    if(lv[0]>=3)tor(dock,0xfff2ce,.16,.72,.17,.26,.067)
    models.push(put(scene,bake(dock),-9.11,0,2.19))
  }
  if(lv[1]){
    for(let j=0;j<lv[1];j++){
     const x=j*.36-.75
     cyl(guild,0xb36228,x,.18,0,.19,.16,.35)
     for(let k=0;k<4;k++)ball(guild,[0xfc5327,0xffb549,0xb1cb46][j%3],x+.08*Math.sin(k*1.57),.42+Math.sin(k)*.07,.08*Math.cos(k*1.57),.105)
    }
    models.push(put(scene,bake(guild),9.57,.06,2.7))
  }
  if(lv[2]){
    for(let j=0;j<lv[2];j++){
     const x=j*.64
     box(glass,0x995424,x,.19,0,.62,.34,.61,.054)
     box(glass,0xf2cb81,x,.38,0,.66,.088,.66,.034)
     for(let n=0;n<4;n++)leaf(glass,x,.48,0,n*1.57,.29,.105,.56)
     flower(glass,x,.656,0,.275,[0xff7194,0xffef7b,0xfff5ca][j%3],.78)
    }
    models.push(put(scene,bake(glass),-1.27,.01,6.27))
  }
 }
 return {
 sync(levels,trip){boat.visible=trip!==1;reward.visible=trip===2
 const t=levels.join()+'|'+trip;if(t!==tier){tier=t;upgrade(levels);return true}return false},
 frame(t){boat.position.y=-.088+.042*Math.sin(t*1.7);boat.position.x=-11.08+.13*Math.sin(t*.67);boat.rotation.set(.05*Math.sin(t*1.3),-.33+Math.sin(t*.63)*.08,.067*Math.sin(t*1.7))}
 }
}


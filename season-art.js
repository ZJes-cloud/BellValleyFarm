import {T} from './models.js'
import models from './season-models.json'

// The Blender collections use the same world coordinates and colour space as the farm.
export function collection(shore,key){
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

const blue=[0x44d9e1,0x22cccf,0x54bec3,0x78c5e6]
const colors=[
 [0x237647,0x209553,0x71c734,0xccdf45],
 [0xc04323,0xe85c1b,0xff9826,0xffcf38],
 [0x296065,0x508595,0x98c0d0,0xe5f6ff]
].map(row=>row.map(c=>new T.Color(c)))
// Work from immutable spring colours so previews never accumulate tint.
function recolor(o,roof=false){
 const {color,position,normal}=o.geometry.attributes,base=color.array.slice()
 return season=>{
  color.array.set(base)
  if(season>0&&(!roof||season===3))for(let i=0;i<color.count;i++){
   const r=base[3*i],g=base[3*i+1],b=base[3*i+2],y=position.getY(i)
   const pink=r>.65&&b>.17&&g<b*1.16
   if(roof?(y<2.25||normal.getY(i)<.36):!(pink||g>r*1.04&&g>b*1.2))continue
   let tone=pink?1:g>.51?3:g>.31?2:g>.15?1:0
   if(season===3)tone=roof||normal.getY(i)>.26?3:pink?2:Math.min(2,tone)
   const c=colors[season-1][tone]
   color.setXYZ(i,c.r,c.g,c.b)
  }
  color.needsUpdate=true
 }
}
export function landscapeColors(scene,trees,spots,ground,roofs=[]){
 const tint=trees.map(o=>recolor(o)).concat(roofs.map(o=>recolor(o,true)))
 const groups=['spring','summer','autumn','winter'].map(key=>{
  const asset=collection(models,key),group=new T.Group()
  for(const [x,y,z,size,angle] of spots){
   const o=asset.clone()
   o.position.set(x,y,z);o.scale.setScalar(size);o.rotation.y=angle
   group.add(o)
  }
  scene.add(group)
  return group
 })
 const phase={value:-1}
 if(ground)ground.material.onBeforeCompile=shader=>{
  shader.uniforms.farmSeason=phase
  shader.fragmentShader='uniform float farmSeason;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 grass=diffuseColor.rgb;
    float weight=smoothstep(-0.16,0.09,grass.g-grass.r);
    if(farmSeason==1.) diffuseColor.rgb=mix(grass,grass*vec3(.53,.94,1.32),weight);
    if(farmSeason==2.) diffuseColor.rgb=mix(grass,vec3(grass.g*1.21,grass.g*.76,grass.b*.65),weight);
    if(farmSeason==3.) diffuseColor.rgb=mix(grass,vec3(.70,.87,1.)*(.48+.71*grass.g),.25+.75*weight);`)
 }
 return (season,water)=>{
  if(phase.value===season)return false
  phase.value=season
  water?.set(blue[season])
  for(const apply of tint)apply(season)
  groups.forEach((g,i)=>g.visible=i===season)
  return true
 }
}

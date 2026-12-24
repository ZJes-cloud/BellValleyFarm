// Offline scene bridge, run "node export.cjs", then Blender in background
// mode with farm.py. All geometry is obtained from the game constructors.
'use strict';
const fs=require('node:fs'), path=require('node:path');
const {buildSync}=require('esbuild');
const {createCanvas}=require('./soundcheck/node_modules/@napi-rs/canvas');
const folder=path.join(__dirname,'soundcheck','farm');
fs.mkdirSync(folder,{recursive:true});
const out=name=>path.join(folder,name);
const src=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
// Keep individual landscape editing pivots instead of combining every tree
// into one draw batch. The game source on disk is left untouched.
let land=src('land.js')
  .replace('const t=group(g,x,0,z);t.scale','const t=group(g,x,0,z);t.name=blossom?"樱花树":"山果树";t.scale')
  .replace('let f=group(g,x,0,z);f.rotation','let f=group(g,x,0,z);f.name="木栅栏";f.rotation')
  .replace(/function flag\(g,x,z,w\)\{/, 'function flag(g,x,z,w){g=group(g,x,0,z);g.name="庆典彩旗";x=z=0;')
  .replace(/function bush\(g,x,z,h=1,type=0\)\{/, 'function bush(g,x,z,h=1,type=0){g=group(g,x,0,z);g.name=type?"蔷薇丛":"常青灌木";x=z=0;')
  .replace('let all=bake(g);','for(const c of [...g.children]) if(c.isGroup && c.name){ const obj=bake(c);obj.position.copy(c.position);obj.quaternion.copy(c.quaternion);obj.scale.copy(c.scale);obj.name=c.name;g.remove(c);scene.add(obj); } let all=bake(g);');
land+="\nexport {T,plant,soil,decor} from './models.js'; export {makePet} from './legacy-sculpt.js'; export {pals, crops, decorList, series, skills, items} from './catalog.js';";
const built=buildSync({
  stdin:{contents:land,sourcefile:'land-studio.js',resolveDir:__dirname},
  write:false,bundle:true,platform:'node',format:'cjs',target:'node20'
});
const runtime={exports:{}};
new Function('module','exports','require','document',built.outputFiles[0].text)(
 runtime,runtime.exports,require,{createElement:()=>createCanvas(1,1)});
const {T,landscape,spots,makePet,plant,soil,decor,pals,decorList}=runtime.exports;
const scene=new T.Scene();
const arch=fs.existsSync(path.join(__dirname,'arch.json'))?JSON.parse(src('arch.json')):{};
const {rotor,ground,water}=landscape(scene,arch);
rotor.rotation.z=.65;
fs.writeFileSync(out('草地与道路.png'),ground.material.map.image.toBuffer('image/png'));
const file=fs.openSync(out('geometry.bin'),'w');
let cursor=0,triangles=0;
function block(a) {
  const start=cursor;
  cursor+=fs.writeSync(file,Buffer.from(a.buffer,a.byteOffset,a.byteLength));
  return [start,a.length];
}
const nodes=[],shapes=[],meshKeys=new Map();
function meshData(m) {
  const g=m.geometry;
  if(meshKeys.has(g)) return meshKeys.get(g);
  const id=shapes.length;
  meshKeys.set(g,id);
  let {position:p,normal:n,color:c,uv}=g.attributes;
  const idx=g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({length:p.count},(_,i)=>i);
  if(!c) {
    const a=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++) m.material.color.toArray(a,i*3);
    c=new T.BufferAttribute(a,3);
  }
  const mode=m===water?'water':m===ground?'ground':m.material.isMeshBasicMaterial?'shine':m.material.roughness<.33?'glass':'paint';
  const d={mode,p:block(p.array),n:block(n.array),c:block(c.array),i:block(idx)};
  if(uv && (m===ground || m===water)) d.uv=block(uv.array);
  shapes.push(d);triangles+=idx.length/3;
  return id;
}
function add(obj,name,group,parent=-1) {
  obj.updateMatrix();
  const idx=nodes.length;
  nodes.push({name,group,parent,matrix:obj.matrix.toArray(),mesh:obj.isMesh?meshData(obj):-1});
  return idx;
}
const names=['草莓小屋','面包风车','露天市集','溪畔码头','风铃拱门'];
add(ground,'草地与道路','地形'); add(water,'浅溪','地形');
for(let i=0;i<Object.keys(spots).length;i++) {
  const a=scene.children[i+2];
  if(!a.children.length)continue;
  const g=add(a,names[i],'建筑');
  for(const child of a.children) {
    if(child===rotor) {
      const arm=add(child,'风车转轴','建筑',g);
      add(child.children[0],'风车叶片','建筑',arm);
    } else add(child,names[i]+' · 主体','建筑',g);
  }
}
for(const m of scene.children.slice(2+Object.keys(spots).length)) {
  const key=m.name.includes('树')?'林木':m.name.includes('栅')||m.name.includes('旗')?'围栏':'花草';
  add(m,m.name || '岸边与花丛',key);
}
const crops=runtime.exports.crops.map(c=>c.name);
const plots=[2,1,3,2,0,1,0,5,1,0,2,0];
const soils=soil(false), plants=crops.map((_,i)=>plant(i,2));
const sprout=plant(0,1);
for(const [i,id] of plots.entries()) {
  const plot=new T.Group(), code=('0'+(i+1)).slice(-2);
  plot.position.set((i%4-1.5)*2.55,0,(Math.floor(i/4)-1)*2.55+1);
  const young=i===6 || i===9;
  const root=add(plot,code+' · '+crops[id]+(young?' 幼苗':''),'田地');
  add(soils.clone(),code+' · 田垄','田地',root);
  const plantObj=(young?sprout:plants[id]).clone();
  plantObj.position.y=.33;
  add(plantObj,code+' · '+(young?'幼苗':crops[id])+' 植株','田地',root);
}
const entries=new Map(pals.map(c=>[c.model,c]));
if(entries.size!==16 || pals.length!==16) throw Error('Expected 16 individual figures from the two supplied sheets');
function pet(id,x,z,k=1,a=0,g='伙伴') {
  const data=entries.get(id);
  if(!data) throw Error('Missing character model '+id);
  const p=makePet(T,id);p.position.set(x,0,z);p.scale.setScalar(k);p.rotation.y=a;
  const tag=(g==='伙伴'?'驻场 · ':'图鉴 · ')+data.name;
  const base=add(p,tag,g);
  nodes[base].info={...data,seriesName:runtime.exports.series.find(s=>s.id===data.set).name,
     skillName:runtime.exports.skills[data.skill][0],giftName:runtime.exports.items[data.fav].name};
  for(const o of p.children) {
    const label={head:'头部',body:'身体',left:'左足',right:'右足'}[o.name]||o.name||'配饰';
    if(!o.children.some(m=>m.geometry?.attributes.position.count>0)) continue;
    const part=add(o,tag+' · '+label,g,base);
    for(const m of o.children) if(m.geometry?.attributes.position.count>0)
      add(m,tag+' · '+(m.material.isMeshBasicMaterial?'高光':m.material.roughness<.33?'眼睛':label+'模型'),g,part);
  }
}
pet(0,-6.35,1.85,1.21,.13);
pet(7,6.38,3.43,1.03,-.30);
pet(4,0,-4.90,.87,.15);
for(let i=0;i<pals.length;i++){
  pet(pals[i].model,(i%4-1.5)*3.17,-35.6+Math.floor(i/4)*3.53,1,0,'角色库');
}
for(let i=0;i<plants.length;i++){
  const p=plants[i].clone();p.position.set((i%4-1.5)*2.73+13.8,0,-29+Math.floor(i/4)*3.68);
  nodes[add(p,'图鉴 · '+crops[i],'作物库')].info=runtime.exports.crops[i];
}
for(let i=0;i<decorList.length;i++) {
  const o=decor(i);o.position.set((i%4-1.5)*3.3-14,0,-29+Math.floor(i/4)*4);
  nodes[add(o,'图鉴 · '+decorList[i].name,'装饰库')].info=decorList[i];
}
fs.closeSync(file);
fs.writeFileSync(out('scene.json'),JSON.stringify({nodes,shapes,gate:!!arch.p}));
console.log({nodes:nodes.length,meshes:shapes.length,triangles,bytes:cursor,gate:!!arch.p});

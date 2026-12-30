const assert=require('node:assert/strict')
const pw=require("playwright"),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
const b=await pw.chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:390,height:844},offline:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(pathToFileURL(path.resolve('game.html')).href); await p.waitForSelector("body.on",{timeout:20000});

await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'})
await p.waitForTimeout(420)
await p.evaluate(()=>document.querySelector('.goFarm')?.click())
await p.locator('[data-a="net:title"]').click();await p.waitForTimeout(300)
for(let [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1366,768],[1024,600],[320,620],[768,768]]){
await p.setViewportSize({width,height}); await p.waitForFunction(()=>document.querySelector('#fx').width===innerWidth)
await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const data=await p.evaluate(()=>{
 const q=s=>[...document.querySelectorAll(s)],a=s=>document.querySelector(s)?.click(),click=n=>a('#hud [data-a="'+n+'"]')
 function hud(){
  const coords={},hit=[],over=[],els=q('#targets .pin,#targets .tile,#targets .nb-spade,#hud button')
  for(let e of els) {
   let r=e.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5,m=document.elementFromPoint(x,y)?.closest('[data-a]')
   if(m!==e)hit.push(e.dataset.a+'--'+m?.dataset.a)
   coords[e.dataset.a]=[r.x,r.y,r.right,r.bottom].map(Math.round)
  }
  for(let [i,e] of els.entries()) for(let k of els.slice(i+1)){
   if(e.closest('#targets')&&k.closest('#targets'))continue
   const x=e.getBoundingClientRect(),y=k.getBoundingClientRect(),dx=Math.min(x.right,y.right)-Math.max(x.left,y.left),dy=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)
   if(dx>3&&dy>3)over.push(e.dataset.a+'-'+k.dataset.a+' '+Math.round(dx)+'x'+Math.round(dy))
  }
  return {hit,over,coords}
 }
 const main=hud(),out={};
 a('#hud [data-a="crew:farm"]');a('#modal [data-a="pickstaff:farm"]');a('#modal [data-a="tree:mugi"]');if(q('#modal .pane,#modal .paper').some(e=>e.scrollWidth>e.clientWidth+3))out.tree=true;a('#modal [data-a=close]');
 for(let name of ['estate','crew:farm','guild','sail','seed','mill','town','market','build','orders','box','pals']){
  click(name);const bad=q('#modal .pane,#modal .head,#modal .tilecard,#modal .gbanner,#modal .paper,#modal .gxpair,#modal .gline,#modal .gmetrics').filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>[e.className,e.scrollWidth-e.clientWidth]);
  if(bad.length)out[name]=bad.slice(0,4);a('#modal [data-a=close]')
 }
 click('seed');a('#modal [data-a="choose:0"]');let tool=hud();click('cancel');click('zoom');let zoom=hud();click('harvest');let ztool=hud();click('cancel');click('zoom');click('clean');const clean=hud();click('clean')
 return {main,out,tool,zoom,ztool,clean}
});
fs.writeFileSync('qa'+width+'x'+height+'.json',JSON.stringify(data,null,2))
console.log(width,height,'HUD',JSON.stringify([data.main.hit,data.main.over]),'tool',JSON.stringify(data.tool.hit),'zoom',JSON.stringify(data.zoom.hit),'ztool',JSON.stringify(data.ztool.hit),'overflow',JSON.stringify(data.out))
assert.deepEqual(data.out,{})
for(const part of ['main','tool','zoom','ztool'])assert.deepEqual(data[part].hit,[],part+' contains unreachable controls')
if(!process.argv[2]&&[390,320,768,844].includes(width))await p.screenshot({path:width+'x'+height+'.jpg',quality:74})
}
assert.deepEqual(errors,[])
}finally{await b.close()}
})()

const pw=require('playwright'),fs=require('fs'),esbuild=require('esbuild'),sharp=require('sharp'),path=require('path')
const code=esbuild.buildSync({stdin:{contents:`import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'; Object.assign(window,{T,GLTFLoader})`,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const final=true,echo=process.argv.includes('--echo')
;(async()=>{
const browser=await pw.chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
try{
const p=await browser.newPage({viewport:{width:1000,height:echo?500:1000},offline:true})
p.on('pageerror',e=>console.log('error',e.message))
await p.addScriptTag({content:code})
await p.evaluate(()=>{
window.R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(650,650)
window.C=new T.OrthographicCamera(-.56,.56,.56,-.56,.01,10); C.position.set(0,.51,4); C.lookAt(0,.5,0)
window.S=new T.Scene();S.add(new T.HemisphereLight(0xfffaff,0xffeadf,2.05))
for(let [x,y,z,tint,i] of [[-4,6,6,0xfff7ea,1.94],[4,1,3,0xfffaff,.68],[4,6,-5,0xffedcd,2.6]]){
 let l=new T.DirectionalLight(tint,i);l.position.set(x,y,z); S.add(l)
}
document.body.style='margin:0;background:#f3e4c9;display:grid;grid-template-columns:repeat(4,1fr)'
})
for(let i=echo?16:0;i<(echo?23:16);i++){
const val=await p.evaluate(async([i,data,final])=>{
 let {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'')
 S.add(scene)
 R.render(S,C)
 let src=R.domElement.toDataURL('image/png')
 let div=document.createElement('div'); div.style='position:relative;height:250px;box-shadow:inset -1px -1px #c4a37d';div.innerHTML='<img width=250 height=250 src="'+src+'"><b style="position:absolute;left:7px;bottom:5px;color:#633618">'+i+'</b>'
 document.body.appendChild(div)
 S.remove(scene)
 return final?[src.split(',')[1],animations.map(a=>[a.name,a.duration])]:null
},[i,fs.readFileSync('models/'+i+'.glb').toString('base64'),final])
if(final){console.log(i,val[1]);await sharp(Buffer.from(val[0],'base64')).resize(420).webp({quality:94}).toFile('art/piro'+i+'.webp')}
}
await p.screenshot({path:echo?'docs/echo.jpg':'docs/pals.jpg',quality:94})
}finally{await browser.close()}
})()

// Scale the colour maps for distribution without touching the original model directories.
const fs=require('fs'),path=require('path'),sharp=require('sharp')
const root=process.env.BRR_SOURCE||'D:/BRRmodel',out=path.resolve(__dirname,'../contact')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const files=fs.readdirSync(root).filter(n=>n.endsWith('.fbx')).sort()
 for(const [index,name] of files.entries()){
  const folder=path.join(root,name.replace(/\.fbx$/,'.fbm'))
  const img=fs.readdirSync(folder).find(n=>/\.jpg$/i.test(n))
  await sharp(path.join(folder,img)).resize({width:1024,withoutEnlargement:true}).jpeg({quality:91,mozjpeg:true}).toFile(path.join(out,index+'.jpg'))
 }
})()

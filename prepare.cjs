// Scale the colour maps for distribution without touching the original model directories.
const fs=require('fs'),path=require('path'),sharp=require('sharp')
const echo=process.argv.includes('--echo')
const root=path.join(process.env.BRR_SOURCE||'D:/BRRmodel',echo?'爱意回响':''),out=path.resolve(__dirname,echo?'../echo':'../contact')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const files=fs.readdirSync(root).filter(n=>n.endsWith('.fbx')).sort()
 for(const [index,name] of files.entries()){
  const folder=path.join(root,name.replace(/\.fbx$/,'.fbm'))
  const img=fs.readdirSync(folder).find(n=>/\.jpg$/i.test(n))
  await sharp(path.join(folder,img)).resize({width:1024,withoutEnlargement:true}).jpeg({quality:91,mozjpeg:true}).toFile(path.join(out,index+'.jpg'))
 }
})()

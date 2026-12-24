const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const valid=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{1,47}$/.test(x)&&!(x in Object.prototype)
const words=x=>typeof x==='string'&&x.length>0&&!/[<>&"\\]/.test(x)
module.exports=function(root,art){
 if(!fs.existsSync(root))return []
 const IDs=new Set(),modelIDs=new Set(),defs=new Set(['mail','breeze'])
 const packs=[]
 for(let name of fs.readdirSync(root).sort()){
 const dir=path.join(root,name),file=path.join(dir,'pack.json')
 if(!fs.existsSync(file))continue
 const pack=JSON.parse(fs.readFileSync(file,'utf8'))
 const d=pack.series
 if(d){
 assert(valid(d.id)&&!defs.has(d.id),'系列 id 重复或无效')
 assert(words(d.name)&&words(d.line)&&Number.isInteger(d.price)&&d.price>0)
 d.tag=d.name;d.tone=d.tone==='blue'?'blue':'rose';defs.add(d.id)
 const ref=path.join(dir,'sheet.webp')
 if(fs.existsSync(ref))art[d.id]='data:image/webp;base64,'+fs.readFileSync(ref).toString('base64')
 }
 assert(pack.characters?.length)
 for(let a of pack.characters){
 assert(valid(a.id)&&!IDs.has(a.id)&&Number.isSafeInteger(a.model)&&a.model>=100&&!modelIDs.has(a.model),'角色 id 或模型编号重复或无效')
 assert(valid(a.set)&&[a.name,a.story,a.say].every(words)&&valid(a.skill)&&Number.isInteger(a.fav)&&a.fav>=0&&a.fav<32)
 IDs.add(a.id);modelIDs.add(a.model);a.img='piro'+a.model
 const buf=fs.readFileSync(path.join(dir,a.id+'.glb'));assert(buf.toString('ascii',0,4)==='glTF','需要二进制 GLB')
 a.glb=buf.toString('base64')
 art[a.img]='data:image/webp;base64,'+fs.readFileSync(path.join(dir,a.id+'.webp')).toString('base64')
 }
 if(d){
 assert(pack.characters.some(p=>p.set===d.id&&!p.rare),'新系列需要至少一个常规伙伴')
 d.cover=pack.characters.find(p=>p.set===d.id&&!p.rare).model
 }
 packs.push(pack)
 }
 return packs
}

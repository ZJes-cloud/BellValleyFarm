const fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const read=p=>fs.readFileSync(p,'utf8')
const art=Object.fromEntries(fs.readdirSync('art').filter(k=>k.endsWith('.webp')&&!k.startsWith('pals')).map(k=>[k.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync('art/'+k).toString('base64')]))
const plush=Array.from({length:23},(_,i)=>fs.readFileSync('models/'+i+'.glb').toString('base64'))
const packs=require('./pack-build.cjs')(process.env.FARM_PACKS||'packs',art)
const js=esbuild.buildSync({entryPoints:['app.js'],bundle:true,minify:true,write:false,legalComments:'inline',target:'es2020'}).outputFiles[0].text
const file=read('shell.html').replace('href="data:,"','href="'+art.piro0+'"').replace('/*STYLE*/',()=>read('style.css')+read('extra.css')+read('start.css')+read('guild.css')+read('exchange.css')+read('town.css')+read('fishery.css')+read('fit.css')+read('season.css')+read('care.css')+read('neighbors.css')).replace('/*LAYOUT*/',()=>read('layout.js')).replace('/*DATA*/',()=>('window.PLUSH='+JSON.stringify(plush)+';window.ART='+JSON.stringify(art)+';window.PACKS='+JSON.stringify(packs)).replace(/</g,'\\u003c')).replace('/*CODE*/',()=>js.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync(process.env.FARM_TARGET||'game.html',file)
console.log('Built game.html: '+file.length+' bytes')


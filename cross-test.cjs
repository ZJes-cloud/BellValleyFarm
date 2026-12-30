// Test migrations in a private offline browser context. Never connect test fixtures to CloudBase.
const {chromium}=require('playwright'),es=require('esbuild'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const mod={}
new Function('module',es.buildSync({stdin:{contents:"export * from './logic.js';export * from './crew.js';export {connect} from './link.js'",resolveDir:__dirname},write:false,platform:'node',format:'cjs',bundle:true}).outputFiles[0].text)(mod)
const M=mod.exports
;(async()=>{
 const original=Date.now;let testTime=original(),n=0
 try{
  Date.now=()=>testTime
  const sim={named:true,welcomed:true,farmID:'123456789',syncRev:1}
  const idle=M.connect({state:()=>sim,lock(){},defer:()=>false,refresh(){},save(){}},async()=>{n++;return {ok:true,id:sim.farmID,rev:sim.syncRev}})
  global.document={hidden:false}
  if(!global.navigator)global.navigator={}
  Object.defineProperty(global.navigator,'onLine',{value:true,configurable:true})
  const tick=async()=>{idle.tick();await new Promise(resolve=>setImmediate(resolve))}
  await tick();assert.equal(n,1)
  testTime+=92000;await tick();assert.equal(n,1)
  idle.wake();await tick();assert.equal(n,2)
  idle.touch();testTime+=91000;await tick();assert.equal(n,3);assert.equal(sim.syncDirty,false)
  testTime+=91000;await tick();assert.equal(n,3)
 }finally{Date.now=original;delete global.document}
 const s=M.load()
 M.startWith(s,'mugi');s.owned.sky=1;M.setup(s)
 s.coin=999999
 while(s.fields.length<20)assert(M.expand(s))
 s.page=1;s.coin=3099;s.star=4;s.name='旧农场';s.tiers[18]=3
 s.fields[18]=s.fields[0];s.fields[0]=null
 for(const k of ['syncRev','syncDirty','avatar','farmID','named','pageSize','fieldLayouts'])delete s[k]
 const converted=M.load(JSON.stringify(s))
 assert.equal(converted.page,2);assert.equal(M.pageTiles(converted).length,2)
 assert.deepEqual(converted.tiers,s.tiers);assert.deepEqual(converted.fields,JSON.parse(JSON.stringify(s.fields)))
 for(const n of [0,-1,1.1,'1',4,Infinity,NaN])assert.equal(M.exchangeStars(converted,n),false)
 assert.equal(converted.coin,3099)
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({key,s})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s))},{key:M.KEY,s})
  const click=a=>p.locator('[data-a="'+a+'"]').first().click({timeout:6000})
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),M.KEY)
  await p.goto(pathToFileURL(path.resolve('game.html')).href)
  await click('net:title')
  assert.equal((await state()).name,s.name)
  await click('mycard');await click('net:avatar:sky');await click('close')
  await click('stars');await click('net:qty:3');await click('net:redeem:3');await click('close')
  const after=await state()
  assert.equal(after.coin,99);assert.equal(after.star,7);assert.equal(after.avatar,'sky');assert.equal(after.active,'mugi')
  await p.reload();await p.waitForSelector('body.on')
  assert.equal((await state()).farmID,after.farmID)
  assert.equal((await state()).page,2)
  await click('plot:18');assert.equal((await state()).fields[18],null)
  assert.deepEqual(errors,[])
  console.log('PASS legacy 20 plots, 18 to 9 per page, wallet, avatar, reload and harvest')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

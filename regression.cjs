// Run with node regression.cjs. All state is in memory.
const assert=require('node:assert/strict'),es=require('esbuild')
const modules=['logic','catalog','crew','views','exchange','guild','fishery','town','stand']
const mod={exports:{}},src=modules.map(k=>"export * from './"+k+".js'").join('\n')
global.window={ART:new Proxy({},{get:()=> 'icon'})};global.location={hash:'#desktop'}
new Function('module',es.buildSync({stdin:{contents:src,resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports
let t=1800000000000
Date.now=()=>t
function wait(s,min){t+=min*60000;m.advance(s)}
function start(id='mugi'){
 const s=m.load();assert(m.startWith(s,id));return s
}
const reload=s=>m.load(JSON.stringify(s))
function unique(s){
 const flat=Object.values(s.teams).flat()
 assert.equal(new Set(flat).size,flat.length)
 for(const [j,ids] of Object.entries(s.teams)){
  assert(ids.length<=2)
  for(const k of ids){assert(s.owned[k]);assert(s.heroes[k].shifts.every(w=>w.job===j))}
 }
}
for(const {id} of m.pals){
 const s=reload(start(id))
 assert.deepEqual(s.owned,{[id]:1});assert.deepEqual(Object.keys(s.heroes),[id])
 assert.deepEqual(s.teams.farm,[id]);assert.deepEqual(Object.values(s.teams).flat(),[id])
 assert(!m.startWith(s,'tree'));assert(!m.assign(s,'market','unknown'))
 for(const key of Object.keys(m.jobs)){
  if(key!=='farm')assert(m.assign(s,key,id))
  assert.deepEqual(m.team(s,key),[id]);unique(reload(s))
 }
 assert(m.assign(s,'town',id))
 assert.deepEqual(Object.values(reload(s).teams).flat(),[])
}
let s=start()
s.owned.tree=1;s.owned.sky=1;m.setup(s)
assert(m.assign(s,'farm','tree'));assert(m.assign(s,'market','sky'))
assert(!m.assign(s,'farm','sky'));assert.equal(m.jobOf(s,'sky'),'market')
assert(m.assign(s,'market','tree'));assert.deepEqual(s.teams.farm,['mugi'])
assert.equal(m.perk(s,'order'),0);assert.deepEqual(m.work(s,'fish'),[])
assert.deepEqual(m.work(s,'fish',0,['tree']),[])
assert.equal(m.perk(s,'fish',0,['tree']),0)
unique(s)
const bad=start();bad.owned.tree=1;m.setup(bad)
for(const j in bad.teams)bad.teams[j]=['mugi','tree']
s=reload(bad);unique(s);assert.deepEqual(Object.values(s.teams).flat(),['mugi']);assert(s.owned.tree)
bad.heroes.mugi.shifts=[{job:'farm',end:t+900000,rate:1.8},{job:'sail',end:t+3600000,rate:11}]
s=reload(bad);unique(s);assert.deepEqual(s.teams.sail,['mugi'])
assert(!m.assign(s,'market','mugi'));wait(s,60);assert(m.assign(s,'market','mugi'));assert.equal(s.heroes.mugi.energy,89)
s=start();s.day=2;s.up[0]=3;s.heroes.mugi.energy=.4
assert(m.sow(s,2,0));assert(m.water(s,2));assert.equal(s.fields[2].help,0)
assert.equal(s.heroes.mugi.shifts.length,0)
s=start();s.coin=0;s.fields.fill(null)
assert.equal(m.plantingPlan(s,0).total,0);assert(m.sow(s,0,0));assert(!m.sow(s,1,0))
assert(m.water(s,0));assert(!m.assign(s,'orders','mugi'));assert(!m.assign(s,'farm','mugi'))
wait(s,15);assert(m.harvest(s,0,true));assert(!m.harvest(s,0,true));assert(s.coin>0)
assert(m.assign(s,'orders','mugi'));assert.equal(m.perk(s,'yield'),0)
s.bond.mugi=24;m.stock(s,0,1);assert.deepEqual(m.give(s,'mugi',0),{plus:0,xp:18});assert(!m.give(s,'mugi',0));assert.equal(s.counts.gift,1)
s=start();s.lv=10;s.coin=1000000
for(const item of m.items)m.stock(s,item.id,2000,item.value)
assert(m.assign(s,'mill','mugi'))
for(const rec of m.recipes){
 for(const n of [1,3,5]){
  const money=s.coin,fee=m.fee(s,rec.id,n)*n,qty=s.bag[rec.id]
  assert(m.cook(s,rec.id,n));assert.equal(money-s.coin,fee);assert(!m.take(s,0));assert(!m.cook(s,rec.id,1))
  wait(s,Math.ceil((s.work[0].end-t)/60000))
  assert(m.take(s,0));assert(!m.take(s,0));assert.equal(s.bag[rec.id],qty+n);s=reload(s);unique(s)
 }
}
assert(m.assign(s,'town','mugi'))
for(let i=0;i<3;i++)for(let n=0;n<5;n++){
 const cmd='village:build_'+i+'_'+n+'_0'
 assert(m.townAction(s,cmd,{}).ok);const prev=JSON.stringify(s)
 assert(!m.townAction(s,cmd,{}).ok);assert.equal(JSON.stringify(s),prev)
}
assert.equal(m.stat(s,'townSum'),15);s=reload(s)
for(let n=0;n<3;n++){
 if(n===0)assert(m.assign(s,'sail','mugi'))
 const p=m.plan(s,n,{});assert(m.fleetAction(s,'fleet:send:'+p.bad,n,{}))
 assert(!m.fleetAction(s,'fleet:collect',n,{}));wait(s,240)
 assert(m.fleetAction(s,'fleet:collect',n,{}));assert(!m.fleetAction(s,'fleet:collect',n,{}));s=reload(s)
}
s=start();m.assign(s,'stand','mugi')
for(const k of [0,1,2])m.stock(s,k,5,4)
const info={};m.standView(s,info)
const shop=cmd=>m.shopAction(s,'shop:'+cmd,info,()=>{})
shop('open');const q=info.stand;assert(q.live)
for(let i=0;i<8;i++){
 let cmd='serve:'+q.id+':'+q.step;shop(cmd);const balance=s.coin;shop(cmd);assert.equal(balance,s.coin)
}
assert.equal(q.correct,8);assert.equal(s.star,3);assert.equal(s.heroes.mugi.energy,84)
s=start();m.assign(s,'fish','mugi')
for(let j=0;j<40;j++){
 const meta={gear:{id:0,wild:false},combo:1,perfect:false,boost:0}
 const id=m.fishChoice(s,meta,()=>0)
 assert(m.landFish(s,id+20,meta,()=>0));wait(s,10);s=reload(s)
}
assert(s.record[25]>=1);assert.equal(s.counts.fish,40)
s=start();s.lv=10;s.up[2]=3;s.town[1]=5;s.coin=100000
m.assign(s,'market','mugi')
for(let slot=0;slot<96;slot++){
 for(const item of m.items){
  const buy=m.ask(s,item.id),sell=m.price(s,item.id)
  if(buy)assert(sell<=buy)
 }
 wait(s,30)
}
const price=m.quote(s,0,1,'buy'),cmd='ex:buy:0:1:'+price.t+':'+price.amount
wait(s,30);const before=JSON.stringify(s)
assert(!m.marketAction(s,cmd).ok);assert.equal(JSON.stringify(s),before)
let checks=0
for(const state of [start(),s]){
 const meta={save:true,series:'breeze',seed:0,slot:null}
 const screens=['seed','bag','town','town:fair','guild','guild:book','guild:stamps','orders','whole','estate','mill','pals','box','build','build:decor','quest','calendar','help','home','settings','fish','stand','confirm','market','market:log','sail:0','sail:1','sail:2']
 for(const job of Object.keys(m.jobs))screens.push('crew:'+job)
 for(const set of m.series)screens.push('box:'+set.id,'odds:'+set.id,'sheet:'+set.id)
 for(const p of m.pals)screens.push('pal:'+p.id)
 for(const item of m.items)screens.push('market:'+item.id)
 for(const label of screens){
  const [type,key='']=label.split(':')
  const html=m.panel(state,type,key,meta)+m.crewStrip(state,type,meta)
  assert(!/undefined|NaN|Infinity/.test(html),label+' '+html.match(/.{0,38}(undefined|NaN|Infinity).{0,38}/)?.[0]);checks++
 }
 reload(state)
}
console.log('PASS: 16 starters, 8 jobs, migration, field timers, gifts, 42 batches, 15 projects, 3 routes, 8 sales, 40 catches, 96 market periods and '+checks+' views')

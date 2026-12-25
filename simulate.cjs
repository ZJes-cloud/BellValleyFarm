
const assert=require('node:assert/strict'),es=require('esbuild'),fs=require('fs')
const mod={exports:{}}
new Function('module',es.buildSync({stdin:{contents:['logic','catalog','crew','exchange','guild','fishery'].map(m=>`export * from './${m}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports
let seed=78913,t=1800000000000
Date.now=()=>t
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const tick=(s,mins)=>{t+=Math.round(mins*60000);m.advance(s)}
const reload=s=>m.load(JSON.stringify(s))
function fresh(){
 const s=m.load()
 assert.deepEqual([s.coin,s.fields.length,s.star],[500,6,0])
 assert(m.startWith(s,'mugi'));return s
}
function check(){
 let s=fresh()
 assert(m.assign(s,'farm','mugi'))
 assert(!m.improve(s,6));assert(m.improve(s,1))
 assert(m.sow(s,2,1));tick(s,7*24*60);s=reload(s)
 assert.equal(m.stage(s.fields[2]),0);assert(!m.harvest(s,2))
 assert(m.hungry(s.heroes.mugi));assert.equal(m.perk(s,'yield'),0);m.stock(s,13,1);assert(m.feed(s,'mugi',13))
 assert(m.water(s,2));assert(!m.water(s,2));const a=s.fields[2]
 tick(s,(a.end-a.start)/120000);s=reload(s)
 assert(s.heroes.mugi.energy<100);assert(!m.harvest(s,2))
 tick(s,40);assert(m.harvest(s,2));assert(!m.harvest(s,2))
 s.lv=12;s.coin=1e9
 for(let j=0;j<365;j++){
  const date={...s,day:j+1}
  for(const c of m.crops){let d=m.time(date,c.id);assert(d>=900&&d<=3600)}
 }
 for(let j=6;j<10008;j++){let c=m.landPrice(s);assert(m.expand(s));assert(m.landPrice(s)>c);assert(m.pageTiles(s).length<=18)}
 assert.equal(reload(s).fields.length,10008)
 s=fresh()
 assert(m.assign(s,'market','mugi'));s.owned.tree=1;assert(m.assign(s,'market','tree'))
 m.stock(s,0,100)
 const q=m.quote(s,0,1,'sell')
 assert(!m.marketAction(s,`ex:sell:0:1:${q.t}:0`).ok)
 assert.equal(s.heroes.mugi.energy,100)
 for(let i=0;i<25;i++){
  const r=m.quote(s,0,1,'sell')
  assert(m.marketAction(s,`ex:sell:0:1:${r.t}:${r.amount}`).ok)
 }
 assert.equal(s.heroes.mugi.energy,0);assert.equal(m.perk(s,'trade'),0)
 tick(s,180);assert.equal(s.heroes.tree.energy,50);tick(s,180);assert.equal(s.heroes.tree.energy,100)
 assert(m.assign(s,'market','mugi'));assert(m.assign(s,'market','tree'))
 assert(m.assign(s,'sail','mugi'));assert(m.assign(s,'sail','tree'))
 s.lv=10;m.stock(s,20,16);m.stock(s,23,4);m.stock(s,28,1);s.coin=1500
 assert(m.fleetAction(s,'fleet:send:15','2',{}))
 assert(!m.assign(s,'market','tree'));tick(s,120);s=reload(s);assert.equal(s.heroes.mugi.energy,78);assert.equal(m.available(s.heroes.mugi),56)
 tick(s,120);assert.equal(s.heroes.tree.energy,56);tick(s,360);assert.equal(s.heroes.tree.energy,100)
 assert(new Set(m.pals.map(p=>JSON.stringify(m.tree(p)))).size===m.pals.length)
 for(let p of m.pals){
  s.owned[p.id]=1;let h=m.hero(s,p.id)
  assert(!m.learn(s,p,9));h.xp=2000;h.extra=6
  for(let i=0;i<10;i++)assert(m.learn(s,p,i));assert.equal(m.stats(s,p).pts,0)
 }
 s=reload(s);const old={...s,version:2,soil:Array(18).fill(null),fields:[...s.fields,...s.fields]}
 const v=reload(old);assert.deepEqual([v.version,v.coin,v.fields.length],[3,old.coin,12]);reload(v)
}
function gacha(){
 const s=fresh();s.star=600000
 let hit=0,base=0,bhits=0,bnormal=0,bhidden=0,allHidden=0,hi=0,dup=0,forced=0,mat=0
 for(let i=0;i<300000;i++){
  let key=['breeze','mail','echo'][i%3],p=m.poolInfo(s,key).pity,idx=p.miss+1,guarantee=p.guarantee
  const expected=m.pals.find(a=>a.set===key&&!a.rare&&!s.owned[a.id])?.id||m.pals.find(a=>a.set===key&&!a.rare).id
  let r=m.draw(s,key)
  if(idx<=73){base++;if(r.id){bhits++;if(r.rare)bhidden++;else bnormal++}}
  if(r.rare)allHidden++
  if(r.id){
   hit++;if(r.dupe)dup++
   if(guarantee&&!r.rare){assert.equal(r.id,expected);forced++}
   hi=Math.max(idx,hi)
  }else{mat+=r.dust;assert(idx<90)}
 }
 assert(Math.abs(bnormal/base-.05)<.0016);assert(Math.abs(bhidden/base-.01)<.0008)
 assert.equal(Object.values(s.heroes).reduce((a,h)=>a+h.extra,0),dup*3)
 assert.equal(s.dust,mat);reload(s)
 assert.equal(m.odds({miss:89}),1)
 return {rolls:300000,normalPercent:100*bnormal/base,hiddenPercent:100*bhidden/base,allHidden,baseTrials:base,baseHits:bhits,basePercent:bhits/base*100,totalHits:hit,overallPercent:hit/3000,maxGap:hi,forced,dup,mat}
}
function scenario(n,tier,roster,developed,route){
 t=1810000800000
 const s=fresh();s.fields.fill(null);s.coin=1e9;s.lv=10
 while(s.fields.length<n)m.expand(s)
 s.tiers.fill(tier)
 if(developed){s.up[0]=Math.min(3,tier-1);s.up[3]=s.up[0];s.counts.seal_farm=tier-1;s.town[2]=tier-1}
 for(const p of m.pals.slice(0,roster))s.owned[p.id]=1
 m.setup(s)
 const names=Object.keys(s.owned)
 for(let id of names){
  let h=s.heroes[id];h.xp=m.levelXP(Math.min(12,1+(tier-1)*3));h.extra=tier>=4?6:0
  let p=m.pals.find(x=>x.id===id)
  for(let i of [0,2,4,6,8,1,3,5,7,9])m.learn(s,p,i)
 }
 let qty=0,profit=0,rows=0,loss=0,buy=0
 for(let turn=0;turn<96;turn++){
  s.teams.farm=names.slice().sort((a,b)=>m.available(s.heroes[b])-m.available(s.heroes[a])).slice(0,2)
  s.teams.market=names.filter(k=>!s.teams.farm.includes(k)).slice(0,2)
  s.coop=route==='coop'
  for(let j=0;j<n;j++){
   const id=(turn+j)%4
   assert(m.sow(s,j,id));assert(m.water(s,j))
   buy+=s.fields[j].paid;profit-=s.fields[j].paid
  }
  tick(s,30)
  for(let j=0;j<n;j++){
   const h=m.harvest(s,j);profit+=h.paid;qty+=h.n
  }
  if(!s.coop)for(let id=0;id<4;id++)if(s.bag[id]){
   const r=m.quote(s,id,s.bag[id],'sell')
   assert(m.marketAction(s,`ex:sell:${id}:${s.bag[id]}:${r.t}:${r.amount}`).ok)
   rows++;if(r.profit<0)loss++;profit+=r.amount
  }
 }
 reload(s)
 const perHour=profit/48
 return {n,tier,roster,route,qty:+(qty/(96*n)).toFixed(3),hourly:+perHour.toFixed(1),perField:+(perHour/n).toFixed(2),roi:+(100*profit/buy).toFixed(2),next:m.landPrice(s),minutes:perHour>0?Math.round(m.landPrice(s)/perHour*60):null,losses:rows?+(100*loss/rows).toFixed(1):0}
}
function career(hours=180){
 t=1800000000000
 let s=fresh(),idle=0,events=[{hours:0,n:6,cash:500,lv:1,roster:1,best:1,upgrades:0,draws:0}],spent=0
 for(let round=0;round<=hours*2;round++){
  if(round)tick(s,30)
  s.coop=true
  for(let i=0;i<s.fields.length;i++){
   const a=s.fields[i]
   if(!a||m.stage(a)!==2)continue
   const demand=s.orders[0].needs[a.id]||0
   const keep=demand>(s.bag[a.id]||0)&&s.delivered<m.quota(s)
   m.harvest(s,i,!keep)
  }
  let order=s.orders[0]
  if(s.delivered<m.quota(s)&&m.enough(s,order.needs)){
   m.consume(s,order.needs);s.coin+=m.orderCoin(s,order);s.star+=order.star;s.delivered++
   m.work(s,'orders');m.exp(s,order.xp);m.count(s,'order');m.roll(s,0)
  }
  m.guildAction(s,'guildact:daily:0')
  let task=m.mission(s)
  if(m.stat(s,task[2])>=task[3]){s.coin+=task[4];s.star+=task[5];s.quest++;m.exp(s,8)}
  while(s.star>=2){
   const target=m.pals.find(p=>!s.owned[p.id])
   const key=target?.set||'mail'
   s.pool[key]=m.poolInfo(s,key).pity;s.pool[key].focus=target?.id||'tree'
   m.draw(s,key)
  }
  const crew=Object.keys(s.owned)
  for(const k of crew){
   const p=m.pals.find(x=>x.id===k)
   for(let i of [0,2,4,6,8,1,3,5,7,9])m.learn(s,p,i)
  }
  s.teams.farm=crew.sort((a,b)=>m.available(s.heroes[b])-m.available(s.heroes[a])).slice(0,2)
  const n=s.fields.length,reserve=n*34
  let spare=s.coin-reserve
  if(n>=12&&round%4===2){
   const i=s.tiers.indexOf(Math.min(...s.tiers))
   if(spare>=m.upgradePrice(s,i)){spent+=m.upgradePrice(s,i);m.improve(s,i)}
  }else if(spare>=m.landPrice(s)+34)m.expand(s)
  if([2,12,24,48,96,180].includes(round/2))events.push({hours:round/2,n:s.fields.length,cash:s.coin,lv:s.lv,roster:crew.length,best:Math.max(...m.pals.filter(p=>s.owned[p.id]).map(p=>m.stats(s,p).lv)),upgrades:s.counts.improve||0,draws:s.counts.draw||0})
  for(let i=0;i<s.fields.length;i++){
   if(!s.fields[i]&&!m.sow(s,i,(i+round)%4))idle++
   m.water(s,i)
  }
  if(round%24===0)s=reload(s)
 }
 return {events,missedPlantings:idle,improvementCost:spent}
}

check()
let rolls=gacha(),scenarios=[]
for(let [n,tier,r] of [[6,1,1],[12,1,2],[18,2,3],[36,2,5],[72,3,8],[144,4,12],[360,5,16],[1008,5,m.pals.length]]){
 for(const route of ['coop','market'])scenarios.push(scenario(n,tier,r,true,route))
}
let journey=career()
assert.equal(journey.missedPlantings,0)
console.table(journey.events)
console.table(scenarios);console.log(rolls)
fs.writeFileSync('balance.json',JSON.stringify({rolls,scenarios,journey},null,2))


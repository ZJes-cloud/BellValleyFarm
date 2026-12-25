// Deterministic 100h campaigns, no pre-seeded inventory, currency or backfilled work.
// Real clock for field, hunger, energy, market, gifts and machine completion is simulated.
const assert=require('node:assert/strict'),es=require('esbuild'),fs=require('fs')
const mod={exports:{}}
new Function('module',es.buildSync({stdin:{contents:['logic','climate','catalog','crew','exchange','guild','fishery','walk','powers'].map(m=>`export * from './${m}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports,H=3600000
// --year uses the same starts and RNG seeds for an entire four-season cycle.
const annual=process.argv.includes('--year'),hours=annual?m.YEAR:100
const checkpoints=annual?[92,184,275,hours]:[2,12,24,48,72,hours]
let seed,now
Date.now=()=>now
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const profiles=[
 {profile:'light',minutes:60,fish:1,workers:3,draw:.65,gifts:1},
 {profile:'mixed',minutes:30,fish:2,workers:6,draw:1,gifts:4},
 {profile:'breadOnly',minutes:15,fish:1,workers:8,draw:1,gifts:8,onlyBread:true},
 {profile:'active',minutes:15,fish:1,workers:8,draw:1,gifts:8},
 {profile:'solo',minutes:30,fish:0,workers:0,draw:1,gifts:0}
]
// Same budget, seed and team in each pair. Compare actual casting against keeping the same skills passive.
if(!annual)for(const cast of [false,true])profiles.push({...profiles[1],profile:cast?'onDuty':'trained',fish:0,special:true,cast})
if(annual)profiles.push({...profiles[1],profile:'seasonal',preferInSeason:true})
function run(cfg,trial){
 seed=70096+trial
 now=Date.UTC(2026,2,1+trial,0,0)
 const zero=now
 let s=m.load()
 assert(m.startWith(s,'mugi'))
 assert.deepEqual([s.coin,s.fields.length,s.star],[500,6,0])
 if(cfg.fish)assert(m.lakeAction(s,'lake:pick:mugi').ok)
 let powers=0,casts=0,escaped=0,inZone=0,divine=0,rodTime=0
 let minCash=s.coin,maxPlots=6,missed=0,planted=0,tasks=0,paused=0,mealcost=0,gifts=0,rare=0,guard=0,roams=0,invest=0,marketIncome=0,losses=0,trades=0
 const events=[]
 const amount=i=>s.bag[i]||0
 const assigned=()=>Object.values(s.teams).flat()
 const output=()=>({
  land:s.fields.length,upgrades:s.counts.improve||0,coin:s.coin,level:s.lv,roster:Object.keys(s.owned).length,
  best:Math.max(...m.pals.filter(p=>s.owned[p.id]).map(p=>m.stats(s,p).lv)),draws:s.counts.draw||0,
  harvest:s.counts.harvest||0,craft:s.counts.craft||0,casts,escaped,inZone,divine,rodMinutes:+(rodTime/60000).toFixed(2),fish:s.counts.fish||0,meals:s.counts.feed||0,
  order:s.counts.order||0,gifts:s.counts.gift||0,returns:s.counts.souvenir||0,
  spent:invest,foodCost:Math.round(mealcost),giftCost:Math.round(gifts),rareSales:rare,trades,losses,
  stoppedPct:tasks?+(100*paused/tasks).toFixed(2):0,missedPct:planted?+(100*missed/planted).toFixed(2):0,
  minCash,freeSeeds:guard,roams,marketIncome,...(cfg.special?{powers}:{})
 })
 events.push({hour:0,...output()})
 for(let elapsed=0;elapsed<=hours*60;elapsed+=cfg.minutes){
  if(elapsed){
   now=zero+elapsed*60000
   const old=s.walk.until
   m.advance(s)
   if(old!==s.walk.until)roams++
  }
  const hour=elapsed/60
  assert.equal(s.day,Math.floor(hour)+1)
  assert.equal(s.elapsed,elapsed*60000%m.DAY)
  if(elapsed%360===0){
   const prev=s.walk
   s=m.load(JSON.stringify(s))
   assert.deepEqual(s.walk,prev)
  }
  assert(m.validWalk(s)&&m.validCrew(s))
  assert(!assigned().includes(s.lake.angler))
  assert.equal(new Set(assigned()).size,assigned().length)
  assert(s.walk.ids.every(id=>s.owned[id]))
  for(let i=s.work.length-1;i>=0;i--)if(now>=s.work[i].end)assert(m.take(s,i))
  const n=s.fields.length,cycle=elapsed/cfg.minutes
  for(let i=0;i<n;i++){
   const a=s.fields[i]
   if(!a||m.stage(a)!==2)continue
   const stockTarget=a.id===2&&cfg.workers?12:a.id===0&&cfg.gifts?7:3
   const keep=cfg.workers&&(amount(a.id)<stockTarget||
     (i%7===0&&m.price(s,a.id)>m.items[a.id].value*1.14))
   assert(m.harvest(s,i,!keep))
  }
  for(let j=0;hour<hours&&j<cfg.fish;j++){
   if(s.lake.visit)assert(m.lakeAction(s,'lake:visit:0').ok)
   if(cfg.minutes!==60&&cycle%5===4)m.lakeAction(s,'lake:spot:1')
   else m.lakeAction(s,'lake:spot:0')
   const {cast}=m.startCast(s)
   if(!cast){assert(m.hero(s,'mugi').full<21);break}
   casts++
   cast.aim.forEach((v,k)=>m.style(s,k,Math.random()<.83?v:1-(v%2)))
   const target=cast.sign===1?cast.center:1-cast.center
   // Vary timing by visit cadence. Include slower first-time players.
   const jitter=cfg.minutes===60?430:cfg.minutes===30?330:275
   const ms=Math.max(0,Math.round(1000*target/cast.speed+2*jitter*(Math.random()-.5)))
   now=cast.bite+ms
   rodTime+=now-cast.line.start
   const gauge=m.gauge(cast)
   if(gauge.hit)inZone++
   const result=m.reel(s)
   if(result.ok)assert(gauge.hit)
   if(result.enteredDivine)divine++
   if(!result.ok)escaped++
  }
  for(let j=0;j<3;j++){
   const o=s.orders[j]
   if(s.delivered>=m.quota(s)||!m.enough(s,o.needs))continue
   if(o.needs[2]&&amount(2)<6||o.needs[13]&&amount(13)<=2)continue
   assert(m.consume(s,o.needs));s.coin+=m.orderCoin(s,o);s.star+=o.star;s.delivered++
   m.work(s,'orders');m.exp(s,o.xp);m.count(s,'order');m.roll(s,j)
  }
  for(let j=0;j<4;j++)m.guildAction(s,'guildact:daily:'+j)
  const q=m.mission(s)
  if(m.stat(s,q[2])>=q[3]){
   s.coin+=q[4];s.star+=q[5];s.quest++;if(s.quest>=m.missions.length)s.goal=m.stat(s,m.mission(s)[2]);m.exp(s,8)
  }
  let spins=Math.floor(s.star/2*cfg.draw)
  while(spins-->0){
   const target=m.pals.find(p=>!s.owned[p.id]&&!p.rare)||m.pals.find(p=>!s.owned[p.id])||m.pals[cycle%m.pals.length]
   const key=target.set
   s.pool[key]=m.poolInfo(s,key).pity;s.pool[key].focus=target.id
   assert(m.draw(s,key))
  }
  const roster=m.pals.filter(p=>s.owned[p.id]).sort((a,b)=>b.id==='mugi'?1:a.id==='mugi'?-1:a.model-b.model)
  for(const p of roster.slice(0,cfg.gifts)){
   const id=p.fav,h=m.hero(s,p.id)
   if(amount(id)>0&&m.giftsLeft(h)){
    const value=s.basis[id]||0
    const r=m.give(s,p.id,id);assert(r);gifts+=value
   }
  }
  const posts=['farm','farm','mill','fish','market','orders','market','fish']
  const keys=Object.keys(s.owned).slice(0,Math.min(posts.length,cfg.workers))
  for(const [j,id] of keys.entries()){
   const h=m.hero(s,id),p=m.pals.find(p=>p.id===id)
   const meal=cfg.onlyBread?13:m.pantry(s,h)[0]
   if(h.full<43&&amount(meal)>0){
    const price=s.basis[meal]
    assert(m.feed(s,id,meal));mealcost+=price
   }
   tasks++;if(m.hungry(h))paused++
   if(m.hungry(h))continue
   if(id!==s.lake.angler&&!m.jobOf(s,id)){
    const job=cfg.special?m.tree(p)[8].job:posts[j-Number(!!cfg.fish)]
    if(s.teams[job].length<2)assert(m.assign(s,job,id))
   }
   if(j<2&&s.dust>=15&&m.stats(s,p).lv<9)m.train(s,p)
   const order=cfg.special?[0,2,4,6,8]:[0,2,4,6,8,1,3,5,7,9]
   for(const i of order)m.learn(s,p,i)
   if(cfg.cast&&!['day','mugi'].includes(p.id)&&hour<hours&&h.nodes.includes(8)){
    const target=m.powerChoices(s,p,8)[0]
    if(target&&m.activate(s,p,8,target.target,s.day).ok)powers++
   }
   if(m.stats(s,p).lv>=9&&s.dust>=40&&m.stats(s,p).pts<3)m.train(s,p,true)
  }
  if(cfg.workers&&!s.work.length&&hour<hours&&s.coin>n*32){
   if(amount(13)<Math.max(2,keys.length)&&amount(2)>=3)m.cook(s,13,Math.min(3,Math.floor(amount(2)/3)))
   else if(amount(1)>=3)m.cook(s,12)
   else if(amount(20)>=2&&amount(2)>=1)m.cook(s,26)
  }
  for(const a of m.items){
   const id=a.id,qty=amount(id)
   if(!qty||id===13)continue
   const keep=!cfg.onlyBread&&id===12?3:id===2?9:id===0||id===1?4:id<12?3:id<26&&id>=20?2:0
   const sell=qty-keep
   if(sell<=0||(!a.exclusive&&m.price(s,id)<a.value*.90&&qty<keep+6))continue
   const r=m.quote(s,id,sell,'sell')
   assert(m.marketAction(s,`ex:sell:${id}:${sell}:${r.t}:${r.amount}`).ok)
   trades++;marketIncome+=r.amount;if(r.profit<0)losses++
   if(a.exclusive)rare+=r.amount
  }
  // Reinvest once a visit. Keep seed money for one full round plus an emergency reserve.
  if(hour<hours){
   const season=m.calendar(s).season
   const options=m.crops.filter(c=>c.level<=s.lv&&c.minutes<=Math.max(25,cfg.minutes)&&(!cfg.preferInSeason||m.inSeason(c,season)))
   assert(options.length>0)
   // Hold enough to sow the most expensive planned seed over the expanded area.
   const reserve=cfg.preferInSeason||cfg.special?Math.max(...options.map(c=>m.expansionPlan(s,c.id).reserve))+98:n*(cfg.minutes===60?64:35)+98
   const spare=s.coin-reserve
   const i=s.tiers.indexOf(Math.min(...s.tiers))
   if(n>=12&&cycle%4===2&&spare>=m.upgradePrice(s,i)){
    invest+=m.upgradePrice(s,i);assert(m.improve(s,i))
   }else if(spare>=m.landPrice(s)+60){invest+=m.landPrice(s);assert(m.expand(s))}
   for(let i=0;i<s.fields.length;i++){
    if(!s.fields[i]){
     const id=i<3&&cfg.workers?(i+cycle)%3:options[(cycle+i)%options.length].id
     planted++
     if(!m.sow(s,i,id)&&!m.sow(s,i,0)){missed++;continue}
     if(!s.fields[i].paid)guard++
    }
    // In paired trials the starter covers the first four newly watered plots,
    // then rests instead of reserving every minute of the next six hours.
    if(cfg.special&&i===4&&m.jobOf(s,'mugi'))assert(m.assign(s,'farm','mugi'))
    if(!s.fields[i].wet)assert(m.water(s,i))
    if(cfg.cast&&i===3)for(let j=0;j<3;j++){
     const p=m.pals[0],target=m.powerChoices(s,p,8)[0]
     if(!target)break
     assert(m.activate(s,p,8,target.target,s.day).ok)
     powers++
     const k=Number(target.target),crop=s.fields[k].id
     assert(m.harvest(s,k,true))
     assert(m.sow(s,k,crop));assert(m.water(s,k))
    }
   }
  }
  minCash=Math.min(minCash,s.coin)
  assert(s.coin>=0&&s.fields.length>=maxPlots)
  assert(Object.values(s.bag).every(n=>Number.isInteger(n)&&n>=0))
  assert(Object.values(s.heroes).every(h=>h.gifts<=3&&h.full>=0&&h.full<=100))
  maxPlots=s.fields.length
  assert(Number.isSafeInteger(s.coin)&&Number.isSafeInteger(s.star)&&s.star>=0)
  assert((s.counts.daily_basket||0)<=3)
  assert(Object.values(s.carry).every(c=>c>=0&&c<1)&&s.change>=0&&s.change<1)
  if(checkpoints.includes(hour))events.push({hour,...output()})
 }
 m.load(JSON.stringify(s))
 return {trial,events}
}
const results=[]
for(const cfg of profiles){
 const tests=Array.from({length:10},(_,i)=>run(cfg,i))
 const ends=tests.map(t=>t.events.at(-1)),mean={},range={}
 for(const k of Object.keys(ends[0])){
  const vals=ends.map(e=>e[k])
  mean[k]=+(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2)
  range[k]=[Math.min(...vals),Math.max(...vals)]
 }
 if(!cfg.onlyBread){assert.equal(range.missedPct[1],0);assert.equal(range.stoppedPct[1],0);assert(range.minCash[0]>0)}
 if(cfg.workers&&!cfg.onlyBread){assert(mean.meals>0&&mean.returns>0);assert(mean.rareSales<.06*mean.spent)}
 console.log(cfg.profile,JSON.stringify(mean))
 results.push({cfg,mean,range,tests})
}
fs.writeFileSync(annual?'annual.json':'hundred.json',JSON.stringify(results,null,1)+'\n')

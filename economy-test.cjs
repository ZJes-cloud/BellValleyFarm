const assert=require('node:assert/strict'),es=require('esbuild')
const mod={exports:{}}
new Function('module',es.buildSync({stdin:{contents:['logic','climate','catalog','crew','exchange','guild','fishery','walk'].map(m=>`export * from './${m}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports,H=3600000
let t=new Date(2026,1,1,12,0,0).getTime(),u=.999
Date.now=()=>t;Math.random=()=>u
const fresh=(id='mugi')=>{const s=m.load();assert(m.startWith(s,id));return s}
const reload=s=>m.load(JSON.stringify(s))
const wait=(s,h)=>{t+=Math.round(h*H);m.advance(s)}
const near=(a,b)=>assert(Math.abs(a-b)<.000001,a+' vs '+b)


// Every watering day, every crop. Alternate payout methods and verify both
// fractional carry and money conservation after a full day offline.
let s=fresh()
s.coin=1000000;s.lv=10;s.fields.fill(null)
while(s.fields.length<m.crops.length)assert(m.expand(s))
for(let day=1;day<=365;day++){
 const estimates=[]
 for(const c of m.crops){
  const i=c.id
  assert(m.sow(s,i,i))
  const view=m.forecast(s,s.fields[i],s.tiers[i])
  assert.equal(view.climate.local,m.inSeason(c,m.dateOf(day).season))
  assert(m.water(s,i));assert(!m.water(s,i))
  estimates.push(view)
 }
 t+=H;s=reload(s);assert.equal(s.day,day+1)
 for(const c of m.crops){
  const i=c.id,a=s.fields[i],est=estimates[i],direct=(day+i)%2===0
  assert.deepEqual(m.forecast(s,a,s.tiers[i]),est)
  const level=s.lv,qty=s.carry[i]||0,coin=s.coin+s.change,stock=s.bag[i]||0
  const result=m.harvest(s,i,direct)
  assert(result.n>0)
  near(result.n+s.carry[i],qty+est.qty)
  const levelReward=s.lv>level?Math.min(75,25+4*s.lv):0
  near(s.coin+s.change-coin-levelReward,direct?a.paid+est.profit*(.6+.4*result.n/est.qty):0)
  assert.equal(s.bag[i]||0,stock+(direct?0:result.n))
  assert(!m.harvest(s,i,!direct))
 }
}
assert.equal(s.counts.harvest,4380)

// All games start with the same calendar. A winter prize spans New Year.
s=fresh()
for(let year=0;year<2;year++){
 for(const [i,days] of [92,92,91,90].entries()){
  const [,id,n]=m.festivals[i]
  s.bag[id]=0;assert(!m.claimFestival(s))
  assert(m.stock(s,id,n*2))
  const stars=s.star
  assert(m.claimFestival(s));assert(s.star>=stars+8)
  assert(!m.claimFestival(s))
  t+=(days-1)*H;s=reload(s)
  assert(!m.claimFestival(s));assert.equal(s.bag[id],n)
  wait(s,1)
 }
}
assert.equal(Object.keys(s.holiday).length,8)
for(let i=0;i<3;i++){
 assert(!m.guildAction(s,'guildact:daily:0'))
 m.count(s,'plant',4)
 assert(m.guildAction(s,'guildact:daily:0'))
 s=reload(s)
 const prev=s.star
 for(const key of ['0','00','0.0','-0',''])assert.equal(m.guildAction(s,'guildact:daily:'+key),false)
 assert.equal(s.star,prev);wait(s,1)
}
// Three rounds earn 2+1+2 and never reset on save/reload.
s=fresh();s.fields.fill(null);s.coin=10000
for(let round=0;round<3;round++){
 for(let i=0;i<6;i++){assert(m.sow(s,i,0));assert(m.water(s,i))}
 wait(s,.25);s=reload(s)
 for(let i=0;i<6;i++)assert(m.harvest(s,i,true))
 assert.equal(s.counts.basketStars,[2,3,5][round])
}
assert.equal(m.baskets(s).stars,0);wait(s,.25);assert.equal(m.baskets(s).stars,2)

// Seed prices can rise on the same purchase that adds a plot.
s=fresh();s.coin=1e8;s.lv=10;s.fields.fill(null)
for(let n=6;n<=500;n++){
 const all=m.crops.map(c=>m.expansionPlan(s,c.id))
 assert(m.expand(s))
 for(const c of m.crops){
  const plan=all[c.id]
  assert.equal(plan.after,s.coin)
  assert.equal(plan.reserve,m.plantingPlan(s,c.id).total)
 }
}
s.coin=m.landPrice(s)
assert(m.expansionPlan(s,7).short>0)
assert(m.expand(s));assert.equal(s.coin,0)
assert(m.sow(s,0,0));assert(!m.sow(s,1,0))
assert(m.water(s,0));wait(s,.25);assert(m.harvest(s,0,true));assert(s.coin>0)

// Low energy can still cover a short tomato shift. The speed effect must
// leave with the second helper, without taking the first one's yield.
for(const order of [['mugi','sky'],['sky','mugi']]){
 s=fresh();s.owned.sky=1;m.setup(s)
 for(const id of order)assert(m.assign(s,'farm',id))
 s.heroes.sky.energy=1
 assert(m.water(s,3));assert(s.fields[3].end<t+1500000)
 s=reload(s);assert(m.assign(s,'farm','sky'))
 assert.equal(s.fields[3].end,t+1500000)
 assert.equal(s.fields[3].help,m.perk(s,'yield',1500000))
 assert.equal(s.heroes.sky.energy,1)
 assert(m.assign(s,'market','sky'))
 assert(m.assign(s,'farm','mugi'));assert.equal(s.fields[3].help,0)
}

// Maximum trading perks, two market periods per game day. No immediate
// buy/sell loop, plus identical gross proceeds on split vs bulk sales.
s=fresh('justice');s.lv=12;s.up[2]=3;s.town[1]=5
const trader=m.pals.find(p=>p.id==='justice')
s.heroes.justice.extra=50;s.heroes.justice.xp=2000
for(let i=0;i<10;i++)for(let rank=0;rank<3;rank++)assert(m.learn(s,trader,i))
assert(m.assign(s,'market','justice'))
assert.equal(m.perk(s,'trade'),9)
let tradable=0
for(let slot=0;slot<730;slot++){
 const at=t+slot*(H/2)
 for(const item of m.items){
  const ask=m.ask(s,item.id,at)
  if(ask){tradable++;assert(m.price(s,item.id,at)<ask)}
  if(item.exclusive)assert.equal(ask,0)
 }
}
assert(tradable>0)
function deal(s,id,n,side){
 const q=m.quote(s,id,n,side)
 return m.marketAction(s,`ex:${side}:${id}:${n}:${q.t}:${q.amount}`).ok
}
s=fresh();s.coin=1e6
assert(deal(s,0,8,'buy'));assert(!deal(s,0,1,'buy'))
assert(deal(s,1,8,'buy'));assert(deal(s,2,2,'buy'));assert(!deal(s,2,1,'buy'))
s=reload(s);assert(!deal(s,2,1,'buy'))
const q=m.quote(s,0,1,'sell')
wait(s,.5);assert(!m.marketAction(s,`ex:sell:0:1:${q.t}:${q.amount}`).ok)
assert(deal(s,2,1,'buy'))
for(const {id} of m.items){
 const bulk=fresh(),split=fresh()
 for(const a of [bulk,split])assert(m.stock(a,id,61,8.57143,'friendship'))
 assert(deal(bulk,id,61,'sell'))
 for(const n of [1,7,5,3,12,16,17])assert(deal(split,id,n,'sell'))
 assert.equal(split.coin,bulk.coin)
 near(split.market.profit,bulk.market.profit)
 assert(!deal(split,id,1,'sell'))
}

// Commit at departure. A change of weather requires a new quote. Reward
// is collectible once even after an offline day and a reloaded save.
s=fresh();m.stock(s,20,8);wait(s,2)
const before=JSON.stringify(s)
assert.equal(m.fleetAction(s,'fleet:send:15',0,{}),false)
assert.equal(JSON.stringify(s),before)
assert(m.fleetAction(s,'fleet:send:25',0,{}))
assert(!m.fleetAction(s,'fleet:collect',0,{}))
t+=H;s=reload(s)
const cash=s.coin,amount=s.ship.reward
assert(m.fleetAction(s,'fleet:collect',0,{}))
assert.equal(s.coin,cash+amount)
assert(!m.fleetAction(reload(s),'fleet:collect',0,{}))
console.log('PASS 4380 offline harvests, 8 festivals, daily claims, partial shifts, 5940 seed budgets,',tradable,'same-period spreads, 34 split sales, buy caps, stale quotes and ship payouts')

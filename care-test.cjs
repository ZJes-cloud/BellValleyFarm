const assert=require('node:assert/strict'),es=require('esbuild')
const mod={exports:{}}
new Function('module',es.buildSync({stdin:{contents:['logic','catalog','crew','exchange','guild','fishery','walk'].map(m=>`export * from './${m}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports,H=3600000
let t=new Date(2026,1,1,12,0,0).getTime(),u=.999
Date.now=()=>t;Math.random=()=>u
const fresh=(id='mugi')=>{const s=m.load();assert(m.startWith(s,id));return s}
const reload=s=>m.load(JSON.stringify(s))
const wait=(s,h)=>{t+=Math.round(h*H);m.advance(s)}
const near=(a,b)=>assert(Math.abs(a-b)<.000001,a+' vs '+b)
// Gate and notification must agree for every companion in both series.
for(const p of m.pals){
 const test=fresh(p.id),h=test.heroes[p.id]
 h.extra=18
 let reason=''
 const note=msg=>{reason=msg}
 for(let r=0;r<5;r++){
  const level=1+2*r,index=2*r
  if(r){
   h.xp=m.levelXP(level)-1
   assert(!m.learn(test,p,index,note));assert(reason.includes('Lv.'+level)&&reason.includes('还差 1 级'))
   h.xp=m.levelXP(level)
   const prior=h.nodes.pop()
   assert(!m.learn(test,p,index,note));assert(reason.includes('第 '+r+' 层'))
   h.nodes.push(prior)
  }
  const pts=m.stats(test,p).pts
  assert(m.learn(test,p,index))
  const v=m.stats(test,p).nodes[index].current
  assert.equal(m.stats(test,p).pts,pts-[1,1,2,2,3][r])
  assert(m.learn(test,p,index));assert.equal(m.stats(test,p).nodes[index].rank,2)
  assert(m.learn(test,p,index));assert.equal(m.stats(test,p).nodes[index].rank,3)
  assert(m.stats(test,p).nodes[index].current>v)
  assert(!m.learn(test,p,index,note));assert(reason.includes('最高级'))
  assert.equal(m.stats(test,p).pts,pts-[1,1,2,2,3][r]-2)
 }
 assert.deepEqual(reload(test).heroes[p.id].nodes,[0,2,4,6,8])
}
for(const job in m.jobs){
 const s=fresh(),h=m.hero(s,'mugi')
 assert(m.assign(s,job,'mugi'))
 h.full=19.99
 const before=JSON.stringify(h)
 for(const ms of [0,900000,4*H]){
  assert.deepEqual(m.team(s,job,ms),[])
  assert.deepEqual(m.work(s,job,ms),[])
 }
 assert.equal(JSON.stringify(h),before)
 assert(m.assign(s,job,'mugi'))
 assert(!m.assign(s,job,'mugi'))
 assert.equal(m.jobOf(s,'mugi'),undefined)
}
for(const p of m.pals){
 const s=fresh(p.id),h=m.hero(s,p.id)
 s.dust=90;wait(s,50);near(h.full,0)
 assert(!m.train(s,p));assert(!m.train(s,p,true));assert(!m.learn(s,p,0))
 assert.equal(s.dust,90);assert.equal(h.xp,0)
 m.stock(s,p.fav,4)
 assert.equal(m.give(s,p.id,p.fav).xp,0)
 assert.equal(s.bond[p.id],3)
 const left=m.giftsLeft(h)
 assert.equal(left,2)
 m.stock(s,13,1);assert(m.feed(s,p.id,13));assert.equal(h.full,32);assert.equal(m.giftsLeft(h),left)
 assert(m.train(s,p));assert(m.train(s,p,true));assert(m.learn(s,p,0))
 assert.equal(s.dust,65)
 s.bond[p.id]=15;h.dry=7
 const gift=m.give(s,p.id,p.fav)
 assert.equal(gift.reward,p.set==='mail'?33:32);assert.equal(s.bag[gift.reward],1)
 assert.equal(h.dry,0);assert.equal(s.bond[p.id],18)
 assert(!m.give(s,p.id,gift.reward));assert(!m.feed(s,p.id,gift.reward))
 assert(!m.stock(s,gift.reward,1));assert(!m.sow(s,2,gift.reward));assert(!m.cook(s,gift.reward))
 const q=m.quote(s,gift.reward,1,'buy')
 assert(q.why);assert(!m.ask(s,gift.reward))
 assert(!m.marketAction(s,`ex:buy:${gift.reward}:1:${q.t}:${q.amount}`).ok)
 const r=m.quote(s,gift.reward,1,'sell'),sell=`ex:sell:${gift.reward}:1:${r.t}:${r.amount}`
 assert(r.amount>0);assert(m.marketAction(s,sell).ok);assert(!m.marketAction(s,sell).ok)
 assert(m.give(s,p.id,p.fav));assert(!m.give(s,p.id,p.fav));assert.equal(m.giftsLeft(h),0)
 reload(s)
}
for(const a of m.items){
 const s=fresh();s.heroes.mugi.full=0
 m.stock(s,a.id,1)
 const food=m.feed(s,'mugi',a.id)
 assert.equal(!!food,!!m.meals[a.id])
 if(food){assert.equal(s.heroes.mugi.full,m.meals[a.id]);assert.equal(s.bag[a.id],0)}
 assert(!m.feed(s,'mugi',a.id))
}
let s=fresh(),h=s.heroes.mugi
m.stock(s,13,3)
assert(!m.feed(s,'mugi',13));assert.equal(s.bag[13],3)
assert(!m.feed(s,'sky',13));assert(!m.give(s,'sky',13))
assert(!m.feed(s,'mugi','13'))
assert(m.assign(s,'farm','mugi'))
h.full=22.8
assert.deepEqual(m.work(s,'farm',H),['mugi'])
assert.deepEqual(m.work(s,'farm',H),[])
wait(s,.5)
near(h.full,21.584)
const old=s.heroes.mugi.xp
assert(m.assign(s,'farm','mugi'));wait(s,1)
near(h.full,19.584);near(h.xp,old)
assert.equal(m.perk(s,'yield'),0)
wait(s,5);near(h.energy,100)
const migrated=JSON.parse(JSON.stringify(s))
for(const k of ['full','giftDay','gifts','dry'])delete migrated.heroes.mugi[k]
delete migrated.walk
t+=50*H
const recovered=reload(migrated)
assert.equal(recovered.heroes.mugi.full,100);assert(m.validWalk(recovered))
for(const [key,val] of [['gifts',4],['full',120],['dry',-2],['giftDay',-1]]){
 const x=JSON.parse(JSON.stringify(s));x.heroes.mugi[key]=val
 assert.throws(()=>reload(x))
}
t=new Date(2026,9,12,1,0,0).getTime()
s=fresh();s.owned.deer=1;m.hero(s,'deer')
m.stock(s,0,18);s.bond.mugi=18
for(let i=0;i<3;i++)assert(!m.give(s,'mugi',0).reward)
assert(m.give(s,'deer',0));assert.equal(m.giftsLeft(s.heroes.deer),2)
const held=s.bag[0]
for(const d of [6,6,6,4]){
 wait(s,d);s=reload(s);assert(!m.give(s,'mugi',0));assert.equal(s.bag[0],held)
}
wait(s,1);assert.equal(m.giftsLeft(s.heroes.mugi),3)
for(let i=0;i<3;i++)assert(!m.give(s,'mugi',0).reward)
t-=12*H;assert(!m.give(s,'mugi',0));t+=12*H
wait(s,24)
assert(!m.give(s,'mugi',0).reward);assert.equal(m.give(s,'mugi',0).reward,32)
assert(!m.give(s,'mugi',0).reward);assert.equal(s.record[32],1)
for(const key of ['breeze','mail','echo']){
 s=fresh();s.star=500
 const focus=key==='mail'?'deer':key==='echo'?'cupid':'sky'
 for(const [v,expected] of [[0,'hidden'],[.00999999,'hidden'],[.01,'normal'],[.059999,'normal'],[.06,'dust'],[.9999,'dust']]){
  u=v;s.pool[key]={miss:0,opened:0,dup:0,focus,guarantee:true}
  const item=m.draw(s,key)
  assert.equal(item.dust?'dust':item.rare?'hidden':'normal',expected)
  if(item.rare)assert(s.pool[key].guarantee)
  else if(item.id)assert.equal(item.id,focus)
 }
 for(let i=0;i<90;i++){
  s.pool[key].miss=i
  const c=m.chances(s,key)
  assert.equal(c.hidden,.01)
  if(i<=72)assert.equal(c.normal,.05)
  if(i===88)assert.equal(c.normal,.98)
  if(i===89)assert.equal(c.normal,.99)
 }
 s.pool[key]={miss:0,opened:0,dup:0,focus,guarantee:true}
 u=.999999
 for(let i=1;i<=89;i++)assert(m.draw(s,key).dust)
 assert.equal(m.draw(s,key).id,focus)
 assert.equal(s.pool[key].miss,0)
}
s=fresh();s.owned={mugi:1,tree:1,apple:1,sky:1,letter:1};m.setup(s)
m.walkers(s)
for(let i=0;i<100;i++){
 const w=s.walk
 assert(m.validWalk(s));assert.equal(w.ids.length,3);assert.equal(w.ids[0],s.active)
 t=w.until-1;s=reload(s)
 assert.deepEqual(w,s.walk)
 t++;u=i%2?0:.999999999;m.advance(s)
 assert(s.walk.until>=t+H&&s.walk.until<=t+2*H)
 assert(s.walk.ids.some(id=>!w.ids.includes(id)))
 const until=s.walk.until
 s.active=s.walk.ids[2];m.walkers(s);assert.equal(s.walk.until,until)
}
for(const ids of [['mugi','mugi'],['tree','letter','apple','mugi'],['unowned']]){
 const fake=JSON.parse(JSON.stringify(s));fake.walk.ids=ids
 assert.throws(()=>reload(fake))
}
console.log('PASS all jobs, 23 starters, meal rules, hunger and XP, growth, midnight, anti-repeat, rare returns, exchange, gacha boundaries, migration, 100 walking rotations')

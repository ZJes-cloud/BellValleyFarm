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

const action=(s,op)=>m.lakeAction(s,'lake:'+op).ok
const fishing=()=>{
 const s=fresh()
 assert.equal(s.lake.angler,'')
 assert.equal(s.teams.fish.length,0)
 assert(!m.startCast(s).ok)
 assert(action(s,'pick:mugi'))
 return s
}
const score=(s,c)=>{
 const travel=c.sign===1?c.center:1-c.center
 t=c.bite+Math.round(1000*travel/c.speed)
 assert(m.gauge(c).hit)
 return m.reel(s,()=>.9)
}
{
 let s=fishing(),h=s.heroes.mugi
 const line=m.startLine(s,1,H)
 assert.equal(line.end-line.start,H/2)
 for(let i=0;i<100;i++){
  t+=18000
  m.settle(h)
  near(h.energy,99-i)
 }
 m.stopLine(s,line)
 near(h.energy,0);near(h.xp,180);near(h.full,75)
 assert(!m.startCast(s).ok)
 wait(s,6)
 near(h.energy,100)
 // Empty line, hard time limit and no activity while a menu is open.
 s=fishing();h=s.heroes.mugi
 const c=m.startCast(s).cast
 assert(!m.startCast(s).ok);assert(!m.reel(s).ok)
 assert(!action(s,'spot:1'))
 assert(!action(s,'tool:1'))
 assert(!action(s,'wear:0'))
 t+=1001
 assert(m.cancelCast(s))
 assert(!m.cancelCast(s))
 assert(!m.reel(s).ok)
 near(h.energy,100-1001/18000)
 assert.equal(s.lake.wild,5)
 wait(s,.1);near(h.energy,100)
 const slow=m.startCast(s).cast
 t=slow.line.end
 assert(!m.reel(s).ok)
 near(h.energy,100-(slow.line.end-slow.line.start)/18000)
 assert(!s.counts.fish&&!h.shifts.length)
 h.full=19.9
 assert(!m.startCast(s).ok);assert.equal(s.lake.wild,4)
 h.full=100;h.energy=.1
 assert(!m.startCast(s).ok);assert.equal(s.lake.wild,4)
}
{
 let s=fresh()
 s.owned={mugi:1,deer:1,sky:1,apple:1}
 m.setup(s)
 assert(action(s,'staff:mugi'));assert(!action(s,'pick:mugi'))
 assert(action(s,'staff:sky'));assert(!action(s,'staff:apple'))
 assert(action(s,'pick:deer'))
 for(const job of Object.keys(m.jobs))assert(!m.assign(s,job,'deer'))
 assert(!action(s,'staff:deer'))
 assert(m.assign(s,'farm','apple'))
 assert(!action(s,'pick:apple'))
 assert(!action(s,'staff:apple'))
 const c=m.startCast(s).cast
 assert.equal(c.line.id,'deer')
 assert.deepEqual(c.staff,['mugi','sky'])
 assert(!action(s,'pick:apple'))
 const base=m.gauge(c,c.bite)
 c.aim.forEach((v,i)=>assert(m.style(s,i,v)))
 assert(m.gauge(c,c.bite).width>base.width)
 assert(!m.style(s,0,3))
 assert(!m.style(s,1,-1))
 assert(!m.style(s,2,2))
 const r=score(s,c)
 const caughtAt=t
 assert(r.ok&&r.perfect)
 assert.deepEqual(r.workers,c.staff)
 near(s.heroes.deer.energy,100-(t-c.line.start)/18000)
 near(s.heroes.mugi.energy,98);near(s.heroes.sky.energy,98);near(s.heroes.apple.energy,100)
 assert(!m.reel(s).ok)
 assert(!m.startCast(s).ok)
 assert.equal(s.lake.shells,2)
 s=reload(s);assert.equal(s.lake.angler,'deer')
 assert(action(s,'visit:1'));assert.equal(s.lake.shells,5)
 assert(!action(s,'visit:1'))
 assert(action(s,'buy:1'));assert(!action(s,'buy:1'));assert(action(s,'tool:1'))
 assert.equal(s.lake.kit[0],3)
 const miss=m.startCast(s).cast
 t=miss.bite
 assert(!m.reel(s).ok)
 assert.equal(s.lake.kit[0],2);assert.equal(s.lake.streak,0)
 assert.equal(s.heroes.mugi.energy,98)
 assert(action(s,'tool:2'))
 const win=m.startCast(s).cast
 assert.equal(score(s,win).qty,2)
 near(s.heroes.sky.energy,96+(t-caughtAt)/H*100/6)
 assert.equal(s.lake.tool,0)
 assert.equal(s.counts.fish,3)
 assert(action(s,'staff:sky'));assert(action(s,'pick:sky'))
 assert(!s.teams.fish.includes('sky'));assert(m.assign(s,'orders','deer'))
 assert(m.startCast(s).ok)
 t+=700
 assert(action(s,'off'));assert(!m.reel(s).ok)
 assert(!s.heroes.sky.shifts.length)
 assert(m.assign(s,'fish','sky'))
 assert.equal(s.lake.angler,'')
 s.lake.angler='sky'
 assert.throws(()=>reload(s))
}
{
 const s=fishing(),c=m.startCast(s).cast
 t+=1600;m.advance(s)
 const energy=s.heroes.mugi.energy
 const copy=reload(s)
 assert.equal(copy.heroes.mugi.shifts.length,0)
 assert(!m.reel(copy).ok)
 wait(copy,1)
 assert(copy.heroes.mugi.energy>=energy)
 assert(!copy.counts.fish)
 const old=fresh()
 old.lake.pull=9
 for(const k of ['angler','kit','shells','spot','visit','tool','tips'])delete old.lake[k]
 const x=reload(old)
 assert.equal(x.lake.pull,9)
 assert.equal(x.lake.angler,'')
 assert.deepEqual(x.teams.fish,[])
 for(const [k,v] of [['angler','deer'],['kit',[-1,0,0]],['spot',4],['visit',{type:3,fish:1}],['tips',5],['tool',5]]){
  const invalid=structuredClone(x)
  invalid.lake[k]=v
  assert.throws(()=>reload(invalid))
 }
}
{
 const s=fishing()
 m.stock(s,0,1);m.stock(s,2,1)
 assert(action(s,'mix:1:1'))
 for(let k=0;k<3;k++){
  const c=m.startCast(s).cast
  assert.equal(c.bait,1)
  assert(score(s,c).ok)
  if(s.lake.visit)assert(action(s,'visit:0'))
 }
 assert.equal(s.lake.selected,0)
 assert(!action(s,'wear:1'))
 s.lake.wild=0;s.lake.next=t+600000
 s.lake.legend=39;s.lake.rare=11
 const c=m.startCast(s).cast
 assert(c.wild&&c.i<2)
 assert(score(s,c).ok)
 assert.equal(s.lake.legend,39);assert.equal(s.lake.rare,11)
 wait(s,1)
 const legend=m.startCast(s).cast
 assert.equal(legend.i,5)
 assert(score(s,legend).ok)
 assert.equal(s.lake.legend,0);assert.equal(s.lake.rare,0)
 for(const kind of [1,2]){
  s.lake.visit={type:kind,fish:4}
  assert(!action(s,'visit:1'))
  assert(s.lake.visit)
  m.stock(s,24,1)
  assert(action(s,'visit:1'));assert(!s.bag[24])
  assert(!action(s,'visit:1'))
 }
}
for(const p of m.pals){
 const s=fresh(p.id),h=m.hero(s,p.id)
 h.xp=m.levelXP(12);h.extra=26
 for(let k=0;k<10;k++)assert(m.learn(s,p,k))
 assert.equal(m.stats(s,p).pts,20)
 for(let k=0;k<10;k++){
  assert(m.learn(s,p,k));assert(m.learn(s,p,k));assert(!m.learn(s,p,k))
 }
 const q=m.stats(reload(s),p)
 assert.equal(q.savings,20);assert.equal(q.pts,0);assert.equal(q.h.nodes.length,10)
 h.mastery[8]=4;assert.throws(()=>reload(s))
 h.mastery[8]=3;h.extra--
 assert.throws(()=>reload(s))
}
console.log('PASS angler exclusivity, 30-minute drain, 6-hour recovery, pause, timeout, food, staff, gear, bait, records, events, migration and 16 full skill trees')

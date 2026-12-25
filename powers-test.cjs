
const mod={exports:{}}
const modules=['logic','crew','catalog','exchange','climate','powers','fishery','talents']
new Function('module',require('esbuild').buildSync({stdin:{contents:modules.map(x=>`export * from './${x}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports,assert=require('node:assert/strict'),H=m.DAY
let now=Date.UTC(2026,2,1),total=0
Date.now=()=>now
const reload=s=>m.load(JSON.stringify(s))
const owned=(s,id)=>{s.owned[id]=1;const h=m.hero(s,id);h.full=65;h.energy=60;return h}
function build(p,i,r){
 const s=m.load()
 assert(m.startWith(s,p.id));s.lv=12
 assert(!Object.values(s.teams).flat().length)
 for(const k of ['mugi','sky','tree',p.id])owned(s,k)
 const h=m.hero(s,p.id)
 h.xp=m.levelXP(9);h.extra=30;h.energy=55
 for(const n of [0,2,4,6,...Array(r).fill(i)])assert(m.learn(s,p,n))
 s.fields=[0,3,4,0,0,null].map((id,k)=>id==null?null:{id,start:k>1?0:now,end:k>1?0:now+H/2,wet:k<=1,rotate:false,paid:20,help:0})
 s.orders[0].needs={0:1}
 for(const k of [0,1,2,4,12,13,14,18,20])m.stock(s,k,9,9)
 s.star=5;s.lake.shells=5;s.counts.stamps=3
 s.ship={route:1,start:now,end:now+3*H,reward:50,cost:10,stars:1,captain:999999,bonus:1}
 s.work=[{id:12,n:1,start:now,end:now+H,basis:54}]
 s.market.book[0]=[Math.floor(now/1800000),35,1]
 return reload(s)
}
const echo=m.pals.filter(p=>p.set==='echo')
assert.deepEqual(echo.filter(p=>p.rare).map(p=>p.id),['confession'])
assert.equal(echo.length,7)
const signatures=new Set(),patterns=new Set()
for(const p of m.pals){
 const t=m.tree(p)
 assert.equal(t.length,10)
 assert(t.every(n=>n.name&&m.jobs[n.job]))
 patterns.add(t.map(n=>n.key).join(','))
 assert.equal(t.filter(n=>n.power).length,p.rare?2:1)
 for(const [i,n] of t.entries()){
  if(!n.power)continue
  assert(i>=8);assert(!signatures.has(n.name));signatures.add(n.name)
  for(const r of [1,2,3]){
   let s=build(p,i,r),h=s.heroes[p.id]
   const desc=p.id+' '+i+' rank '+r, job=n.job
   const pick=()=>m.powerChoices(s,p,i)[0]?.target
   const fire=(target,day=s.day)=>m.activate(s,p,i,target,day)
   const absent=()=>{
    const old=JSON.stringify(s)
    assert.equal(pick(),undefined,desc)
    assert(!fire('0').ok);assert.equal(JSON.stringify(s),old)
   }
   absent()
   for(const other of Object.keys(m.jobs).filter(j=>j!==job)){
    assert(m.assign(s,other,p.id));absent();assert(m.assign(s,other,p.id))
   }
   assert(m.assign(s,job,p.id))
   const target=pick()
   assert.notEqual(target,undefined,desc)
   assert(!fire('invalid').ok)
   assert(!fire(target,0).ok)
   assert(m.assign(s,job,p.id));absent()
   assert(!fire(target).ok)
   assert(m.assign(s,job,p.id))
   h.energy=5;absent()
   h.energy=55;h.full=19;absent()
   h.full=65
   const before=JSON.parse(JSON.stringify(s))
   const result=fire(target)
   assert(result.ok,desc+JSON.stringify(result))
   if(p.id!=='chocolate')assert.equal(h.energy,49,desc)
   assert.equal(m.powerState(s,p,i).left,(n.power.charges>1?r:1)-1)
   switch(p.id){
   case 'mugi':assert.equal(m.stage(s.fields[0]),2);break
   case 'letter':assert.equal(s.delivered,0);assert.equal(s.star,5+before.orders[0].star+r);break
   case 'day':assert.equal(s.star,5+r);break
   case 'justice':{
    const q=m.quote(before,0,1,'sell'),money=q.amount+Math.round(q.amount*(10+20*r)/100)
    assert.equal(s.coin,500+money);assert.equal(s.market.log[0].amount,money)
    assert.equal(s.counts.marketIn,money);assert.equal(s.bag[0],8);break
   }
   case 'voyage':assert.equal(s.ship.end,now+3*H-[0,.5,1,2][r]*H);break
   case 'sky':assert.equal(s.fields[2].start,now);assert(s.fields[2].end<=now+m.time(s,4)*1000-300000);break
   case 'honey':if(i===8){assert.equal(m.forecast(s,s.fields[1]).climate.percent,15)}else{assert.equal(s.fields[2],null);assert.equal(s.coin,500+11+3*r)}break
   case 'tree':assert.equal(s.counts.stamps,2);assert.equal(s.dust,1+r);break
   case 'stocking':assert.equal(s.lake.boxes[0],1+r);break
   case 'wreath':assert(s.fields[0].rotate&&s.fields[1].rotate);break
   case 'santa':assert.equal(s.orders[2].star,m.reward(s.orders[2].needs).star+r);break
   case 'deer':assert.equal(s.lake.shells,6+r);break
   case 'ginger':assert.equal(s.work[0].end,now);break
   case 'snow':assert.equal(s.market.book[0][1],Math.max(0,35-[0,8,16,44][r]));break
   case 'apple':assert.equal(s.bag[0],9-2*r);assert.equal(s.market.book[0][1],35);break
   case 'cottage':assert.equal(s.bag[13],i===8?10:8);break
   case 'cupid':assert.equal(s.heroes.mugi.energy,65+5*r);break
   case 'rose':assert.equal(s.bag[15],1);assert.equal(s.bag[4],5+r);break
   case 'chocolate':assert.equal(h.energy,55+6*r);break
   case 'phone':assert.equal(s.orders[0].coin,m.reward({0:3}).coin+10*r);break
   case 'crush':assert.equal(s.lake.kit[0],before.lake.kit[0]+r);break
   case 'together':assert.equal(s.heroes.mugi.full,Math.min(100,65+15+10*r));break
   case 'confession':if(i===8)assert.equal(s.heroes.mugi.xp,15*r);else assert.equal(s.work[0].end,now+H-300000*r);break
   default:assert.fail(desc)
   }
   s=reload(s)
   const key='daily_skill_'+p.id+'_'+i
   assert.equal(s.counts[key],1)
   if(n.power.charges>1)while(m.powerState(s,p,i).left){
    if(p.id==='mugi')s.fields[0].end=now+60000
    assert(fire(pick()).ok)
   }
   assert(!fire(target).ok)
   const day=s.day
   now+=H
   assert(!fire(target,day).ok)
   assert.equal(s.day,day+1)
   assert(!s.counts[key])
   assert.equal(m.powerState(s,p,i).left,n.power.charges>1?r:1)
   assert(m.validCrew(reload(s)))
   total++
  }
 }
}
assert.equal(patterns.size,23)
assert.equal(signatures.size,26)
const p=m.pals[0],s=build(p,8,3),a=s.heroes.mugi
assert(m.assign(s,'farm','mugi'));assert(m.assign(s,'farm','tree'))
assert(m.water(s,3));assert(m.water(s,4))
assert.equal(a.shifts.length,1);assert.equal(a.shifts[0].rate,3.6)
a.energy=6.1
assert(!m.activate(s,p,8,'3',s.day).ok)
a.energy=40;a.full=20.5
assert(!m.activate(s,p,8,'3',s.day).ok)
a.full=60
assert(m.activate(s,p,8,'3',s.day).ok)
for(const k of ['mugi','tree'])assert.equal(s.heroes[k].shifts[0].rate,1.8)
assert.equal(m.stage(s.fields[3]),2)
assert.equal(m.stage(s.fields[4]),0)
assert(m.assign(s,'farm','mugi'))
assert(!m.activate(s,p,8,'4',s.day).ok)
assert(m.validCrew(reload(s)))
console.log('PASS',total,'skill ranks, 23 paths, off duty + 7 wrong posts per rank, resources, effects, save, daily limits and simultaneous shifts')

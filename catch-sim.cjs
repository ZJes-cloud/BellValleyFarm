// Reproducible first-cast trials. Only the species draw is forced to stratify the sample.
// Every attempt uses the same pier, weather, equipment and skill, with no pre-existing chain.
const assert=require('node:assert/strict'),es=require('esbuild')
const mod={exports:{}}
new Function('module',es.buildSync({stdin:{contents:['logic','catalog','crew','exchange','guild','fishery','walk'].map(m=>`export * from './${m}.js'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const m=mod.exports
let t=1800000000000
Date.now=()=>t
let seed=33218
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fresh=(id='mugi')=>{const s=m.load();assert(m.startWith(s,id));return s}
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

const N=10000,results=[]
const bins=[
 [.2,3,8,1,0],[.55,3,8,1,0],
 [.79,-5,-1,1.06,.01],[.94,-5,-1,1.06,.01],
 [.985,-12,-6,1.12,.02],[.9998,-20,-13,1.18,.03]
]
for(const [i,[spin,low,high,speed,narrow]] of bins.entries()){
 const seen=new Set()
 let first=0,ordinary=0,hits=0,span=0
 for(let k=0;k<N*2;k++){
  const s=fishing()
  let n=0
  const {cast:c}=m.startCast(s,()=>++n===2?spin:Math.random())
  assert.equal(c.i,i)
  assert(Number.isInteger(c.adjustment)&&c.adjustment>=low&&c.adjustment<=high)
  seen.add(c.adjustment)
  near(c.base,.313-.017*i-narrow)
  near(c.speed,(.53+.066*i)*speed)
  span=c.base/c.speed*1000
  const travel=c.sign===1?c.center:1-c.center
  const delta=k<N?0:2*Math.random()-1
  t=c.bite+Math.max(0,Math.round(1000*travel/c.speed+330*delta))
  const pick=m.gauge(c)
  const before=c.adjustment
  for(const [j,v] of c.aim.entries()){
   m.style(s,j,k<N||Math.random()<.83?v:(v+1)%(j?2:3))
   assert.deepEqual(m.gauge(c),pick)
   assert.equal(c.adjustment,before)
  }
  if(k<N){
   assert(pick.perfect)
   assert.equal(m.landingChance(c,pick),80+before)
  }
  const r=m.reel(s)
  if(r.ok)assert(pick.hit)
  if(k<N)first+=Number(r.ok)
  else{ordinary+=Number(r.ok);hits+=Number(pick.hit)}
 }
 assert.equal(seen.size,high-low+1)
 const expected=80+(low+high)/2
 assert(Math.abs(first/N*100-expected)<1.6)
 const percent=k=>+(k/N*100).toFixed(2)
 const f=m.fish[i]
 results.push({name:f.name,rarity:f.rarity,initialWindowMs:Math.round(span),ideal:percent(first),inZone:percent(hits),mixed:percent(ordinary)})
}
for(let i=1;i<results.length;i++){
 assert(results[i].mixed<results[i-1].mixed)
 assert(results[i].initialWindowMs<results[i-1].initialWindowMs)
}
console.table(results)
console.log('PASS',N*2*results.length,'stratified attempts, each rarity roll remains fixed throughout the cast')

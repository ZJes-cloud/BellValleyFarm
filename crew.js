import {route} from './talents.js'
import {walkers} from './walk.js'
import {pals} from './catalog.js'

const jobs={
 farm:['田园',1.8,'浇水后每块每小时'],mill:['工坊',9,'每炉每小时'],sail:['远航',11,'航行每小时'],
 market:['集市',4,'每笔成交'],orders:['邮局',5,'每次交单'],fish:['钓场',2,'钓手每次上鱼'],stand:['摆摊',2,'每笔售出'],town:['共建',6,'每次施工']
}
const effects={
 yield:['丰收加成',3,18,'farm'],speed:['生长提速',2,14,'farm'],fuel:['燃料节省',3,16,'mill'],craft:['工坊提速',4,22,'mill'],
 sail:['航运溢价',3,14,'sail'],trade:['售出加价',2,9,'market'],order:['订单加价',3,16,'orders'],fish:['珍鱼权重',6,40,'fish'],stand:['摊位加价',4,20,'stand'],town:['共建返金',3,15,'town']
}
const routes=new WeakMap()
function profile(p){
 if(!routes.has(p))routes.set(p,route(p))
 return routes.get(p)
}
const theme=p=>[profile(p).title,profile(p).slots[0].key]
function tree(p){
 const {slots,left,right}=profile(p)
 return slots.map(({key,name,power},i)=>{
  const row=i>>1,job=power?.job||effects[key]?.[3],v=effects[key]?.[1]||1
  const value=power?1:Math.max(1,Math.round(v*([.9,1,1.14,1.32,1.6][row]+((p.model+i)%3)*.12)))
  return {key,name,job,power,branch:i%2?right:left,value,row,lv:1+row*2,points:[1,1,2,2,3][row]}
 })
}
const hour=3600000
export const SKILL_MAX=3
const spentUpgrades=h=>Object.values(h.mastery||{}).reduce((sum,rank)=>sum+rank-1,0)
const rankOf=(h,i)=>h.nodes.includes(i)?h.mastery?.[i]??1:0
const totalCost=(h,nodes)=>h.nodes.reduce((r,i)=>r+nodes[i].points,0)+spentUpgrades(h)
const maxCost=nodes=>nodes.reduce((t,n)=>t+n.points+SKILL_MAX-1,0)
const energyFood=h=>effort*(1-spentUpgrades(h)*.01)
const heroLevel=h=>{let lv=1;while(lv<12&&h.xp+1e-7>=levelXP(lv+1))lv++;return lv}
export const MS_PER_ENERGY=18000
export const MIN_FULL=20
const drain=2,effort=.24
export const hungry=h=>h.full<MIN_FULL
// Reserve enough food for the last shift. Concurrent plots share one clock.
function canFinish(h,debit,ms){
 const reserved=h.shifts.reduce((r,w)=>r+w.rate*(w.end-h.at)/hour,0)
 return h.full>=MIN_FULL&&(!ms||h.full-drain*Math.max(ms,finish(h)-h.at)/hour-energyFood(h)*(debit+reserved)>=MIN_FULL)
}
export function giftDate(t=Date.now()){
 const d=new Date(t)
 return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()
}
export function giftsLeft(h){
 const today=giftDate(Math.max(Date.now(),h.at))
 return today>h.giftDay?3:Math.max(0,3-h.gifts)
}
function careDefaults(h){
 // The first save upgraded from 3.0 gets a full meal, even if it was offline.
 if(h.full===undefined){h.full=100;h.mealStart=Date.now()}
 h.giftDay??=0;h.gifts??=0;h.dry??=0
 return h
}
const hungerHint='伙伴饿了，请先喂养至 '+MIN_FULL+' 点饱食度'
const trainingCost=trade=>trade?20:5
export function trainingBlock(s,{h,lv,nodes},trade){
 if(hungry(h))return hungerHint
 if(trade&&lv+h.extra>=maxCost(nodes))return '现有技能点足够升满全部技能'
 if(!trade&&lv>=12)return '伙伴已达最高等级 Lv.12'
 const cost=trainingCost(trade)
 return s.dust<cost?(trade?'兑换技能点':'修习')+'需要 '+cost+' 星砂，还差 '+(cost-s.dust)+' 星砂':''
}
export function train(s,p,trade=false,onBlocked){
 if(!p||!s.owned[p.id])return false
 const state=stats(s,p),reason=trainingBlock(s,state,trade)
 if(reason){onBlocked?.(reason);return false}
 const {h}=state
 s.dust-=trainingCost(trade)
 if(trade)h.extra++
 else h.xp=Math.min(levelXP(12),h.xp+40)
 return true
}
function startWith(s,id){
 if(!pals.some(p=>p.id===id)||s.welcomed)return false
 s.welcomed=true;s.active=id;s.owned={[id]:1};s.teams={};s.heroes={}
 s.walk=null;setup(s);walkers(s);return true
}
const jobOf=(s,id)=>Object.keys(jobs).find(key=>s.teams[key]?.includes(id))
const finish=h=>h.shifts.reduce((end,w)=>Math.max(w.end,end),0)
function setup(s){
 s.heroes??={};s.teams??={}
 const names=pals.filter(p=>s.owned[p.id]).map(p=>p.id)
 const keys=Object.keys(jobs)
 const prior=s.teams
 // The old builds did not record whether a lone farm slot was manually assigned.
 const oldSingleFarm=!s.manualCrew&&names.length===1&&prior.farm?.includes(s.active)
 s.manualCrew=true
 s.teams=Object.fromEntries(keys.map(k=>[k,[]]))
 for(const id of names){
  const h=hero(s,id)
  // A cast is a foreground interaction. A saved line cannot keep fishing offline.
  h.shifts=h.shifts.filter(w=>w.job!=='angler');settle(h)
  const posts=keys.filter(key=>prior[key]?.includes(id))
  const legacyDefault=posts.length===keys.length
  if(legacyDefault||oldSingleFarm&&posts.length===1){
   // Keep the existing crop, skill snapshot and earned XP, but release automatic farm duty.
   h.shifts=h.shifts.filter(w=>w.job!=='farm')
  }
  const existing=h.shifts.reduce((a,w)=>!a||w.end>a.end?w:a,null)
  if(existing)h.shifts=h.shifts.filter(w=>w.job===existing.job)
  const chosen=existing?.job||(legacyDefault||oldSingleFarm&&posts.length===1?null:posts[0])
  if(chosen&&s.teams[chosen].length<2)s.teams[chosen].push(id)
 }
}
// Allocate the actual capped bonus between the helpers at dispatch time.
function support(s,ids,until,key,base=0,points=0){
 const split=(skill,total)=>{
  if(!total)return ids.map(()=>0)
  // Eligibility was checked for this job's duration. A one-hour check here
  // would transfer the share of a short-shift helper to the wrong partner.
  const weights=ids.map(id=>individualBonus(s,skill,id))
  const sum=weights.reduce((a,b)=>a+b,0)
  const first=sum?Math.round(total*weights[0]/sum):total
  return [first,total-first]
 }
 const time=split(key,base),bonus=split(key==='speed'?'yield':key,points)
 return ids.map((id,i)=>({id,until,time:time[i],bonus:bonus[i]}))
}
function leave(s,job,id,h){
 const tasks=job==='farm'?s.fields:job==='mill'?s.work:job==='sail'?[s.ship]:[]
 for(const task of tasks){
  if(!task||task.end<=h.at)continue
  const list=Array.isArray(task.helpers)?task.helpers:[]
  const entry=list.find(w=>w.id===id)
  if(entry){
   const left=Math.min(1,Math.max(0,(entry.until-h.at)/Math.max(1,entry.until-task.start)))
   task.end+=Math.round(entry.time*left)
   if(job==='farm')task.help=Math.max(0,task.help-Math.round(entry.bonus*left))
   if(job==='sail')task.reward-=Math.round(entry.bonus*left)
   task.helpers=list.filter(w=>w!==entry)
  }
  if(job==='sail'&&task.captain===pals.find(p=>p.id===id)?.model)
   task.captain=pals.find(p=>p.id===task.helpers?.[0]?.id)?.model??999999
 }
 h.shifts=[]
 s.teams[job]=s.teams[job].filter(k=>k!==id)
}
function assign(s,job,id){
 if(!Object.hasOwn(jobs,job)||!s.owned[id]||!pals.some(p=>p.id===id))return false
 const old=jobOf(s,id),h=hero(s,id);settle(h)
 if(old===job){leave(s,job,id,h);return true}
 if(s.lake?.angler===id||hungry(h)||old||h.shifts.length||s.teams[job].length>=2)return false
 s.teams[job].push(id)
 return true
}
function hero(s,k){
 return careDefaults(s.heroes[k]??={xp:0,extra:0,nodes:[],energy:100,at:Date.now(),shifts:[],full:100})
}
function settle(h,now=Date.now()){
 careDefaults(h)
 if(now<=h.at)return
 let start=h.at,spent=0
 const elapsed=Math.max(0,now-Math.max(h.at,h.mealStart||0))/hour
 for(const w of h.shifts){
  const amount=(Math.min(w.end,now)-h.at)/hour*w.rate
  h.energy-=amount;spent+=amount
  start=Math.max(start,w.end)
 }
 if(!hungry(h))h.xp+=spent*1.8
 h.full=Math.max(0,h.full-drain*elapsed-energyFood(h)*spent)
 if(now>=h.mealStart)delete h.mealStart
 h.energy=Math.min(100,Math.max(0,h.energy)+Math.max(0,now-start)/hour*100/6)
 h.shifts=h.shifts.filter(w=>w.end>now)
 h.at=now
}
function available(h){
 settle(h)
 return Math.max(0,h.energy-h.shifts.reduce((r,w)=>r+w.rate*(w.end-h.at)/hour,0))
}
const levelXP=l=>10*(l-1)*(l+2)
function stats(s,p){
 const h=hero(s,p.id);settle(h)
 const lv=heroLevel(h),nodes=tree(p),pts=lv+h.extra-totalCost(h,nodes)
 nodes.forEach((node,i)=>{
  const rank=rankOf(h,i),step=Math.max(1,Math.round(node.value*.25))
  node.rank=rank
  node.current=rank?node.value+step*(rank-1):0
  node.next=rank===SKILL_MAX?node.current:node.value+step*rank
  node.cost=rank?1:node.points
 })
 return {lv,pts,h,nodes,savings:spentUpgrades(h)}
}
// The card and the click handler use exactly the same requirements.
export function skillBlock({lv,h,nodes,pts},i){
 const node=nodes[i]
 if(!Number.isInteger(i)||!node)return {hint:'不可用',message:'找不到这项技能'}
 if(node.rank>=SKILL_MAX)return {hint:'已满级',message:'「'+node.name+'」已经升到最高级'}
 if(lv<node.lv)return {hint:'伙伴 Lv.'+node.lv+' 解锁',message:'需要伙伴 Lv.'+node.lv+'，当前 Lv.'+lv+'，还差 '+(node.lv-lv)+' 级'}
 if(hungry(h))return {hint:'请先喂养',message:hungerHint}
 if(node.row&&!h.nodes.some(n=>(n>>1)===node.row-1))
  return {hint:'先学上一层',message:'请先学习第 '+node.row+' 层的任意一项技能'}
 if(pts<node.cost)return {hint:'还差 '+(node.cost-pts)+' 点',message:'需要 '+node.cost+' 个技能点，当前有 '+pts+' 个，还差 '+(node.cost-pts)+' 个'}
 return null
}
function learn(s,p,i,onBlocked){
 if(!p||!s.owned[p.id])return false
 const state=stats(s,p),block=skillBlock(state,i)
 if(block){onBlocked?.(block.message);return false}
 const {h,nodes}=state
 if(!nodes[i].rank)h.nodes.push(i)
 else (h.mastery??={})[i]=nodes[i].rank+1
 return true
}
// A single angler holds the rod. Dock staff are regular workers on the fish team.
export function fishBudget(h){
 const fullTime=(h.full-MIN_FULL)*hour/(drain+energyFood(h)*hour/MS_PER_ENERGY)
 return Math.floor(Math.max(0,Math.min(fullTime,h.energy*MS_PER_ENERGY))+1e-6)
}
export function startLine(s,minMS,maxMS,now=Date.now()){
 const id=s.lake.angler
 if(!id||!s.owned[id]||jobOf(s,id)||!Number.isSafeInteger(minMS)||minMS<=0||!Number.isSafeInteger(maxMS)||maxMS<minMS)return null
 const h=hero(s,id);settle(h,now)
 if(now<h.at||h.shifts.length||hungry(h))return null
 const ms=Math.min(maxMS,fishBudget(h))
 if(ms<minMS)return null
 const end=now+ms
 h.shifts.push({job:'angler',end,rate:hour/MS_PER_ENERGY})
 return {id,start:now,end}
}
export function stopLine(s,line,now=Date.now()){
 const h=s.heroes[line.id]
 if(!h)return false
 const intact=s.lake.angler===line.id&&!jobOf(s,line.id)&&h.shifts.some(w=>w.job==='angler'&&w.end===line.end)
 settle(h,now)
 h.shifts=h.shifts.filter(w=>w.job!=='angler'||w.end!==line.end)
 return !!intact
}
function team(s,job,ms=0){
 const debit=jobs[job][1]*(ms?ms/hour:1)
 return [...new Set(s.teams[job]||[])].filter(id=>{
  if(!s.owned[id]||s.lake?.angler===id||jobOf(s,id)!==job)return false
  const h=hero(s,id)
  return available(h)+1e-7>=debit&&canFinish(h,debit,ms)&&h.shifts.every(w=>w.job===job)
 }).slice(0,2)
}
function individualBonus(s,key,id){
 const p=pals.find(p=>p.id===id),{lv,nodes}=stats(s,p)
 const v=nodes.reduce((t,node)=>node.key===key?t+node.current:t,0)
 return (v+(theme(p)[1]===key?effects[key][1]:0)+(['speed','fuel'].includes(key)?0:1))*(1+.02*(lv-1)+Math.min(4,Math.floor((s.bond[id]||0)/6))*.025)
}
function perk(s,key,ms=0,ids=null){
 const [,,limit,job]=effects[key]
 let n=0
 for(const id of team(s,job,ms))if(!ids||ids.includes(id))n+=individualBonus(s,key,id)
 return Math.min(limit,Math.round(n))
}
function work(s,job,ms=0,ids=null,start=Date.now()){
 const eligible=team(s,job,ms)
 ids=ids?eligible.filter(id=>ids.includes(id)):eligible
 const rate=jobs[job][1]
 for(const k of ids){
  const h=hero(s,k);settle(h)
  if(ms){
   const end=start+ms
   if(end<=h.at)continue
   const w=h.shifts.find(w=>w.end===end&&w.job===job)
   if(w)w.rate+=rate
   else h.shifts.push({end,rate,job})
  }else {h.energy=Math.max(0,h.energy-rate);h.xp+=rate*1.8;h.full=Math.max(0,h.full-rate*energyFood(h))}
 }
 return ids
}
// A job can share its shift end with another plot. Move just this job's share.
export function hasten(s,task,job,by,now){
 const end=Math.max(now,task.end-by),rate=jobs[job][1]
 for(const part of task.helpers||[]){
  const h=s.heroes[part.id]
  if(!h)continue
  settle(h,now)
  const w=h.shifts.find(w=>w.job===job&&w.end===part.until)
  if(!w||w.end<=end)continue
  w.rate-=rate
  if(w.rate<1e-6)h.shifts.splice(h.shifts.indexOf(w),1)
  if(end>now){
   const next=h.shifts.find(w=>w.job===job&&w.end===end)
   if(next)next.rate+=rate
   else h.shifts.push({end,rate,job})
  }
  part.until=end
 }
 task.end=end
}
export function powerBudget(h,cost){
 return available(h)+1e-7>=cost&&canFinish(h,cost,Math.max(0,finish(h)-h.at))
}
export function spendPower(h,cost){
 h.energy=Math.max(0,h.energy-cost)
 h.full=Math.max(0,h.full-cost*energyFood(h))
 h.xp+=cost*1.8
}
function validMastery(h,p){
 if(h.mastery===undefined)return true
 if(!h.mastery||typeof h.mastery!=='object'||Array.isArray(h.mastery))return false
 return Object.entries(h.mastery).every(([k,r])=>String(+k)===k&&h.nodes.includes(+k)&&Number.isInteger(r)&&r>=2&&r<=SKILL_MAX)&&totalCost(h,tree(p))<=heroLevel(h)+h.extra
}
function validCrew(s){
 let good=k=>typeof k==='string'&&!!s.owned[k]&&pals.some(p=>p.id===k)
 const bounded=(n,b)=>Number.isFinite(n)&&n>=0&&n<=b
 return !!s.heroes&&!!s.teams&&Object.keys(jobs).every(key=>{
  const t=s.teams[key];return Array.isArray(t)&&t.length<=2&&t.length===new Set(t).size&&t.every(good)
 })&&Object.entries(s.heroes).every(([k,h])=>good(k)&&h&&
 (h.full===undefined||bounded(h.full,100))&&
 (h.mealStart===undefined||Number.isSafeInteger(h.mealStart)&&bounded(h.mealStart,1e14))&&
 [['giftDay',99991231],['gifts',3],['dry',7]].every(([key,cap])=>h[key]===undefined||Number.isSafeInteger(h[key])&&bounded(h[key],cap))&&
 bounded(h.xp,1e14)&&Number.isSafeInteger(h.extra)&&h.extra>=0&&Array.isArray(h.nodes)&&new Set(h.nodes).size===h.nodes.length&&h.nodes.every(n=>Number.isInteger(n)&&n>=0&&n<10)&&validMastery(h,pals.find(p=>p.id===k))&&bounded(h.energy,100)&&bounded(h.at,1e14)&&Array.isArray(h.shifts)&&(!h.shifts.some(w=>w.job==='angler')||h.shifts.length===1)&&h.shifts.every(w=>(Object.hasOwn(jobs,w.job)||w.job==='angler'&&s.lake?.angler===k&&w.rate===hour/MS_PER_ENERGY)&&bounded(w.end,1e14)&&w.end>=h.at&&bounded(w.rate,1e5)))
}

export {jobs,effects,tree,theme,setup,startWith,jobOf,finish,assign,hero,settle,available,stats,learn,levelXP,team,perk,work,support,validCrew}


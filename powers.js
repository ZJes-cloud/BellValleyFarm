import {pals,items,crops,meals} from './catalog.js'
import {hero,hungry,levelXP,jobOf,jobs,powerBudget,team,stats,work,hasten,spendPower} from './crew.js'
import {advance,stock,consume,enough,count,exp,roll,orderCoin,materialCost,stage,forecast,water,reward} from './logic.js'
import {quote,marketAction} from './exchange.js'
import {describe} from './talents.js'

export function powerState(s,p,i){
 if(!p||!s.owned[p.id]||![8,9].includes(i))return null
 const {nodes,h}=stats(s,p),node=nodes[i]
 if(!node.power)return null
 const key='daily_skill_'+p.id+'_'+i,r=node.rank,cost=6
 const max=node.power.charges===3?r:1,left=Math.max(0,max-(s.counts[key]||0))
 const job=node.job,post=jobOf(s,p.id)
 const reason=!r?'请先学习第五层技能':!left?'今日次数已用完':hungry(h)?'请先喂到 20 点饱食度':
  s.lake.angler===p.id?'钓手不能兼岗，请先卸下钓竿':
  post!==job?(post?'请从'+jobs[post][0]+'下岗，再到':'请先到')+jobs[job][0]+'上岗':
  h.shifts.some(w=>w.job!==job)?'正在其他岗位工作':
  !powerBudget(h,cost)?'请预留工时所需的精力和饱食，还需 '+cost+' 可用精力':''
 return {key,job,r,cost,max,left,h,reason,name:node.name,text:describe(node.power,r)}
}

// The UI only gets opaque target IDs. Recompute stock, quotes and eligibility at confirmation time.
function choices(s,p,i,{r,h},now){
 const out=[],id=p.id,l=s.lake,qty=k=>s.bag[k]||0,names=req=>Object.entries(req).map(([k,v])=>items[k].name+' ×'+v).join('、')
 const add=(target,label,run)=>out.push({target:String(target),label,run})
 const convert=(req,to,n=1,after=()=>{})=>{
  if(enough(s,req))add(to,names(req)+' → '+items[to].name+' ×'+n,()=>{
   const cost=materialCost(s,req)
   consume(s,req);stock(s,to,n,cost/n);count(s,'craft',n);after()
  })
 }
 const wake=()=>pals.filter(a=>s.owned[a.id]).map(a=>({a,x:hero(s,a.id)}))
 const growing=t=>t?.wet&&t.end>now
 const field=(t,k)=>'第 '+(k+1)+' 块 · '+items[t.id].name
 const batch=(ok,cap,doIt)=>{
  const ks=[]
  for(let k=0;k<s.fields.length&&ks.length<cap;k++)if(ok(s.fields[k]))ks.push(k)
  if(ks.length)add(ks.join('-'),'农田 '+ks.map(k=>'#'+(k+1)).join('、'),()=>ks.forEach(k=>doIt(s.fields[k],k)))
 }
 switch(id){
 case 'mugi':
  s.fields.forEach((t,k)=>{if(growing(t))add(k,field(t,k)+' · 还需 '+Math.ceil((t.end-now)/60000)+' 分',()=>hasten(s,t,'farm',Infinity,now))})
  break
 case 'letter':
  s.orders.forEach((o,k)=>{if(enough(s,o.needs))add(k,names(o.needs)+' → '+orderCoin(s,o)+' 金 · '+(o.star+r)+' 心星',()=>{
   const money=orderCoin(s,o)
   consume(s,o.needs);work(s,'orders',0,team(s,'orders').filter(k=>k!==id));s.coin+=money;s.star+=o.star+r;exp(s,o.xp);count(s,'order');roll(s,k)
  })})
  break
 case 'day':
  for(const k of Object.keys(meals))if(qty(k))add(k,items[k].name+' ×1 → '+r+' 心星',()=>{stock(s,+k,-1);s.star+=r})
  break
 case 'justice':
  for(const {id:k,name} of items)if(qty(k)){
   const q=quote(s,k,1,'sell',now),bonus=10+r*20,total=q.amount+Math.min(120,Math.round(q.amount*bonus/100))
   if(!q.why)add(k+'-'+q.t+'-'+total,name+' ×1 · '+q.amount+' → '+total+' 金',()=>marketAction(s,'ex:sell:'+k+':1:'+q.t+':'+total,{},bonus,id))
  }
  break
 case 'voyage':
  if(s.ship?.end>now)add(s.ship.start,'为航船引路 · 归港还需 '+Math.ceil((s.ship.end-now)/60000)+' 分',()=>hasten(s,s.ship,'sail',[0,30,60,120][r]*60000,now))
  break
 case 'sky':
  batch(t=>t&&!t.wet,r*2,(t,k)=>{water(s,k,now);hasten(s,t,'farm',300000,now)})
  break
 case 'honey':
  if(i===8)batch(t=>growing(t)&&!forecast(s,t).climate.local,r,t=>{t.greenhouse=true})
  else s.fields.forEach((t,k)=>{if(t&&!t.wet&&t.paid){
   const money=Math.floor(t.paid*(55+15*r)/100)
   add(k,field(t,k)+' · 退 '+money+' 金',()=>{s.fields[k]=null;s.coin+=money})
  }})
  break
 case 'tree':
  if(s.counts.stamps>0)add(1,'船印 ×1 → 星砂 ×'+(r+1),()=>{s.counts.stamps--;s.dust+=r+1})
  break
 case 'stocking':
  if(qty(2)&&l.boxes[0]+r+1<=9999)add(2,'小麦 ×1 → 麦香饵 ×'+(r+1),()=>{
   const a=l.boxes[0]
   l.basis[0]=(a*l.basis[0]+materialCost(s,{2:1}))/(a+1+r)
   stock(s,2,-1);l.boxes[0]+=r+1
  })
  break
 case 'wreath':
  batch(t=>growing(t)&&!t.rotate,2*r,t=>{t.rotate=true})
  break
 case 'santa':
  add(1,'更换现有三张单 · 成品单 +'+r+' 心星',()=>{for(let k=0;k<3;k++)roll(s,k);s.orders[2].star+=r})
  break
 case 'deer':
  for(const k of [20,21])if(qty(k))add(k,items[k].name+' ×1 → '+(r+1)+' 河贝',()=>{stock(s,k,-1);l.shells+=r+1})
  break
 case 'ginger':
  s.work.forEach((t,k)=>{if(t.end>now&&t.n<=2*r-1)add(k,'第 '+(k+1)+' 炉 · '+items[t.id].name+' ×'+t.n,()=>hasten(s,t,'mill',Infinity,now))})
  break
 case 'snow':
  for(const k of Object.keys(s.market.book)){
   const q=quote(s,+k,1,'sell',now),n=Math.min(q.a.load,[0,8,16,44][r])
   if(n&&q.a.when<=q.t)add(k+'-'+q.t,items[k].name+' · 压力 '+q.a.load+' → '+(q.a.load-n),()=>{s.market.book[k]=[q.t,q.a.load-n,q.a.bought]})
  }
  break
 case 'apple':
  for(const {id:k,name,value} of crops)if(qty(k)){
   const n=Math.min(2*r,qty(k))
   add(k,name+' ×'+n+' → '+n*value+' 金',()=>{stock(s,k,-n);s.coin+=n*value;count(s,'directPurchase',n)})
  }
  break
 case 'cottage':
  if(i===8)convert({2:2},13)
  else convert({13:1,1:1},12,1,()=>{s.dust+=r})
  break
 case 'cupid':
  for(const {a,x} of wake())if(a.id!==p.id&&x.energy<=99&&!x.shifts.length){
   const delta=Math.min(100-x.energy,5+5*r)
   add(a.id,a.name+' · 精力 +'+delta.toFixed(1),()=>{x.energy+=delta})
  }
  break
 case 'rose':
  if(s.lv>=items[15].level)convert({4:4-r},15)
  break
 case 'chocolate':
  if(qty(12)&&(h.energy<99||h.full<99))add(12,'吃一份草莓果酱 · 回复后扣除施放消耗',()=>{
   stock(s,12,-1);h.full=100;h.energy=Math.min(100,h.energy+6+6*r);count(s,'feed')
  })
  break
 case 'phone':
  for(const c of crops)if(c.level<=s.lv){
   const needs={[c.id]:3},base=reward(needs)
   add(c.id,'改为 '+c.name+' ×3 · '+(base.coin+10*r)+' 金起',()=>{s.orders[0]={who:p.model,needs,...base,coin:base.coin+10*r}})
  }
  break
 case 'crush':
  if(l.shells>=2&&l.kit[0]+r<=9999)add(1,'河贝 ×2 → 风铃漂 ×'+r,()=>{l.shells-=2;l.kit[0]+=r})
  break
 case 'together':case 'confession':{
  if(id==='confession'&&i===9){
   const active=s.work.filter(t=>t.end>now)
   if(s.star&&active.length)add(active.length,active.length+' 炉同时加速 · 消耗 1 心星',()=>{
    s.star--;active.forEach(t=>hasten(s,t,'mill',r*300000,now))
   })
   break
  }
  const soup=id==='together',k=soup?14:18,bond=v=>s.bond[v.a.id]||0
  const pair=wake().filter(v=>soup?v.x.full<=99:!hungry(v.x)&&v.x.xp<levelXP(12))
   .sort((a,b)=>soup?a.x.full-b.x.full:bond(b)-bond(a)).slice(0,2)
  if(qty(k)&&pair.length===2)add(pair.map(v=>v.a.id).join('-'),items[k].name+' ×1 → '+pair.map(v=>v.a.name).join('、'),()=>{
   stock(s,k,-1)
   for(const {x} of pair)if(soup){x.full=Math.min(100,x.full+15+10*r);count(s,'feed')}else x.xp+=15*r
  })
  break
 }
 }
 return out
}

export function powerChoices(s,p,i){
 const state=powerState(s,p,i)
 if(!state||state.reason)return []
 return choices(s,p,i,state,Date.now()).map(({target,label})=>({target,label}))
}
export function activate(s,p,i,target,day){
 const now=Date.now()
 advance(s,now)
 const state=powerState(s,p,i)
 if(!state||state.reason||s.day!==day)return {ok:false,msg:state?.reason||'请重新核对技能和日期'}
 const action=choices(s,p,i,state,now).find(a=>a.target===target)
 if(!action)return {ok:false,msg:'目标或报价已变化，请重新选择'}
 // Charge before watering so new shifts reserve only the remaining budget.
 if(p.id==='sky')spendPower(state.h,state.cost)
 const result=action.run()
 if(result?.ok===false)return result
 count(s,state.key);if(p.id!=='sky')spendPower(state.h,state.cost)
 return {ok:true,msg:state.name+' · '+(result?.msg||action.label)}
}

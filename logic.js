import {walkers,validWalk} from './walk.js'
import {giftDate,giftsLeft,hungry} from './crew.js'
import {meals} from './catalog.js'
import {levelXP,setup,settle,perk,team,work,hero,validCrew,support} from './crew.js'
import {items,crops,recipes,pals,skills,series,missions} from './catalog.js'
import {freshMarket,checkMarket} from './exchange.js'
import {freshLake,checkLake,restoreLake} from './fishery.js'
export {price} from './exchange.js'
export const KEY='bellvalley.farm.harvest.3'
import {DAY,calendar,cropClimate,festivals} from './climate.js'
export {DAY,calendar,weathers,seasons} from './climate.js'
const OLD_DAY=21600000
const pick=list=>list[Math.floor(Math.random()*list.length)]
const init=()=>({
 version:3,dayMs:DAY,name:'孢绒绒农场',coin:500,star:0,welcomed:false,thread:0,lv:1,xp:0,day:1,elapsed:0,saved:Date.now(),
 active:'mugi',owned:{mugi:1},bond:{},pool:{},bag:{},record:{},counts:{},orders:[],quest:0,up:[0,0,0,0],decor:[],slots:[],work:[],
 fields:[1,2,null,3,0,null].map((id,i)=>id==null?null:{id,paid:crops[id].cost,rotate:false,start:i===3?0:Date.now()-3600000,end:i===3?0:Date.now()-1,wet:i!==3,waterDay:i===3?undefined:1,help:0}),
 page:0,tiers:Array(6).fill(1),carry:{},change:0,dust:0,heroes:{},teams:{},manualCrew:false,coop:false,
 anchor:Date.now(),purse:500,ledger:{income:0,outlay:0,rows:[]},delivered:0,town:[0,0,0],soil:Array(6).fill(null),ship:null,market:freshMarket(),lake:freshLake(),basis:{},
 walk:null,guests:{},options:{music:true,sfx:true,quality:true,volume:.5},holiday:{},roll:0,goal:0
})

function checkSave(a){
 const num=(x,min=0,max=1e10)=>Number.isSafeInteger(x)&&x>=min&&x<=max
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const dict=(x,valid)=>obj(x)&&Object.keys(x).every(k=>/^[a-zA-Z0-9_-]{1,64}$/.test(k)&&!(k in Object.prototype)&&valid(x[k]))
 const safe=x=>num(x)
 const no=()=>{throw Error('存档数据不完整')}
 if(!obj(a)||![1,2,3].includes(a.version)||typeof a.name!=='string'||a.name.length>24||!num(a.lv,1,1000000)||!num(a.day,1)||(a.dayMs!==undefined&&a.dayMs!==DAY)||!num(a.elapsed,0,a.dayMs===DAY?DAY-1:OLD_DAY-1)||!num(a.quest,0,1e8)||!num(a.xp,0,1e9)||!['coin','star','thread','roll','goal'].every(k=>num(a[k])))no()
 if(!Array.isArray(a.fields)||(a.version===3?a.fields.length<6:![12,15,18].includes(a.fields.length))||!a.fields.every(v=>v===null||obj(v)&&num(v.id,0,crops.length-1)&&num(v.start,0,1e14)&&num(v.end,0,1e14)&&typeof v.wet==='boolean'))no()
 if(!dict(a.owned,safe)||!pals.some(p=>a.owned[p.id]>0)||!dict(a.record,safe)||!dict(a.counts,safe)||!dict(a.holiday,safe)||!dict(a.bag,safe)||!dict(a.bond,safe)||!dict(a.pool,v=>obj(v)&&num(v.dup)&&num(v.opened)&&num(v.miss)&&
 (v.guarantee===undefined||typeof v.guarantee==='boolean')&&(v.focus===undefined||typeof v.focus==='string')&&
 (v.rareGuarantee===undefined||typeof v.rareGuarantee==='boolean')))no()
 if(Object.keys(a.bag).some(id=>!items[id]||String(+id)!==id))no()
 if(!validWalk(a))no()
 if(a.guests!==undefined&&!dict(a.guests,safe))no()
 if(!obj(a.options)||!['sfx','music','quality'].every(k=>typeof a.options[k]==='boolean')||!Number.isFinite(a.options.volume)||a.options.volume<0||a.options.volume>1)no()
 if(!Array.isArray(a.up)||a.up.length!==4||!a.up.every(i=>num(i,0,3))||!Array.isArray(a.orders)||a.orders.length!==3||!a.orders.every(v=>obj(v)&&dict(v.needs,n=>num(n,1,100))&&Object.keys(v.needs).every(k=>items[k])&&num(v.who)&&num(v.coin)&&num(v.xp)&&num(v.star)))no()
 if(!Array.isArray(a.work)||a.work.length>4||!a.work.every(w=>num(w.id,12,31)&&!!items[w.id].needs&&num(w.start,0,1e14)&&num(w.end,0,1e14)))no()
 for(const arr of [a.decor,a.slots])if(!Array.isArray(arr)||arr.length>8||!arr.every(n=>n===null||num(n,0,7)))no()
 if(a.version===3){
 if(!num(a.page,0,Math.ceil(a.fields.length/18)-1)||!Array.isArray(a.tiers)||a.tiers.length!==a.fields.length||!a.tiers.every(t=>num(t,1,5))||!num(a.dust)||typeof a.coop!=='boolean'||!dict(a.carry,n=>Number.isFinite(n)&&n>=0&&n<1)||!(a.change>=0&&a.change<1&&Number.isFinite(a.change))||!validCrew(a))no()
 if(!a.fields.every(v=>!v||((v.greenhouse===undefined||v.greenhouse===true&&v.wet)&&(v.waterDay===undefined||v.wet&&num(v.waterDay,1,a.day))&&(v.help===undefined||num(v.help,0,18))&&(v.wet?v.end>=v.start:!v.start&&!v.end))))no()
 }
 if(a.version>=2){
 if(!num(a.anchor,0,1e14)||!num(a.purse)||!num(a.delivered,0,10)||!checkMarket(a.market)||!checkLake(a.lake))no()
 const cash=x=>Number.isFinite(x)&&x>=0&&x<=1e10
 if(!dict(a.basis,cash)||!Array.isArray(a.soil)||a.soil.length!==(a.version===2?18:a.fields.length)||a.soil.some(n=>n!==null&&!num(n,0,11)))no()
 if(!Array.isArray(a.town)||a.town.length!==3||a.town.some(v=>!num(v,0,5)))no()
 if(!a.fields.every(v=>!v||(num(v.paid)&&typeof v.rotate==='boolean'))||!a.work.every(w=>cash(w.basis)&&num(w.n,1,5)))no()
 if(a.ship!==null&&(!obj(a.ship)||!num(a.ship.route,0,2)||!num(a.ship.start,0,1e14)||!num(a.ship.end,0,1e14)||!num(a.ship.reward)||!cash(a.ship.cost)||!num(a.ship.stars)||!num(a.ship.bonus,0,2)||!num(a.ship.captain,0,1e6)))no()
 if(!obj(a.ledger)||!num(a.ledger.income,0,1e14)||!num(a.ledger.outlay,0,1e14)||!Array.isArray(a.ledger.rows)||a.ledger.rows.length>40||!a.ledger.rows.every(o=>obj(o)&&num(o.at,0,1e14)&&num(o.delta,-1e10)&&typeof o.tag==='string'&&o.tag.length<=35))no()
 }
 if(typeof a.active!=='string'||!(a.owned[a.active]>0))no()
}

export function load(raw){
 let s=init()
 if(raw){
 let a=JSON.parse(raw)
 checkSave(a)
 for(const key of Object.keys(s))if(Object.hasOwn(a,key))s[key]=a[key]
 if(a.version===1){
   s.version=2;s.anchor=Date.now();s.elapsed=0;s.purse=s.coin;s.market=freshMarket();s.basis={};s.lake=freshLake()
   s.town=[0,0,0];s.ship=null;s.soil=Array(18).fill(null);s.delivered=0;s.ledger={income:0,outlay:0,rows:[]}
   for(const i of items)if(s.bag[i.id])s.basis[i.id]=i.id<12?crops[i.id].cost/2:i.value
   s.fields=s.fields.map(v=>!v?null:{...v,paid:crops[v.id].cost,rotate:false})
   s.work=s.work.map(w=>({...w,n:1,basis:items[w.id].value}))
   for(const o of s.orders)Object.assign(o,reward(o.needs))
 }
 if(a.version<3){
   s.version=3;s.page=0;s.tiers=Array(s.fields.length).fill(1);s.soil=s.soil.slice(0,s.fields.length)
   s.heroes={};s.teams={};s.carry={};s.dust=s.change=0;s.coop=false
   const t=Date.now()
   for(const v of s.fields)if(v){
    const f=Math.min(1,Math.max(0,(t-v.start)/Math.max(1,v.end-v.start)))
    v.wet=true;v.help=0;v.start=t-Math.round(f*crops[v.id].time*1000);v.end=v.start+crops[v.id].time*1000
   }
   for(const p of Object.values(s.pool))p.miss=Math.min(89,9*p.miss)
 }
 if(a.dayMs===undefined){
   // Bring legacy offline time up to date at its original rate, then keep the fractional hour.
   const legacyFestival=!!s.holiday[Math.floor((s.day-1)/5)]
   const oldDay=s.day
   advanceClock(s,Date.now(),OLD_DAY)
   s.elapsed=Math.floor(s.elapsed*DAY/OLD_DAY)
   if(legacyFestival&&Math.floor((s.day-1)/5)===Math.floor((oldDay-1)/5))s.holiday[calendar(s).festivalKey]=1
 }
 for(const a of s.fields)if(a?.wet)a.waterDay??=s.day
 s.welcomed=a.welcomed!==false
 if(!pals.some(p=>p.id===s.active))s.active=pals.find(p=>s.owned[p.id]>0).id
 }
 restoreLake(s);setup(s);advance(s)
 if(s.counts.cabin>2)throw Error('船舱数量无效')
 if(!s.orders.length)s.orders=[{who:7,needs:{0:2,1:2}},{who:2,needs:{2:3}},{who:12,needs:{12:1}}]
 for(let o of s.orders)if(!o.coin)Object.assign(o,reward(o.needs))
 return s
}
export function count(s,key,n=1){s.counts[key]=(s.counts[key]||0)+n
 if(['gift','feed','welcome'].includes(key))s.counts.daily_care=(s.counts.daily_care||0)+n
 if(['plant','order','fish','craft','voyages','harvest','gift'].includes(key))s.counts['daily_'+key]=(s.counts['daily_'+key]||0)+n
}
export function stat(s,key){
 if(key==='townSum')return s.town.reduce((x,y)=>x+y,0)
 if(key==='kinds')return crops.filter(c=>s.record[c.id]).length
 if(key==='friends')return pals.filter(c=>s.owned[c.id]).length
 return s.counts[key]||0
}
export function mission(s){
 let n=s.quest-missions.length
 if(n<0)return missions[s.quest]
 let template=missions[[12,5,6,0,7][n%5]],target=[6,4,10,24,4][n%5]
 return ['山谷委托 '+(n+1),['送出 6 份心愿单','取出 4 件成品','钓到 10 条鱼','收获 24 块田','送出 4 份礼物'][n%5],template[2],s.goal+target,120,7,template[6],'门前的风铃又响了，新一批委托送到了。']
}
export const pet=s=>pals.find(p=>p.id===s.active)||pals[0]
export const bondLv=(s,id)=>Math.min(5,Math.floor((s.bond[id]||0)/6)+1)
export const buff=(s,key)=>['trade','order'].includes(key)?perk(s,key):0
export const need=s=>38+(s.lv-1)*28+Math.floor((s.lv-1)**1.7*4)
export function exp(s,n){
 s.xp+=Math.round(n*(1+buff(s,'xp')/100))
 let gained=0
 while(s.xp>=need(s)){s.xp-=need(s);s.lv++;gained++;s.coin+=Math.min(75,25+s.lv*4);s.star+=3}
 return gained
}
export function advance(s,now=Date.now()){
 if(s.welcomed)walkers(s,now)
 for(const h of Object.values(s.heroes))settle(h,now)
 return advanceClock(s,now,DAY)
}
function advanceClock(s,now,period){
 const delta=Math.max(0,now-s.anchor)
 const total=s.elapsed+delta
 const days=Math.floor(total/period)
 s.elapsed=total%period
 s.anchor=Math.max(now,s.anchor)
 if(days>0){s.day+=days;s.roll=0;s.delivered=0;for(const key of Object.keys(s.counts))if(key.startsWith("daily_"))delete s.counts[key]}
 return days
}
export function cashEntry(s,tag){
 const delta=s.coin-s.purse
 if(!delta)return
 const ledger=s.ledger
 ledger.rows.unshift({at:Date.now(),delta,tag})
 ledger.rows.length=Math.min(40,ledger.rows.length)
 if(delta>0)ledger.income+=delta
 else ledger.outlay-=delta
 s.purse=s.coin
}
export const rank=(s,k)=>Math.min(4,Math.max(0,s.counts['seal_'+k]||0))
export const quota=s=>6+rank(s,'order')
export function stock(s,id,n=1,unit=0,source=''){
 const qty=s.bag[id]||0
 if(!items[id]||items[id].exclusive&&n>0&&source!=='friendship'||!Number.isSafeInteger(n)||qty+n<0||!Number.isFinite(unit)||unit<0)return false
 if(n>0){
  s.basis[id]=((s.basis[id]||0)*qty+unit*n)/(n+qty)
  if(source!=='buy'&&source!=='market')s.record[id]=(s.record[id]||0)+n
 }
 s.bag[id]=qty+n
 if(!s.bag[id])delete s.basis[id]
 return true
}
export const enough=(s,req)=>Object.entries(req).every(([id,n])=>(s.bag[id]||0)>=n)
export const consume=(s,req)=>{if(!enough(s,req))return false;for(let [id,n] of Object.entries(req))stock(s,id,-n);return true}
export function claimFestival(s){
 const {season,festivalKey}=calendar(s),[,id,n]=festivals[season]
 if(s.holiday[festivalKey]||!consume(s,{[id]:n}))return false
 s.holiday[festivalKey]=1;s.coin+=100;s.star+=8;exp(s,18)
 return true
}
export const materialCost=(s,req)=>Object.entries(req).reduce((v,[id,n])=>v+n*(s.basis[id]||0),0)
export const faceValue=req=>Object.entries(req).reduce((v,[id,n])=>v+n*items[id].value,0)
export const multiply=(req,t)=>Object.fromEntries(Object.entries(req).map(([k,n])=>[k,n*t]))
export function reward(needs){
 const val=faceValue(needs)
 return {coin:Math.ceil(val*1.07+4),xp:Math.min(65,8+Math.ceil(Math.sqrt(val)*.81)),star:Math.min(6,2+Math.floor(val/155))}
}
export function roll(s,k){
 const available=crops.filter(i=>i.level<=s.lv)
 const first=k===2?pick(recipes.filter(i=>i.level<=s.lv)):pick(available)
 const needs={[first.id]:k===2?1:2+Math.floor(Math.random()*3)}
 if(k===1)needs[pick([20,21,22,23])]=2
 else if(k===2&&s.lv>2)needs[pick(available).id]=2
 s.orders[k]={who:pick(pals).model,needs,...reward(needs)}
}
export const orderCoin=(s,o)=>Math.round(o.coin*(1+buff(s,'order')/100))

function stage(tile,now=Date.now()){return !tile?-1:!tile.wet?0:now>=tile.end?2:now-tile.start>(tile.end-tile.start)*.32?1:0}
const pageTiles=s=>s.fields.slice(s.page*18,s.page*18+18)
const scale=(s,area=s.fields.length)=>.12+.88*(6/area)**.30
function landPrice(s){
 const n=s.fields.length
 return Math.round(22+16*n**.91+1.55*n**1.05)
}
function expand(s){
 const price=landPrice(s)
 if(s.coin<price)return false
 s.coin-=price;s.page=Math.floor(s.fields.length/18)
 s.fields.push(null);s.tiers.push(1);s.soil.push(null);count(s,'expand');return true
}
function upgradePrice(s,i){return [0,68,128,235,395][s.tiers[i]]}
function improve(s,i){
 const price=upgradePrice(s,i)
 if(!price||s.coin<price||!Number.isInteger(i)||i<0||i>=s.fields.length)return false
 s.coin-=price;s.tiers[i]++;count(s,'improve');return true
}
function cost(s,i,area=s.fields.length){return Math.round(crops[i].value*(1.56+.19*(1-scale(s,area)))*(1-rank(s,'farm')*.02))}
export function expansionPlan(s,id){
 const area=s.fields.length+1,unit=cost(s,id,area),reserve=area*unit
 const after=s.coin-landPrice(s)
 return {area,unit,reserve,after,short:Math.max(0,reserve-after)}
}
function fee(s,i,n=1){return Math.max(1,Math.round(items[i].fee*(1-rank(s,'mill')*.06)*(1-perk(s,'fuel',duration(s,i,n))/100)))}
function duration(s,i,n=1){
 const sky=calendar(s).sky
 if(i>=12)return Math.max(1000,Math.ceil(1000*items[i].time*(sky==='cloud'?.8:1)*(1+.86*(n-1))))
 const speed={wind:.85,rain:.95,snow:1.08}[sky]??1
 return Math.min(3600000,Math.max(900000,Math.ceil(1000*items[i].time*speed*(1-s.up[0]*.02))))
}
function time(s,i,n=1){
 const ms=duration(s,i,n)
 return Math.max(i<12?900:1,Math.floor(ms/1000*(1-perk(s,i<12?'speed':'craft',ms)/100)))
}
function water(s,i,now=Date.now()){
 const a=s.fields[i];if(!a||a.wet)return false
 const ms=time(s,a.id)*1000,ids=team(s,'farm',duration(s,a.id))
 a.wet=true;a.waterDay=s.day;a.start=now;a.end=now+ms;a.help=perk(s,'yield',ms,ids)
 if(ids.length)a.helpers=support(s,ids,a.end,'speed',duration(s,a.id)-ms,a.help)
 work(s,'farm',ms,ids,now);count(s,'water');return true
}
export function plantingPlan(s,id){
 const unit=cost(s,id),empty=s.fields.filter(t=>!t).length
 const free=id===0&&empty===s.fields.length&&s.coin<unit
 const num=free?1:Math.min(empty,Math.floor(s.coin/unit))
 return {unit,empty,num,free,total:free?0:num*unit}
}
export function pantry(s,h){
 // Choose a cost-effective portion, counting only the nutrition that fits.
 const perPoint=id=>items[id].value/Math.max(.01,Math.min(meals[id],100-h.full))
 return Object.keys(meals).map(Number).filter(id=>s.bag[id]>0)
  .sort((a,b)=>perPoint(a)-perPoint(b)||a-b)
}
export function feed(s,k,id){
 if(!Number.isInteger(id)||!Object.hasOwn(meals,id)||!s.owned[k]||!pals.some(p=>p.id===k))return null
 const h=hero(s,k);settle(h)
 const amount=Math.min(meals[id],100-h.full)
 if(amount<1||!s.bag[id]||!stock(s,id,-1))return null
 h.full=Math.min(100,h.full+amount)
 count(s,'feed')
 return {amount}
}
export const returnChance=(bond,h)=>bond<18?0:h.dry>=7?1:bond>=24?.22:.12
export const souvenir=p=>p.set==='mail'?33:32
export function give(s,k,id){
 const p=pals.find(a=>a.id===k)
 if(!p||!s.owned[k]||!Number.isInteger(id)||!items[id]||items[id].exclusive||!s.bag[id])return null
 const h=hero(s,k);settle(h)
 const left=giftsLeft(h)
 if(!left||!stock(s,id,-1))return null
 h.gifts=4-left;h.giftDay=Math.max(h.giftDay,giftDate(h.at))
 const affection=id===p.fav?3:1,plus=Math.max(0,Math.min(24-(s.bond[k]||0),affection))
 const xp=hungry(h)?0:Math.min(affection*6,Math.max(0,levelXP(12)-Math.ceil(h.xp)))
 h.xp+=xp;s.bond[k]=(s.bond[k]||0)+plus;count(s,'gift')
 const chance=returnChance(s.bond[k],h),result={plus,xp}
 if(chance){
  if(Math.random()<chance){
   result.reward=souvenir(p)
   stock(s,result.reward,1,0,'friendship')
   count(s,'souvenir');h.dry=0
  }else h.dry++
 }
 return result
}
function sow(s,i,id){
 if(!crops[id]||s.fields[i]!==null||s.lv<crops[id].level)return false
 let c=cost(s,id);if(c>s.coin){if(id===0&&!s.fields.some(Boolean))c=0;else return false}
 s.coin-=c;s.fields[i]={id,start:0,end:0,wet:false,paid:c,rotate:s.soil[i]!=null&&s.soil[i]!==id}
 count(s,'plant');count(s,'seedCost',c);return true
}
function chance(s,a){
 return Math.min(85,s.up[3]*4+s.town[2]*3+(a.help??perk(s,'yield',duration(s,a.id)))+(a.rotate?12:0))
}
function forecast(s,a,tier=1){
 const k=scale(s),boost=chance(s,a)/100
 const climate=a.greenhouse?{local:true,percent:15,factor:1.15}:cropClimate(crops[a.id],a.waterDay??s.day)
 const qty=(1.55+.45*k+.105*(tier-1)+boost)*climate.factor
 const profit=crops[a.id].minutes*.40*k*(1+.125*(tier-1)+.65*boost+.035*rank(s,'farm'))
 return {qty,profit:profit*climate.factor,climate}
}
export function baskets(s){
 const target=s.counts.daily_area||s.fields.length
 const index=s.counts.daily_basket||0
 return {index,current:s.counts.daily_harvest||0,need:target*([1,2,3][index]||3),stars:[2,1,2][index]||0}
}
function harvest(s,i,direct=s.coop){
 const a=s.fields[i];if(stage(a)!==2)return null
 const c=crops[a.id],{qty,profit}=forecast(s,a,s.tiers[i])
 const total=(s.carry[a.id]||0)+qty,n=Math.floor(total+1e-9)
 s.carry[a.id]=Math.max(0,total-n)
 let paid=0
 if(direct){
  const sale=a.paid+profit*(.6+.4*n/qty)+s.change
  paid=Math.floor(sale);s.change=sale-paid;s.coin+=paid
  count(s,'coopGold',paid);count(s,'coopQty',n);s.record[a.id]=(s.record[a.id]||0)+n
 }else stock(s,a.id,n,a.paid/n)
 s.fields[i]=null;s.soil[i]=a.id;count(s,'harvest');if(n>=3)count(s,'bumper');if(a.rotate)count(s,'rotation')
 s.counts.daily_area??=s.fields.length
 const b=baskets(s)
 if(b.stars&&b.current>=b.need){s.star+=b.stars;count(s,'daily_basket');count(s,'basketStars',b.stars)}
 exp(s,Math.ceil(c.xp*scale(s)));return {id:c.id,n,paid}
}

export {stage,pageTiles,scale,landPrice,expand,upgradePrice,improve,cost,fee,time,water,sow,chance,forecast,harvest}
export function cook(s,i,n=1){
 const rec=items[i]
 if(!rec?.needs||!Number.isInteger(n)||n<1||n>5||s.work.length>=s.up[1]+1||s.lv<rec.level)return false
 const req=multiply(rec.needs,n),totalFee=fee(s,i,n)*n
 if(!enough(s,req)||s.coin<totalFee)return false
 const basis=(materialCost(s,req)+totalFee)/n
 const start=Date.now(),ms=time(s,i,n)*1000
 const base=duration(s,i,n),ids=team(s,'mill',base)
 const helpers=support(s,ids,start+ms,'craft',base-ms)
 work(s,'mill',ms,ids,start)
 consume(s,req);s.coin-=totalFee;count(s,'fuel',totalFee)
 s.work.push({id:i,start,end:start+ms,n,basis,helpers})
 return true
}
export function take(s,i){
 let o=s.work[i];if(!o||o.end>Date.now())return null
 let n=o.n||1
 stock(s,o.id,n,o.basis??items[o.id].value)
 count(s,'craft',n);exp(s,(8+items[o.id].level*2)*n);s.work.splice(i,1);return o
}
export function poolInfo(s,key){
 const def=series.find(x=>x.id===key),all=pals.filter(p=>p.set===key),rare=all.filter(p=>p.rare),common=all.filter(p=>!p.rare)
 let pity=s.pool[key]||{opened:0,miss:0,dup:0}
 const missing=all.filter(p=>!s.owned[p.id])
 return {def,all,rare,common,pity,missing}
}

// The 90-box guarantee is for any companion. Only the ordinary interval
// expands during soft pity. The hidden interval stays at 1% even at box 90.
const odds=pity=>pity.miss>=89?1:Math.min(.99,(6+6*Math.max(0,pity.miss-72))/100)
export function chances(s,key){
 const {pity,rare,common}=poolInfo(s,key)
 const hidden=rare.length ? .01 : 0
 return {hidden,normal:common.length?(rare.length?Math.round(odds(pity)*100-1)/100:pity.miss>=89?1:Math.min(.99,(5+6*Math.max(0,pity.miss-72))/100)):0}
}
function draw(s,key){
 const {def,all,pity,rare,common}=poolInfo(s,key)
 if(!def||s.star<def.price||!all.length)return null
 const {hidden,normal}=chances(s,key)
 s.star-=def.price;count(s,'draw')
 pity.opened++;s.pool[key]=pity
 const roll=Math.random(),secret=roll<hidden
 if(!secret&&roll>=Math.round((hidden+normal)*100)/100){
  pity.miss=Math.min(89,pity.miss+1)
  const u=Math.random(),dust=u<.04?8:u<.25?3:1
  s.dust+=dust;return {dust,set:key}
 }
 const grade=secret?rare:common,flag=secret?'rareGuarantee':'guarantee'
 const target=grade.find(p=>p.id===pity.focus)||grade.find(p=>!s.owned[p.id])||grade[0]
 const p=pity[flag]||grade.length===1||Math.random()<.5?target:pick(grade.filter(p=>p!==target))
 pity[flag]=p!==target;pity.miss=0
 const dupe=!!s.owned[p.id]
 s.owned[p.id]=(s.owned[p.id]||0)+1
 if(dupe){hero(s,p.id).extra+=3;pity.dup++}else hero(s,p.id)
 count(s,'hits');return {...p,dupe}
}

export {draw,odds}


import {work,team,perk,theme,effects} from './crew.js'
// 风铃谷集市。所有价格由真实时段决定，玩家自己的成交量只影响自己的卖出报价。
import {items,crops,recipes,fish} from './catalog.js'
import {buff,stock} from './logic.js'

const HALF_HOUR=1800000,PERIOD_LIMIT=18,HOLD_LIMIT=99,LOG_LIMIT=40,MAX_COUNT=1e10
const tiers=[[8,0],[16,8],[28,16],[44,24],[Infinity,32]]
const slotOf=t=>Math.floor(t/HALF_HOUR)
const num=(v,lo=0,hi=MAX_COUNT)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi
const moneyOk=v=>Number.isFinite(v)&&Math.abs(v)<=1e13
const round=n=>Math.round(n*100)/100
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const validId=id=>num(id,0,items.length-1)&&items[id]?.id===id
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const ownKeys=(o,names)=>plain(o)&&Object.keys(o).length===names.length&&names.every(k=>Object.hasOwn(o,k))
const units=(s,id)=>s.bag[id]||0
const basis=(s,id)=>s.basis?.[id]||0
const category=id=>items[id]?.needs?'food':id<crops.length||items[id]?.exclusive?'crop':'fish'
const labels={all:'全部',crop:'农作物',food:'工坊成品',fish:'水产'}

export const freshMarket=()=>({profit:0,book:{},log:[]})
export function checkMarket(m){
  if(!ownKeys(m,['profit','book','log'])||!moneyOk(m.profit)||!plain(m.book)||
     !Array.isArray(m.log)||m.log.length>LOG_LIMIT||Object.keys(m.book).length>items.length) return false
  for(const [k,v] of Object.entries(m.book)){
    if(!validId(+k)||String(+k)!==k||!Array.isArray(v)||v.length!==3||
       !num(v[0],0,1e9)||!num(v[1],0,44)||!num(v[2],0,PERIOD_LIMIT))return false
  }
  return m.log.every(o=>ownKeys(o,['at','id','side','n','amount','cost'])&&
    num(o.at,0,1e15)&&validId(o.id)&&['buy','sell'].includes(o.side)&&num(o.n,1)&&
    num(o.amount,1)&&moneyOk(o.cost)&&o.cost>=0&&
    (o.side!=='buy'||(o.n<=PERIOD_LIMIT&&o.cost===o.amount)))
}

// Smooth changes in supply over several hours, a small per-interval move
// and a common demand shock for one category. One reproducible timeline,
// shared by charts and order execution even when the app was closed.
function noise(seed,t){
  let x=Math.imul(t,0x9e3779b1)^Math.imul(seed+17,0x85ebca77)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/2147483648-1
}
function wave(seed,t,span){
  const x=(t+seed%span)/span,j=Math.floor(x),u=x-j
  return noise(seed,j)+(noise(seed,j+1)-noise(seed,j))*u*u*(3-2*u)
}
const events=[
  ['crop','果蔬团购','小镇食堂加订蔬果',18],
  ['food','午茶派对','茶屋预订更多点心',19],
  ['fish','河畔宴席','餐厅急收新鲜鱼获',21],
  ['crop','丰收车队','邻村送来了大批蔬果',-16],
  ['food','烘焙日','各家工坊都有余货',-15],
  ['fish','渔船归港','鱼摊供货充足',-18]
]
const demand=t=>events[Math.floor((noise(119,Math.floor(t/2))+1)*events.length/2)]
function index(id,t){
  const [sector,,,shock]=demand(t)
  const move=1+.295*wave(1000+id,t,9)+.149*wave(2000+id,t,3)+.060*noise(id+42,t)
  return clamp(Math.round(move*(category(id)===sector?100+shock:100)*100),5200,16200)
}
const base=(id,t)=>items[id].value*index(id,t)/10000
export function change(s,id,at=Date.now()){
  if(!validId(+id))return 0
  const t=slotOf(at)
  return Math.round((index(+id,t)/index(+id,t-1)-1)*1000)/10||0
}
function bonus(s){
  return clamp(s.up?.[2]||0,0,3)*3+clamp(buff(s,'trade')||0,0,18)+clamp(s.town?.[1]||0,0,5)
}
const absorption=(s,id)=>id<12?Math.min(44,12+Math.floor(Math.max(0,(s.fields?.length||6)-6)*.35)):12
function activity(s,id,t){
  const [when,load,bought]=s.market?.book?.[id]||[t,0,0]
  return {load:Math.max(0,load-Math.max(0,t-when)*absorption(s,id)),bought:when===t?bought:0,when}
}
function quota(id){
  if(items[id]?.exclusive)return 0
  if(category(id)==='fish')return id<24?4:0
  if(category(id)==='food')return items[id].level<=4?2:0
  return 8
}
function allowance(s,id,t){
  let total=0
  for(const [when,,n] of Object.values(s.market?.book||{}))if(when===t)total+=n
  const left=Math.max(0,PERIOD_LIMIT-total),limit=quota(id)
  const remaining=Math.max(0,limit-activity(s,id,t).bought)
  const room=Math.max(0,HOLD_LIMIT-units(s,id))
  return {left,remaining,limit,room,max:Math.min(room,left,remaining)}
}
function available(s,id){
  return quota(id)>0&&s.lv>=(items[id].level||1)
}
// At least +22% is always above 88% × 132%, even before pressure. Round asks
// upward and bids downward per unit so splitting trades creates no profit.
const premium=s=>25-Math.ceil(perk(s,'trade')/3)
export function ask(s,id,at=Date.now()){
  id=+id
  if(!validId(id)||!available(s,id))return 0
  return Math.ceil(items[id].value*index(id,slotOf(at))*(100+premium(s))/1e6)
}
function sale(s,id,n,t){
  const active=activity(s,id,t),lift=bonus(s)
  const raw=items[id].value*index(id,t)*(100+lift)*88
  const bid=loss=>Math.max(1,Math.floor(raw*(100-loss)/1e10))
  const normal=bid(0)
  let skip=active.load,left=n,net=0,first=null,last=0
  for(const [limit,loss] of tiers){
    if(skip>=limit)continue
    const step=Math.min(left,limit-skip)
    first??=loss;last=loss
    net+=step*bid(loss);left-=step;skip+=step
    if(!left)break
  }
  return {net,discount:n*normal-net,first,last,lift,load:active.load}
}
export function price(s,id,at=Date.now()){
  return validId(+id)?sale(s,+id,1,slotOf(at)).net:0
}
export function quote(s,id,n,side,at=Date.now()){
  const t=slotOf(at),a=activity(s,id,t),caps=allowance(s,id,t)
  const buy=side==='buy',unit=ask(s,id,at)
  const saleData=sale(s,id,n,t),amount=buy?n*unit:saleData.net
  // Difference of inventory valuations accounts for the last cent of any
  // fractional weighted cost even when the player splits a sale.
  const cost=buy?amount:round(round(basis(s,id)*units(s,id))-round(basis(s,id)*(units(s,id)-n)))
  const budget=unit?Math.floor(s.coin/unit):0
  const max=buy?Math.min(caps.max,budget):units(s,id)
  let why=''
  if(a.when>t)why='请检查设备时间，当前时间早于上次成交'
  else if(buy){
    if(!caps.limit)why=items[id].exclusive?'仅由亲密 Lv.4 以上伙伴回赠，集市只收购':category(id)==='fish'?'稀有水产只接受卖出，可到池塘垂钓':'高级成品只接受卖出，可到工坊制作'
    else if(!unit)why='农场 Lv. '+items[id].level+' 解锁进货'
    else if(n>caps.room)why='进货后单品库存上限为 '+HOLD_LIMIT+' 份'
    else if(n>caps.left)why='本期全场进货额度只剩 '+caps.left+' 份'
    else if(n>caps.remaining)why='本期该商品还可进货 '+caps.remaining+' 份'
    else if(n>budget)why='金币不足，还差 '+fmt(amount-s.coin)+' 枚'
  }else if(n>units(s,id))why='库存不足，先准备一些'+items[id].name
  if(!num(amount,0)||!moneyOk(cost)||!num(s.coin+(buy?-amount:amount)))why=why||'请减小本次交易数量'
  return {t,a,caps,unit,saleData,amount,max,cost,profit:buy?0:round(amount-cost),why}
}

const yes=(msg='')=>({ok:true,msg})
const no=msg=>({ok:false,msg})
const reset=()=>({id:-1,side:'sell',qty:1,group:'all',sort:0,hours:6,scope:'all'})
function state(info){return info.exchange||(info.exchange=reset())}
export function marketAction(s,cmd,info={},auction=0,caster=null){
  const [prefix,op,key,quantity,period,amount]=String(cmd).split(':')
  if(prefix!=='ex')return no('交易指令无效')
  const ui=state(info),id=+key,n=+quantity
  if(op==='group'&&Object.hasOwn(labels,key)){ui.group=key;return yes()}
  if(op==='sort'){ui.sort=(ui.sort+1)%3;return yes()}
  if(op==='scope'&&['all','held'].includes(key)){ui.scope=key;ui.group='all';return yes()}
  if(op==='range'&&[6,24].includes(id)){ui.hours=id;return yes()}
  if(!validId(id))return no('请选择商品')
  if(op==='side'&&['buy','sell'].includes(quantity)){ui.id=id;ui.side=quantity;ui.qty=1;return yes()}
  if(op==='qty'&&num(n,1)){ui.id=id;ui.qty=n;return yes()}
  if(!['buy','sell'].includes(op)||!num(n,1))return no('数量必须是正整数')
  const at=Date.now(),q=quote(s,id,n,op,at),m=s.market
  if(auction&&op==='sell'&&n===1){
    const extra=Math.min(120,Math.round(q.amount*auction/100))
    q.amount+=extra;q.profit=round(q.profit+extra)
    if(!num(s.coin+q.amount))return no('金币余额已达上限')
  }
  if(+period!==q.t||+amount!==q.amount)return no('报价已更新，请核对净额后重新确认')
  if(q.why)return no(q.why)
  const buy=op==='buy'
  const inTotal=(s.counts.marketIn||0)+(buy?0:q.amount)
  const outTotal=(s.counts.marketOut||0)+(buy?q.amount:0)
  const sold=(s.counts.sold||0)+(buy?0:n)
  const profit=round(m.profit+q.profit)
  if(![inTotal,outTotal,sold].every(v=>num(v))||!moneyOk(profit))return no('交易记录已达到存档上限')
  if((buy?stock(s,id,n,q.unit,'buy'):stock(s,id,-n))===false)return no('库存刚刚发生变化，请核对数量')
  work(s,'market',0,caster?team(s,'market').filter(k=>k!==caster):null)
  s.coin+=buy?-q.amount:q.amount
  Object.assign(s.counts,{marketIn:inTotal,marketOut:outTotal,sold})
  m.profit=profit
  m.book[id]=[q.t,Math.min(44,q.a.load+(buy?0:n)),q.a.bought+(buy?n:0)]
  m.log.unshift({at,id,side:op,n,amount:q.amount,cost:q.cost})
  if(m.log.length>LOG_LIMIT)m.log.length=LOG_LIMIT
  ui.qty=1
  return yes((buy?'买入':'卖出')+items[id].name+' × '+fmt(n)+'　'+(buy?'支出 ':'到手 ')+fmt(q.amount)+' 金币')
}

// Everything below is a stateless panel renderer except the user's last tab
// and quantity, held in the existing UI info rather than in their save file.
const fmt=n=>round(n).toLocaleString('zh-CN',{maximumFractionDigits:2})
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n))
const clock=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
const stamp=t=>new Date(t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})+' '+clock(t)
const cls=n=>n>0?'ex-rise':n<0?'ex-fall':'ex-flat'
const trend=n=>`<span class="ex-trend ${cls(n)}">${signed(n)}%</span>`
const gain=n=>`<b class="${n>0?'ex-plus':n<0?'ex-minus':''}">${signed(n)}</b>`
const ico=(key,cl='')=>`<img class="${cl}" src="${window.ART[key]||''}" alt="">`
const pic=id=>ico(items[id].img,'ex-pic')
const coin=n=>`<span class="ex-coin">${ico('icons8')}${fmt(n)}</span>`
const action=(a,text,cl='',disabled=false)=>`<button type="button" class="${cl}" data-a="${a}" ${disabled?'disabled':''}>${text}</button>`
const toggle=(a,text,current,disabled=false)=>`<button class="ex-tab" type="button" data-a="${a}" aria-pressed="${current}" ${disabled?'disabled':''}>${text}</button>`
const icon=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`
const back=()=>action('market',icon('M10 5l-7 7 7 7M3 12h18')+'全部行情','ex-link')
const ledger=()=>action('market:log',icon('M4 3h16v18H4zM9 3v18m4-12h3m-3 5h3')+'交易簿','ex-link')
function countdown(at){
  const until=(slotOf(at)+1)*HALF_HOUR,r=Math.ceil((until-at)/1000)
  return `<span class="ex-clock">${icon('M12 7v6l4 2m6-3a10 10 0 1 1-20 0 10 10 0 0 1 20 0')}<span data-end="${until}">${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}</span> 后更新</span>`
}
function graph(id,t,hours=6,small=false){
  const count=2*hours+1,points=Array.from({length:count},(_,i)=>base(id,t+i-count+1))
  const hi=Math.max(...points),lo=Math.min(...points),range=Math.max(hi-lo,.01)
  const w=small?90:303,h=small?24:92
  const coords=points.map((v,i)=>[+(w*i/(count-1)+4).toFixed(1),+(4+h*(hi-v)/range).toFixed(1)])
  const [x,y]=coords.at(-1)
  const path='M'+coords.map(p=>p.join(',')).join(' L')
  const stroke=cls(points.at(-1)-points.at(-2))
  if(small)return `<svg class="ex-spark ${stroke}" viewBox="0 0 98 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" d="${path}"/><circle cx="${x}" cy="${y}" r="3.4" fill="currentColor"/></svg>`
  const labels=[0,.5,1].map(v=>`<path stroke="#e8cba1" stroke-width=".85" stroke-dasharray="4 4" d="M4 ${4+h*v}H307"/><text x="313" y="${8+h*v}">${fmt(hi-range*v)}</text>`).join('')
  return `<svg viewBox="0 -4 369 127" class="ex-graph ${stroke}" role="img" aria-label="近${hours}小时，最高 ${fmt(hi)}，最低 ${fmt(lo)}，最新 ${fmt(points.at(-1))}">
    <defs><linearGradient id="market-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="100%" stop-color="currentColor" stop-opacity=".025"/></linearGradient></defs>
    ${labels}<path d="${path}V97H4Z" fill="url(#market-fill)"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x}" cy="${y}" r="4.2" stroke="#fffdf1" stroke-width="1.5" fill="currentColor"/>
    <text x="4" y="116">${clock((t-hours*2)*HALF_HOUR)}</text><text x="155" y="116" text-anchor="middle">${clock((t-hours)*HALF_HOUR)}</text><text x="307" y="116" text-anchor="end">${clock(t*HALF_HOUR)}</text>
  </svg>`
}

function overview(s,ui,t,at){
  const [sector,title,why,impact]=demand(t)
  const holdings=items.filter(i=>units(s,i.id)>0)
  if(!holdings.length)ui.scope='all'
  const held=ui.scope==='held'
  const list=(held?holdings:items).filter(i=>ui.group==='all'||category(i.id)===ui.group).map(i=>{
    const id=i.id
    return {id,owned:units(s,id),move:change(s,id,at),buy:ask(s,id,at),sell:price(s,id,at)}
  })
  const score=i=>i.owned?2:i.buy?1:0
  list.sort((a,b)=>ui.sort?(ui.sort===1?b.move-a.move:a.move-b.move):
    score(b)-score(a)||Number(category(b.id)===sector)-Number(category(a.id)===sector)||a.id-b.id)
  const nav=`<div class="ex-nav"><div class="ex-segment">
    ${toggle('ex:scope:all','全部行情',!held)}${toggle('ex:scope:held','持仓 '+holdings.length,held,!holdings.length)}
    </div><button data-a="stand" class="act tiny gold">摆摊</button>${ledger()}</div>`
  const quick=held?portfolio(s,t,holdings):`<div class="ex-message">
    ${ico({crop:'foods1',food:'foods15',fish:'extra1'}[sector],'ex-art')}
    <div><strong>${title}</strong> <b class="${cls(impact)}">${labels[sector]} ${signed(impact)}%</b>
    <p>${why}，影响已计入行情。</p></div>${countdown(at)}</div>`
  const categories=`<div class="ex-sticky"><div class="ex-filters">${Object.entries(labels).map(([k,label])=>
    toggle('ex:group:'+k,k==='food'?'工坊':label,ui.group===k)).join('')}
    ${action('ex:sort',icon('M4 6h10M4 12h7M4 18h4M18 5v14m-4-4 4 4 4-4')+['默认','涨幅','跌幅'][ui.sort],'ex-sort')}
  </div>${!list.length?'':`<div class="ex-row ex-label"><span>商品</span><span class="ex-spark">近 6 小时</span><span>本期涨跌</span><span>卖出净价</span><span>买入价</span><span></span></div>`}</div>`
  const rows=list.map(({id,owned,move,buy,sell})=>{
    const i=items[id],label=buy?fmt(buy):quota(id)?'Lv.'+i.level:'只收'
    return action('market:'+id,`
      <span class="ex-item">${pic(id)}<span>${i.name}<small>库存 ${fmt(owned)}</small></span></span>
      ${graph(id,t,6,true)}${trend(move)}<b class="ex-bid">${fmt(sell)}</b>
      <b class="${buy?'ex-offer':'ex-note'}">${label}</b>${icon('M9 5l7 7-7 7')}`,'ex-row'+(owned?' ex-stock':''))
  }).join('')
  return nav+quick+categories+(rows?`<div class="ex-table ex-prices">${rows}</div>`:`<div class="ex-empty">${ico('icons3')}<p>这里还没有库存</p>${action('ex:scope:all','查看全部行情','act mild tiny')}</div>`)+
    `<p class="ex-help">点击商品查看走势与交易。报价按每份计算，卖出净价已含加成、服务费及当前抛压。每半小时按设备时间更新。</p>`
}

function portfolio(s,t,holdings){
  const value=holdings.reduce((v,i)=>v+sale(s,i.id,units(s,i.id),t).net,0)
  const cost=holdings.reduce((v,i)=>v+basis(s,i.id)*units(s,i.id),0)
  return `<section class="ex-summary">
    <div><small>持仓成本</small><b>${fmt(cost)}</b></div>
    <div><small>全卖可得</small><b>${fmt(value)}</b></div>
    <div><small>预计盈亏</small>${gain(round(value-cost))}</div>
  </section>`
}

function product(s,id,ui,t,at){
  const i=items[id],owned=units(s,id),unit=ask(s,id,at)
  if(ui.id!==id){ui.id=id;ui.side=owned||!unit?'sell':'buy';ui.qty=1}
  const buy=ui.side==='buy',n=ui.qty,q=quote(s,id,n,ui.side,at)
  const {max,amount,cost,profit,why,caps,saleData:g}=q
  const pressure=g.first===g.last?g.first+'%':g.first+'% 至 '+g.last+'%'
  const rate=change(s,id,at)
  const [sector,story,,shock]=demand(t)
  const note=category(id)===sector?`${story} · ${signed(shock)}%`:'需求平稳'
  const view=`<div class="ex-panel ex-chart">
    <div class="ex-product">${pic(id)}
      <div><h3>${i.name}</h3><small>${note}</small></div>
      <div class="ex-value"><small>参考价 · 较上期</small><strong>${fmt(base(id,t))}</strong>${trend(rate)}</div>
    </div>
    <div class="ex-nav ex-period"><small>参考价走势</small><div class="ex-segment">
      ${[6,24].map(h=>toggle('ex:range:'+h,h+' 小时',ui.hours===h)).join('')}
    </div></div>
    ${graph(id,t,ui.hours)}
    <div class="ex-divider"></div>
    <div class="ex-pos"><span>库存 <b>${fmt(owned)}</b> 份</span><span>每份成本 <b>${owned?fmt(basis(s,id)):'—'}</b></span></div>
  </div>`
  const step=(text,count,disabled=false)=>action('ex:qty:'+id+':'+Math.max(1,count),text,'ex-step',disabled)
  const qty=`<div class="ex-nav ex-qhead"><b>交易数量</b><small>${buy?'可买':'可卖'} ${fmt(max)} 份</small></div>
    <div class="ex-qty">${step('−',n-1,n<=1)}<b>${fmt(n)}</b>${step('+',n+1,n>=max)}${step('+5',Math.min(n+5,max),n>=max)}${step('一半',Math.floor(max/2),max<2)}${step('最大',max,!max)}</div>`
  const desc=buy?
    `<span>进货含 ${premium(s)}% 溢价，每份向上取整。</span><span>本期单品剩 ${caps.remaining}/${caps.limit} 份，全场剩 ${caps.left}/${PERIOD_LIMIT} 份。</span>`:
    `<span>售价加成 +${g.lift}%　服务费 12%</span><span>本单抛压 ${pressure} · 少收 ${fmt(g.discount)} 金币</span>`
  const summary=`<div class="ex-ticket">
    <div class="ex-pos"><small>${buy?'本单支出':'本单到手'}</small>${coin(amount)}</div>
    <div class="ex-pos ex-pnl">${buy?
      `<span>买后余额</span><b>${fmt(s.coin-amount)}</b>`:
      `<span>成本 ${fmt(cost)}</span><span>盈亏 ${gain(profit)}</span>`}
    </div>
  </div>`
  const purchase=unit?`${fmt(unit)} / 份`:quota(id)?'Lv.'+i.level+' 解锁':i.exclusive?'仅来自亲密回礼':'暂不供应'
  const act=`<section class="ex-panel ex-deal">
    <div class="ex-side">
      ${toggle('ex:side:'+id+':sell','卖出<b>'+fmt(price(s,id,at))+' / 份</b>',!buy)}
      ${toggle('ex:side:'+id+':buy','买入<b>'+purchase+'</b>',buy)}
    </div>
    ${qty}
    <div class="ex-detail">${desc}</div>
    ${!buy||unit?summary:''}
    ${why?'<p class="ex-warn">'+why+'</p>':''}
    ${action(['ex',ui.side,id,n,t,amount].join(':'),'确认'+(buy?'买入':'卖出')+' '+fmt(n)+' 份','act full '+(buy?'gold':''),!!why)}
  </section>`
  return `<div class="ex-nav">${back()}${countdown(at)}${ledger()}</div><div class="ex-trade">${view}${act}</div>
    <p class="ex-help">${buy?
     '买入后立即卖出会亏损，行情也可能继续下跌。每期补货，单品进货后最多持有 99 份，自产不受此限。':
     '同一商品连续卖出会压低价格，拆单也会累计。每半小时消化积压，农产品消化量随土地增加。'}
    </p>
    <details class="ex-help ex-rules"><summary>价格与盈亏怎么算？</summary>
      <p>参考价随供需变化，每半小时更新一次，在基础价值的 52% 到 162% 之间波动。图中显示扣费前的参考价。</p>
      <p>卖出时先叠加招牌、伙伴和小镇加成，再扣 12% 服务费和抛压折价，每份向下取整，最低 1 金币。买入按参考价加 ${premium(s)}%，每份向上取整。</p>
      <p>当前积压 ${g.load} 份，上限 44 份。前 8 份原价，第 9、17、29、45 份起分别折价 8%、16%、24%、32%。每到整点和半点，积压减少 ${absorption(s,id)} 份。</p>
      <p>新入库物品按数量加权计算平均成本。卖出时，净收入减去所售商品的成本即为已实现盈亏。金额最多显示两位小数。</p>
    </details>`
}

function journal(s){
  const m=s.market,records=m.log
  return `<div class="ex-nav">${back()}<small>保留最近 ${LOG_LIMIT} 笔成交</small></div>
    <section class="ex-summary">
      <div><small>累计卖出净额</small><b>${fmt(s.counts.marketIn||0)}</b></div>
      <div><small>累计采购支出</small><b>${fmt(s.counts.marketOut||0)}</b></div>
      <div><small>已实现盈亏</small>${gain(m.profit)}</div>
    </section>
    <p class="ex-help">采购时计入库存成本，卖出时再计算盈亏。心愿单、赠礼和工坊领料不计入集市成交。</p>
    ${!records.length?`<div class="ex-empty">${ico('icons4')}<p>第一笔成交会记在这里</p>${action('market','去看行情','act tiny mild')}</div>`:
     `<div class="ex-table">${records.map(o=>{
      const buy=o.side==='buy'
      return action('market:'+o.id,`
        <span class="ex-item">${pic(o.id)}<span>${items[o.id].name}<small>${stamp(o.at)}</small></span></span>
        <span>${buy?'买入':'卖出'} × ${fmt(o.n)}<small>${buy?'每份':'总成本'} ${fmt(buy?o.cost/o.n:o.cost)}</small></span>
        <span>${gain(buy?-o.amount:o.amount)}<small>${buy?'计入库存':'盈亏 '+signed(round(o.amount-o.cost))}</small></span>`,'ex-logrow')
     }).join('')}</div>`}`
}

export function marketView(s,key='',info={}){
  const at=Date.now(),t=slotOf(at),ui=state(info),k=String(key??'').replace(/^market:?/,'')
  const page=k==='log'?'log':/^\d+$/.test(k)&&validId(+k)?'item':'list'
  if(page==='list'&&ui.page!=='list')Object.assign(ui,reset(),{scope:k==='held'?'held':'all'})
  ui.page=page
  const inside=page==='item'?product(s,+k,ui,t,at):page==='log'?journal(s):overview(s,ui,t,at)
  return `<div class="exchange ex-page-${page}" data-ex-end="${(t+1)*HALF_HOUR}">${inside}</div>`
}

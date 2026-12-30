import {PAGE_SIZE} from './logic.js'
import {work,team,perk,theme,effects,support} from './crew.js'
import {forecast,seasons} from './logic.js'
import {items,recipes,crops,pals,meals} from './catalog.js'
import {pet,exp,bondLv,count,consume,price,enough,stat,rank,fee,quota,cost,time,stage,calendar,materialCost,faceValue,multiply,DAY} from './logic.js'
import {change,ask} from './exchange.js'
import {img,art,fmt,esc,svg,rem} from './views.js'

const BTN=(a,x,cl='',off=false)=>`<button class="act ${cl}" data-a="${a}" ${off?'disabled':''}>${x}</button>`
const line=(s,c='')=>`<div class="gline ${c}">${s}</div>`
const label=(name,val)=>`<div><small>${name}</small><b>${val}</b></div>`
const caps=(list,k,a)=>`<div class="tabs vtabs">${list.map(([id,n])=>BTN(a+':'+id,n,k===id?'tiny gold':'tiny mild')).join('')}</div>`
const mini=(a,l,off=false)=>BTN(a,l,'tiny mild',off)
const coin=n=>`<span class="money">${img(8)}${n.toLocaleString('zh-CN')}</span>`
const integer=v=>Math.round(v*100)/100
const plus=n=>`<span class="${n>=0?'revenue':'loss'}">${n>0?'+':''}${integer(n)}</span>`
const hold=(s,req)=>`<div class="gitems">${Object.entries(req).map(([k,n])=>`<button data-a="market:${k}" class="${(s.bag[k]||0)<n?'lack':''}">${img(items[k].img)}${items[k].name} ${s.bag[k]||0}/${n}</button>`).join('')}</div>`
const bar=(n,d)=>`<div class="bar"><i style="width:${Math.min(100,100*n/d)}%"></i></div>`
const sg=(i,n,description,a)=>`<button class="shopShortcut" data-a="${a}">${img(i)}<div><strong>${n}</strong><small>${description}</small></div>${svg('right')}</button>`
const LEVELS=[
 ['farm','田园种植师',0,'harvest','收获田地',[6,36,130,380],'每级减少 2% 种子费'],
 ['order','心愿邮差',5,'order','交付订单',[2,12,42,108],'每级增加 1 份当日订单额度'],
 ['mill','点心师傅',11,'craft','取出工坊产品',[2,15,56,155],'每级减少 6% 加工费'],
 ['skipper','远航船长','extra15','voyages','完成航运',[2,10,30,66],'每级增加 3% 航运货款'],
 ['angler','河岸钓手',13,'fish','成功钓到鱼',[6,32,100,320],'每级减少 5% 运费'],
 ['friend','山谷知己','piro6','gift','送出礼物',[3,12,32,72],'每级增加 1 颗访客回礼心星']
]
const skillFees=[95,460,1420,3910]
const dailies=s=>[
 ['plant','播下种子',4,'seed',1],['fish','钓到小鱼',4,'fish',1],
 [s.day%2?'order':'care',s.day%2?'交付心愿单':'送礼、喂养或招待来客',2,s.day%2?'orders':'pals',1],
 [s.day%3?'craft':'voyages',s.day%3?'取出工坊成品':'完成航运',s.day%3?2:1,s.day%3?'mill':'sail',2]
]
const rewardReady=s=>dailies(s).some(([key,,n],i)=>!s.counts['daily_award'+i]&&s.counts['daily_'+key]>=n)
const shipReady=s=>s.ship&&Date.now()>=s.ship.end
function dashboard(s,key,info){
 const town=stat(s,'townSum')
 if(key==='book')return ledger(s)
 if(key==='stamps')return licenses(s)
 const rise=items.filter(p=>p.level<=s.lv||p.id>=20&&p.id<26).map(a=>[a,change(s,a.id)]).sort((a,b)=>b[1]-a[1])
 const goods=[rise[0],rise[1],rise[rise.length-1]]
 const stockCount=Object.values(s.bag).reduce((a,b)=>a+b,0)
 return `<div class="gcol">
 <div class="gbanner"><div><small>第 ${s.day} 天 · ${s.lv<4?'见习农场主':s.lv<8?'山谷商人':'风铃谷大掌柜'}</small><h2>${esc(s.name)}</h2><div class="gcompact">共建 ${town}/15　·　库存 ${stockCount} 份　·　船印 ${s.counts.stamps||0}</div></div>${img(pet(s).img)}</div>
 <div class="gxpair">
 ${sg('extra15','远航货栈',s.ship?shipReady(s)?'已归港，领取货款':`归港还需 ${rem(s.ship.end)}`:'运鱼、粮食或礼篮换船印','sail')}
 ${sg(12,'风铃镇共建',`码头 ${s.town[0]}　商会 ${s.town[1]}　温室 ${s.town[2]}`,'town')}
 ${sg(7,'职业执照',`已获得 ${LEVELS.reduce((v,[k])=>v+rank(s,k),0)} / 24 枚徽章`,'guild:stamps')}
 ${sg(8,'收支账本',`累计现金流 ${plus(s.ledger.income-s.ledger.outlay)}`,'guild:book')}
 </div>
 ${line('<b>半小时行情</b>'+BTN('stand','限时摆摊 · '+(2-(s.counts.daily_stall||0))+' 次','tiny gold')+mini('market','交易大厅'))}
 <div class="gmetrics gtrade">${goods.map(([a,v])=>`<button data-a="market:${a.id}">${img(a.img)}${label(a.name,plus(v)+'%')}</button>`).join('')}</div>
 ${line(`<b>当班清单</b><small>还剩 ${rem(s.anchor+DAY-s.elapsed)} · 完成后领心星</small>`)}
 <div class="gxpair">${dailies(s).map(([k,t,n,a,x],i)=>{
   const v=s.counts['daily_'+k]||0,done=s.counts['daily_award'+i]
   return `<div class="paper taskbox">${line(`<b>${t}</b><small>${Math.min(n,v)}/${n}</small>`)}${bar(v,n)}
   ${line(`<span>${img(9)} ×${x}　${8+x} 经验</span>`+BTN(v>=n?'guildact:daily:'+i:a,done?'已领':v>=n?'领取':'前往',v>=n?'tiny gold':'tiny mild',done))}</div>`
 }).join('')}</div></div>`
}
function licenses(s){
 return `<div class="gcol">${line(mini('guild','回经营厅')+'<small>满足条件后缴纳学费，特长永久生效</small>')}
 <div class="gxpair">${LEVELS.map(([k,n,image,field,label,targets,desc])=>{
    const r=rank(s,k),v=stat(s,field),goal=targets[Math.min(r,3)]
    return `<div class="paper skillTicket">${line(`<div class="row">${img(image)}<b>${n}</b></div><strong>${'★'.repeat(r)}${'☆'.repeat(4-r)}</strong>`)}<p>${desc}</p>${bar(v,goal)}${line(`<small>${label} ${v}/${goal}</small>`+BTN('guildact:seal:'+k,r>=4?'已满级':coin(skillFees[r])+' 进修','tiny gold',r>=4||v<goal||s.coin<skillFees[r]))}</div>`
 }).join('')}</div></div>`
}
function ledger(s){
 const l=s.ledger
 return `<div class="gcol">${line(mini('guild','回经营厅')+mini('market:log','集市成交明细'))}
 <div class="gmetrics">${label('累计现金流入',l.income)}${label('累计现金流出',l.outlay)}${label('净现金流',plus(l.income-l.outlay))}</div>
 <div class="gmetrics">${label('种子投入',s.counts.seedCost||0)}${label('工坊加工费',s.counts.fuel||0)}${label('集市已实现盈亏',plus(s.market.profit))}</div>
 <p class="hint">现金流按余额变化计算，包含升级奖励。集市盈亏仅统计已出售货物，扣除实际入库均价，和现金流分别核算。</p>
 <div class="paper">${line('<b>最近 40 笔</b><small>时间及金额</small>')}${l.rows.map(r=>line(`<span>${esc(r.tag)}</span><small>${new Date(r.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small><b>${plus(r.delta)}</b>`,'entry')).join('')||'<p class="hint">你的第一笔收支将记录在这里。</p>'}</div></div>`
}
function guildAction(s,cmd){
 const [,op,k]=cmd.split(':')
 if(op==='seal'){
  let def=LEVELS.find(([name])=>name===k),r=rank(s,k)
  if(!def||r>=4||stat(s,def[3])<def[5][r]||s.coin<skillFees[r])return false
  s.coin-=skillFees[r];count(s,'seal_'+k);s.star+=r+1
  return def[1]+'升到 '+(r+1)+' 级 · 心星 +'+(r+1)
 }
 if(op==='daily'){
  if(!Number.isInteger(+k)||String(+k)!==k)return false
  const task=dailies(s)[+k]
  if(!task||!(s.counts['daily_'+task[0]]>=task[2])||s.counts['daily_award'+k])return false
  count(s,'daily_award'+k);s.star+=task[4];exp(s,8+task[4])
  return '完成当班清单 · 心星 +'+task[4]
 }
 return false
}

const ports=[
 ['河湾早市',1,180,16,1,[[[20,4]],[[21,3]],[[0,2],[2,2]],[[13,1]]]],
 ['灯塔小镇',2,2700,48,3,[[[20,8],[21,4]],[[12,1],[13,1]],[[27,1],[26,1]],[[4,3],[1,3]]]],
 ['极光群岛',4,14400,155,8,[[[20,16],[23,4],[28,1]],[[16,1],[17,1]],[[30,2],[24,1]],[[25,1],[31,1]]]]
]
const situations=['遇到逆风','平安到港','赶上庆典']
function plan(s,i,info){
 const [name,lv,seconds,toll,stamps,options]=ports[i]
 const route=info.itinerary?.[i]||0, batch=Math.min(1+(s.counts.cabin||0),info.freight||1,3)
 const req=multiply(Object.fromEntries(options[route]),batch)
 const value=faceValue(req)
 const freight=Math.ceil(toll*batch*(1-.05*rank(s,'angler')))
 const standard=1.14+i*.08+.03*rank(s,'skipper')
 const per=standard+perk(s,'sail',seconds*1000)/100
 const income=Math.round(value*per+toll*batch*.52)
 const bad=['rain','snow'].includes(calendar(s).sky)?25:15
 const premium=Math.ceil(income*.085)
 const insured=!!info.cover
 const charge=freight+(insured?premium:0)
 const sum=integer(charge+materialCost(s,req))
 const outcomes=v=>[Math.floor(v*(insured?.94:.58)),v,Math.round(v*1.34)]
 const quotes=outcomes(income),baseQuotes=outcomes(Math.round(value*standard+toll*batch*.52))
 return {i,name,lv,seconds,req,stamps,options,route,freight,premium,charge,insured,sum,quotes,baseQuotes,bad,batch}
}
function sail(s,key,info){
 const v=s.ship,tier=s.counts.cabin||0,upgrade=[850,2850][tier],needed=[5,20][tier]
 if(v){
   const mate=pals.find(p=>p.model===v.captain)||{name:"船员",img:"extra15"},ready=shipReady(s)
   return `<div class="gcol"><div class="gbanner voyage"><div><small>${mate.name} · 随船领队</small><h2>${ports[v.route][0]}</h2>${ready?situations[v.bonus]:'下一次靠岸 '+rem(v.end)}</div>${img(mate.img)}</div>
    <div class="paper gcol">${line(`<b>${ready?'船队已归港':'船队正在航行'}</b>`+mini('guild','经营厅'))}${bar(Date.now()-v.start,v.end-v.start)}
    ${ready?`<div class="gmetrics">${label('总投入',integer(v.cost))}${label('货款',v.reward)}${label('净收益',plus(v.reward-v.cost))}</div>`:`<p class="desc">本次投入 ${integer(v.cost)} 金币。归港后可取回货款和船印，离线也能抵达。</p>`}
    ${BTN('fleet:collect',ready?'领取货款与 '+v.stars+' 枚船印':'等待归港','gold full',!ready)}</div>${line(mini('market','看行情')+mini('mill','补货')+mini('fish','去钓鱼'))}</div>`
 }
 let i=Math.min(2,Math.max(0,+key||0)),p=plan(s,i,info)
 const {lv,seconds,req,options,route,stamps,premium,charge,sum,insured,bad,batch}=p
 const can=s.lv>=lv&&s.coin>=charge&&enough(s,req)
 return `<div class="gcol">${line(mini('guild','经营厅')+`<small>船印 ${s.counts.stamps||0} 枚 · 随船加价 ${perk(s,'sail',seconds*1000)}%</small>`)}
 ${caps(ports.map(([n],j)=>[j,n]),i,'sail')}
 <div class="gbanner voyage"><div><small>${p.name}　·　Lv. ${lv} 起航</small><h2>${fmt(seconds)} 后归港</h2>船印 +${stamps*batch}　·　心星 +${i+1}</div>${img('extra15')}</div>
 <div class="paper gcol">${line('<b>选择货物</b><small>点缺少的材料可查看行情</small>')}
 <div class="manifest">${options.map((opt,j)=>`<button data-a="fleet:option:${j}" class="${route===j?'on':''}">${opt.map(([id,n])=>`<span>${img(items[id].img)}×${n*batch}</span>`).join('')}</button>`).join('')}</div>${hold(s,req)}
 ${line(`<b>运费 ${p.freight} 金币</b><div class="row">${tier>0?[1,2,3].slice(0,tier+1).map(n=>BTN('fleet:batch:'+n,n+' 舱',batch===n?'tiny gold':'tiny mild')).join(''):''}${BTN('fleet:insure',`${insured?'✓ 已投保':'购买保险'} ${premium}`,insured?'tiny':'tiny mild')}</div>`)}
 <div class="gmetrics">${p.quotes.map((q,j)=>label(situations[j]+' '+[bad,80-bad,20][j]+'%',coin(q))).join('')}</div>
 <small class="hint">${enough(s,req)?`投入 ${sum} 金币（含货物、运费和已选保险）。`:'缺料时暂不计算总成本。'}投保后逆风的货款由常规的 58% 提高至 94%。货款可能低于成本。每次限一条航线。</small>
 ${BTN('fleet:send:'+bad,s.lv<lv?'Lv. '+lv+' 可接单':!enough(s,req)?'货物不足':s.coin<charge?'运费不足':'支付 '+charge+' 金币 · 发船','gold full',!can)}</div>
 ${tier<2?line(`<small>扩至 ${tier+2} 舱 · 消耗 ${needed} 枚船印</small>`+BTN('fleet:upgrade',coin(upgrade)+' 扩建','tiny',s.coin<upgrade||!(s.counts.stamps>=needed))):'<small>旗舰已满级，可同时运输三舱。</small>'}
 ${line(mini('fish','去钓鱼')+mini('mill','去加工')+mini('market','去采购'))}</div>`
}
function fleetAction(s,cmd,key,info){
 const [,op,arg]=cmd.split(':'),i=+key||0,j=+arg
 if(op==='collect'){
  if(!shipReady(s))return false
  let v=s.ship
  s.coin+=v.reward;count(s,'stamps',v.stars);count(s,'voyages');s.star+=1+v.route;exp(s,12+v.route*12);s.ship=null
  return situations[v.bonus]+' · 货款 +'+v.reward+'　船印 +'+v.stars
 }
 if(s.ship||!ports[i])return false
 let tier=s.counts.cabin||0
 if(op==='upgrade'){
  const fee=[850,2850][tier],n=[5,20][tier]
  if(tier>=2||!(s.counts.stamps>=n)||s.coin<fee)return false
  s.coin-=fee;count(s,'stamps',-n);count(s,'cabin');return '船舱扩建完成'
 }
 if(op==='option'&&ports[i][5][j]){(info.itinerary??={})[i]=j;return ''}
 if(op==='batch'&&[1,2,3].includes(j)&&j<=tier+1){info.freight=j;return ''}
 if(op==='insure'){info.cover=!info.cover;return ''}
 if(op!=='send')return false
 const p=plan(s,i,info)
 if(j!==p.bad||s.coin<p.charge||s.lv<p.lv||!consume(s,p.req))return false
 s.coin-=p.charge
 const n=Math.random()*100,bonus=n<p.bad?0:n<80?1:2,start=Date.now()
 const mates=team(s,'sail',p.seconds*1000),end=start+p.seconds*1000
 const helpers=support(s,mates,end,'sail',0,p.quotes[bonus]-p.baseQuotes[bonus])
 work(s,'sail',p.seconds*1000,mates,start)
 s.ship={route:i,start,end,helpers,reward:p.quotes[bonus],cost:p.sum,stars:p.stamps*p.batch,bonus,captain:pals.find(p=>p.id===mates[0])?.model??999999}
 return '扬帆出发 · '+p.name
}

function warehouse(s,key){
 const n=key||'all',list=items.filter(a=>s.bag[a.id]>0&&(n==='all'||(n==='fish'?a.id>=20&&a.id<26:n==='crop'?a.id<12||a.exclusive:a.needs)))
 return `<div class="gcol">${line('<small>点物品进入交易。均价计入种子、加工与购入成本。</small>'+mini('guild:book','查账'))}
 ${caps([['all','全部'],['crop','农产品'],['fish','鱼获'],['food','成品']],n,'bag')}
 <div class="gxpair">${list.map(v=>{
 const id=v.id,x=price(s,id),unit=s.basis[id]||0
 return sg(v.img,v.name+' ×'+s.bag[id],`均价 ${integer(unit)}　卖一份 ${x}　${plus(x-unit)}`,'market:'+id)
 }).join('')||'<p>还没有库存。收获、钓鱼或去集市补货。</p>'}</div>
 ${line(mini('orders','交心愿单')+mini('mill','加工')+BTN('market','市场报价','tiny gold'))}</div>`
}
function factory(s,key,info){
 const n=info.batch||1,k=key||'all',slots=s.up[1]+1,full=s.work.length>=slots
 let list=recipes.filter(r=>k==='all'||(k==='meal'?!!meals[r.id]:k==='ready'?s.lv>=r.level&&enough(s,multiply(r.needs,n)):k==='fish'?[26,27,28,31].includes(r.id):![26,27,28,31].includes(r.id)))
 list.sort((a,b)=>(s.lv<a.level)-(s.lv<b.level)||a.level-b.level)
 return `<div class="gcol">
 ${line(`<b>在制 ${s.work.length}/${slots} 批</b>`+mini('build:up','扩建工位')+mini('guild:stamps','加工减费'))}
 ${s.work.length?s.work.map((w,i)=>`<div class="paper">${line(`<b>${img(items[w.id].img)} ${items[w.id].name} ×${w.n}</b>`+(Date.now()>=w.end?BTN('take:'+i,'取出成品','tiny gold'):rem(w.end)))}${bar(Date.now()-w.start,w.end-w.start)}</div>`).join(''):''}
 ${line('<div class="row">每批 '+[1,3,5].map(q=>BTN('batch:'+q,q+' 件',n===q?'tiny gold':'tiny mild')).join('')+'</div><small>续制每件省时 14%</small>')}
 ${caps([['all','全部'],['food','田园'],['fish','渔获'],['meal','餐点'],['ready','材料齐全']],k,'mill')}
 <div class="gxpair">${list.map(r=>{
 const i=r.id,f=fee(s,i,n),req=multiply(r.needs,n),ok=enough(s,req),quoted=price(s,i),unit=f+materialCost(s,r.needs),lv=r.level>s.lv,disabled=lv||full||!ok||f*n>s.coin
 return `<div class="paper gcol recipe">${line(`<button data-a="market:${i}">${img(r.img)} ${r.name}</button><small>${fmt(time(s,i,n))}</small>`)}
 ${hold(s,req)}
 ${meals[i]?'<small class="good">喂养 · 饱食 +'+meals[i]+' / 件</small>':''}
 <small>现卖 ${quoted} / 件　${ok?`单件成本 ${integer(unit)}　差额 ${plus(quoted-unit)}`:`加工费 ${f} / 件`}</small>
 ${BTN('cook:'+i+':'+n,lv?'Lv. '+r.level+' 解锁':!ok?'缺料 · 点材料看行情':full?'工位已满':s.coin<n*f?'加工费不足':coin(n*f)+' 制作 '+n+' 件','full',disabled)}
 </div>`
 }).join('')||'<p class="desc">这一批还缺些材料。先做一件，或到集市采购。</p>'}</div>
 <p class="hint">差额按当前卖出一件的报价估算，到期价格与批量成交价可能变化。材料成本按库存均价计算。</p>
 ${line(mini('market','去采购')+mini('fish','去钓鱼')+mini('sail','去发船'))}</div>`
}
function seeds(s,info){
 const last=s.soil[info.slot],d=calendar(s)
 return `<div class="gcol">${line(`<small>${last!=null?'上茬是'+items[last].name+'。':'按本页空田估算。'}${seasons[d.season]}季 · 轮作 +12 点，浇水锁定当日收成系数</small>`+mini('market','看行情'))}
 <div class="grid four vseeds">${crops.map(c=>{
 const sample=info.slot??s.fields.findIndex((x,i)=>i>=s.page*PAGE_SIZE&&i<(s.page+1)*PAGE_SIZE&&!x)
 const {qty,profit,climate}=forecast(s,{id:c.id,rotate:s.soil[sample]!=null&&s.soil[sample]!==c.id},s.tiers[sample])
 const v=price(s,c.id),f=cost(s,c.id),due=time(s,c.id),tag=climate.local?'当季 +'+climate.percent+'%':'反季 '+climate.percent+'%'
 return `<div class="tilecard ${s.lv<c.level?'lock':''}">${img(c.img)}${tag?'<span class="badge '+(climate.local?'season-in':'season-out')+'">'+tag+'</span>':''}<h3>${c.name}</h3><b class="duration">${seasons[c.season]}${seasons[c.secondSeason]||""}种 · ${fmt(due)}</b>
 <small>约 ${qty.toFixed(2)} 份 · 市价 ${v}</small><small>预计净利 ${plus(s.coop?profit:qty*v-f)}</small>${BTN('choose:'+c.id,c.level>s.lv?'Lv. '+c.level:coin(f)+' 选种','full '+(info.seed===c.id?'gold':''),s.lv<c.level)}</div>`
 }).join('')}</div><p class="hint">${s.coop?"签约直供，收获即结款。":"按当前集市卖价估计，未计大宗压价。"}按单块田估算，零头滚入同种作物的下次收成。浇水后 15–60 分钟成熟，伙伴精力影响产量。反季减产 18%，浇水后跨季不变。</p></div>`
}

export {factory,warehouse,seeds,dashboard,guildAction,rewardReady,shipReady,sail,fleetAction,plan}


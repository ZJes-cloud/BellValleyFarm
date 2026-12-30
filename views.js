import {activityNote,preference} from './activity.js'
import {portrait,PAGE_SIZE} from './logic.js'
import {powerState,powerChoices} from './powers.js'
import {describe} from './talents.js'
import {dateOf,cropClimate,festivals,inSeason} from './climate.js'
import {hungry,giftsLeft,skillBlock,trainingBlock} from './crew.js'
import {meals} from './catalog.js'
import {pantry,chances,souvenir,returnChance} from './logic.js'
import {jobOf,finish,jobs,theme,effects,hero,available,stats,levelXP,perk} from './crew.js'
import {expansionPlan,plantingPlan,baskets,pageTiles,landPrice,upgradePrice,forecast,odds} from './logic.js'
import {standView} from './stand.js'
import {series,pals,crops,items,recipes,fish,decorList,skills,upgrades,missions} from './catalog.js'
import {KEY,DAY,weathers,seasons,load,calendar,mission,pet,bondLv,buff,need,price,cost,time,stock,enough,consume,count,stat,exp,roll,orderCoin,stage,water,sow,harvest,poolInfo,draw} from './logic.js'

import {marketView,change} from './exchange.js'
import {townView} from './town.js'
import {fisheryView} from './fishery.js'
import {factory,warehouse,seeds,dashboard,sail,rewardReady,shipReady} from './guild.js'
import {quota,rank,materialCost} from './logic.js'
const shapes={
 snow:'<g stroke="#3d9abc" stroke-width="1.9"><path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M3 14l4 1-1 4M21 10l-4-1 1-4M21 14l-4 1 1 4"/></g>',
 sun:'<g stroke="#d9811f" stroke-width="1.9"><circle cx="12" cy="12" r="6.7" fill="#ffcd35"/><path d="M2 12H.9M23 12h-1M12 1v1m0 20v1M4 4l1.1 1.1M20 20l-1-1M4 20l1-1M20 4l-1 1"/></g><path d="M8.6 10Q9 8 11 8" stroke="#fff6bd"/>',
 rain:'<path fill="#bee7f5" d="M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11 0 4 4 0 1 1 1 8Z"/><path stroke="#3c98e6" d="m7 18-1 3m6-3-1 3m6-3-1 3"/>',
 cloud:'<path fill="#fff" d="M6 18a5 5 0 0 1 0-10 6 6 0 0 1 11-1 5.5 5.5 0 1 1 1 11Z"/>',
 moon:'<path fill="#ffd95f" d="M11 2a10 10 0 1 0 11 11A9 9 0 0 1 11 2Z"/>',
 wind:'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h5a3 3 0 1 1-3 3"/>',
 gear:'<path stroke-width="1.6" fill="#deb470" d="m10 2-.6 2.4-2 .9L5 4.1 2.6 7l1.6 2.3L4 10l-2.4 1v3l2.7.8.6 1.5-1.3 2.2L6 20.8l2.4-1.2 1.3.5.8 2.5h3l.9-2.5 1.7-.6 2.2 1.1 2.3-2.5-1.2-2.1.6-1.6 2.5-1v-3l-2.5-1-.6-1.5 1-2L18 3.5l-2.2 1.3-1.6-.6L13.3 2Z"/><circle cx="12" cy="12" r="3.6" fill="#fff3c7"/>',
 eye:'<path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5M7 10h6m-3-3v6"/>',
 out:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5M7 10h6"/>',
 help:'<path d="M6.8 8a5.2 5.2 0 1 1 8 4.5c-2.2 1-2.8 1.4-2.8 3m0 4.1v.5" stroke-width="3.3"/>',
 close:'<path d="M6 6l12 12M6 18 18 6" stroke-width="3.4"/>',right:'<path d="m9 5 7 7-7 7" stroke-width="3"/>',drop:'<path fill="currentColor" stroke="#fff" d="M12 2C8 8 5 11 5 15a7 7 0 1 0 14 0c0-4-3-7-7-13Z"/>',
 expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>'
}
const svg=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${shapes[id]}</svg>`
const art=id=>window.ART[typeof id==='number'?'icons'+id:id]||window.ART.piro0
const img=(id,cl='')=>`<img class="${cl}" src="${art(id)}" alt="">`
const itm=id=>img(items[id].img)
const item=id=>itm(id)+items[id].name
const money=(n,c=8)=>`<span class="money">${img(c)}${n.toLocaleString('zh-CN')}</span>`
const dot=(on,n='')=>on?`<i class="dot">${n}</i>`:''
const btn=(a,l,cl='',disabled=false,title='')=>`<button type="button" class="${cl}" data-a="${a}" ${disabled?'disabled':''} ${title?`title="${title}" aria-label="${title}"`:''}>${l}</button>`
const act=(a,l,cl='',d=false)=>btn(a,l,'act '+cl,d)
const round=(a,icon,label)=>btn(a,svg(icon),'round',false,label)
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const bar=n=>`<div class="bar"><i style="width:${Math.min(100,n*100)}%"></i></div>`
const fmt=v=>{
 const sec=Math.max(0,Math.ceil(v)),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60
 return h?h+'小时'+(m?m+'分':''):sec<60?sec+'秒':m+'分'+(sec%60?sec%60+'秒':'')
}
const left=end=>fmt(Math.ceil(Math.max(0,end-Date.now())/1000))
const rem=end=>`<span data-end="${end}">${left(end)}</span>`
const tabs=(list,key,sel)=>`<div class="tabs">${list.map(([k,l])=>btn(key+':'+k,l,'tab '+(String(sel)===String(k)?'current':''))).join('')}</div>`
const hint=t=>`<p class="hint lead">${t}</p>`
const card=(s)=>`<div class="paper">${s}</div>`
const row=(body)=>`<div class="row flow">${body}</div>`
const gr=(list,cl='')=>`<div class="grid ${cl}">${list.join('')}</div>`
const head=(name,ic,extra='')=>`<div class="head">${img(ic)}<h2>${name}</h2>${extra}${round('close','close','关闭')}</div>`
const wrap=(name,ic,content,extra)=>head(name,ic,extra)+`<div class="pane">${content}</div>`
const resource=(s,ns)=>Object.entries(ns).map(([k,n])=>`<span class="req ${(s.bag[k]||0)>=n?'ok':''}" title="${items[k].name}">${itm(k)} ${items[k].name} ${(s.bag[k]||0)}/${n}</span>`).join('')
function skillText(s,p){return theme(p)[0]+' · '+effects[theme(p)[1]][0]}

const pager=(s,detail=false)=>{
 const last=Math.ceil(s.fields.length/PAGE_SIZE),a=detail?'turn':'field'
 return `<div class="turnbar">${btn(a+':'+(s.page-1),'‹','',!s.page,'上一页')}${btn(detail?'close':'estate',`农田 ${s.page+1} / ${last}${detail?' · 回田间':'　＋'}`)}${btn(a+':'+(s.page+1),'›','',s.page+1>=last,'下一页')}</div>`
}
function farmHUD(s){
 return `<div class="farmhub">${pager(s)}${btn('crew:farm',s.teams.farm.map(id=>img(pals.find(p=>p.id===id).img)).join('')+'排班','pairbtn')}${s.coop?btn('consign','直供中','direct'):''}</div>`
}

function whole(s,info){
 const id=info.wholeSeed||0,c=crops[id],{unit,empty,num,free,total}=plantingPlan(s,id)
 const ready=s.fields.filter(t=>stage(t)===2).length,dry=s.fields.filter(t=>t&&!t.wet).length
 return `<div class="gcol"><div class="between">${act('estate','返回田庄','tiny mild')}<b>${Math.ceil(s.fields.length/PAGE_SIZE)} 页 · ${s.fields.length} 块田</b></div>
 <div class="paper gcol"><h3>一、收获所有成熟田</h3>
 <div class="row flow">${act('bulk:store','入库 '+ready+' 块','',!ready)}${act('bulk:cash','直供结款 '+ready+' 块','gold',!ready)}</div><small>这次选择只用于本次全场收成。直供的作物不进仓库。</small></div>
 <div class="paper gcol"><h3>二、所有空田播种</h3>
 <div class="jobnav">${crops.filter(a=>a.level<=s.lv).map(a=>act('wholeSeed:'+a.id,img(a.img)+a.name,'tiny '+(a.id===id?'gold':'mild'))).join('')}</div>
 <small>今天浇水${inSeason(c,calendar(s).season)?"当季 +":"反季 "}${cropClimate(c,s.day).percent}% · 空田 ${empty} 块 · ${c.name}每块 ${unit} 金 · 按田号顺序播种至资金用尽</small>
 ${act('bulk:plant:'+id,free?'免费补种 1 块胡萝卜':'播种 '+num+' 块　'+money(total),'full',!num)}</div>
 <div class="paper gcol"><h3>三、所有干田浇水</h3>
 <small>依田号分配伙伴精力，精力用完后剩余农田照常浇水，无伙伴加成。</small>${act('bulk:water','浇水 '+dry+' 块','full',!dry)}</div></div>`
}
function estate(s,info){
 const seed=info.planSeed??info.wholeSeed??info.seed??0,budget=expansionPlan(s,seed)
 const tiles=pageTiles(s),start=s.page*PAGE_SIZE,b=baskets(s)
 return `<div class="gcol">
 <div class="between flow">${pager(s,true)}${act('expand','开垦第 '+(s.fields.length+1)+' 块　'+money(landPrice(s)),'gold',s.coin<landPrice(s))}</div>
 ${budget.after>=0?`<small class="${budget.short?'loss':'good'}">开垦后余 ${budget.after} 金 · 全场种一轮${crops[seed].name}需 ${budget.reserve} 金${budget.short?'，还差 '+budget.short+' 金':''}</small>`:''}
 <div class="gmetrics">${[['本页成熟',tiles.filter(t=>stage(t)===2).length+' / '+tiles.length],['全场成熟',s.fields.filter(t=>stage(t)===2).length+' / '+s.fields.length],['下块开垦价',landPrice(s)+' 金']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
 ${s.fields.length>PAGE_SIZE*2?`<div class="row">跳至第 <input id="jump" type="number" min="1" max="${Math.ceil(s.fields.length/PAGE_SIZE)}" value="${s.page+1}"> 页 ${act('jump','前往','tiny mild')}</div>`:''}
 <div class="paper between flow"><div><b>${s.coop?'合作社直供':'仓库自营'}</b><p class="hint">${s.coop?'全场收获直接结款，返还种费并按产量分红。':'全场收获入库，可加工、交单、摆摊或择机出售。'}</p></div>${act('consign',s.coop?'切回入库':'改为直供','tiny gold')}</div>
 <small class="good">丰收礼　${b.stars?`本日已收 ${b.current}/${b.need} 块 · 达标自动领 ${b.stars} 心星`:"今日 5 心星已领完"} · ${rem(s.anchor+DAY-s.elapsed)} 后重置</small>
 <small>每页 9 块，开垦逐块涨价。每升一级，均产 +0.105 份，直供基础利润 +12.5%，本茬生效。总面积越大，单块净利越薄。</small>
 ${s.fields.length>PAGE_SIZE?act('whole','全场管理 · 跨页播种、浇水、收获','full gold'):''}
 <div class="farmlist">${tiles.map((a,j)=>{
  const i=start+j,t=s.tiers[i],v=upgradePrice(s,i),fc=a&&forecast(s,a,t)
  return `<div class="paper">${img(a?crops[a.id].img:'foods13')}<b>#${i+1}　Lv.${t}</b><small>${!a?'待播种':!a.wet?'待浇水':stage(a)===2?'可收获':rem(a.end)}</small>
  <small>${!a?'升级后持续增产':`${fc.climate.local?"当季 +":"反季 "}${fc.climate.percent}% · 约 ${fc.qty.toFixed(2)} 份 · 直供净利 ${fc.profit.toFixed(1)}`}</small>${act('improve:'+i,v?'升级　'+money(v):'满级','tiny full',!v||s.coin<v)}</div>`
 }).join('')}</div></div>`
}
const effectDesc=(s,key)=>Object.entries(effects).filter(([k,v])=>v[3]===key).map(([k,v])=>v[0]+' +'+perk(s,k,['farm','mill','sail'].includes(key)?3600000:0)+'%').join(' · ')
const crewStrip=(s,type,info)=>{
 const key=type==='seed'||type==='estate'||type==='whole'?'farm':type
 if(type==='fish'||!Object.hasOwn(jobs,key)||type==='stand'&&info.stand?.live)return ''
 return `<div class="staffstrip">${btn('crew:'+key,s.teams[key].map(k=>img(pals.find(p=>p.id===k).img)).join('')+jobs[key][0]+'排班 ›','pairbtn')}<small>${effectDesc(s,key)}${['farm','mill','sail'].includes(key)?'（按 1 小时）':''}</small></div>`
}

function roster(s,key,info){
 const ids=s.teams[key],ongoing=['farm','mill','sail'].includes(key)
 const angler=pals.find(p=>p.id===s.lake.angler)
 const idle=pals.filter(p=>s.owned[p.id]&&!jobOf(s,p.id)&&p!==angler),picking=!!info.picking
 const members=picking?idle:ids.map(id=>pals.find(p=>p.id===id))
 const assigned=Object.values(s.teams).flat().length+Number(!!angler)
 const title=jobs[key][0]
 return `<div class="gcol">
 <div class="between flow"><b>已上岗 ${assigned} 人　·　待命 ${idle.length} 人</b>${act('goback','返回工作','tiny mild')}</div>
 ${angler||key==='fish'?`<div class="between flow rod-duty"><span>${angler?img(angler.img)+' 钓手 · '+angler.name:'尚未选钓手'}　<small>钓手单独选，不占员工位</small></span>${angler?act('lake:off','卸下钓竿','tiny mild'):act('fish:pick','选钓手','tiny gold')}</div>`:''}
 <div class="jobnav postlist">${Object.entries(jobs).map(([k,[n]])=>act('crew:'+k,n+' <span>'+s.teams[k].length+'/2</span>','tiny '+(k===key?'gold':'mild'))).join('')}</div>
 <div class="between flow"><b>${picking?'待命伙伴 · 选择加入'+title:title+' · 已上岗 '+ids.length+' 人'}</b>${act('pickstaff:'+key,picking?'返回岗位':ids.length===2?'已满员':!idle.length?'暂无待命伙伴':'＋ 选择伙伴','tiny '+(picking?'mild':'gold'),!picking&&(!idle.length||ids.length===2))}</div>
 ${members.length?`<div class="gxpair">${members.map(p=>{
  const h=hero(s,p.id),{lv,pts}=stats(s,p),free=available(h),end=finish(h)
  return `<div class="paper member ${picking?'':'on'}"><div class="row">${img(p.img)}<div class="spread"><b>${p.name}　Lv.${lv}</b><small>${theme(p)[0]} · ${effects[theme(p)[1]][0]}</small></div></div>
  ${bar(h.energy/100)}<small>精力 ${h.energy.toFixed(1)}　可用 ${free.toFixed(1)}　${picking?'待命':title}${end?' · 剩 '+rem(end):''}</small>
  ${snackStatus(h,p.id)}<div class="between">${act('tree:'+p.id,'技能树 · '+pts+' 点','tiny mild')}${act('assign:'+key+':'+p.id,picking?'上岗':'下岗','tiny '+(picking?'gold':''),picking&&hungry(h))}</div>${picking?'':powerBadges(s,p,key)}</div>`
 }).join('')}</div>`:`<div class="paper vacant"><b>${title}暂无伙伴</b><small>${idle.length?'点击「选择伙伴」手动安排上岗。':'如需调岗，请先去原岗位点击「下岗」。'}</small></div>`}
 <div class="paper"><b class="good">${effectDesc(s,key)}</b> ${ongoing?'· 以一小时为例':''}<p class="hint">${key==='fish'?'这里的两位是可选工作人员，钓到鱼每人扣 2 精力。实际钓手在钓场单独选择，每 18 秒消耗 1 精力，不能兼任工作人员。':`${jobs[key][2]}消耗每人 ${jobs[key][1]} 精力。${ongoing?'可以随时下岗，精力和持续加成按已工作时间结算，原任务继续。':'仅成功结算扣精力。'} 饱食低于 20 会暂停工作，持续任务还需预留整段工时的饱食。无人上岗也可以经营。`}</p></div>
 <p class="hint">每人限一个岗位，每岗最多两位。下岗后立即待命，休息 6 小时可从零回满精力。</p></div>`
}

const fullness=h=>hungry(h)?Math.min(19,Math.round(h.full)):Math.ceil(h.full)
function snackStatus(h,id){
 return `<div class="between flow snack ${hungry(h)?'empty':''}"><span>饱食 ${fullness(h)} / 100 ${hungry(h)?'· 饿了，暂停工作和升级':''}</span>${act('feed:'+id,'喂养','tiny '+(hungry(h)?'gold':'mild'))}</div>`
}
function friendship(s,a){
 const {h}=stats(s,a),bond=s.bond[a.id]||0,left=giftsLeft(h)
 const fruit=items[souvenir(a)],chance=returnChance(bond,h)
 return `<section class="carecard">
 <div class="caremeters">
 <div class="meal ${hungry(h)?'empty':''}"><b>饱食度</b><strong>${fullness(h)} <em>/ 100</em></strong>${bar(h.full/100)}</div>
 <div class="affinity"><b>亲密 Lv.${bondLv(s,a.id)}</b><strong>${bond} <em>/ 24</em></strong>${bar(bond/24)}</div>
 </div>
 <div class="caremeters">
 ${act('feed:'+a.id,img(items[13].img)+'喂养','full mild')}
 ${act('gift:'+a.id,img(6)+'送礼 · '+left+'/3','full pink')}
 </div>
 ${hungry(h)?'<p class="hungryNote">肚子饿了，吃到 20 点就能继续工作和升级。</p>':''}
 <div class="returnHint">${img(fruit.img)}<div><b>${fruit.name} · 亲密回礼</b><small>${chance?('回礼概率 '+Math.round(chance*100)+'% · 再送至多 '+(8-h.dry)+' 次必得'):'亲密达到 18 点，就有机会收到它。'}</small></div></div>
 </section>`
}
function present(s,a,meal){
 const {h}=stats(s,a),left=giftsLeft(h),fruit=items[souvenir(a)]
 const list=meal?pantry(s,h).map(i=>items[i]):items.filter(i=>s.bag[i.id]>0&&!i.exclusive)
 if(!meal)list.sort((x,y)=>Number(y.id===a.fav)-Number(x.id===a.fav))
 const full=h.full>99
 const food=Object.keys(meals).map(id=>items[id]).filter(i=>i.level<=s.lv)
 const note=meal?
  (full?'已经吃饱啦，留到下次吧。':hungry(h)?'肚子咕咕叫，吃到 20 点就能工作和升级。':'空闲每小时消耗 2 点，工作每用 1 精力最多再消耗 0.24 点。'):
  (left?`今天还能送 ${left} 次 · 最爱 ${items[a.fav].name}，亲密 +3`:'今天已送满 3 次，明天再来吧。')
 const top=`<div class="caretop">${img(a.img)}<div><b>${a.name} · ${meal?'饱食 '+fullness(h)+'/100':'亲密 '+(s.bond[a.id]||0)+'/24'}</b><p>${note}</p></div>${act('pal:'+a.id,'返回','tiny mild')}</div>`
 const cards=list.map((i,index)=>{
  const amount=Math.min(meals[i.id]||0,100-h.full)
  const gain=Math.min(24-(s.bond[a.id]||0),i.id===a.fav?3:1)
  const desc=meal?full?'已吃饱':(index===0?'推荐 · ':'')+'饱食 +'+Math.floor(amount):gain?'亲密 +'+gain:'亲密已满'
  return btn((meal?'eat:':'give:')+a.id+':'+i.id,`${img(i.img)}<b>${i.name} ×${s.bag[i.id]}</b><small class="good">${desc}</small>`,'tilecard careitem '+((meal?!index:i.id===a.fav)?'new':''),meal?full:!left)
 })
 const tips=meal?`<div class="paper pantry"><h3>工坊食谱 · 喂养不占送礼次数</h3><div>${food.map(i=>`<span>${img(i.img)}${i.name} +${meals[i.id]}</span>`).join('')}</div><p class="hint">优先推荐每点饱食所需基准价较低的餐点。3 份小麦可做面包，3 份草莓可做果酱。没有伙伴帮忙也能开炉。</p>${act('mill:meal','去工坊制作','gold')}</div>`:
 `<div class="paper"><div class="returnHint">${img(fruit.img)}<div><b>${fruit.name} · 基准价 ${fruit.value} 金</b><small>专属回礼，集市仅收购</small></div></div>
 <p class="hint">每天可送每位伙伴 3 次，本地午夜重置。普通礼物亲密 +1，最爱 +3。亲密达 18 后每次有 12% 机会回礼，满 24 后提高到 22%，连续 7 次没有回礼则下次必得。${hungry(h)?'伙伴饿了，能提升亲密，暂时没有成长经验。':''}</p></div>`
 return wrap(meal?'分享一餐':'送一份心意',meal?items[13].img:6,
 `<div class="gcol">${top}${list.length?gr(cards):hint(meal?'仓库里还没有可喂养的餐点。':'还没有可送的礼物，先去收获作物或钓鱼吧。')}${tips}</div>`)
}


function powerBadges(s,p,job){
 return [8,9].map(i=>{
  const a=powerState(s,p,i)
  if(!a?.r||job&&job!==a.job)return ''
  const matched=jobOf(s,p.id)===a.job
  const action=matched?(a.left?(a.reason?'暂停':'施放'):'已用完'):'需上岗'
  return btn('power:'+p.id+':'+i,'✦ '+a.name+' · '+jobs[a.job][0]+action+'　'+a.left+'/'+a.max,'act tiny powerBtn'+(a.reason?' resting':''),false,a.reason||a.text)
 }).join('')
}
function detailPower(s,p,i){
 const a=powerState(s,p,i),list=powerChoices(s,p,i)
 const job=jobOf(s,p.id)
 const choice=list.map(({target,label})=>act('castskill:'+p.id+':'+i+':'+s.day+':'+target,label,'powerChoice')).join('')
 const reason=a.reason||'当前没有符合条件的目标，请核对材料与进度。'
 return wrap(a.name,p.img,`<div class="gcol">
 <div class="powerCard"><div class="row">${img(p.img)}<div class="spread"><strong>${p.name} · 专属 ${a.r} 级</strong><p>${a.text}</p></div></div>
 <div class="between"><b>今日剩余 ${a.left} / ${a.max}</b><span>${jobs[a.job][0]} · 每次 ${a.cost} 精力</span></div></div>
 <div class="between flow">${act('tree:'+p.id,'返回技能树','tiny mild')}${hungry(a.h)?act('feed:'+p.id,'去喂养','tiny'):job!==a.job||s.lake.angler===p.id?act('crew:'+(job||a.job),'去'+jobs[job||a.job][0]+'排班','tiny gold'):''}<small>第 ${s.day} 天 · ${rem(s.anchor+DAY-s.elapsed)} 后刷新</small></div>
 ${list.length?'<b>选择目标并施放</b><div class="powerGrid">'+choice+'</div>':card(reason)}
 <small>须在对应岗位上工，已预留的精力不能用于施放。每日次数按游戏日重置，未使用的次数不累积。</small></div>`)
}

function growth(s,p,info){
 const state=stats(s,p),{lv,pts,h,nodes}=state,next=levelXP(lv+1)
 const training=(trade,label,style)=>{
  const reason=trainingBlock(s,state,trade)
  return btn((trade?'convert:':'study:')+p.id,label,'act tiny '+(reason?'blocked':style),false,reason?label+'，'+reason:label)
 }
 return `<div class="gcol"><div class="paper member">
 <div class="row">${img(p.img)}<div class="spread"><div class="between"><b>${theme(p)[0]}　伙伴 Lv.${lv}</b>${act('crew:'+(jobOf(s,p.id)||nodes[8].job||info.job||'farm'),'去排班','tiny mild')}</div>
 ${bar(lv===12?1:(h.xp-levelXP(lv))/(next-levelXP(lv)))}<small>成长 ${Math.floor(h.xp)} / ${lv===12?'满级':next}　精力 ${h.energy.toFixed(1)} / 100</small></div></div>
 ${snackStatus(h,p.id)}<div class="between flow"><b>技能点 ${pts}　·　星砂 ${s.dust}</b>${training(true,'20 星砂换 1 点','gold')}${training(false,'5 星砂修习 +40','mild')}</div></div>
 <div class="powerRow">${powerBadges(s,p)}</div><small>第五层的 ✦ 技能须在对应岗位上工才能施放。达到所需等级，学过上一层任一技能即可解锁。每次进阶花 1 点，额外降低 1% 工作饱食消耗，当前已降低 ${state.savings}%。</small>
 <div class="branches"><span>${nodes[0].branch}</span><span>${nodes[1].branch}</span></div><div class="skillrows">${[0,1,2,3,4].map(r=>`<div><b class="skillTier">${r+1} 层</b>${nodes.slice(r*2,r*2+2).map((x,j)=>{
  const i=r*2+j,block=skillBlock(state,i)
  const hint=block?.hint||(x.rank?'升级':'学习')+' · '+x.cost+' 点'
  const req='伙伴 Lv.'+x.lv+' · '+x.cost+' 点'

  const effect=x.power?describe(x.power,x.rank||1)+(x.power.charges===3?' · 每日 '+(x.rank||1)+' 次':' · 每日 1 次'):effects[x.key][0]+' '+(x.rank?'+'+x.current+'%'+(x.rank<3?' → +'+x.next+'%':''):'+'+x.value+'%')+' · 上限 '+effects[x.key][2]+'%'
  const nextUp=x.power&&x.rank<3&&x.rank?'下级'+(x.power.charges===3?'每日 '+(x.rank+1)+' 次':' · '+describe(x.power,x.rank+1)):''
  const text=jobs[x.job][0]+(x.power?'上岗 · ':' · ')+effect
  return btn('learn:'+p.id+':'+i,`<strong>${x.power?'✦ ':''}${x.name} <em>${x.rank}/3</em></strong><small>${text}${nextUp?'<br>'+nextUp:''}</small><span class="skillHint">${x.rank||lv<x.lv?hint:'Lv.'+x.lv+' · '+hint}</span>`,'node '+(x.power?'signature ':'')+(x.rank===3?'learnt':block?'blocked':x.rank?'advance':'ready'),false,x.name+' '+x.rank+' 级，'+text+'，'+req+'，'+(block?.message||hint))
 }).join('')}</div>`).join('')}</div></div>`
}

export {crewStrip}
const setName=p=>series.find(x=>x.id===p.set)?.name||'风铃谷的居民'
const qdata=s=>{let q=mission(s),amount=stat(s,q[2]),start=s.quest>=missions.length?s.goal:0,done=amount>=q[3];return {q,amount,done,ratio:(amount-start)/(q[3]-start),label:`${Math.min(q[3],amount)-start}/${q[3]-start}`}}
function hudHtml(s,mode,id,clean,zoom,network={}){
 if(clean)return `<div class="utility right">${round('clean','eye','恢复界面')}</div>`
 let p=portrait(s),d=calendar(s),{q,done,label,ratio}=qdata(s),canShip=s.delivered<quota(s)?s.orders.filter(o=>enough(s,o.needs)).length:0
 let empty=pageTiles(s).filter(t=>!t).length,ripe=pageTiles(s).filter(t=>stage(t)===2).length,toWater=pageTiles(s).filter(t=>t&&!t.wet&&stage(t)!==2).length
 let info=mode==='seed'?`${itm(id)}${crops[id].name} ${money(cost(s,id))}${act('all','本页播种 '+empty,'',!empty)}`:mode==='water'?`可浇水 ${toWater} 块${act('all','本页浇水','',!toWater)}`:mode==='harvest'?`已成熟 ${ripe} 块${act('consign',s.coop?'直供':'入库','tiny mild')}${act('all','本页收获','',!ripe)}`:''
 return `${farmHUD(s)}${btn('mycard',`<div class="face">${img(p.img)}<b>Lv. ${s.lv}</b></div><div><div class="farmname">${esc(s.name)}</div>${bar(s.xp/need(s))}</div>`,'profile',false,'农场档案')}
 <div class="cap">${btn('calendar',`${svg(d.night?'moon':d.sky)}<div><b>${seasons[d.season]} ${d.month}/${d.day}</b><small id="clock">${d.hour}</small></div>`,'weather',false,'四季日历')}
 ${btn('market',`${img(8)}${s.coin>=10000?(s.coin/10000).toFixed(1)+'万':s.coin.toLocaleString('zh-CN')}<span>+</span>`,'wallet',false,'金币 · 去集市出售')}
 ${btn('stars',`${img(9)}${s.star}<span>+</span>`,'wallet',false,'用金币兑换心星')}${round('settings','gear','设置与存档')}</div>
 ${btn('quest',`${img(done?6:5)}<div><strong>${q[0]}</strong><small>${done?'<span>领取奖励</span>':q[1]}　<span>${label}</span></small>${bar(ratio)}</div>${svg('right')}`,'quest '+(done?'claim':''))}
 <div class="economy">${btn('guild',img(7)+'<b>经营厅</b>'+dot(rewardReady(s)),'sticker')}${btn('sail',img('extra15')+'<b>远航</b>'+dot(shipReady(s)),'sticker')}${btn('town',img('extra12')+'<b>共建</b>','sticker')}${btn('neighbors',img('hud1')+'<b>好友</b>'+dot(network.requests||network.unread),'sticker')}</div>
 <div class="rail">${[['orders',5,'心愿单',canShip],['box',6,'盲盒',series.some(x=>s.star>=x.price)],['pals','piro7','图鉴',false],['door','hud2','访问',false]].map(([a,ic,l,n])=>btn(a,img(ic)+`<b>${l}</b>`+dot(n,typeof n==='number'?n:''),'sticker')).join('')}</div>
 <div class="utility">${round('help','help','玩法手册')}${round('zoom',zoom===1?'zoom':'out','切换视野')}</div>
 <div class="utility right">${round('clean','eye','隐藏界面拍照')}${round('fullscreen','expand','全屏')}</div>
 ${info?`<div class="micro">${info}${btn('cancel',svg('close'),'')}</div>`:''}
 <div id="tray">${[['seed',0,'播种'],['water',1,'浇水'],['harvest',2,'收获'],['bag',3,'背包'],['market',4,'集市'],['mill',11,'工坊'],['build',12,'建设']].map(([a,ic,l],i)=>(i===3?'<div class="sep"></div>':'')+btn(a,img(ic)+`<b>${l}</b>`+dot(a==='mill'&&s.work.some(j=>j.end<=Date.now())),'tool '+(mode===a?'sel':''),false,`${l}  [${i+1}]`)).join('')}</div>`
}
function panel(s,type,arg,info){
 const d=calendar(s),p=pet(s),balance=money(s.coin),stars=money(s.star,9)
 let content='',key=arg||'',list
 switch(type){
 case 'seed':return wrap('挑选种子',0,seeds(s,info),balance)
 case 'bag':return wrap('我的背包',3,warehouse(s,key),balance)
 case 'market':return wrap('风铃谷交易所',4,marketView(s,key,info),balance)
 case 'town':return wrap('风铃镇共建',12,townView(s,key,info),balance)
 case 'stand':return wrap('风铃小铺',4,standView(s,info),balance)
 case 'guild':return wrap(key==='stamps'?'职业执照':key==='book'?'收支账本':'经营厅',7,dashboard(s,key,info),balance)
 case 'sail':return wrap('远航货栈','extra15',sail(s,key,info),balance)
 case 'orders':
 return wrap('山谷心愿单',5,`<div class="between flow"><b>来客委托</b>${info.visit?.map((v,i)=>act('visit:'+i,v.a.name+(v.fed?' ✓':''),'tiny mild')).join('')||''}</div>`+hint(`今日已送 ${s.delivered}/${quota(s)} 单，${rem(s.anchor+DAY-s.elapsed)} 后重置额度。每日前两次换单免费，之后每次 15 金币。`)+`<div class="col">${s.orders.map((o,k)=>card(`<div class="row"><img src="${art(pals.find(a=>a.model===o.who)?.img)}"><div class="spread"><div class="between"><h3>${pals.find(x=>x.model===o.who)?.name||'山谷居民'}的${['小纸条','野餐篮','下午茶'][k]}</h3>${act('roll:'+k,'换单'+(s.roll>=2?' 15':' 免费'),'tiny mild')}</div><div class="row flow" style="margin:8px 0">${resource(s,o.needs)}</div>${enough(s,o.needs)?`<div class="hint">本单货物成本 ${Math.round(materialCost(s,o.needs)*100)/100} 金币</div>`:'<button class="hint good" data-a="market">去交易所补货 ›</button>'}<div class="between"><div class="row flow">${money(orderCoin(s,o))}${money(o.star,9)}<small class="good">+${o.xp} 经验</small></div>${act('ship:'+k,s.delivered>=quota(s)?'额度已满':'交付','',!enough(s,o.needs)||s.delivered>=quota(s))}</div></div></div>`)).join('')}</div><div class="between flow" style="margin-top:15px">${act('seed','去播种','mild')}${act('mill','风车工坊','mild')}${act('box','去开盲盒','gold')}</div>`,stars)
 case 'mill':return wrap('风车工坊',11,factory(s,key,info),balance)

 case 'whole':return wrap('全场管理',2,whole(s,info),balance)
 case 'estate':return wrap('田庄管理',0,estate(s,info),balance)
 case 'crew':return wrap('伙伴排班','piro0',roster(s,key,info))
 case 'power':return detailPower(s,pals.find(a=>a.id===key),info.power)
 case 'tree':return wrap(pals.find(p=>p.id===key).name,7,growth(s,pals.find(p=>p.id===key),info))
 case 'box':{
 const id=series.some(t=>t.id===key)?key:info.series
 const {def,all,pity,missing}=poolInfo(s,id),target=all.find(a=>a.id===pity.focus)||all.find(a=>!a.rare&&!s.owned[a.id])||all.find(a=>!a.rare)||all[0],rates=chances(s,id),only=all.filter(a=>a.rare===target.rare).length===1
 return wrap('孢绒绒盲盒屋',6,tabs(series.map(x=>[x.id,x.name]),'box',id)+`<div class="prize ${def.tone}">${img(target.img)}<div><small>${target.rare?'隐藏款':'普通款'}定向 · ${only?'同档唯一':(target.rare?pity.rareGuarantee:pity.guarantee)?'下位同档必得':'同档 50%'}</small><h2>${target.name}</h2>
 <p class="hint">下盒普通 ${Math.round(rates.normal*100)}% · 隐藏 ${Math.round(rates.hidden*100)}% · 最多 ${90-pity.miss} 盒出伙伴</p><div class="row flow">${act('draw:'+id,money(def.price,9)+' 单抽','',s.star<def.price)}${act('draw:'+id+':10',money(def.price*10,9)+' 十连','gold',s.star<def.price*10)}</div></div></div>
 <div class="between lead flow"><span>收集 ${all.length-missing.length}/${all.length} · 星砂 ${s.dust}</span>${act('orders','赚心星','tiny mild')}${window.ART[id]?act('sheet:'+id,'全款图','tiny mild'):''}${act('odds:'+id,'开盒规则','tiny mild')}</div>
 <p class="hint lead">点下方定向按钮选择目标。基础普通 5%，隐藏 1%，星砂 94%，20 星砂兑换 1 技能点。</p>`+gr(all.map(a=>`<div class="tilecard ${target===a?'new':''}">${btn('pal:'+a.id,img(a.img,'large')+'<b>'+a.name+'</b>')}<small>${a.rare?'隐藏 · ':''}${s.owned[a.id]?'已结识':'待相遇'}</small>${act('focus:'+a.id,target===a?'已定向':'定向','tiny '+(target===a?'gold':'mild'),target===a)}</div>`)),stars)
 }
 case 'odds':{
 const {def,pity}=poolInfo(s,key)
 return wrap('开盒规则',6,`<div class="col">${card(`<h3>${def.name}</h3><p class="desc">每盒 ${def.price} 心星。普通伙伴基础概率 5%，隐藏伙伴固定 1%，星砂 94%。从第 74 抽起，普通概率每抽加 6 个百分点，至第 89 抽最高 98%。第 90 抽普通 99%、隐藏 1%，必出伙伴。出伙伴后重计，各系列分别保存进度。十连按顺序独立结算。</p>`)}
 ${card('先判定稀有度，再在同档内定向。未指定时优先定向同档首位未收集伙伴。普通款中定向概率 50%，其余普通款均分另一半。未中定向，下位普通伙伴必为定向款。切换保留同档进度。隐藏档只有一款，定向不改变隐藏率。重复伙伴获得该伙伴 3 点技能点。')}
 ${card('未抽到伙伴时，分别有 75%、21%、4% 概率获得 1、3、8 星砂。在伙伴技能树里可换点或修习。星线来自共建活动，可在图鉴换伙伴。游戏概率独立于实物。')}
 <p>已开 ${pity.opened} 盒 · 距上次伙伴 ${pity.miss} 盒</p>${act('box:'+key,'返回盲盒屋')}</div>`,stars)
 }
 case 'reveal':{
 const list=info.results,a=info.last
 return wrap(list.length>1?'十连收获':a.dust?'收到了星砂':a.dupe?'老朋友来信':'新伙伴来啦',6,`<div class="gcol">
 ${!a.dust?`<div class="prize turn ${a.set==='breeze'?'blue':''}"><div id="showroom"></div></div><h3 class="center">${a.name} · ${a.dupe?'技能点 +3':theme(a)[0]}</h3>`:''}
 <div class="rewards ${list.length===1?'single':''}">${list.map(x=>x.dust?`<div>${img(x.dust===8?6:9)}<b>星砂 ×${x.dust}</b></div>`:btn('tree:'+x.id,img(x.img)+`<b>${x.name}</b><small>${x.dupe?'技能点 +3':'新伙伴'}</small>`)).join('')}</div>
 <div class="between"><b>星砂 ${s.dust}</b>${act('box:'+a.set,'回盲盒屋','mild')}${act('tree:'+(a.id||s.active),'培养伙伴','gold')}</div></div>`,stars)
 }
  case 'pals':
 list=pals.filter(a=>!key||key==='all'||a.set===key)
 return wrap('孢绒绒图鉴','piro0',tabs([['all','全部'],...series.map(x=>[x.id,x.tag])],'pals',key||'all')+hint(`已结识 ${stat(s,'friends')} / ${pals.length} 款 · ${s.walk?rem(s.walk.until)+' 后散步换班。':''}${p.name} 正在同行，工作加成在排班中选择。`)+gr(list.map(a=>btn('pal:'+a.id,`${img(a.img,'large')}<h3>${a.name}</h3>${s.active===a.id?'<span class="badge">同行</span>':a.rare?'<span class="badge">隐藏</span>':''}<div class="${s.owned[a.id]?'good':'muted'}">${s.owned[a.id]?'Lv.'+stats(s,a).lv+' · 饱食 '+fullness(stats(s,a).h):'未结识'}</div>`,'tilecard '+(s.active===a.id?'new':''))),'four'))
 case 'sheet':{
 const v=series.find(v=>v.id===key)
 return wrap('实物全款图',6,tabs(series.filter(x=>window.ART[x.id]).map(x=>[x.id,x.name]),'sheet',key)+hint((v.physical?'实物隐藏款标注比例为 1/'+v.physical+'。':'')+'游戏概率和保底见盲盒屋。')+'<img class="sheet" alt="'+v.name+'全款图" src="'+art(key)+'">',act('box:'+key,'去开盒','tiny mild'))
 }
 case 'visit':{
 let v=info.visit[+key],a=v.a
 return wrap('今日来访',5,'<div class="col"><div class="prize '+(a.set==='breeze'?'blue':'')+'">'+img(a.img)+'<div><span class="pill">'+setName(a)+'</span><h2>'+a.name+'</h2><p class="hint">'+a.say+'</p></div></div>'+card('<p class="desc">'+(v.fed?'谢谢你准备的见面礼。明天这个时候，又会有新的朋友来访。':'能帮忙备两份作物吗？完成委托不占伙伴送礼次数。')+'</p><div class="between" style="margin-top:10px">'+resource(s,v.needs)+money(v.coins)+money(3+rank(s,'friend'),9)+'</div>')+'<div class="middle">'+act('pal:'+a.id,'看 3D 造型','mild')+act('welcome:'+key,v.fed?'今日已招待':'交付作物','gold',v.fed||!enough(s,v.needs))+'</div></div>')
 }
 case 'pal':{
 const a=pals.find(x=>x.id===key)||p,own=!!s.owned[a.id],n=a.rare?24:12
 const ix=pals.indexOf(a),prev=pals[(ix+pals.length-1)%pals.length],next=pals[(ix+1)%pals.length]
 return wrap(a.name,a.img,`<div class="prize turn ${a.set==='breeze'?'blue':''}"><div id="showroom"></div>${btn('pal:'+prev.id,svg('right'),'round back',false,'上一款')}${btn('pal:'+next.id,svg('right'),'round forward',false,'下一款')}<span class="palcount">${ix+1} / ${pals.length}　拖动旋转</span>${a.model>=100?'':`<span class="motions"><button data-motion="Idle" aria-pressed="true">待机</button><button data-motion="Walk" aria-pressed="false">散步</button><button data-motion="Joy" aria-pressed="false">收礼</button></span>`}</div><div class="between lead"><b>${setName(a)}${a.rare?' · 隐藏':''}</b><div class="good">${skillText(s,a)}</div></div><div class="col">${own?friendship(s,a)+powerBadges(s,a):''}${own?act('tree:'+a.id,'伙伴成长 · 学习技能　'+stats(s,a).pts+' 点','gold full'):''}${card(`<p class="desc">${a.story}</p>`)}${own?'':card(`拥有 ${s.thread} 根星线 · 定向兑换需要 ${n} 根`)}<div class="middle">${act('pals','图鉴','mild')}${own?act('equip:'+a.id,s.active===a.id?'正在同行':'一起去农场','',s.active===a.id):act('exchange:'+a.id,'兑换','',s.thread<n)}${a.set!=='home'?act('box:'+a.set,'看系列','mild'):''}</div></div>`)
 }
 case 'feed':case 'gift':{
 const a=pals.find(x=>x.id===key)
 return a&&s.owned[key]?present(s,a,type==='feed'):wrap('伙伴',6,hint('请先结识这位伙伴。'))
 }
 case 'build':{
 let n=s.fields.length
 return wrap('农场建设',12,'<div class="between lead">'+tabs([['up','土地与设施'],['decor','庭院装饰']],'build',key||'up')+act('town','小镇共建','tiny gold')+'</div>'+(key==='decor'?hint('购入后摆在庭院里。点“移位”轮换 8 个陈列位置，遇到其他装饰会交换。')+gr(decorList.map(i=>`<div class="tilecard">${img(i.img)}<h3>${i.name}</h3>${s.decor.includes(i.id)?row(act('move:'+i.id,s.slots.includes(i.id)?'移位':'摆出','tiny')+(s.slots.includes(i.id)?act('hide:'+i.id,'收起','tiny mild'):'')):act('deco:'+i.id,money(i.cost)+' 购入','full',i.cost>s.coin)}</div>`),'four'):`<div class="col">${card(`<div class="row">${img('foods13')}<div class="spread"><h3>扩建农田 · ${n} 块</h3><p class="hint">每页 18 块 · 下一块 ${landPrice(s)} 金币</p></div>${act('estate','开垦与升级','gold')}</div>`)}${upgrades.map((a,i)=>card(`<div class="row">${img(a.img)}<div class="spread"><h3>${a.name} · Lv. ${s.up[i]}</h3><p class="hint">${a.tip}</p></div>${s.up[i]<a.cost.length?act('upgrade:'+i,money(a.cost[s.up[i]])+' 升级','',s.coin<a.cost[s.up[i]]):'已满级'}</div>`)).join('')}</div>`),balance)
 }
 case 'quest':{
 const {q,done,ratio,label}=qdata(s)
 return wrap('风铃手记',5,`<div class="col"><div class="banner" style="background-image:url(${art('meadow')})">${img(p.img)}<div><p>第 ${s.quest+1} 封信</p><h2>${q[0]}</h2></div></div>${card(`<p class="desc">${q[7]}</p><div class="between" style="margin:14px 0 8px"><h3>${q[1]}</h3><span>${label}</span></div>${bar(ratio)}<div class="row" style="margin-top:15px">奖励 ${money(q[4])}${money(q[5],9)}</div>`)}${act(done?'claim':q[6],done?'领取奖励':'去完成',done?'gold':'')}</div>`)
 }
 case 'calendar':{
 const [f,goal,qty]=festivals[d.season],claimed=s.holiday[d.festivalKey]
 const next=s.anchor+DAY-s.elapsed
 const bonus=cropClimate({season:d.season},s.day).percent
 return wrap('四季日历','foods8',`<div class="col almanac q${d.season}">
 <div class="paper season-top">
 <div class="between"><div><small>第 ${d.year} 年 · ${seasons[d.season]}季</small><h2>${d.month} 月 ${d.day} 日　${svg(d.sky)} ${weathers[d.sky][0]}</h2></div>${act('scenery:'+d.season,'预览四季','tiny')}</div>
 <p>${weathers[d.sky][1]}。</p>
 <small>${rem(next)} 后换日 · 距${seasons[(d.season+1)%4]}季还有 ${rem(next+(d.seasonLeft-1)*DAY)}</small>
 </div>
 ${card(`<h3>当季作物　<span class="good">+${bonus}%</span></h3>
 <div class="crop-line">${crops.filter(c=>inSeason(c,d.season)).map(c=>`<span>${itm(c.id)}${c.name}</span>`).join('')}</div>
 <p class="hint">当季增产 10%，晴天增至 15%。反季减产 18%，直供净利同步调整。以浇水当天为准，雨天也要浇水。</p>`)}
 ${card(`<h3>接下来的三天</h3>${[1,2,3].map(i=>{let a=dateOf(s.day+i);return `<div class="outlook"><b>${seasons[a.season]} ${a.month}/${a.day}</b><span>${svg(a.sky)} ${weathers[a.sky][0]}</span><small>${weathers[a.sky][1]}</small></div>`}).join('')}`)}
 ${card(`<h3>${f}</h3><p class="hint">本季参加一次可得 100 金币和 8 颗心星。</p><div class="between">${resource(s,{[goal]:qty})}${act('festival',claimed?'已参加':'送去会场','gold',!!claimed||!(s.bag[goal]>=qty))}</div>`)}
 <p class="hint">现实 1 小时 = 游戏 1 天。每天早上 08:00 换日，全年 365 天，2 月有 28 天。3、6、9、12 月初换季。离线时日期照常推进，成熟作物会一直等你收获。</p></div>`)
 }
 case 'home':
 return wrap('草莓小屋',p.img,`<div class="col"><div class="banner" style="background-image:url(${art('meadow')})">${img(p.img)}<div><h2>${esc(s.name)}</h2><p>Lv. ${s.lv}　${s.xp} / ${need(s)} 经验</p></div></div>${bar(s.xp/need(s))}${card(`<div class="row"><input type="text" maxlength="12" id="rename" value="${esc(s.name)}">${act('rename','改名','tiny')}</div>`)}${card(`<div class="between"><span>收获 ${stat(s,'harvest')} 次</span><span>交付 ${stat(s,'order')} 单</span><span>发现 ${stat(s,'kinds')} / 12 种作物</span></div><p class="hint">同行伙伴 ${p.name} · ${skillText(s,p)}</p>`)}<div class="middle">${act('calendar','日历')}${act('quest','手记','gold')}${act('fish','去钓鱼','mild')}</div></div>`)
 case 'help':
 return wrap('农场手册',7,`<div class="col">${[
 ['第一天','初始 500 金、6 块田。先收三块熟田，再种一茬小麦凑够 3 份做面包，交一份心愿单。其余可在交易所分批卖掉或留给远航。点左侧经营厅查看当班任务和收支。'],
 ['四季日历','每过现实 1 小时，游戏推进一天。每天 08:00 换日，一年 365 天。点上方天气查看未来三天的预报，也可以预览其他季节的景色。'],
 ['田庄管理','顶部农田按钮可逐块开垦、升级、翻页。作物须浇水，15–60 分钟成熟。以浇水当天为准，当季增产 10%（晴天 15%），反季减产 18%。换种丰收加成 +12 点，零头累计。可在田庄切换直供和入库。'],
 ['风铃谷交易所','每 30 分钟换价。进货基础溢价 25%，伙伴最高减 3 个百分点，卖出扣 12% 服务费，连续大量出货会压低单价。持仓按平均成本记账，点报价可看走势和卖出盈亏。'],
 ['限时摆摊','每天有两次摆摊机会。在经营厅选三种商品，按客人的要求交货。快闪摊单价更高，留给你的时间也更短。'],
 ['航海与共建','给船队备货，交运费，按天气决定是否投保。船印可扩舱。码头、商会和温室分别强化钓鱼、售货和收成，工程还会解锁巡游。'],
 ['养成','经营厅里有六种职业执照，达标后付学费即可永久提升效率。升级后给伙伴加点，八种工作各能指派两名伙伴。'],
 ['收获与播种','点成熟作物就能收获。点空地选种，选好后可连续点空地播种。底栏前三个工具都有批量操作，限当前页，干种子不计时。'],
 ['收入和心星','本日累计收获达首次收获时田地总数的 1、2、3 倍，分别自动发放 2、1、2 颗心星，每个游戏日最多 5 颗。心愿单也有心星。工坊能把原料变成成品，批量制作更省时。市场缺货时直接卖原材料也许更划算。点日历看节庆。'],
 ['招待来客','心愿单里每天有两张来客委托，交付两份作物。每次回礼包含至少 3 颗心星和金币，换日再来。'],
 ['散步与喂养','同行伙伴和最多两位已结识伙伴每隔 1 至 2 小时换一轮散步。点地图上的伙伴或图鉴，可喂工坊餐点、送礼。饱食不足 20 时无法工作和升级，每位伙伴每天可收三份礼物，本地午夜重置。亲密到 18 后有机会收到绒心莓或月铃梨。'],
 ['给伙伴送礼','盲盒可用心星开启。给伙伴送东西提升亲密，伙伴默认待命，手动上岗后技能生效。每人限一岗，随时可下岗，休息 6 小时回满。盲盒屋可查概率与保底。'],
 ['风铃钓场','选一位待命伙伴当钓手，再选钓点和鱼饵。抛竿后可以调整手法，点击「提竿」或按空格收竿。钓手 100 精力可钓 30 分钟，另可安排两位工作人员。'],
 ['放松一下','点房子看统计，点风铃看手记。无人排班也能种田，作物不会枯萎。破产且无在田作物时，第一块胡萝卜可免费种。'],
 ['操作与保存','数字 1–7 切换底栏，空格执行批量操作，Esc 退出工具或弹窗。进度自动存在当前浏览器，换设备、更新版本前请先到设置导出存档。']
 ].map(([k,v])=>card(`<h3>${k}</h3><p class="desc">${v}</p>`)).join('')}${act('close','回农场')}</div>`)
 case 'settings':
 return wrap('农场设置',12,`<div class="col"><div class="between flow"><strong>画面布局</strong><div class="layoutSwitch">${[['auto','随窗口'],['landscape','横屏'],['portrait','竖屏']].map(([k,l])=>act('screen:'+k,l,'tiny '+(window.valleyLayout===k?'gold':'mild'),window.valleyLayout===k)).join('')}</div></div><small>切换时自动保存，并重新进入农场。</small>${[['music','背景音乐'],['sfx','操作音效'],['quality','实时阴影']].map(([a,l])=>`<div class="between">${l}${act('toggle:'+a,s.options[a]?'已开启':'已关闭',s.options[a]?'tiny':'tiny mild')}</div>`).join('')}<label class="row">音量 <input class="spread" id="vol" type="range" min="0" max="100" value="${s.options.volume*100}"></label>${card(`<div class="between">本机操作统计${act('activity',preference()==='on'?'已开启':'已关闭',preference()==='on'?'tiny':'tiny mild')}</div><p class="hint lead">${activityNote}</p><div class="between">本地自动存档<span class="good">${info.save?'已保存':'暂时无法保存'}</span></div><p class="hint lead">本机保留进度。换设备请用头像里的「双端互通」。导入备份会新建 ID，无法迁移好友。</p>${row(act('export','导出存档')+act('import','导入存档','mild'))}`)}<div class="between">${act('help','玩法手册','mild')}${act('reset','重新开始','tiny mild')}</div>${location.hash.startsWith('#desktop')?act('wincheck','检查更新 · Windows 启动器','mild'):''}<p class="hint center">孢绒绒 · 风铃谷农场　3.6.3　邻里花园 · 非官方试玩版</p></div>`)
 case 'confirm':
 return wrap('确认更换存档',5,`<div class="col">${card(info.file?`将导入 ${esc(info.file.name)}，等级 ${info.file.lv}。会建立独立农场和新 ID，旧好友关系不会迁入。`:'重新开始将更换本机 ID、进度与好友关系。请先导出，或在另一台设备配对保留进度。')}<div class="middle">${act('export','先导出','mild')}${act('settings','取消')}${act('replace','确认覆盖','pink')}</div></div>`)
 case 'fish':return wrap('风铃钓场',13,fisheryView(s,key,info),balance)
 }
 return ''
}

export {wrap,act,card,money,dot,art,img,svg,esc,fmt,itm,item,btn,panel,hudHtml,qdata,left,rem}


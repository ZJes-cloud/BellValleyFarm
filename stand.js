import {work,team,perk,theme,effects} from './crew.js'
import {items,pals} from './catalog.js'
import {stock,count,exp} from './logic.js'
import {img} from './views.js'

const styles=[['邻里摊',6,1.06,18],['礼品摊',3.5,1.27,32],['快闪摊',2,1.52,48]]
const amt=(s,i)=>s.bag[i]||0
const eligible=s=>items.filter(p=>amt(s,p.id)>0).map(p=>p.id)
const btn=(a,k,c='',d=false)=>`<button class="act ${c}" data-a="${a}" ${d?'disabled':''}>${k}</button>`
const draw=arr=>arr[Math.floor(Math.random()*arr.length)]
function standView(s,info){
 let q=info.stand
 if(!q||!(q.live||q.done)){
   const have=eligible(s),selected=(q?.choice||have.slice(0,3)).filter(i=>have.includes(i))
   q=info.stand={choice:selected,tier:q?.tier||0}
   const total=selected.reduce((v,k)=>v+amt(s,k),0),[,seconds,m,fee]=styles[q.tier],left=2-(s.counts.daily_stall||0)
   const ready=total>=6&&selected.length===3&&left>0&&s.coin>=fee
   return `<div class="gcol"><div class="gbanner"><div><small>今日还能出摊 ${left} 次</small><h2>开张！风铃小铺</h2>选三样货，按客人的愿望递出商品。</div>${img('piro1')}</div>
   <div class="gline"><b>选摊位</b>${btn('guild','经营厅','tiny mild')}</div>
   <div class="stands">${styles.map(([title,t,ratio,f],i)=>`<button class="${i===q.tier?'picked':''}" data-a="shop:tier:${i}"><b>${title}</b><small>每人 ${t} 秒</small><small>基价 × ${ratio}</small><small>摊租 ${f} 金</small></button>`).join('')}</div>
   <div class="gline"><b>上架 ${selected.length}/3 种 · 共 ${total} 份</b>${btn('market','去补货','tiny mild')}</div>
   <div class="stands shelf">${have.map(id=>`<button data-a="shop:pick:${id}" class="${selected.includes(id)?'picked':''}">${img(items[id].img)}<b>${items[id].name} ×${amt(s,id)}</b><small>每份 ${Math.round(items[id].value*m*(1+perk(s,"stand")/100))} 金</small></button>`).join('')||'<small>先收获再回来吧。</small>'}</div>
   <p class="hint">三种货合计至少 6 份。最多 8 位客人，答错或超时损失这笔生意，未售商品留在背包。连对每单多 2 金，最多 10 金。服务 6 人奖 3 心星。中途退出保留成交，摊租不退。</p>
   ${btn('shop:open',left<=0?'今日已收摊':total<6||selected.length!==3?'请选满三种货，至少六份':s.coin<fee?'摊租不足':`付 ${fee} 金开摊 · 每位 ${seconds} 秒`,'gold full',!ready)}</div>`
 }
 if(q.done)return `<div class="gcol"><div class="gbanner voyage"><div><small>本次服务 ${q.correct} 位 · 最佳连单 ${q.best}</small><h2>收摊啦</h2>${q.correct>=6?'好评奖励 · 3 颗心星':'下次服务 6 位客人可拿心星'}</div>${img('piro7')}</div>
 <div class="gmetrics"><div>收入<b>${q.revenue}</b></div><div>成本及摊租<b>${q.cost.toFixed(1)}</b></div><div>经营盈亏<b>${(q.revenue-q.cost).toFixed(1)}</b></div></div>
 <div class="gline">${btn('shop:again','重新备货','mild')}${btn('guild','去经营厅')}</div></div>`
 return `<div class="gcol"><div class="gline"><b>客人 ${q.step}/8　连续 ${q.combo} 单</b><b>收入 ${q.revenue} 金</b></div>
 <div class="gbanner"><div><small>${q.pal.name}</small><h2>我想买${items[q.id].name}</h2>货款 ${q.value} 金　${q.feedback}</div>${img(q.pal.img)}</div>
 <div class="bar" style="height:.9em"><i id="shopTime" style="width:100%;transition:none"></i></div>
 <div class="stands serving">${q.choice.map(id=>`<button data-a="shop:serve:${id}:${q.step}" ${!amt(s,id)?'disabled':''}>${img(items[id].img)}<b>${items[id].name}</b><small>剩余 ${amt(s,id)}</small></button>`).join('')}</div>
 <p class="hint">点对应的商品交货。关闭窗口即收摊，现有收入保留。</p></div>`
}
function next(s,q){
 const available=q.choice.filter(id=>amt(s,id)>0)
 if(!available.length||q.step>=8){
  q.live=false;q.done=true
  if(q.correct>=6){s.star+=3;count(s,'happyStall')}
  return
 }
 q.step++;q.pal=draw(pals);q.id=draw(available)
 q.value=Math.round(items[q.id].value*styles[q.tier][2]*(1+perk(s,"stand")/100))+Math.min(10,2*q.combo)
 q.duration=styles[q.tier][1]*1000
 q.until=Date.now()+q.duration
}
function shopAction(s,cmd,info,play){
 const q=info.stand,[,op,k,step]=cmd.split(':'),i=+k
 if(!q)return
 if(q.live){
  if(op!=='serve'||+step!==q.step)return
  if(i===q.id&&Date.now()<q.until&&amt(s,i)){
   q.value=Math.round(items[q.id].value*styles[q.tier][2]*(1+perk(s,"stand")/100))+Math.min(10,2*q.combo)
   work(s,"stand");q.cost+=s.basis[i]||0;stock(s,i,-1);s.coin+=q.value;q.revenue+=q.value
   q.feedback='上一单 +'+q.value;q.correct++;q.combo++;q.best=Math.max(q.best,q.combo)
   count(s,'retail');exp(s,2);play('sell')
  }else{q.combo=0;q.feedback=i<0?'刚才超时啦':'刚才拿错了';play('fail')}
  next(s,q);return
 }
 if(op==='again'){info.stand=null;return}
 if(q.done)return
 if(op==='tier'&&styles[i])q.tier=i
 if(op==='pick'&&amt(s,i)){
  if(q.choice.includes(i))q.choice.splice(q.choice.indexOf(i),1)
  else{if(q.choice.length>=3)q.choice.shift();q.choice.push(i)}
 }
 if(op==='open'){
  const fee=styles[q.tier][3]
  if((s.counts.daily_stall||0)>=2||s.coin<fee||q.choice.length!==3||q.choice.reduce((v,k)=>v+amt(s,k),0)<6)return
  count(s,'daily_stall');s.coin-=fee
  Object.assign(q,{live:true,done:false,correct:0,combo:0,best:0,revenue:0,step:0,cost:fee,feedback:''})
  next(s,q)
 }
}

export {shopAction,standView}


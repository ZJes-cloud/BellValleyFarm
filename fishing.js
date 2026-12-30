import {pond} from './pond.js'
import {hero,settle,fishBudget,perk} from './crew.js'
import {fish} from './catalog.js'
import {price} from './exchange.js'
import {DIVINE_STREAK,startCast,gauge,cancelCast,style,reel,tabs,clock,supply,baits,gear,strokes,clues,visitView} from './fishery.js'

export function mountFish(s,info,{play,toast,save,changed,record=()=>{}}){
 const host=document.getElementById('river')
 if(!host)return ()=>{}
 const area=host.closest('.lake-v2'),find=sel=>area.querySelector(sel),l=s.lake
 const dock=find('#dock-console'),meter=find('#dock-meter'),score=find('#dock-score')
 const view=pond(host,s)
 let cast=null,frame,nextStats=0,phase='',lastDraw=-1,shown=-1
 function lock(yes){
  for(const b of area.querySelectorAll('.dock-spots button,.dock-strip button'))b.disabled=yes
 }
 function updateStatus(now){
  const energy=find('#rod-energy')
  if(l.angler&&energy){
   const h=hero(s,l.angler);settle(h,now)
   energy.textContent='体力 '+h.energy.toFixed(1)
   if(dock)find('#rod-time').textContent=clock(fishBudget(h))
  }
  if(!dock)return
  if(!cast)find('#dock-supply').textContent=supply(s)
  const streak=cast?cast.combo:l.streak
  find('#dock-stat').textContent=streak+' 连钓 · '+l.shells+' 贝'
  find('#dock-divine').hidden=streak<DIVINE_STREAK
  find('.dock-clock').hidden=!!cast||streak>=DIVINE_STREAK
 }
 function idle(note=''){
  cast=null;phase='';shown=-1
  meter.hidden=true;lock(false)
  find('.lf-tabs').innerHTML=tabs(s,'')
  const [bait,tool]=area.querySelectorAll('.dock-strip button')
  bait.querySelector('img').src=window.ART[baits[l.selected].icon]
  tool.textContent=gear[l.tool].name+(l.tool?' × '+l.kit[l.tool-1]:'')+' ›'
  updateStatus(Date.now())
  let msg=l.angler?(l.spot?'木轮吱呀作响，水花溅上了栈桥。':'荷叶旁，几道鱼影悄悄游过。'):'选一位伙伴接过钓竿，就能开始垂钓。'
  if(l.angler&&supply(s).startsWith('空钩'))msg='天然饵用完了，可空钩守钓，或去鱼饵盒制饵。'
  const headline=note||(l.angler?(l.spot?'水车急滩':'荷香浅湾')+' · 珍鱼权重 +'+perk(s,'fish')+'%':'栈桥上还缺一位钓手')
  dock.innerHTML=visitView(s)||`<div class="dock-ready"><div><b>${headline}</b><small>${msg}</small></div>
   <button type="button" ${l.angler?'data-fish="cast"':'data-a="fish:pick"'} class="act gold">${l.angler?'抛竿':'选钓手'}</button></div>`
 }
 function launch(){
  if(document.hidden||cast)return
  const result=startCast(s)
  if(!result.ok){toast(result.msg,13);return}
  cast=result.cast
  record(s,'cast',{pal:l.angler})
  score.hidden=true;lock(true)
  find('#dock-supply').textContent=cast.wild?'空钩守钓':baits[cast.bait].name+' · 使用中'
  dock.innerHTML=`<div class="rod-method">${strokes.map(([name,...options],j)=>`<div>
   <strong>${name}</strong>
   <div>${options.map((v,k)=>`<button data-axis="${j}" data-choice="${k}" aria-pressed="false">${v}</button>`).join('')}</div></div>`).join('')}</div>
   <div class="rod-foot"><button class="act tiny mild" data-fish="stop">收线</button><div role="status"></div><button type="button" class="act gold" data-fish="reel" disabled>提竿</button></div>`
  changed();play('tap');updateStatus(Date.now());sync(Date.now())
  dock.querySelector('.rod-foot').scrollIntoView({block:'nearest'})
 }
 function sync(now){
  if(!cast)return null
  const g=gauge(cast,now)
  if(g.phase==='expired'){finish(now);return null}
  if(g.shown!==shown){
   shown=g.shown
   find('.rod-foot div').textContent=shown?cast.aim.slice(0,shown).map((value,i)=>clues[i][value]).join('，')+'。':'水面静悄悄。'
  }
  if(phase!==g.phase){
   phase=g.phase
   if(phase==='bite'){
    meter.querySelector('i').style.setProperty('--gold-edge',(1-cast.goldFraction)*50+'%')
    meter.hidden=false
    find('[data-fish="reel"]').disabled=false
   }
  }
  if(phase==='bite'){
   const zone=meter.querySelector('i')
   zone.style.left=((cast.center-g.width/2)*100)+'%'
   zone.style.width=(g.width*100)+'%'
   meter.querySelector('b').style.left=g.needle*100+'%'
  }
  return g
 }
 function finish(now=Date.now()){
  if(!cast)return
  const r=reel(s,Math.random,now)
  if(!r.ok&&now<cast.bite){toast(r.msg,13);return}
  record(s,r.ok?'catch':'miss',{item:r.ok?fish[r.i].id:undefined,n:r.qty,pal:l.angler})
  changed()
  if(!r.ok){play('fail');idle(r.msg);return}
  play('fish');view.celebrate()
  const f=fish[r.i],id=f.id
  score.hidden=false
  score.innerHTML=`<img alt="" src="${window.ART[f.img]}"><div><small>${r.perfect?'完美提竿':'成功上鱼'}${r.record?' · 新纪录':''}</small><b>${f.rarity} · ${f.name} × ${r.qty}</b><small>${(r.size/10).toFixed(1)} 厘米 · 河贝 +${r.shells}</small></div>`
  idle(`经验 +${r.xp}　背包 ${s.bag[id]} 条　${price(s,id)} 金／条`)
  if(!l.visit)find('.dock-ready small').innerHTML=`<button class="dock-market" data-a="market:${id}">去集市出售 ›</button>`
  // The modal only shows the last toast. Keep simultaneous milestones in one message.
  const milestones=[]
  if(r.enteredDivine)milestones.push('连续上鱼 5 次，进入神钓状态！')
  if(r.promote)milestones.push('钓技提升 · '+r.promote+'，鱼谱可领奖')
  if(milestones.length)toast(milestones.join('　'),13)
 }
 function stop(){
  if(!cast)return
  cancelCast(s)
  record(s,'stop')
  idle('已收线，钓手开始休息')
  save()
 }
 function click(e){
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.dataset.axis!==undefined&&cast){
   if(style(s,+b.dataset.axis,+b.dataset.choice)){
    play('tap')
    for(const option of b.parentNode.children)option.setAttribute('aria-pressed',option===b)
   }
  }
  if(b.dataset.fish==='cast')launch()
  if(b.dataset.fish==='stop')stop()
  if(b.dataset.fish==='reel')finish()
 }
 function key(e){
  if(e.code!=='Space'||e.ctrlKey||e.altKey||e.metaKey||document.hidden)return
  if(!cast&&e.target.closest('button')&&!e.target.dataset.fish)return
  if(!cast&&(!l.angler||l.visit))return
  e.preventDefault()
  if(!e.repeat){if(cast)finish();else launch()}
 }
 if(dock){
  idle();dock.addEventListener('click',click)
  document.addEventListener('keydown',key)
 }
 function draw(t){
  const now=Date.now()
  if(!document.hidden){
   const g=sync(now)
   if(t>=nextStats){updateStatus(now);nextStats=t+250}
   if(lastDraw<0||t-lastDraw>=(cast?15:31)){view.draw(now,cast,g);lastDraw=t}
  }
  frame=requestAnimationFrame(draw)
 }
 draw(performance.now())
 function dispose(){
  if(cast){cancelCast(s);record(s,'stop');save()}
  cancelAnimationFrame(frame)
  dock?.removeEventListener('click',click)
  document.removeEventListener('keydown',key)
  view.dispose()
 }
 dispose.pause=stop
 return dispose
}

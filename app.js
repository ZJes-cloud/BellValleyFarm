import {reclaim,movePlot,fieldOrder,uproot,rename,chooseAvatar,exchangeStars,validFarmID} from './logic.js'
import {connect} from './link.js'
import {localPlayers} from './lan.js'
import {observe,record,preference,setPreference,activityNote,packet} from './activity.js'
import {socialPanel,awayHud} from './neighbors.js'
import {PAGE_SIZE} from './logic.js'
import {activate,powerState} from './powers.js'
import {describe} from './talents.js'
import {forecast} from './logic.js'
import {walkers} from './walk.js'
import {hungry,train,giftDate} from './crew.js'
import {feed,claimFestival} from './logic.js'
import {loadPals} from './piro.js'
import {startWith,assign,work,jobs,learn,hero,stats} from './crew.js'
import {plantingPlan,give,pageTiles,expand,landPrice,improve} from './logic.js'
import {crewStrip} from './views.js'
import {shopAction} from './stand.js'
import {series,pals,crops,items,recipes,fish,decorList,skills,upgrades,missions} from './catalog.js'
import {KEY,DAY,weathers,seasons,load,calendar,mission,pet,bondLv,buff,need,price,cost,time,stock,enough,consume,count,stat,exp,roll,orderCoin,stage,water,sow,harvest,poolInfo,draw} from './logic.js'
import './audio.js'
import {mountFish} from './fishing.js'
import {makeWorld,coord} from './world.js'
import {art,img,svg,esc,fmt,itm,item,btn,panel,hudHtml,qdata,left,rem} from './views.js'
import arch from './arch.json'
import {install} from './packs.js'
import {showroom} from './display.js'
import {arrival} from './start.js'
import {advance,quota,rank,cashEntry,cook,take,chance} from './logic.js'
import {shipReady,fleetAction,guildAction} from './guild.js'
import {marketAction} from './exchange.js'
import {lakeAction} from './fishery.js'
import {townAction} from './town.js'
let lastBaskets=0,stopPreview,choosing=false,memo='经营结算',period=Math.floor(Date.now()/1800000)
const descriptions={claim:'手记奖励',welcome:'访客回礼',festival:'节庆回礼',roll:'更换心愿单',ship:'心愿交付',upgrade:'设施升级',expand:'土地开垦',deco:'庭院购置',lake:'钓场',village:'风铃镇共建',cook:'工坊加工',take:'工坊取货与升级',ex:'集市成交',fleet:'远航货栈',guildact:'职业与清单',fish:'垂钓升级'}

function beginTrial(){
 if(game.welcomed||choosing)return
 choosing=true
 world.sleep(true)
 arrival(buddy=>{
  game=load()
  startWith(game,buddy.id)
  choosing=false
  last=now()
  world.sleep(false)
  play('friend')
  changed()
  world.react()
  onStart()

 })
}
function visitList(s){
 let seen=new Set([s.active])
 return ['breeze','mail'].map((key,index)=>{
 const groupID=index&&series.length>2&&s.day%3===0?series[2+Math.floor(s.day/3-1)%(series.length-2)].id:key
 let subset=pals.filter(p=>p.set===groupID),pick=(s.day-1+(index?0:4))%subset.length
 let a=subset[pick]
 if(seen.has(a.id))a=subset.find(v=>!seen.has(v.id))||pals.find(v=>!seen.has(v.id))
 seen.add(a.id)
 const item=(s.day-1+(index?1:0))%4
 return {a,model:a.model,x:index?(pageTiles(s).length>12?8.36:6.38):0,z:index?3.43:-4.9,needs:{[item]:2},coins:items[item].value*2+14,fed:s.guests[index]===s.day}
 })
}

const $=id=>document.getElementById(id),sound=window.FarmAudio,play=n=>sound.play(n),now=()=>Date.now()
let preview=-1
let game,world,mode='',page='',arg='',clean=false,level,fishStop,stamp='',last=now(),savedAt=0,skyKey='',inStore=true
const info={seed:0,series:'echo',last:null,file:null,save:true}

let dragging=null
const socialPages=['naming','mycard','pair','neighbors','door','stars','discard','guestSeeds','removePeer']
const net=connect({
 state:()=>game,
 defer:()=>!!(choosing||dragging||preview>=0||page==='fish'||info.stand?.live||page==='discard'||page==='guestSeeds'),
 save,notice:msg=>toast(esc(msg)),
 lock:busy=>document.body.classList.toggle('linking',busy),
 replace:(next,switching)=>{
  game=next;level=game.lv;lastBaskets=game.counts.basketStars||0
  info.slot=null;info.back=null;info.stand=null;info.exchange=null
  if(switching){dismiss();mode='';info.planSeed=info.seed=info.wholeSeed=0;info.series=game.boxSeries||'echo'}
 },
 scene:()=>{dismiss();mode='';clean=false;redraw()},
 reward:action=>play(action==='sow'?'plant':action==='take'?'harvest':action==='water'?'water':'tap'),
 refresh:()=>{
  redraw()
  if(['neighbors','door','mycard','pair'].includes(page)&&!$('modal').querySelector('input:focus'))show(page,arg,true)
 }
})
const position=i=>fieldOrder(game)[i%PAGE_SIZE]
net.lan=localPlayers(net,()=>game,()=>page==='neighbors'||page==='door',()=>show(page,arg,true))
const visible=()=>net.garden?.tiles||pageTiles(game)
const order=()=>net.garden?.order||fieldOrder(game)
const plotNumber=j=>(net.garden?.page??game.page)*PAGE_SIZE+j
function onStart(){
 if(!game.welcomed)return beginTrial()
 if(!game.named)show('naming')
 else{
  if(preference()===null&&!$('activityChoice')){
   const banner=document.createElement('aside')
   banner.id='activityChoice'
   banner.style.cssText='position:absolute;z-index:5;left:50%;transform:translateX(-50%);top:12%;width:min(92%,445px);background:#fffae2;border:2px solid #976039;color:#67422a;border-radius:20px;padding:15px 20px;box-shadow:0 6px 24px #51341e44;font:14px/1.6 Microsoft YaHei,sans-serif'
   banner.innerHTML='<b>帮助我们改善农场体验</b><p style="margin:5px 0 10px">'+activityNote+'</p><div class="middle"><button class="act tiny mild">保持关闭</button><button class="act tiny gold">允许统计</button></div>'
   banner.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    if(!setPreference(!!i))return toast('无法保存设置')
    banner.remove()
    if(i)record(game,'start')
   })
   $('farm').appendChild(banner)
  }
  record(game,'start')
  net.tick()
 }
}
function remoteWork(action,index,extra={}){
 const g=net.garden
 if(!g||net.busy)return toast('正在连接，请稍后再试')
 net.request('work',{who:g.id,viewRev:g.rev,index,page:g.page,action,...extra})
}
function pickTile(i){
 const g=net.garden,j=i%PAGE_SIZE
 if(i!==plotNumber(j)||j>=visible().length)return
 const tile=visible()[j]
 if(mode==='shovel'){
  if(!tile)return toast('空地无需铲除')
  info.dig={index:i,tile,guest:g};return show('discard')
 }
 if(!g)return actionPlot(i)
 if(mode==='water'&&(!tile||tile.wet))return toast('这块田不需要浇水')
 if(mode==='harvest'&&stage(tile)!==2)return toast('这里还没有成熟的作物')
 if(mode==='seed'&&tile)return toast('请在空地上播种')
 if(!tile){info.guestIndex=i;return show('guestSeeds')}
 if(!tile.wet)return remoteWork('water',i)
 if(stage(tile)===2)return remoteWork('take',i)
 toast(crops[tile.id].name+' · 还需 '+left(tile.end))
}
function saveFile(raw,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function networkAction(key,id){
 const lan=net.lan
 if(key==='near'){
  lan.open=true;lan.page=0;net.found=null
  if(lan.on)lan.reload()
  return show(page)
 }
 if(key==='discover'){
  if(!lan.on&&!net.ready)return net.request()
  lan.toggle(!lan.on);return show(page)
 }
 if(key==='nearRefresh'){net.found=null;lan.reload();return show(page)}
 if(key==='nearPage'){lan.page=+id;return show(page)}
 if(key==='list')lan.open=false
 const g=net.garden
 switch(key){
 case 'return':net.garden=null;mode='';dismiss();redraw();net.next=0;return
 case 'visit':case 'turn':
  if(key==='turn'&&(!g||+id<0||+id>=g.pages))return
  return net.request('visit',key==='turn'?{who:g.id,page:+id,visitSeq:net.visitSeq}:{who:id,page:0})
 case 'dig':{
  const d=info.dig
  if(page!=='discard'||!d||d.guest!==g||mode!=='shovel')return
  if(g)return remoteWork('dig',d.index,{confirm:true})
  dismiss()
  if(!uproot(game,d.index,d.tile))return toast('作物已变化，请重新选择')
  world.burst(position(d.index),'#e0c093');changed();toast('已铲除'+crops[d.tile.id].name);return
 }
 case 'sow':
  if(g&&page==='guestSeeds')remoteWork('sow',info.guestIndex,{crop:+id,price:g.prices[id]})
  return
 case 'title':{
  if(!rename(game,$('farmTitle').value))return toast('请输入 1 至 12 个汉字、字母或数字')
  if(!game.avatar)game.avatar=game.active
  const first=page==='naming'
  if(first){
   setPreference(!!$('shareActivity')?.checked)
   record(game,'start',{pal:game.active})
  }
  if(first)dismiss()
  changed();if(navigator.onLine)net.request('sync',{},true)
  if(first)toast(!game.quest&&!stat(game,'harvest')?'点成熟作物，收下第一份礼物吧':'欢迎来到'+esc(game.name),5)
  else show('mycard')
  return
 }
 case 'avatar':if(chooseAvatar(game,id)){changed();show('mycard','',true);toast('头像已更换')}return
 case 'qty':info.qty=Math.max(1,Math.min(Math.floor(game.coin/1000),id==='3'?Infinity:(info.qty||1)+(id==='1'?-1:1)));show('stars');return
 case 'redeem':
  if(page!=='stars'||!exchangeStars(game,+id))return toast('金币不足或兑换数量不正确')
  play('buy');info.qty=1;toast('已兑换 '+id+' 颗心星',9);changed();show('stars');return
 case 'sync':return net.request()
 case 'copy':navigator.clipboard?.writeText(game.farmID).then(()=>toast('已复制农场 ID'),()=>toast('农场 ID　'+game.farmID));return
 case 'journal':net.notePage=+id;show(page);return
 case 'list':return net.request('list',{tab:id})
 case 'page':return net.request('list',{tab:net.tab,listPage:+id})
 case 'find':
  net.query=$('searchID').value.trim()
  if(!validFarmID(net.query)||game.farmID===net.query)return toast('请输入其他玩家的 9 位 ID')
  $('searchID').blur();return net.request('find',{who:net.query})
 case 'askRemove':info.who=id;return show('removePeer')
 case 'remove':if(page!=='removePeer'||id!==info.who)return
  show('neighbors');return net.request('remove',{who:id})
 case 'request':case 'accept':case 'decline':case 'cancel':return net.request(key,{who:id})
 case 'pair':net.input='';net.owner=null;show('pair');return
 case 'pairLook':
  net.input=$('pairInput').value.replace(/[\s-]/g,'').toUpperCase();net.owner=null;$('pairInput').blur()
  if(!/^[0-9A-F]{12}$/.test(net.input))return toast('请输入 12 位配对码')
  return net.request(key,{code:net.input})
 case 'pairUse':if(net.owner)return net.request(key,{code:net.input,who:net.owner.id});return
 case 'pairIssue':case 'pairRevoke':return net.request(key)
 case 'pairLeave':if(game.linkedFarm)return net.request(key);return
 case 'backup':if(info.backup)saveFile(info.backup,'风铃谷冲突备份');return
 }
}
function bindDragging(){
 const root=$('targets')
 let eat=false
 root.addEventListener('pointerdown',e=>{
  eat=false
  const el=e.target.closest('[data-a^="plot:"]')
  if(!el||e.button!==0||net.garden||net.locked||page||dragging||mode==='shovel')return
  dragging={el,x:e.clientX,y:e.clientY,id:e.pointerId,page:game.page,from:+el.dataset.slot,index:Number(el.dataset.a.split(':')[1])}
 })
 const reset=()=>{
  if(!dragging)return
  dragging.ghost?.remove();dragging.el.classList.remove('moving');dragging.over?.classList.remove('drop')
  dragging=null
 }
 document.addEventListener('pointermove',e=>{
  const d=dragging
  if(!d||e.pointerId!==d.id)return
  if(!d.ghost){
   if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return
   d.ghost=document.createElement('div');d.ghost.className='drag-soil'
   const t=game.fields[d.index];d.ghost.innerHTML=img(t?crops[t.id].img:0)+'<b>第 '+(d.index+1)+' 块</b>'
   document.body.appendChild(d.ghost);d.el.classList.add('moving');$('hover').style.display='none'
   root.setPointerCapture?.(d.id)
  }
  d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px'
  d.over?.classList.remove('drop')
  d.over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');d.over?.classList.add('drop')
 })
 document.addEventListener('pointerup',e=>{
  const d=dragging
  if(!d||e.pointerId!==d.id)return
  const to=Number(d.over?.dataset.slot);eat=!!d.ghost;reset()
  if(eat&&movePlot(game,d.page,d.index%PAGE_SIZE,d.from,to)){
   record(game,'drag',{slot:d.index+1})
   play('plant');world.burst(to,'#fff1af',12);changed()
  }
 })
 document.addEventListener('pointercancel',reset);window.addEventListener('blur',reset)
 document.addEventListener('click',e=>{if(eat){e.stopImmediatePropagation();eat=false}},true)
}

function restore(){
 try{
 const raw=localStorage.getItem(KEY)
 game=load(raw||localStorage.getItem('bellvalley.farm.harbor.2')||localStorage.getItem('bellvalley.farm.trial.1')||localStorage.getItem('bellvalley.farm.1'))
 info.migration=!raw&&game.welcomed
 info.offline=now()-game.saved>600000
 }catch{game=load();inStore=false}
 level=game.lv;lastBaskets=game.counts.basketStars||0
}
function save(){
 game.saved=now()
 try{if(choosing)return;if(!inStore)throw Error();localStorage.setItem(KEY,JSON.stringify(game));savedAt=now();info.save=true}catch{if(info.save)toast('本地保存失败，请在设置中导出存档。');savedAt=now();info.save=false}
}
function toast(label,ic=null){
 const t=document.createElement('div');t.className='toast';t.innerHTML=(ic!==null?img(ic):'')+label;$('toasts').appendChild(t);setTimeout(()=>t.remove(),2350)
 while($('toasts').childElementCount>3)$('toasts').firstElementChild.remove()
}
function floater(i,str){
 let [x,y,z]=coord(position(i)),p=world.screen(x,y+1,z),t=document.createElement('div')
 t.className='floater';t.style.left=p[0]+'px';t.style.top=p[1]+'px';t.innerHTML=str;document.body.appendChild(t);setTimeout(()=>t.remove(),1260)
}
const style=(v,w=0,h=0)=>`style="left:${v[0]}px;top:${v[1]}px;${w?`width:${w}px;height:${h}px;`:''}"`
function targets(){
 const s=game,scale=world.scale
 if(clean||preview>=0){$('targets').innerHTML='';world.bindSpots([]);return}
 let html=''
 function spot(a,x,y,z,w,h,l,ic,offset=0){
 let center=world.screen(x,y,z),pin=world.screen(x+offset,0,z)
 html+=`<button class="spot" ${style(center,scale*w,scale*h)} data-a="${a}" aria-label="${l}"></button>`
 if(a==='fish'&&pin[0]<28)pin=[36,innerHeight*.706]
 if(a==='fish'&&innerWidth>innerHeight){
  const rail=$('hud').querySelector('.economy')?.getBoundingClientRect()
  if(rail)pin[0]=Math.max(pin[0],rail.right+Math.min(innerHeight*.06,innerWidth*.06)+4)
 }
 if(a==='market'&&pin[0]>innerWidth-90)return
 if(l&&pin[0]>28&&pin[0]<innerWidth-32)html+=`<button class="pin" ${style(pin)} data-a="${a}">${ic!==null?img(ic):''}${l}</button>`
 }
 if(!net.garden){
 spot('home',-6.52,1.6,-5.25,4.6,3.65,'小屋',null)
 spot('mill',6.52,1.5,-5.52,4.27,3.9,'工坊',null)
 spot('market',9.58,1.2,1.32,3.21,2.82,'集市',null,-.15)
 spot('fish',-9.62,.31,3.87,3.88,2.92,'钓鱼',13,.14)
 spot('quest',0,1.52,-6.6,3.9,2.96,'',null)
 for(const [i,a] of info.walkers.entries()){
  const h=hero(s,a.id),small=pageTiles(s).length>12
  const size=scale*(i===0?2.38:2.03)*(small?.84:1)
  html+=`<button class="spot walker" style="width:${Math.max(size*.81,35)}px;height:${Math.max(size,38)}px" data-a="meet:${a.id}" aria-label="和${a.name}见面"><i>${hungry(h)?img(items[13].img):'♥'}</i><span>${a.name}</span></button>`
 }
 }
 let pointer=s.quest===0&&stat(s,'harvest')===0?s.fields.findIndex((t,i)=>i>=4&&stage(t)===2):-1

 const tiles=visible(),slots=order(),g=net.garden
 const sx=world.screen(-5.68,0,-2.87)
 html+=`<button data-a="shovel" class="nb-spade ${mode==='shovel'?'on':''}" aria-pressed="${mode==='shovel'}" ${style(sx)}>${img('hud3')}<b>${mode==='shovel'?'放回':'铲子'}</b></button>`
 for(let slot=0;slot<PAGE_SIZE;slot++){
  const j=slots.indexOf(slot),i=plotNumber(j),[x,,z]=coord(slot),ghost=j>=tiles.length
  const loc=style(world.screen(x,ghost ? .19 : .32,z),scale*2.84,scale*(ghost?1.48:1.68))
  if(j>=tiles.length){
   if(!g)html+=`<button class="tile nb-ghost" ${loc} data-slot="${slot}" data-a="quick:${slot}:${s.fields.length}" aria-label="开垦农田 ${landPrice(s)} 金币"><i class="nb-plus"></i><b>${img(8)}${landPrice(s)}</b></button>`
   continue
  }
  const a=tiles[j],v=stage(a),label=a?crops[a.id].name:'空地'
  let tile=!a?'<i class="nb-plus"></i><span class="timer">待种植</span>':v===2?`<span class="spr" style="animation-delay:${-.32*i}s"></span>`:`<span class="timer">${a.wet?svg('drop')+rem(a.end):svg('drop')+' 待浇水'}</span>`
  if(!g&&pointer===i)tile+=`<span class="go">${img(2)}</span>`
  html+=`<button class="tile" ${loc} data-slot="${slot}" data-a="plot:${i}" aria-label="${label} ${i+1}">${tile}</button>`
 }
 $('targets').innerHTML=html
 world.bindSpots($('targets').querySelectorAll('.walker'))
}
function audioState(){
 const d=calendar(game)
 sound.set({...game.options,weather:d.sky,night:d.night})
}
function sync(){
 const s=game,d=calendar(s),ts=now()
 const g=net.garden,tiles=Array(PAGE_SIZE).fill(null)
 visible().forEach((a,j)=>{tiles[order()[j]]=a?{id:a.id,stage:stage(a,ts),wet:a.wet}:{}})
 info.visit=visitList(s);info.walkers=g?[]:walkers(s);world.sync({walkers:info.walkers,walkSeed:s.walk.route,tiles,model:pet(s).model,town:s.town,route:s.ship?shipReady(s)?2:1:0,decos:g?.slots||s.slots,night:d.night,sky:d.sky,quality:s.options.quality,season:d.season,...(preview>=0?{night:false,sky:preview===3?'snow':'sun',season:preview}:{})})
 let key=[d.sky,d.night].join()
 if(skyKey!==key){skyKey=key;audioState()}
}

function tour(){
 return `<div class="season-tour"><strong>四季预览</strong>${seasons.map((name,i)=>`<button data-a="scenery:${i}" aria-pressed="${preview===i}">${name}</button>`).join('')}<button data-a="leaveTour">返回农场</button></div>`
}
function redraw(){
 world.highlight(-1);sync();$('hud').innerHTML=preview>=0?tour():net.garden?awayHud(net.garden,game,mode):hudHtml(game,mode,info.seed,clean,world.zoom,net);targets();$('hover').style.display='none'
 stamp=signature()
}
function changed(){
 net.touch()
 cashEntry(game,memo)
 const prize=game.counts.basketStars||0
 if(prize>lastBaskets&&['收成与升级','全场直供','全场入库'].includes(memo))toast('丰收礼 · 心星 +'+(prize-lastBaskets),9)
 lastBaskets=prize
 if(level<game.lv){play('level');toast(`升到 Lv. ${game.lv}！心星 +${3*(game.lv-level)}`+(crops.filter(a=>a.level>level&&a.level<=game.lv).map(a=>`　解锁${a.name}`).join('')),9)}
 level=game.lv;save();redraw()
}
function dismiss(){
 if(info.stand?.live||info.stand?.done)info.stand=null
 if(stopPreview){stopPreview();stopPreview=null}
 if(fishStop){fishStop();fishStop=null}
 page='';arg='';$('wrap').hidden=true;$('modal').innerHTML='';world.sleep(false)
}
function show(type,key='',keep=false){
 if(stopPreview){stopPreview();stopPreview=null}
 let modal=$('modal'),prior=keep?modal.querySelector('.pane')?.scrollTop||0:0
 if(fishStop){fishStop();fishStop=null}
 if(type==='box'){key=key||info.series;info.series=key}
 page=type;arg=key
 $('wrap').hidden=false;world.sleep(true)
 modal.className=type==='fish'?'fishModal':['pal','settings','quest','reveal','odds','calendar','confirm','home'].includes(type)?'narrow':''
 if(socialPages.includes(type)){
  info.backup=localStorage.getItem(net.backup+game.farmID)
  modal.className='narrow nb-modal '+type
  modal.innerHTML=socialPanel(type,game,net,info)
  if(type==='naming')$('farmTitle').focus()
  if(keep)modal.querySelector('.pane').scrollTop=prior
  return
 }
 modal.innerHTML=panel(game,type,key,info)
 modal.querySelector('.pane')?.insertAdjacentHTML('afterbegin',crewStrip(game,type,info))
 if(modal.querySelector('.pane'))modal.querySelector('.pane').scrollTop=prior
 if(type==='reveal'&&$('showroom'))stopPreview=showroom($('showroom'),530).interactive(info.last.model,true,true)
 if(type==='pal'&&$('showroom'))stopPreview=showroom($('showroom'),530).interactive(pals.find(x=>x.id===key).model,true,info.celebrate===key)
 info.celebrate=''
 if(type==='fish')fishStop=mountFish(game,info,{play,toast,save,record,changed:()=>{memo='垂钓与升级';changed()},show})

}
function update(){changed();if(page&&page!=='fish')show(page,arg,true)}
function actionPlot(i,tool=mode,group=false){
 const a=game.fields[i],v=stage(a);let result=false
 if(tool==='water'&&!a&&!group){info.slot=i;show('seed');return}
 if(!tool)tool=v===2?'harvest':!a?'seed':'water'
 if(tool==='harvest'&&v===2){
 memo='收成与升级'
 let h=harvest(game,i)
 if(h){floater(i,h.paid?img(8)+' +'+h.paid:itm(h.id)+' +'+h.n);world.burst(position(i));result=true}
 }else if(tool==='water'&&v!==2&&a){
 result=water(game,i)
 if(result){world.burst(position(i),'#90e9ff',23);floater(i,img(1)+' '+left(a.end))}
 }else if(tool==='seed'&&!a){
 if(!mode&&!group){info.slot=i;show('seed');return}
 memo='购买种子';let balance=game.coin
 result=sow(game,i,info.seed)
 if(result){world.burst(position(i),'#d3f55e',8);if(!group)floater(i,itm(info.seed)+(balance===game.coin?' 赠种':' −'+(balance-game.coin)))}
 else if(!group)toast('金币不够，先去集市卖点收成吧',8)
 }else if(!group&&v===2&&tool!=='harvest'){return actionPlot(i,'harvest')}
 if(group)return result
 if(result){play(tool==='seed'?'plant':tool);world.react(position(i));changed()}
 else if(a)toast(crops[a.id].name+' · '+(a.wet?'还需 '+left(a.end):'等待浇水'),crops[a.id].img)
 else if(tool!=='seed'){info.slot=i;show('seed')}
}
function batch(){
 if(!mode||net.garden||mode==='shovel')return
 let total=0
 pageTiles(game).forEach((a,i)=>{if(actionPlot(i+game.page*PAGE_SIZE,mode,true))total++})
 if(total){play(mode==='seed'?'plant':mode);world.react();changed();toast(`已${{water:'浇灌',seed:'播种',harvest:'收获'}[mode]} ${total} 块田地`,{water:1,harvest:2,seed:0}[mode])}
 else toast(mode==='seed'?'没有空地或金币不足':mode==='water'?'田里暂时不用浇水':'还没有成熟的作物')
}
function selectTool(a){
 if(page)dismiss()
 mode=mode===a?'':a
 if(a==='seed'){mode='';info.slot=null;show('seed')}
 redraw()
}
function handle(cmd){
 if(choosing||net.locked||page==='naming'&&cmd!=='net:title')return
 if(cmd==='activity'&&page==='settings'){
  const enabled=preference()!=='on'
  if(!setPreference(enabled))return toast('无法保存统计设置')
  $('activityChoice')?.remove()
  if(enabled)record(game,'start')
  show('settings','',true)
  return toast(enabled?'已开启本机操作统计':'已关闭，未发送的操作记录已清空')
 }
 return observe(game,cmd,info,net.garden,()=>dispatch(cmd))
}
function dispatch(cmd){
 const s=game,[a,k,j]=cmd.split(':'),i=Number(k),p=pals.find(v=>v.id===k)
 if(choosing||net.locked||page==='naming'&&cmd!=='net:title')return
 if(a==='net')return networkAction(k,j)
 if(a==='door'||a==='neighbors'){
  net.lan.open=false
  net.tab=a==='neighbors'&&net.requests?'received':'friends';net.found=null;net.rows=[];show(a)
  return net.request('list',{tab:net.tab})
 }
 if(a==='shovel'){mode=mode==='shovel'?'':'shovel';redraw();return}
 if(a==='plot')return pickTile(i)
 if(net.garden&&a!=='close'){
  if(['seed','harvest','water'].includes(a)){mode=mode===a?'':a;redraw()}
  return
 }
 if(a==='quick'){
  if(mode==='shovel')return toast('请先放回铲子')
  if(!reclaim(s,s.page,i,Number(j)))return toast(s.coin<landPrice(s)?'开垦还差 '+(landPrice(s)-s.coin)+' 金币':'请重新选择地块')
  memo='开垦农田';play('level');changed();world.burst(i);return toast('新田已开垦',0)
 }
 if(a==='stars')info.qty=1
 // Resolve a new game day even when a click arrives just ahead of the UI timer.
 if(now()-s.anchor+s.elapsed>=DAY){
  tick()
  if(['festival','welcome','guildact','fleet','ship','cook','shop'].includes(a)&&!info.stand?.live)return toast('已换日，请核对更新后的内容')
 }
 if(a==='scenery'&&Number.isInteger(i)&&i>=0&&i<4){dismiss();mode='';preview=i;redraw();world.react();return}
 if(a==='leaveTour'){preview=-1;redraw();return}
 if(preview>=0)return
 if(!['plot','all','draw','ship','claim','fish','equip','take','cook','give','talk'].includes(a))play('tap')
 memo=descriptions[a]||'经营结算'
 if(a==='ex'||a==='village'||a==='lake'){
  const res=(a==='ex'?marketAction:a==='village'?townAction:lakeAction)(s,cmd,info)
  if(res.msg){toast(res.msg);if(res.ok)play(a==='ex'?'sell':'quest')}
  changed()
  if(a==='lake'&&res.go!==undefined)show('fish',res.go)
  else show(page,arg,true)
  return res.ok
 }
 if(a==='guildact'||a==='fleet'){
  const str=a==='fleet'?fleetAction(s,cmd,arg,info):guildAction(s,cmd)
  if(str===false)toast('条件有变化，请重新核对')
  if(str){toast(str);play('quest')}
  changed();show(page,arg,true);return
 }
 if(a==='shop'){
  memo=k==='open'?'摊位租金':'风铃小铺'
  shopAction(s,cmd,info,play);changed();show('stand','',k==='pick'||k==='tier');return
 }
 switch(a){
 case 'batch':if([1,3,5].includes(i)){info.batch=i;show('mill',arg,true)}return
 case 'water':case 'harvest':case 'seed':selectTool(a);return
 case 'all':batch();return
 case 'cancel':mode='';redraw();return
 case 'choose':
 if(!crops[i]||s.lv<crops[i].level)return
 info.planSeed=info.seed=i;mode='seed';dismiss()
 if(info.slot!=null){let n=info.slot;info.slot=null;actionPlot(n,'seed')}
 redraw();return
 case 'close':info.slot=null;play('close');dismiss();return
 case 'meet':
 if(!s.owned[k]||!walkers(s).some(a=>a.id===k)){redraw();return}
 play('friend');world.react(null,k);show('pal',k);return
 case 'talk':play('friend');world.react();show('pal',s.active);return
 case 'screen':{
 if(page!=='settings'||!['auto','portrait','landscape'].includes(k)||k===window.valleyLayout)return
 save()
 if(!info.save)return toast('请先导出存档再切换显示方式')
 try{localStorage.setItem('valley.layout',k)}catch{return toast('当前无法保存显示设置')}
 if(window.valleyFramed)parent.postMessage('valley.resize','*')
 else location.reload()
 return}
 case 'zoom':world.resize(world.zoom===1?1.18:1);redraw();return
 case 'clean':clean=!clean;redraw();return
 case 'fullscreen':
 if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast('当前窗口不支持全屏'))
 else document.exitFullscreen?.()
 return
 case 'welcome':{
 let v=info.visit[i]
 if(!v||v.fed||!enough(s,v.needs))return
 consume(s,v.needs);s.guests[i]=s.day;count(s,'welcome');s.coin+=v.coins;s.star+=3+rank(s,'friend');exp(s,6);play('quest')
 dismiss();toast('来客委托 · 金币 +'+v.coins+'　心星 +'+(3+rank(s,'friend')),v.a.img);break}
 case 'rename':{
 if(!rename(s,$('rename').value))return toast('请输入 1 至 12 个汉字、字母或数字')
 toast('农场名字已保存');break}
 case 'wincheck':location.href='bellvalleyfarm:check';return
 case 'toggle':if(['music','sfx','quality'].includes(k)){s.options[k]=!s.options[k];audioState()}break
 case 'export':{
 save();let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));link.download='风铃谷存档-Lv'+s.lv+'-'+now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return}
 case 'import':$('upload').click();return
 case 'reset':info.file=null;show('confirm');return
 case 'replace':if(!net.reset())return toast('正在保存，请稍后再试')
 game=info.file||load();game.farmID=load().farmID;game.syncRev=0;game.linkedFarm=false;game.named=false;level=game.lv;info.file=null;mode='';info.planSeed=info.seed=info.wholeSeed=0;info.back=null;info.slot=null;info.stand=null;info.cover=false;info.exchange=null;info.batch=1;info.freight=1;info.itinerary={};inStore=true;dismiss();audioState();changed();onStart();return
 case 'claim':{
 let {q,done}=qdata(s);if(!done)return
 s.coin+=q[4];s.star+=q[5];s.quest++
 if(s.quest>=missions.length)s.goal=stat(s,mission(s)[2])
 exp(s,8);play('quest');toast(`手记奖励 · 金币 +${q[4]}　心星 +${q[5]}`,5)
 dismiss();mode='';break}
 case 'festival':{
 if(!claimFestival(s))return
 play('quest');toast('节庆回礼 · 100 金币和 8 颗心星',6);break}
 case 'roll':if(s.roll>=2){if(s.coin<15)return toast('换单需要 15 金币');s.coin-=15}s.roll++;roll(s,i);break
 case 'ship':{
 let o=s.orders[i];if(!o||!enough(s,o.needs)||s.delivered>=quota(s))return
 s.delivered++
 consume(s,o.needs);let n=orderCoin(s,o),stars=o.star+(Math.random()*100<buff(s,'star')?1:0)
 work(s,'orders');s.coin+=n;s.star+=stars;exp(s,o.xp);count(s,'order');roll(s,i);play('quest');toast(`交付成功 · 金币 +${n}　心星 +${stars}`,5);break}
 case 'cook':{
 if(!cook(s,i,Number(j)||1))return toast('请检查材料、工位和加工费')
 play('craft');toast('开始制作'+items[i].name+' ×'+(Number(j)||1),items[i].img);break}
 case 'take':{
 const o=take(s,i);if(!o)return
 play('ready');toast(items[o.id].name+' ×'+o.n+' 已放入背包',items[o.id].img);break}


 case 'wholeSeed':if(crops[i]&&s.lv>=crops[i].level){info.planSeed=info.wholeSeed=i;show('whole','',true)}return
 case 'bulk':{
 if(page!=='whole')return
 let total=0,qty=0,paid=0,ts=Date.now(),id=Number(j)
 const planting=k==='plant',watering=k==='water'
 if(!planting&&!watering&&!['store','cash'].includes(k))return
 if(planting&&(!crops[id]||s.lv<crops[id].level))return
 const limit=planting?plantingPlan(s,id).num:Infinity
 if(planting)info.planSeed=id
 memo=planting?'全场播种':watering?'全场浇水':k==='cash'?'全场直供':'全场入库'
 for(let at=0;at<s.fields.length;at++){
  if(planting){if(total>=limit)break;if(sow(s,at,id))total++}
  else if(watering){if(water(s,at,ts))total++}
  else {const h=harvest(s,at,k==='cash');if(h){total++;qty+=h.n;paid+=h.paid}}
 }
 if(total){play(planting?'plant':watering?'water':'harvest');toast(memo+' · '+total+' 块'+(qty?' · '+qty+' 份':'')+(paid?' · +'+paid+' 金':'  '),planting?0:watering?1:2)}
 break}
  case 'field':case 'turn':case 'jump':{
 const n=a==='jump'?Number($('jump').value)-1:i
 if(!Number.isInteger(n)||n<0||n>=Math.ceil(s.fields.length/PAGE_SIZE))return
 s.page=n;info.slot=null;changed();if(page)show('estate');return}
 case 'expand':{
 if(!expand(s))return toast('开垦还差 '+(landPrice(s)-s.coin)+' 金币')
 memo='开垦农田';info.slot=null;play('level');toast('新田已开垦 · 第 '+(s.page+1)+' 页',0);changed();show('estate','',true);return}
 case 'improve':
 if(!improve(s,i))return
 memo='升级农田';play('buy');toast('第 '+(i+1)+' 块田升至 Lv.'+s.tiers[i],0);break
 case 'consign':s.coop=!s.coop;toast(s.coop?'收获即结款 · 全场直供':'收获入仓 · 自主经营',s.coop?8:3);break
 case 'crew':
 if(!jobs[k])return
 if(page!=='crew'&&page!=='tree')info.back=[page,arg]
 if(page==='tree'&&!info.back)info.back=['pal',arg]
 info.picking=false;info.job=k;show('crew',k);return
 case 'pickstaff':
 if(page==='crew'&&k===arg){info.picking=!info.picking;show('crew',k)}
 return
 case 'goback':{
 const prev=info.back||[];info.back=null;if(prev[0])show(...prev);else dismiss();return}
 case 'assign':{
 if(page!=='crew'||k!==arg||!assign(s,k,j))return
 info.picking=false
 break}
 case 'tree':if(p&&s.owned[k]){if(page!=='crew')info.back=['pal',k];show('tree',k)}return
 case 'power':{
 if(!p||!(page==='crew'&&s.teams[arg]?.includes(k)||['tree','pal','power'].includes(page)&&arg===k))return
 const slot=Number(j),state=powerState(s,p,slot)
 if(!state)return
 info.power=slot;show('power',k);return}
 case 'castskill':{
 if(page!=='power'||arg!==k||Number(j)!==info.power)return
 const [,,,day,target]=cmd.split(':')
 const result=activate(s,p,info.power,target,Number(day))
 toast(result.msg,p.img)
 if(!result.ok){show('power',k,true);return}
 play('level');memo='伙伴技能';changed();show('tree',k);return true}
 case 'learn':{
 if(page!=='tree'||arg!==k||!p||!learn(s,p,Number(j),msg=>toast(msg,p.img)))return
 const node=stats(s,p).nodes[Number(j)]
 play('level');toast(node.name+' · '+node.rank+' 级 · '+(node.power?describe(node.power,node.rank):'+'+node.current+'%'),p.img);break}
 case 'convert':case 'study':
 if(!train(s,p,a==='convert',msg=>toast(msg,p.img)))return
 play('quest');break
 case 'focus':
 if(!p)return
 s.pool[p.set]=poolInfo(s,p.set).pity;s.pool[p.set].focus=k;break
 case 'upgrade':{
 let fee=upgrades[i].cost[s.up[i]]
 if(!fee||s.coin<fee)return
 s.coin-=fee;s.up[i]++;count(s,'upgrade');play('buy');toast(upgrades[i].name+' 已升级',upgrades[i].img);break}
 case 'deco':case 'move':case 'hide':{
 if(a==='deco'){
 let dec=decorList[i];if(s.coin<dec.cost||s.decor.includes(i))return
 s.coin-=dec.cost;s.decor.push(i);count(s,'decor');play('buy')
 }
 if(!s.decor.includes(i))return
 let z=s.slots.indexOf(i)
 if(a==='hide'){if(z>=0)s.slots[z]=null}
 else if(z<0){
 let hole=s.slots.findIndex(v=>v==null);s.slots[hole<0?s.slots.length:hole]=i
 }else{let next=(z+1)%8;s.slots[z]=s.slots[next]??null;s.slots[next]=i}
 toast(decorList[i].name+(a==='hide'?'已收起':' · '+['东边小路','花门左侧','花门右侧','西边栅栏','东边栅栏','溪岸','风车小径','门前草坪'][s.slots.indexOf(i)]),decorList[i].img)
 break}
 case 'draw':{
 const many=j==='10'?10:1,d=series.find(a=>a.id===k)
 if(!d||s.star<d.price*many)return
 info.results=Array.from({length:many},()=>draw(s,k))
 info.last=info.results.find(o=>o.id)||info.results[0];info.series=k;play(info.last.id?'rare':'draw');changed();show('reveal');return}
 case 'equip':
 if(!s.owned[k])return
 s.active=k;play('friend');dismiss();mode='';changed();world.react();toast(p.say,p.img);return
 case 'exchange':{
 let n=p.rare?24:12;if(s.owned[k]||s.thread<n)return
 s.thread-=n;s.owned[k]=1;hero(s,k);play('rare');toast('结识了'+p.name,p.img);break}
 case 'eat':{
 const meal=feed(s,k,Number(j))
 if(!meal){show('feed',k,true);return}
 info.celebrate=k;play('friend');world.react(null,k)
 toast(p.name+' · 饱食 +'+Math.floor(meal.amount),items[Number(j)].img)
 changed();show('pal',k);return}
 case 'give':{
 const gift=give(s,k,Number(j))
 if(!gift){show('gift',k,true);return}
 info.celebrate=k;world.react(null,k)
 if(gift.reward)toast('收到专属回礼 · '+items[gift.reward].name+' ×1',items[gift.reward].img)
 play('friend');toast(p.name+'收下了礼物'+(gift.plus?' · 亲密 +'+gift.plus:'')+(gift.xp?' · 成长 +'+gift.xp:''),p.img);changed();show('pal',k);return}
 default:show(a,k||'');return
 }
 update()
 return true
}
function signature(){let t=now(),d=calendar(game);return [game.day,game.walk?.until,giftDate(),...info.walkers.map(a=>hungry(hero(game,a.id))),d.night,!!shipReady(game),(['whole','estate'].includes(page)?game.fields.reduce((n,a)=>n+(stage(a,t)===2),0):0),...visible().map(a=>stage(a,t)),...game.work.map(a=>a.end<=t)].join('|')}
function tick(){
 const s=game,t=now()
 if(choosing||document.hidden||net.locked)return
 net.tick()
 const lastWalk=s.walk?.until,days=advance(s,t)
 if(s.walk?.until!==lastWalk)save()
 if((page==='crew'||page==='tree')&&Math.floor(t/5000)!==info.pulse){info.pulse=Math.floor(t/5000);show(page,arg,true)}
 const next=Math.floor(t/1800000),newPeriod=period!==next;period=next
 if(days){
 const d=calendar(s)
 toast(seasons[d.season]+'季 '+d.month+' 月 '+d.day+' 日 · '+weathers[d.sky][0]+'　心愿单额度已恢复',5)
 info.visit=visitList(s);save()
 }
 if(days&&['orders','calendar','visit','sail','guild','seed','mill','stand','power'].includes(page)||newPeriod&&['market','guild','mill','bag','seed','town','power'].includes(page))show(page,arg,true)
 if(signature()!==stamp){

 redraw()
 if(['mill','sail','guild','estate','whole','pals','pal','gift','feed'].includes(page))show(page,arg,true)
 if(!page)play('ready')
 }
 if($('clock'))$('clock').textContent=calendar(s).hour
 for(const el of document.querySelectorAll('[data-end]')){let val=left(+el.dataset.end);if(val!==el.textContent)el.textContent=val}
 if(t-savedAt>8000)save()
}
function events(){
 bindDragging()
 document.addEventListener('pointerdown',()=>sound.unlock(),true)
 document.addEventListener('pointerdown',net.wake,true)
 document.addEventListener('keydown',net.wake,true)
 document.addEventListener('click',ev=>{
 if(net.locked)return
 if(page==='naming'&&ev.target.closest('button')?.dataset.a!=='net:title')return
 if(ev.target===$('wrap')){dismiss();return}
 let b=ev.target.closest('button[data-a]');if(b&&!b.disabled)handle(b.dataset.a)
 else if(ev.target===$('scene')&&mode&&!page){mode='';redraw()}
 })
 $('targets').addEventListener('pointerover',e=>{
 let el=e.target.closest('.tile')
 if(!el||dragging||net.garden||el.classList.contains('nb-ghost')||e.pointerType==='touch')return
 const id=+el.dataset.a.split(':')[1],t=game.fields[id],h=$('hover'),r=el.getBoundingClientRect()
 world.highlight(Number(el.dataset.slot))
 const climate=t&&forecast(game,t).climate
 h.textContent=mode==='shovel'?'铲除作物':!t?mode==='seed'?'播种'+crops[info.seed].name:'点击播种':crops[t.id].name+' · '+(stage(t)===2?'点击收获':(t.wet?'已浇水':'点击浇水')+' · 丰收 +'+chance(game,t)+' 点')+' · '+(climate.local?'当季 +':'反季 ')+climate.percent+'%'
 h.style.cssText=`display:block;left:${Math.max(80,Math.min(innerWidth-80,r.x+r.width/2))}px;top:${r.y-14}px`
 })
 $('targets').addEventListener('pointerout',()=>{world.highlight(-1);$('hover').style.display='none'})
 document.addEventListener('input',e=>{if(e.target.id==='vol'){game.options.volume=Number(e.target.value)/100;audioState();save()}})
 $('upload').addEventListener('change',async e=>{
 let f=e.target.files[0];if(!f)return
 e.target.value=''
 try{
 if(!f.size||f.size>64000000)throw Error()
 let file=load(await f.text())
 for(let arr of [file.slots,file.decor])if(!Array.isArray(arr)||arr.length>8||arr.some(i=>i!=null&&(!Number.isInteger(i)||!decorList[i])))throw Error()
 if(!file.work.every(w=>items[w.id]?.needs&&Number.isFinite(w.end))||!file.owned[file.active]||!Number.isInteger(file.day)||file.day<1||!Number.isInteger(file.quest)||file.quest<0||file.up.some(v=>v<0||v>3||!Number.isInteger(v)))throw Error()
 if(Object.values(file.bag).some(v=>!Number.isSafeInteger(v)||v<0))throw Error()
 info.file=file;show('confirm')
 }catch{toast('无法读取，请使用风铃谷导出的 JSON 存档')}
 })
 document.addEventListener('keydown',e=>{
 if(net.locked)return
 if(e.target.tagName==='INPUT'&&e.key==='Enter'){if(e.target.id==='farmTitle')handle('net:title');if(e.target.id==='searchID')handle('net:find');return}
 if(page==='naming')return
 if(choosing||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 sound.unlock()
 if(e.key==='Escape'){if(preview>=0)return handle('leaveTour');if(page)dismiss();else{clean=false;mode='';redraw()}return}
 if(page||clean||preview>=0)return
 if(e.code==='Space'){e.preventDefault();handle('all')}
 else if(/^[1-7]$/.test(e.key))handle(['seed','water','harvest','bag','market','mill','build'][+e.key-1])
 })
 window.addEventListener('resize',()=>{world.resize();redraw()})
 window.addEventListener('pagehide',()=>{fishStop?.pause?.();save()})
 document.addEventListener('visibilitychange',()=>{last=now();if(document.hidden){
  fishStop?.pause?.();save()
  if((game.syncDirty||packet(game.farmID).rows.length)&&navigator.onLine&&!net.busy)net.request('sync',{},true)
 }else{net.wake();net.next=0;tick();redraw()}})
 window.addEventListener('online',()=>{net.wake();net.next=0;net.tick()})
 $('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();save();toast('画面暂时中断，已保存进度')})
 $('scene').addEventListener('webglcontextrestored',()=>{location.reload()})
}
$('intro').src=art('piro0');$('loading').style.backgroundImage=`url("${art('meadow')}")`
setTimeout(async()=>{
 try{
 await Promise.all([install(window.PACKS),loadPals()])
 restore()
 world=makeWorld($('scene'),arch,$('fx'),()=>{
 document.body.classList.add('on');setTimeout(()=>$('loading').remove(),600)
 if(!info.save)toast('本地保存不可用，请在设置中导出进度')
 else if(info.migration)toast('已接续旧农场，原存档单独保留',7)
 else if(info.offline&&game.welcomed)toast('欢迎回来 · '+game.fields.filter(x=>stage(x)===2).length+' 块成熟 · '+game.work.filter(w=>w.end<=now()).length+' 批完工'+(shipReady(game)?' · 船已归港':''),7)
 })
 last=now();events();redraw();onStart();
 setInterval(()=>{const q=info.stand;if(page!=='stand'||!q?.live||document.hidden)return
 const bar=$('shopTime')
 if(now()>=q.until){handle('shop:serve:-1:'+q.step);return}
 if(bar)bar.style.width=100*(q.until-now())/q.duration+'%'
 },55)
 save();setInterval(tick,500)
 }catch(e){
 console.error(e);$('loadline').textContent='无法启动 3D 画面，请用开启硬件加速的新版 Edge 或 Chrome 打开。'
 }
},60)


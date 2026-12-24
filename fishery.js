import {work,team,perk,jobs,assign,jobOf,hero,settle,hungry,fishBudget,startLine,stopLine} from './crew.js'
// 风铃钓场 · 鱼饵、垂钓和鱼谱。素材编号沿用集市和风车工坊的稳定 ID。
import {items,fish,pals,meals} from './catalog.js'
import {pantry,feed,stock,enough,consume,materialCost,exp,calendar,count,buff} from './logic.js'

const FULL=6, REFILL=600000, PULL=18, LIMIT=9999
const baits=[
 {name:'天然饵',icon:'foods12',rates:[47,32,11,7,2.6,.4],desc:'岸边的小虫。每 10 分钟恢复 1 份，离线也算。'},
 {name:'麦香饵',icon:'foods2',rates:[34,33,16,12,4,1],needs:{2:1,0:1},n:3,desc:'容易遇到银鳞鱼和金尾鲤，适合攒一船货。'},
 {name:'莓果饵',icon:'foods1',rates:[18,17,38,19,6,2],needs:{1:1,20:1},n:3,desc:'桃花鳟最喜欢果香，钓到后可以做蓝莓鱼排。'},
 {name:'鲜香饵',icon:'extra1',rates:[10,9,15,40,22,4],needs:{3:1,20:1,21:1},n:3,desc:'多半引来青团鲀或云纹锦鲤，雨天尤其合适。'},
 {name:'星露饵',icon:'extra6',rates:[0,0,17,27,39,17],needs:{4:1,6:1,23:1},n:4,desc:'至少钓到少见鱼。夜晚最容易遇见星河斗鱼。'}
]
const uses=['烤银鳞鱼 · 制饵原料','番茄鱼锅 · 制饵原料','蓝莓鱼排','星露饵原料','星夜礼篮','收藏 · 集市出售']
const chances=['全天都能遇见','全天都能遇见','晴天更活跃','起风时更活跃','雨天更活跃','夜晚更活跃']
const lengths=[[8,22],[15,45],[24,56],[12,27],[32,83],[9,21]]
const levels=[0,12,42,100,200,400,800,1600]
const titles=['岸边新手','芦苇钓手','池塘常客','水波行家','锦鲤之友','夜钓名人','河湾大师','星河钓王']
const loot=[0,1,2,2,3,4,5,6]
const int=(v,hi=1e10)=>Number.isSafeInteger(v)&&v>=0&&v<=hi
const vec=(v,n,ok)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(ok)
const ok=(msg='')=>({ok:true,msg}),no=msg=>({ok:false,msg})
const countOf=(s,id)=>s.bag[id]||0
const score=s=>(s.counts.fish||0)+(s.counts.perfect||0)+2*((s.record[24]||0)+(s.record[25]||0))
const tier=s=>levels.filter(x=>x<=score(s)).length-1
const pier=s=>s.town?.[0]||0
const hasSet=s=>fish.every(f=>s.record[f.id]>0)
const img=k=>'<img alt="" src="'+window.ART[k]+'">'
const pic=id=>img(items[id].img)
const button=(a,label,cls='',disabled=false)=>'<button type="button" data-a="'+a+'" class="act '+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>'

const gear=[
 {name:'素竹竿',desc:'轻装上阵，不消耗渔具。',cost:0},
 {name:'风铃漂',desc:'游标减速 30%，留出更多判断时间。',cost:4},
 {name:'并蒂网',desc:'成功时额外带回一条同种鱼，连钓奖励不叠加。',cost:12},
 {name:'软梢钩',desc:'咬钩后多等 4 秒，收线区额外加宽 6 个百分点。',cost:6}
]
const spots=['荷香浅湾','水车急滩']
const strokes=[['力度','轻挑','稳提','重扬'],['竿向','直提','侧引'],['收线','慢收','快收']]
const clues=[
 ['竿尖点了点水','竿身弯成月牙','竿梢猛地一沉'],
 ['浮漂直直沉下','浮漂斜着滑开'],
 ['水纹一圈圈散开','鱼尾拍出一串急浪']
]
const profiles=[[0,0,0],[1,1,0],[1,0,1],[0,1,1],[2,0,0],[2,1,1]]
// This affects landing only. Encounter weights, pity and bait consumption stay independent.
const difficulty={
 '普通':{range:[3,8],speed:1,narrow:0},
 '少见':{range:[-5,-1],speed:1.06,narrow:.01},
 '珍稀':{range:[-12,-6],speed:1.12,narrow:.02},
 '传说':{range:[-20,-13],speed:1.18,narrow:.03}
}
const active=new WeakMap()
export const DIVINE_STREAK=5
const extraLake=()=>({angler:'',spot:0,shells:0,kit:[2,1,1],tool:0,visit:null})
export function freshLake(){
 return {selected:0,wild:FULL,next:0,boxes:[0,0,0,0],basis:[0,0,0,0],pull:0,streak:0,best:0,lengths:[0,0,0,0,0,0],rare:0,legend:0,paid:0,album:false,...extraLake()}
}
export function checkLake(a){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>k!=='tips'&&!Object.hasOwn(freshLake(),k)))return false
 if(!int(a.selected,4)||!int(a.wild,FULL)||!int(a.next,1e14)||(a.wild===FULL)!==(a.next===0))return false
 if(!vec(a.boxes,4,x=>int(x,LIMIT))||!vec(a.basis,4,x=>Number.isFinite(x)&&x>=0&&x<=1e10)||a.selected>0&&!a.boxes[a.selected-1])return false
 if(!int(a.pull,PULL-1)||!int(a.best)||!int(a.streak,a.best)||!vec(a.lengths,6,x=>int(x,830)))return false
 if(!int(a.rare,11)||!int(a.legend,39)||!int(a.paid,levels.length-1)||typeof a.album!=='boolean')return false
 if(Object.hasOwn(a,'tips')&&typeof a.tips!=='boolean')return false
 if(Object.keys(extraLake()).every(k=>!Object.hasOwn(a,k)))return true
 const e=a.visit
 return typeof a.angler==='string'&&(!a.angler||pals.some(p=>p.id===a.angler))&&int(a.spot,1)&&int(a.shells)&&
  vec(a.kit,3,x=>int(x,LIMIT))&&int(a.tool,3)&&(!a.tool||a.kit[a.tool-1]>0)&&
  (e===null||e&&Object.keys(e).length===2&&int(e.type,2)&&int(e.fish,5))
}
export function restoreLake(s){
 s.lake={...extraLake(),...s.lake}
 delete s.lake.tips // 3.2.0 allowed highlighting answers.
 const id=s.lake.angler
 if(id&&(!s.owned[id]||jobOf(s,id)||s.heroes[id]?.shifts.some(w=>w.job!=='angler')))throw Error('钓手与排班冲突，请检查存档')
}
// Lazily resolve resting time. Looking at the panel never spends or resets a charge.
function reserve(l,at=Date.now()){
 if(!l.next||at<l.next)return {wild:l.wild,next:l.next}
 const gained=1+Math.floor((at-l.next)/REFILL),wild=Math.min(FULL,l.wild+gained)
 return {wild,next:wild===FULL?0:l.next+gained*REFILL}
}
const pad=t=>String(t).padStart(2,'0')
function supply(s){
 const l=s.lake,b=l.selected,{wild,next}=reserve(l)
 if(b)return baits[b].name+' × '+l.boxes[b-1]
 return (wild?'天然饵 '+wild+'/'+FULL:'空钩守钓')+(next?' · '+clock(next-Date.now()):'')
}
function clock(ms){
 const t=Math.max(0,Math.ceil(ms/1000))
 return Math.floor(t/60)+':'+pad(t%60)
}
function spend(s,id,now){
 const l=s.lake
 if(!id){
  const r=reserve(l,now)
  l.wild=Math.max(0,r.wild-1); l.next=r.next||now+REFILL
  return 0
 }
 const i=id-1,cost=l.basis[i]
 if(--l.boxes[i]===0){l.basis[i]=0;l.selected=0}
 return cost
}
function species(s,bait,wild,combo,staff,rand){
 const l=s.lake,d=calendar(s)
 if(wild)return rand()<.6?0:1
 if(l.legend>=39)return 5
 const boost=d.night?5:({sun:2,wind:3,rain:4})[d.sky]
 const bonus=perk(s,'fish',0,staff)/100
 const rates=baits[bait].rates.map((w,i)=>{
  if(l.rare>=11&&i<4)return 0
  const chain=i>=2?1+Math.min(5,combo)*.075:1
  const spot=l.spot?[.8,.9,.95,1.4,1.5,1.5][i]:[1,1,1.35,1,1,1][i]
  return w*spot*(i===boost?1.8:1)*(i>=4?(1+bonus)*(1+.1*pier(s)):1)*chain*(s.record[i+20]?1:1.2)
 })
 let spin=rand()*rates.reduce((a,b)=>a+b,0)
 for(let i=0;i<rates.length;i++)if((spin-=rates[i])<0)return i
 return 5
}
export function startCast(s,rand=Math.random,now=Date.now()){
 const l=s.lake,id=l.angler
 if(active.has(s))return no('已经有一根鱼线在水里了')
 if(l.visit)return no('先看看岸边的奇遇吧')
 if(!id||!s.owned[id]||jobOf(s,id))return no('请先选择一位空闲的钓手')
 const h=hero(s,id);settle(h,now)
 if(hungry(h))return no('钓手饿了，请先喂养到 20 点饱食度')
 const bait=l.selected,tool=l.tool,combo=l.streak,wild=!bait&&!reserve(l,now).wild
 if(bait&&!l.boxes[bait-1]||tool&&!l.kit[tool-1])return no('请重新选择鱼饵或渔具')
 // A saved, partly wound empty line shortens the next wait once.
 const wait=Math.round(wild?36000-1600*l.pull+rand()*5000:5400+rand()*2100)
 const line=startLine(s,wait+2000,wait+10500+(tool===3?4000:0),now)
 if(!line)return no(h.full<21?'饱食度撑不到咬钩，先喂养吧':'体力不够下一竿了，请休息或换人')
 const staff=team(s,'fish'),i=species(s,bait,wild,combo,staff,rand),aim=[...profiles[i]]
 if(rand()<.28)aim[1]^=1
 if(rand()<.24)aim[2]^=1
 const cost=wild?0:spend(s,bait,now)
 if(wild)l.pull=0
 if(tool&&!--l.kit[tool-1])l.tool=0
 l.streak=0
 const challenge=difficulty[fish[i].rarity]
 // Sample once per encounter. Changing the tackle inputs or waiting for another pass cannot reroll it.
 const [low,high]=challenge.range
 const adjustment=low+Math.floor(rand()*(high-low+1))
 const cast={line,staff,i,aim,adjustment,bait,tool,cost,combo,wild,pick:[-1,-1,-1],
  bite:now+wait,signals:[now+wait-4400,now+wait-2850,now+wait-1350],
  center:.32+rand()*.36,base:.313-.017*i-challenge.narrow+.01*tier(s)+(tool===3?.06:0)-(l.spot?.024:0),
  goldFraction:.32*(1+.012*pier(s)),
  speed:(.53+.066*i)*challenge.speed*(tool===1?.7:1)*(l.spot?1.14:1),sign:rand()<.5?1:-1}
 active.set(s,cast)
 return {ok:true,cast}
}
export function style(s,axis,value){
 const c=active.get(s)
 if(!c||!int(axis,2)||!int(value,strokes[axis].length-2))return false
 c.pick[axis]=value
 return true
}
// A single clock drives the bobber, the current marker and settlement.
export function gauge(c,now=Date.now()){
 const elapsed=Math.max(0,now-c.bite),remain=c.line.end-now
 const progress=Math.min(1,elapsed/(c.line.end-c.bite))
 const shown=c.signals.filter(t=>now>=t).length
 // Neither the target nor its gold center reveals whether the inputs are right.
 const width=c.base*(1-progress*.47)
 const sweep=(elapsed*.001*c.speed)%2
 const x=1-Math.abs(1-sweep)
 const needle=c.sign===1?x:1-x
 const offset=Math.abs(needle-c.center)
 const phase=remain<=0?'expired':now<c.bite?'wait':'bite'
 const hit=phase==='bite'&&offset<=width/2
 return {phase,shown,needle,width,hit,perfect:hit&&offset<=width*c.goldFraction/2}
}
// Integer percentage points. The fifth successful cast activates the state for the next roll.
export function landingChance(c,g){
 if(!g.hit)return 0
 const correct=c.pick.filter((v,i)=>v===c.aim[i]).length
 const penalty=Math.min(30,Math.max(0,c.combo-DIVINE_STREAK+1)*5)
 return Math.max(0,(g.perfect?50:30)+correct*10+c.adjustment-penalty)
}
export function cancelCast(s,now=Date.now()){
 const c=active.get(s)
 if(!c)return false
 active.delete(s)
 stopLine(s,c.line,now)
 return true
}
export function reel(s,rand=Math.random,now=Date.now()){
 const c=active.get(s)
 if(!c)return no('请先抛竿')
 const g=gauge(c,now)
 if(g.phase==='wait')return no('鱼还没咬钩')
 active.delete(s)
 const valid=stopLine(s,c.line,now)
 if(g.phase==='expired')return no('鱼脱钩了')
 if(!valid||!s.owned[c.line.id])return no('钓手已离开栈桥')
 const chance=landingChance(c,g)
 if(!chance||rand()>=chance/100)return no('鱼脱钩了')
 const {i,cost,combo,wild,tool}=c,l=s.lake,id=i+20,perfect=g.perfect,oldTier=tier(s)
 const qty=tool===2||(combo+1)%5===0?2:1
 stock(s,id,qty,cost/qty,'fish')
 const workers=work(s,'fish',0,c.staff)
 if(!wild){
  l.rare=i>=4?0:l.rare+1
  l.legend=i===5?0:l.legend+1
 }
 l.streak=combo+1;l.best=Math.max(l.streak,l.best)
 const [a,b]=lengths[i],size=Math.round((a+(b-a)*Math.min(1,rand()*.92+(perfect?.08:0)))*10)
 const record=l.lengths[i]>0&&size>l.lengths[i]
 l.lengths[i]=Math.max(size,l.lengths[i])
 const shells=perfect?2:1
 l.shells+=shells
 if(!s.counts.fish||rand()<.14)l.visit={type:!s.counts.fish?0:Math.floor(rand()*3),fish:i}
 count(s,'fish',qty)
 if(perfect)count(s,'perfect')
 const base=[1,1,2,2,3,5][i]
 exp(s,base)
 return {ok:true,i,qty,perfect,size,record,workers,shells,enteredDivine:l.streak===DIVINE_STREAK,xp:Math.round(base*(1+buff(s,'xp')/100)),promote:tier(s)>oldTier?titles[tier(s)]:''}
}
function visit(s,choice){
 const l=s.lake,e=l.visit
 if(!e||!int(choice,1))return no('这场奇遇已经结束了')
 const id=e.fish+20
 let note='向岸边挥挥手',n=1
 if(choice===1){
  if(!e.type){n=3;note='拾起漂流瓶'}
  if(e.type===1){n=4+e.fish;note='把'+items[id].name+'送给水獭'}
  if(e.type===2){n=0;note='帮船娘收网'}
  if(e.type!==0&&!consume(s,{[id]:1}))return no('背包里没有'+items[id].name+'了，可以选另一项')
 }else if(!e.type){n=0;note='解开漂流瓶上的绳结'}
 const tool=choice===1&&e.type===2?2:!choice&&!e.type?1:0
 if(tool){
  if(l.kit[tool-1]<LIMIT){l.kit[tool-1]++;note+=' · 获得'+gear[tool].name}
  else n=gear[tool].cost
 }
 l.visit=null;l.shells+=n
 return ok(note+(n?' · 河贝 +'+n:''))
}
export function lakeAction(s,cmd){
 const [prefix,op,arg,qty]=String(cmd).split(':'),l=s.lake,id=Number(arg)
 if(prefix!=='lake')return no('请在钓场里操作')
 if(op==='off'){
  cancelCast(s)
  l.angler=''
  return ok('钓手已下岗')
 }
 if(active.has(s))return no('请先收线')
 if(op==='pick'||op==='staff'){
  const p=pals.find(v=>v.id===arg)
  if(!p||!s.owned[arg])return no('伙伴还没有来农场')
  const h=hero(s,arg);settle(h)
  const job=jobOf(s,arg)
  if(op==='staff'&&job==='fish')return assign(s,'fish',arg)?ok('工作人员已下岗'):no('排班已变更')
  if(job)return no('请先从'+jobs[job][0]+'下岗')
  if(l.angler===arg)return no('这位伙伴已是钓手，请先卸下钓竿')
  if(hungry(h)||h.shifts.length)return no(hungry(h)?'先喂饱这位伙伴吧':'伙伴还在工作')
  if(op==='staff')return assign(s,'fish',arg)?ok('工作人员已上岗'):no('钓场最多两位工作人员')
  l.angler=arg
  return {...ok(p.name+'接过了钓竿'),go:''}
 }
 if(op==='meal'){
  const meal=feed(s,arg,Number(qty))
  return meal?ok('饱食 +'+Math.floor(meal.amount)):no('已吃饱或餐点用完了')
 }
 if(op==='visit')return visit(s,id)
 if(op==='spot'&&int(id,1)){l.spot=id;return ok()}
 if(op==='tool'&&int(id,3)){
  if(id&&!l.kit[id-1])return no('先用河贝换取渔具')
  l.tool=id;return ok('换上了'+gear[id].name)
 }
 if(op==='buy'&&id>0&&int(id,3)){
  if(l.shells<gear[id].cost||l.kit[id-1]>=LIMIT)return no('河贝不足或渔具箱已满')
  l.shells-=gear[id].cost;l.kit[id-1]++
  return ok(gear[id].name+' +1')
 }
 if(op==='claim'){
  const n=l.paid+1
  if(tier(s)<n)return no('继续垂钓，积累钓技')
  l.paid=n;s.star+=loot[n];return ok(titles[n]+' · 心星 +'+loot[n])
 }
 if(op==='album'){
  if(l.album||!hasSet(s))return no('集齐六种鱼可领取一次')
  l.album=true;s.star+=4;return ok('鱼谱集齐 · 心星 +4')
 }
 if(!int(id,4))return no('请选择鱼饵')
 const bait=baits[id]
 if(op==='wear'){
  if(id&&!l.boxes[id-1])return no('请先制作'+bait.name)
  l.selected=id;return ok(id?'换上了'+bait.name:'换上了天然饵')
 }
 if(op!=='mix'||!id)return no('请选择配方')
 const n=Number(qty||1),ix=id-1
 if(![1,5].includes(n))return no('请选择制作数量')
 const req=Object.fromEntries(Object.entries(bait.needs).map(([k,v])=>[k,v*n]))
 if(!enough(s,req))return no('做鱼饵的材料不够')
 const total=l.boxes[ix]+n*bait.n
 if(total>LIMIT)return no('鱼饵盒装满了，先用掉一些')
 const basis=(l.basis[ix]*l.boxes[ix]+materialCost(s,req))/total
 if(!consume(s,req))return no('做鱼饵的材料不够')
 l.basis[ix]=basis;l.boxes[ix]=total;l.selected=id
 count(s,'bait',n*bait.n)
 return ok(bait.name+' +'+n*bait.n+' · 已装上鱼钩')
}

function baitPanel(s){
 const l=s.lake,r=reserve(l)
 const sections=baits.map((v,i)=>{
  const on=l.selected===i,stash=i?l.boxes[i-1]:r.wild,req=v.needs
  const ready=n=>Object.entries(req).every(([k,num])=>countOf(s,k)>=num*n)
  const inputs=i?Object.entries(req).map(([k,num])=>'<span class="lf-mat '+(countOf(s,k)>=num?'ok':'')+'">'+pic(k)+items[k].name+' '+countOf(s,k)+'/'+num+'</span>').join(''):''
  const basis=i&&stash?'<span class="lf-mat">每份成本 '+Number(l.basis[i-1].toFixed(2))+'</span>':''
  const wear=button('lake:wear:'+i,on?'已装上':'装上','tiny '+(on?'mild':'gold'),on||i>0&&!stash)
  const make=i?button('lake:mix:'+i+':1','做 '+v.n+' 份','tiny',!ready(1))+(ready(5)?button('lake:mix:'+i+':5','做 '+v.n*5+' 份','tiny mild'):''):''
  return '<article class="paper lf-recipe '+(on?'lf-on':'')+'">'+img(v.icon)+'<div><strong>'+v.name+' <small>× '+stash+'</small></strong><p>'+v.desc+'</p><div class="lf-list">'+inputs+basis+'</div><div class="lf-list">'+make+wear+'</div></div></article>'
 }).join('')
 return '<p class="hint lead">做好的鱼饵会自动装上。每次抛竿消耗 1 份，用完切回天然饵。</p><div class="lf-column">'+sections+'</div>'+rules()
}
function rules(){
 return '<details class="paper lf-help"><summary>守钓、珍稀鱼和连钓奖励</summary><p>天然饵每 10 分钟补一份，最多 6 份。用完可空钩守钓银鳞鱼或金尾鲤。抛竿就消耗鱼饵和渔具，收线或跑鱼也会中断连钓。</p><p>每成功带饵钓起 12 竿，至少有一竿是珍稀或传说。每 40 竿至少一条星河斗鱼。双鱼只算一竿，守钓和脱钩不推进也不清空进度。每连钓 5 竿可多收一条同种鱼，与并蒂网不叠加。</p></details>'
}
function journal(s){
 const l=s.lake,t=tier(s),n=score(s),next=levels[t+1],todo=l.paid<t
 const xp=next?Math.min(100,(n-levels[t])/(next-levels[t])*100):100
 const f=fish.map((v,i)=>{
  const quantity=countOf(s,v.id),size=l.lengths[i],caught=s.record[v.id]||0
  const lnk=button('market:'+v.id,'集市','tiny mild')
  const use=[26,27,28,0,31,-1][i]
  const go=use<0?'':button(use?'mill:fish':'fish:bait',use?'工坊':'制饵','tiny')
  return '<article class="paper lf-entry '+(caught?'':'lf-faded')+'">'+pic(v.id)+'<b>'+v.name+'</b><span>'+(caught?v.rarity+' · ':'')+chances[i]+'</span><p>'+uses[i]+'</p><small>背包 '+quantity+' · 钓获 '+caught+'</small><small>最长 '+(size?(size/10).toFixed(1)+' 厘米':'尚无纪录')+'</small><div class="lf-list">'+lnk+go+'</div></article>'
 }).join('')
 const finish=button('lake:album',l.album?'已集齐':'集齐领 4 心星','tiny gold',l.album||!hasSet(s))
 const reward=todo?button('lake:claim','领 '+loot[l.paid+1]+' 心星','tiny gold'):''
 return '<section class="paper lf-summary"><div class="between"><b>钓技 '+(t+1)+' 阶 · '+titles[t]+'</b>'+reward+'</div><div class="bar"><i style="width:'+xp+'%"></i></div><small>钓技 '+n+(next?' / '+next:' · 满级')+'　累计 '+(s.counts.fish||0)+' 条 · 完美 '+(s.counts.perfect||0)+' 次 · 最高连钓 '+l.best+'</small><p>每钓到一条，钓技 +1。完美提竿再 +1，珍稀和传说再 +2。每升一级，起始收线区宽 1 个百分点。</p><small>带饵再上鱼至多 '+(12-l.rare)+' 竿遇珍稀或传说，至多 '+(40-l.legend)+' 竿遇星河斗鱼。</small></section><div class="between lf-title"><b>鱼谱 '+fish.filter(v=>s.record[v.id]).length+' / 6</b>'+finish+'</div><div class="lf-cards">'+f+'</div>'+rules()
}

function slots(s){
 const l=s.lake
 return `<div class="dock-team">${[l.angler,...[0,1].map(i=>s.teams.fish[i])].map((id,i)=>{
  const p=pals.find(x=>x.id===id),h=p&&hero(s,id)
  if(h)settle(h)
  const status=i?(p?(team(s,'fish').includes(id)?'在岗':'休息中'):'可空缺'):(p?'体力 '+h.energy.toFixed(1):'必选')
  return `<button type="button" data-a="fish:${i?'staff':'pick'}" class="dock-seat ${i?'':'captain'}">
   ${p?img(p.img):'<i>＋</i>'}<span><small>${i?'员工 '+i:'钓手'} · <em ${i?'':'id="rod-energy"'}>${status}</em></small>
   <b>${p?.name||(i?'安排工作':'选择钓手')}</b></span></button>`
 }).join('')}</div>`
}
function selectPal(s,staff){
 const id=s.lake.angler
 const owned=pals.filter(p=>s.owned[p.id])
 const list=owned.map(p=>{
  const h=hero(s,p.id),j=jobOf(s,p.id),rod=p.id===id,on=j==='fish'
  settle(h)
  const fed=!hungry(h)
  const title=rod?'钓手':j?jobs[j][0]+(on?'员工':'在岗'):'待命'
  const off=rod?'lake:off':on?'lake:staff:'+p.id:''
  const cmd=off||'lake:'+(staff?'staff:':'pick:')+p.id
  const label=off?(rod?'卸下钓竿':'员工下岗'):j?'须先下岗':staff?'员工上岗':'接过钓竿'
  const tray=pantry(s,h).map(k=>button('lake:meal:'+p.id+':'+k,pic(k)+items[k].name+' +'+Math.floor(Math.min(meals[k],100-h.full)),'tiny mild')).join('')
  const menu=h.full>99?'<small>已吃饱</small>':`<details class="dock-meal"><summary>喂养</summary><div class="lf-list">${tray||button('mill:meal','去工坊做餐点','tiny mild')}</div></details>`
  const disabled=!off&&(j||!fed||staff&&s.teams.fish.length===2)
  return `<article class="paper dock-partner">${img(p.img)}<div><b>${p.name}</b><small>${title} · 体力 ${h.energy.toFixed(1)} · 饱食 ${(h.full>99?100:Math.floor(h.full))}</small>
   <div class="lf-list">${button(cmd,label,'tiny '+(off?'mild':'gold'),disabled)}${menu}${j&&!on?button('crew:'+j,'原岗位','tiny mild'):''}</div></div></article>`
 }).join('')
 return `${slots(s)}<div class="between dock-heading"><b>${staff?'钓场员工 '+s.teams.fish.length+'/2　珍鱼权重 +'+perk(s,'fish')+'%':'选择一位钓手'}</b>${button('fish','回到水边','tiny mild')}</div>
 <p class="hint lead">${staff?'每次上鱼，在岗员工各花 2 体力，提高珍鱼权重。员工不拿钓竿，空岗也能钓鱼。':'只有钓手抛竿，每 18 秒消耗 1 点体力，100 点可钓 30 分钟。换人前请先从原岗位下岗。'}饱食不足 20 要先喂养。</p><div class="dock-list">${list}</div>`
}
function tackle(s){
 const l=s.lake
 return `<p class="hint lead">河贝 ${l.shells} 枚　·　钓起一竿得 1 枚，完美提竿得 2 枚。每次抛竿消耗选中的一件渔具。</p><div class="lf-column">
 ${gear.map((t,i)=>{
   const on=l.tool===i
   return `<article class="paper ${on?'lf-on':''}"><div class="between"><b>${t.name}${i?' × '+l.kit[i-1]:''}</b>
    <div class="lf-list">${i?button('lake:buy:'+i,'换取 · '+t.cost+' 贝','tiny mild',l.shells<t.cost||l.kit[i-1]>=LIMIT):''}${button('lake:tool:'+i,on?'已装上':'装上','tiny gold',on||i&&!l.kit[i-1])}</div></div><p class="hint">${t.desc}</p></article>`
  }).join('')}</div>`
}
function visitView(s){
 const v=s.lake.visit
 if(!v)return ''
 const name=fish[v.fish].name
 const [note,first,last]=[
  ['漂流瓶缠着一只风铃，瓶底有贝壳在闪光。','解下风铃漂','取 3 河贝'],
  ['小水獭捧着河贝，眼巴巴望着你的鱼篓。','挥手得 1 贝',name+' 换 '+(4+v.fish)+' 贝'],
  ['船娘想换条鱼做晚饭，愿意送你一张网。','挥手得 1 贝',name+' 换并蒂网']
 ][v.type]
 return `<section class="dock-visit paper"><b>岸边奇遇</b><span>${note}</span><div>${button('lake:visit:0',first,'tiny mild')}${button('lake:visit:1',last,'tiny gold',v.type&&!s.bag[v.fish+20])}</div></section>`
}
function guide(){
 return `<article class="paper lf-help"><b>栈桥手记</b>
 <p>选一位空闲伙伴接过钓竿。抛竿后可调整力度、竿向和收线速度，点击「提竿」或按空格收竿。每次上鱼都记入鱼谱。</p>
 <p>荷香浅湾的水流平缓，桃花鳟常来。水车急滩起竿更难，青团鲀、云纹锦鲤与星河斗鱼更活跃。天气和时段也会改变鱼群，详情见鱼谱。</p>
 <p>钓手每 18 秒消耗 1 体力，100 体力可钓 30 分钟。收线、切页、退到后台都会停止本竿。员工有余力时每次上鱼各用 2 体力。饱食不足 20 请先喂养。休息 6 小时体力从零回满。</p>
 <div class="lf-list">${button('fish','去钓鱼','tiny gold')}</div></article>`+rules()
}
function tabs(s,key){
 const claim=s.lake.paid<tier(s)||(!s.lake.album&&hasSet(s))
 return [['','垂钓'],['staff','排班'],['bait','鱼饵'],['kit','渔具'],['log','鱼谱'],['guide','指南']].map(([id,label])=>`<button type="button" class="tab ${(key==='pick'?'staff':key)===id?'current':''}" data-a="fish${id?':'+id:''}">${label}${id==='log'&&claim?'<i class="lf-alert"></i>':''}</button>`).join('')
}
function shore(s){
 const l=s.lake
 const time=l.angler?clock(fishBudget(hero(s,l.angler))):'—'
 return `${slots(s)}
 <div class="dock-stage">
  <div id="river"></div>
  <div class="dock-spots">${spots.map((n,i)=>`<button data-a="lake:spot:${i}" aria-pressed="${i===l.spot}">${n}</button>`).join('')}</div>
  <div class="dock-clock">可钓 <b id="rod-time">${time}</b></div>
  <div id="dock-divine" role="status" hidden>✦ 神钓状态 ✦</div>
  <div id="dock-score" hidden></div>
  <div id="dock-meter" hidden><div><i></i><b></b></div></div>
 </div>
 <div class="dock-strip">
  <button data-a="fish:bait">${img(baits[l.selected].icon)}<b id="dock-supply">${supply(s)}</b> ›</button>
  <button data-a="fish:kit">${gear[l.tool].name}${l.tool?' × '+l.kit[l.tool-1]:''} ›</button>
  <span id="dock-stat">${l.streak} 连钓 · ${l.shells} 贝</span>
 </div>
 <div id="dock-console">${visitView(s)}</div>`
}
function fisheryView(s,key=''){
 const main=['','pick','staff'].includes(key)
 const part=key==='pick'||key==='staff'?selectPal(s,key==='staff'):key==='bait'?baitPanel(s):key==='kit'?tackle(s):key==='log'?journal(s):key==='guide'?guide():shore(s)
 return `<div class="lake-v2"><div class="lf-tabs">${tabs(s,key)}</div>${main&&key?'<div class="dock-stage compact"><div id="river"></div></div>':''}${part}</div>`
}

export {fisheryView,gear,baits,tabs,clock,supply,clues,strokes,visitView}

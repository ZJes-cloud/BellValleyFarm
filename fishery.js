import {work,team,perk,theme,effects} from './crew.js'
// 涟漪池塘 · 鱼饵、垂钓和鱼谱。素材编号沿用集市和风车工坊的稳定 ID。
import {items,fish} from './catalog.js'
import {stock,enough,consume,materialCost,exp,calendar,count,buff} from './logic.js'
import {price} from './exchange.js'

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

export function freshLake(){
 return {selected:0,wild:FULL,next:0,boxes:[0,0,0,0],basis:[0,0,0,0],pull:0,streak:0,best:0,lengths:[0,0,0,0,0,0],rare:0,legend:0,paid:0,album:false}
}
export function checkLake(a){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length!==Object.keys(freshLake()).length)return false
 if(!int(a.selected,4)||!int(a.wild,FULL)||!int(a.next,1e14)||(a.wild===FULL)!==(a.next===0))return false
 if(!vec(a.boxes,4,x=>int(x,LIMIT))||!vec(a.basis,4,x=>Number.isFinite(x)&&x>=0&&x<=1e10)||a.selected>0&&!a.boxes[a.selected-1])return false
 if(!int(a.pull,PULL-1)||!int(a.best)||!int(a.streak,a.best)||!vec(a.lengths,6,x=>int(x,830)))return false
 return int(a.rare,11)&&int(a.legend,39)&&int(a.paid,levels.length-1)&&typeof a.album==='boolean'
}
// Lazily resolve resting time. Looking at the panel never spends or resets a charge.
function reserve(l,at=Date.now()){
 if(!l.next||at<l.next)return {wild:l.wild,next:l.next}
 const gained=1+Math.floor((at-l.next)/REFILL),wild=Math.min(FULL,l.wild+gained)
 return {wild,next:wild===FULL?0:l.next+gained*REFILL}
}
const pad=t=>String(t).padStart(2,'0')
function supply(s){
 const l=s.lake,b=l.selected,{wild,next}=reserve(l),seconds=Math.ceil((next-Date.now())/1000)
 if(b)return baits[b].name+' × '+l.boxes[b-1]
 return (wild?'天然饵 '+wild+'/'+FULL:'守钓 '+l.pull+'/'+PULL)+(next?' · '+Math.floor(seconds/60)+':'+pad(seconds%60):'')
}
function equipment(s) {
 const l=s.lake,id=l.selected,wild=!id&&!reserve(l).wild,d=calendar(s)
 return {id,wild,weather:d.sky,night:d.night,pull:l.pull,zone:tier(s)*.01,gold:pier(s)*.012,wait:wild?6.15:.94}
}
function spend(s,id){
 const l=s.lake
 if(!id){
  const now=Date.now(),r=reserve(l,now)
  l.wild=Math.max(0,r.wild-1); l.next=r.next||now+REFILL
  return 0
 }
 const i=id-1,cost=l.basis[i]
 if(--l.boxes[i]===0){l.basis[i]=0;l.selected=0}
 return cost
}
// Only a landed fish uses bait. A free cast winds in the same line in several steps.
// The 12th/40th rules count landed, baited fish, never menu actions or missed bites.
export function fishChoice(s,{perfect,combo,boost,gear},random=Math.random){
 const l=s.lake
 if(gear.wild){
  if(l.pull+(perfect?3:2)<PULL)return -1
  return random()<.6?0:1
 }
 if(l.legend>=39)return 5
 const rates=baits[gear.id].rates.map((weight,i)=>{
  if(l.rare>=11&&i<4)return 0
  const chain=i>=2?1+Math.min(5,combo)*.075:1
  const focus=perfect?[.81,.81,1.2,1.2,1.85,2.6][i]:1
  return weight*(i>=4?1+perk(s,"fish")/100:1)*(i===boost?1.8:1)*(i>=4?1+.1*pier(s):1)*chain*focus*(s.record[i+20]?1:1.2)
 })
 let spin=random()*rates.reduce((a,b)=>a+b,0)
 for(let i=0;i<rates.length;i++)if((spin-=rates[i])<0)return i
 return 5
}
export function landFish(s,id,{perfect,combo,gear},random=Math.random){
 const i=id-20,l=s.lake
 if(!int(i,5)||!int(gear.id,4)||gear.id!==l.selected)return null
 if(gear.wild){
  if(i>1||l.pull+(perfect?3:2)<PULL)return null
 }else if(gear.id?!l.boxes[gear.id-1]:!reserve(l).wild)return null
 const cost=gear.wild?0:spend(s,gear.id)
 work(s,'fish');stock(s,id,1,cost,'fish')
 if(gear.wild)l.pull=0
 else {
  l.rare=id>=24?0:l.rare+1
  l.legend=id===25?0:l.legend+1
 }
 l.streak=combo
 l.best=Math.max(combo,l.best)
 const [a,b]=lengths[i],size=Math.round((a+(b-a)*Math.min(1,random()*.92+(perfect ? .08 : 0)))*10)
 const record=l.lengths[i]>0&&size>l.lengths[i]
 l.lengths[i]=Math.max(size,l.lengths[i])
 count(s,'fish')
 if(perfect)count(s,'perfect')
 const xpBase=id===25?5:id===24?3:id>=22?2:1
 exp(s,xpBase)
 const xp=Math.round(xpBase*(1+buff(s,'xp')/100))
 return {cost,size,record,xp}
}

export function lakeAction(s,cmd,info={}){
 const [prefix,op,arg,qty]=String(cmd).split(':'),l=s.lake,id=Number(arg)
 if(prefix!=='lake')return no('请在池塘里操作')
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
  l.selected=id;return ok(id?'换上了'+bait.name:'已切换自然垂钓')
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
 return '<p class="hint lead">做好的鱼饵会自动装上。钓到鱼才消耗 1 份，用完切回天然饵。</p><div class="lf-column">'+sections+'</div>'+rules()
}
function rules(){
 return '<details class="paper lf-help"><summary>鱼饵用完了怎么办？</summary><p>天然饵会自行补充，最多存 6 份。空钩也能在浅水区守钓。每次等约 6 秒咬钩，绿区收 2 格线，金区收 3 格线，满 18 格可带走银鳞鱼或金尾鲤。失手或离开都会保留收线进度。</p><p>带饵时，最多 12 条遇见一条珍稀或传说鱼，最多 40 条遇见星河斗鱼。守钓不推进这两项，也不会清空进度。</p></details>'
}
function journal(s){
 const l=s.lake,t=tier(s),n=score(s),next=levels[t+1],todo=l.paid<t
 const xp=next?Math.min(100,(n-levels[t])/(next-levels[t])*100):100
 const f=fish.map((v,i)=>{
  const quantity=countOf(s,v.id),size=l.lengths[i],caught=s.record[v.id]||0
  const lnk=button('market:'+v.id,'集市','tiny mild')
  const use=[26,27,28,0,31,-1][i]
  const go=use<0?'':button(use?'mill:fish':'fish:bait',use?'工坊':'制饵','tiny')
  return '<article class="paper lf-entry '+(caught?'':'lf-faded')+'">'+pic(v.id)+'<b>'+v.name+'</b><span>'+chances[i]+'</span><p>'+uses[i]+'</p><small>背包 '+quantity+' · 钓获 '+caught+'</small><small>最长 '+(size?(size/10).toFixed(1)+' cm':'尚无纪录')+'</small><div class="lf-list">'+lnk+go+'</div></article>'
 }).join('')
 const finish=button('lake:album',l.album?'已集齐':'集齐领 4 心星','tiny gold',l.album||!hasSet(s))
 const reward=todo?button('lake:claim','领 '+loot[l.paid+1]+' 心星','tiny gold'):''
 return '<section class="paper lf-summary"><div class="between"><b>钓技 Lv.'+(t+1)+' · '+titles[t]+'</b>'+reward+'</div><div class="bar"><i style="width:'+xp+'%"></i></div><small>钓技 '+n+(next?' / '+next:' · 满级')+'　累计 '+(s.counts.fish||0)+' 条 · 完美 '+(s.counts.perfect||0)+' 次 · 最高连钓 '+l.best+'</small><p>每钓到一条，钓技 +1。完美提竿再 +1，珍稀和传说再 +2。每升一级，绿区宽 1 个百分点。</p></section><div class="between lf-title"><b>鱼谱 '+fish.filter(v=>s.record[v.id]).length+' / 6</b>'+finish+'</div><div class="lf-cards">'+f+'</div>'+rules()
}
function tabs(s,key){
 const claim=s.lake.paid<tier(s)||(!s.lake.album&&hasSet(s))
 return [['','垂钓'],['bait','鱼饵盒'],['log','钓鱼手记']].map(([id,label])=>'<button type="button" class="tab '+(key===id?'current':'')+'" data-a="fish'+(id?':'+id:'')+'">'+label+(id==='log'&&claim?'<i class="lf-alert"></i>':'')+'</button>').join('')
}
function status(s){
 const l=s.lake
 return '<button type="button" data-a="fish:bait">'+img(baits[l.selected].icon)+'<b>'+supply(s)+'</b> ›</button><span>钓技 Lv.'+(tier(s)+1)+'</span><span>带饵最多 '+(12-l.rare)+' 条遇珍稀</span>'
}
export function fisheryView(s,key='',info={}){
 if(key!=='bait'&&key!=='log')key=''
 const contents=key==='bait'?baitPanel(s):key==='log'?journal(s):'<div id="lf-status">'+status(s)+'</div><div id="fish"></div><div id="lf-foot"></div>'
 return '<div class="lake-v2"><div class="lf-tabs">'+tabs(s,key)+'</div>'+contents+'</div>'
}
function controls(s,sel=-1){
 const f=fish[sel],id=f?.id
 if(!f)return '<span>码头 Lv.'+pier(s)+'　·　距传说鱼最多 '+(40-s.lake.legend)+' 条带饵鱼获</span>'
 const link=button('market:'+id,countOf(s,id)?'去出售':'看行情','tiny mild')
 return '<span>背包 '+countOf(s,id)+' · 当前卖价 '+price(s,id)+' 金币</span>'+link
}
export function mountFish(s,info,{play=()=>{},changed=()=>{},toast=()=>{},show}={}){
 const host=document.getElementById('fish')
 if(!host)return ()=>{}
 const area=host.closest('.lake-v2'),top=area.querySelector('#lf-status'),foot=area.querySelector('#lf-foot'),tab=area.querySelector('.lf-tabs')
 let last='',selected=-1
 function refresh(full=true){
  const text=supply(s)
  if(full||text!==last){
   last=text
   if(!full){top.querySelector('b').textContent=text;return}
   top.innerHTML=status(s)
   foot.innerHTML=controls(s,selected)
   tab.innerHTML=tabs(s,'')
  }
 }
 let stamp=0
 const unmount=window.Fishing.mount(host,{
  art:window.ART.pond,fish:fish.map((a,i)=>({...a,img:window.ART[a.img],caught:s.record[a.id]||0,hint:chances[i]+' · '+uses[i]})),
  level:s.lv,play,combo:s.lake.streak,
  gear:()=>equipment(s),
  status:(key,i)=>{selected=i;refresh()},
  miss(){s.lake.streak=0;changed();refresh()},
  choose(meta){
   const i=fishChoice(s,meta)
   if(i===-1){s.lake.pull+=meta.perfect?3:2;changed();refresh()}
   return i
  },
  catchFish(id,meta){
   const old=tier(s),result=landFish(s,id,meta)
   if(!result)return '请重新抛竿'
   changed();refresh()
   if(tier(s)>old)toast('钓技提升 · '+titles[tier(s)]+'，手记可领奖',13)
   const size=(result.size/10).toFixed(1)
   return {title:items[id].name+' · '+size+' cm',note:'背包 +1 · 经验 +'+result.xp+(result.record?' · 个人新纪录':'')}
  }
 })
 const ticker=setInterval(()=>{
  if(!area.isConnected){clearInterval(ticker);return}
  const slot=Math.floor(Date.now()/1800000)
  refresh(slot!==stamp);stamp=slot
 },1000)
 return ()=>{clearInterval(ticker);unmount()}
}

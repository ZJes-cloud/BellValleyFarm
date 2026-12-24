import {work,team,perk,theme,effects} from './crew.js'
import {items, decorList} from './catalog.js'
import {enough, consume, exp, count} from './logic.js'

// Town array indices are part of the save format. Projects are ordered
// within a branch but branches never block each other.
const branches = [
  {
    key:'dock', name:'码头', icon:'icons13', pal:4, decor:6, effect:'完美区宽度',
    stages:[
      ['柳荫钓台',1,150,{2:3,20:2},'把第一块木板架在溪边，等小鱼来咬钩。'],
      ['清晨鱼市',2,480,{3:4,21:4,26:2},'新摊位支起了炉子，赶早市的人能吃上热鱼了。'],
      ['摆渡小船',4,1250,{7:8,22:4,23:2,27:3},'备一船午饭，去对岸接放学的小伙伴。'],
      ['灯塔客栈',6,2650,{22:6,24:1,28:3,30:3},'点亮岸边的窗，让晚归的船有个方向。',{21:10,22:10,28:3,30:3}],
      ['星河远航港',8,5100,{11:6,19:2,24:2,25:1,28:5},'最后一班夜船，要把整条星河带回家。',{11:6,19:2,22:14,23:9,28:5}]
    ]
  },
  {
    key:'guild', name:'商会', icon:'icons4', pal:1, decor:5, effect:'集市售价加成',
    stages:[
      ['路边果摊',1,180,{0:4,1:2},'在风车旁摆第一筐草莓，给路过的人尝鲜。'],
      ['面包驿站',2,520,{4:4,12:2,13:3},'抹上果酱的面包，是邮差最喜欢的早饭。'],
      ['南瓜集市',4,1420,{6:6,16:3,29:3},'开一条甜点街，让山那边的客人也闻见香气。'],
      ['午后茶馆',6,3040,{9:6,17:3,18:3,30:4},'留一张临窗的桌子，给许久未见的朋友。'],
      ['山谷百货行',8,6800,{9:8,10:10,19:2,28:3,31:2},'把山谷的招牌礼篮，装上第一趟远行的邮车。']
    ]
  },
  {
    key:'glass', name:'温室', icon:'foods13', pal:0, decor:1, effect:'多收 1 份的概率',
    stages:[
      ['育苗暖棚',1,160,{0:3,2:2,3:2},'给怕冷的小苗搭一间透光的屋子。'],
      ['香草长廊',2,500,{4:6,13:2,15:2},'把第一瓶香露留在门边，风一吹就有花香。'],
      ['蜜蜂花圃',4,1340,{1:6,5:6,7:8,14:3},'花圃旁添几只蜂箱，春天就有了新邻居。'],
      ['日光花房',5,2740,{8:10,15:3,18:3,29:3},'一排排向日葵，会把傍晚照得金灿灿的。'],
      ['星月植物园',8,5650,{10:10,11:12,17:4,18:5,30:4},'把玻璃穹顶擦得透亮，等百合在月光下开花。']
    ]
  }
]
const projectStars=[3,5,8,12,18], projectXP=[8,14,24,36,52]
const milestones=[
  [3,'第一串风铃','开放溪畔巡游',1],
  [7,'河风过市','开放环镇巡游',3],
  [11,'万家灯火','开放星河巡游',5],
  [15,'风铃镇落成','晴空热气球 · 额外 24 心星',12]
]

// Each edition has three separate, non-overlapping cargo lists at each
// difficulty. The first shipment commits to a route and starts bonus time.
const routes=[
  {name:'溪畔',total:3,lv:2,fee:60,hours:24,stars:1,xp:4,finish:3,thread:1,bonus:1},
  {name:'环镇',total:7,lv:4,fee:260,hours:36,stars:2,xp:9,finish:7,thread:3,bonus:2},
  {name:'星河',total:11,lv:8,fee:750,hours:48,stars:4,xp:18,finish:12,thread:6,bonus:4}
]
const fairs=[
  ['花灯夜航',6,[
    [{0:6,3:4},{20:3,21:2},{13:2,15:1}],
    [{4:8,7:8},{21:6,27:2},{15:2,17:2}],
    [{8:12,11:8},{23:4,28:4},{18:5,31:2}]
  ]],
  ['莓果茶会',3,[
    [{1:6,4:4},{20:4,26:1},{12:2,13:1}],
    [{1:10,6:8},{22:3,26:3},{12:3,17:3}],
    [{6:12,9:10},{22:6,28:4},{17:6,30:5}]
  ]],
  ['麦穗丰年',12,[
    [{2:8,3:4},{21:3,26:1},{13:2,14:1}],
    [{5:8,7:10},{20:6,23:2},{16:3,29:3}],
    [{7:14,8:10},{21:10,27:5},{19:3,29:8}]
  ]],
  ['初雪邮车',10,[
    [{0:6,1:4},{20:4,21:2},{14:2,15:1}],
    [{3:8,4:6},{21:4,28:2},{15:3,16:2}],
    [{10:12,11:8},{24:1,26:6},{19:2,31:2}]
  ]]
]
const levels=s=>s.town||[0,0,0]
const total=s=>levels(s).reduce((a,b)=>a+b,0)
const progress=s=>s.counts.townFairRounds||0
const mask=s=>{
  const {townCargo:n,townRoute:r}=s.counts
  return n>0&&n<7&&routes[r]?n:0
}
const ready=(s,r)=>total(s)>=r.total && s.lv>=r.lv
const now=()=>Math.floor(Date.now()/1000)
const fmt=n=>n.toLocaleString('zh-CN')
const result=(ok,msg)=>({ok,msg})
const reject=msg=>result(false,msg)
const percent=n=>Number(n.toFixed(1))+'%'
function effect(i,n) {
  if(i===0) return '金区加宽 '+percent(1.2*n)+' · 珍稀鱼权重 +'+10*n+'%'
  return branches[i].effect+' +'+(i===1?n:3*n)+'%'
}
function missing(s,lv,fee,needs) {
  if(s.lv<lv)return '农场 Lv. '+lv+' 解锁'
  if(s.coin<fee)return '还差 '+fmt(fee-s.coin)+' 金币'
  if(!enough(s,needs)){
    const id=Object.keys(needs).find(k=>(s.bag[k]||0)<needs[k])
    return items[id].name+' 还差 '+(needs[id]-(s.bag[id]||0))+' 份'
  }
  return ''
}
function grantDecor(s,id) {
  if(s.decor.includes(id)) {
    s.thread+=4
    return '已有装饰，折为 4 星线'
  }
  s.decor.push(id)
  const pos=s.slots.findIndex(x=>x==null)
  if(pos>=0)s.slots[pos]=id
  else if(s.slots.length<8)s.slots.push(id)
  count(s,'decor')
  return '获得'+decorList[id].name
}
function build(s,index,prev,alt) {
  const b=branches[index],stage=b.stages[prev]
  if(!stage||levels(s)[index]!==prev)return reject('工程进度已变化，请重新选择')
  const [name,lv,fee,goods,,alternative]=stage
  if(alt&&!alternative)return reject('这个工程没有备选清单')
  const needs=alt?alternative:goods,err=missing(s,lv,fee,needs)
  if(err)return reject(err)
  const rebate=Math.floor(fee*perk(s,"town")/100);work(s,"town");s.coin-=fee-rebate
  consume(s,needs)
  s.town??=[0,0,0]
  s.town[index]++
  s.star+=projectStars[prev]
  exp(s,projectXP[prev])
  count(s,'townSpent',fee-rebate)
  count(s,'townGoods',Object.values(needs).reduce((a,b)=>a+b,0))
  const gifts=rebate?["返还 "+rebate+" 金币"]:[]
  if(prev===4)gifts.push(grantDecor(s,b.decor))
  const mark=milestones.find(m=>m[0]===total(s))
  if(mark){
    s.thread+=mark[3]
    if(mark[0]===15){
      s.star+=24
      gifts.push(grantDecor(s,7))
      return result(true,'风铃镇落成！'+gifts.join(' · ')+' · 竣工礼已到账')
    }
    gifts.push(mark[2]+' · 星线 +'+mark[3])
  }
  return result(true,name+'建成！'+(gifts.join(' · ')||effect(index,prev+1)))
}
function ship(s,round,rank,k) {
  const r=routes[rank],done=mask(s)
  if(!ready(s,r))return reject('这条巡游路线尚未开放')
  if(round!==progress(s)||done&(1<<k))return reject('这份货已经装船了')
  if(done&&s.counts.townRoute!==rank)return reject('本届已选定路线')
  const goods=fairs[round%fairs.length][2][rank][k],err=missing(s,r.lv,r.fee,goods)
  if(err)return reject(err)
  s.coin-=r.fee
  consume(s,goods)
  if(!done){
    s.counts.townRoute=rank
    s.counts.townStarted=now()
  }
  count(s,'townSpent',r.fee)
  count(s,'townGoods',Object.values(goods).reduce((a,b)=>a+b,0))
  s.star+=r.stars
  exp(s,r.xp)
  const updated=done|(1<<k)
  if(updated!==7){
    s.counts.townCargo=updated
    return result(true,'装船成功 · 心星 +'+r.stars+' · 还差 '+(done?1:2)+' 舱')
  }
  const fast=now()<=s.counts.townStarted+r.hours*3600
  count(s,'townFairRounds')
  if(fast)count(s,'townFast')
  s.counts.townStarted=0
  s.counts.townCargo=0
  s.counts.townRoute=0
  s.thread+=r.thread+(fast?r.bonus:0)
  s.star+=r.finish
  return result(true,(fast?'冲刺达成':'花船出发了')+'！心星 +'+(r.stars+r.finish)+' · 星线 +'+(r.thread+(fast?r.bonus:0)))
}

// Include the expected level / round in commands. Replaying a stale button
// cannot accidentally purchase the next stage or send another cargo.
export function townAction(s,cmd,info) {
  const x=String(cmd).replace(/^village:/,'')
  const project=/^build_([0-2])_([0-4])_([01])$/.exec(x)
  if(project)return build(s,+project[1],+project[2],+project[3])
  const cargo=/^send_([0-9]{1,10})_([0-2])_([0-2])$/.exec(x)
  if(cargo)return ship(s,+cargo[1],+cargo[2],+cargo[3])
  return reject('请选择一项共建工程')
}

const image=key=>'<img src="'+window.ART[key]+'" alt="">'
const button=(a,text,cls='',disabled=false,label='')=>'<button type="button" data-a="'+a+'" class="'+cls+'"'+(disabled?' disabled':'')+(label?' aria-label="'+label+'"':'')+'>'+text+'</button>'
const link=(key,text,css='',disabled=false,label='')=>button('town:'+key,text,css,disabled,label)
const star=n=>'<span class="bt-star">'+image('icons9')+'+'+n+' 心星</span>'
const prize=(s,id)=>s.decor.includes(id)?'4 星线':decorList[id].name
function nav(s,key) {
  const n=total(s),done=n===15,next=milestones.find(m=>m[0]>n)
  const tabs=branches.map((b,i)=>[b.key,b.icon,b.name,levels(s)[i]===5?'满级':'Lv. '+levels(s)[i]])
  tabs.push(['fair','extra15','巡游',mask(s)?'装船中':n>=3?'第 '+(progress(s)+1)+' 届':'共建 3 次'])
  return '<nav class="bt-nav" aria-label="共建项目">'+tabs.map(([k,img,name,sub],i)=>
    link(k,image(img)+'<span>'+name+'<small>'+sub+'</small>','bt-tab bt-t'+i+(key===k?' bt-on':''))).join('')+'</nav>'+
    link(key==='book'?'dock':'book','<span>'+(done?'竣工纪念':'共建')+' <strong>'+n+'/15</strong></span>'+
      '<span class="bt-track">'+Array.from({length:15},(_,i)=>'<i class="'+(n>i?'bt-lit':'')+'"></i>').join('')+'</span>'+
      '<span>'+(key==='book'?'返回工程':done?'查看共建志':next[0]+' 级奖励')+'  ›</span>','bt-ledger')
}
function costs(s,fee,needs) {
  const arr=[[-1,fee],...Object.entries(needs).map(([k,n])=>[+k,n])]
  return '<div class="bt-costs">'+arr.map(([id,n])=>{
    const coin=id===-1,have=coin?s.coin:s.bag[id]||0,yes=have>=n
    const img=coin?'icons8':items[id].img,title=coin?'金币':items[id].name
    return '<div class="bt-cell '+(yes?'bt-enough':'')+'">'+image(img)+'<div><b>'+title+'</b><small>'+fmt(have)+' / '+fmt(n)+'</small></div></div>'
  }).join('')+'</div>'
}
function shortcuts() {
  return '<div class="bt-tools"><span>去备货</span>'+[['seed','播种'],['fish','钓鱼'],['mill','工坊'],['market','集市']].map(([k,l])=>button(k,l,'act mild tiny')).join('')+'</div>'
}
function projectView(s,i,parts) {
  const b=branches[i],actual=levels(s)[i],defaultStage=Math.min(4,actual)
  const sel=/^[0-4]$/.test(parts[1])?+parts[1]:defaultStage
  const [name,lv,fee,needs,line,alternative]=b.stages[sel]
  const alt=Boolean(alternative&&parts[1]==='alt'+actual)
  const show=alt?alternative:needs,done=sel<actual,future=sel>actual
  const lock=missing(s,lv,fee,show)
  const status=done?'已落成':future?'预览':'下一项'
  const steps=b.stages.map(([title],j)=>link(j===actual?b.key:b.key+'_'+j,
    '<span>'+(j<actual?'✓':j+1)+'</span><small>'+title+'</small>','bt-step'+(sel===j?' bt-selected':'')+(j<actual?' bt-finished':''),false,'第 '+(j+1)+' 级 '+title)).join('')
  const benefit=i===0?'金区每级加宽 1.2 个百分点，云纹锦鲤与星河斗鱼的权重每级提高 10%。':i===1?'每升一级，集市售价系数永久提高 1%。':'每升一级，额外收获 1 份作物的概率永久提高 3 个百分点。'
  let out='<section class="bt-plan"><div class="bt-hero">'+image('piro'+b.pal)+'<div><small>'+b.name+' · '+status+' · 第 '+(sel+1)+' 级</small><h3>'+name+'</h3><p>'+line+'</p></div></div>'+
    '<div class="bt-steps">'+steps+'</div><div class="bt-buff"><strong>'+(done?'已解锁':'建成后')+'　'+effect(i,sel+1)+'</strong><small>'+benefit+'</small></div>'
  if(done){
    out+='<div class="bt-complete">'+image(sel===4?decorList[b.decor].img:'icons5')+'<div><h3>'+name+'已落成</h3><p>'+(sel===4?'纪念装饰 · '+decorList[b.decor].name:'已完成本级投资，永久增益已生效。')+'</p></div>'+(
      actual===5?button('build:decor','看装饰','act mild tiny'):link(b.key,'下一项','act tiny'))+'</div>'
  }else{
    out+='<div class="bt-heading"><strong>建设清单</strong><small>持有 / 需要　·　农场 Lv. '+lv+'</small></div>'
    if(alternative&&!future) out+='<div class="bt-choice">'+link(b.key,'珍稀鱼方案',alt?'':'bt-on')+link(b.key+'_alt'+actual,'常见鱼方案',alt?'bt-on':'')+'</div>'
    out+=costs(s,fee,show)
    const gifts=star(projectStars[sel])+'<span>+'+projectXP[sel]+' 基础经验</span>'+(sel===4?'<span>'+image(decorList[b.decor].img)+prize(s,b.decor)+'</span>':'')
    const mark=!future&&milestones.find(m=>m[0]===total(s)+1)
    const milestone=mark?'<small class="bt-extra">'+mark[2]+' · 星线 +'+mark[3]+'</small>':''
    out+='<div class="bt-foot"><div><small>竣工奖励</small><div class="bt-gifts">'+gifts+'</div>'+milestone+'</div>'+
      (future?link(b.key,'回当前工程','act mild'):button('village:build_'+i+'_'+actual+'_'+Number(alt),lock||'投入 '+fmt(fee)+' 金币及物资','act gold',!!lock))+'</div>'
  }
  out+='</section>'
  return out+(total(s)===15?ending(s):done?'':shortcuts())
}
function ending(s) {
  return '<section class="bt-ending">'+image('extra15')+'<div><small>竣工纪念 · 永久收藏</small><h3>风铃镇的第一个清晨</h3><p>船笛响了，面包出炉了。温室里，第一朵百合朝着热气球升起的方向开了。</p></div></section>'
}
function book(s) {
  const n=total(s)
  return (n===15?ending(s):'')+'<section class="bt-book"><div class="bt-heading"><h3>风铃镇共建志</h3><small>完成任意工程 +1 级</small></div>'+
    '<div class="bt-total"><span>'+image('icons8')+'累计投入 '+fmt(s.counts.townSpent||0)+' 金币</span><span>'+image('icons2')+'累计交付 '+fmt(s.counts.townGoods||0)+' 份</span></div>'+
    milestones.map(([level,title,text,thread],k)=>'<div class="bt-mark '+(n>=level?'bt-done':'')+'"><b>'+level+' 级</b>'+image(['icons5','icons4','extra14','extra15'][k])+'<div><h3>'+title+'</h3><small>'+text+' · 星线 +'+thread+'</small></div><em>'+(n>=level?'已解锁':'还差 '+(level-n)+' 级')+'</em></div>').join('')+
    '<p>奖励自动发放。码头、商会和温室满级分别赠送萤火街灯、迷你风车和花满小车。已拥有的装饰折为 4 根星线。</p></section>'+
    '<div class="bt-tools">'+link('fair','去巡游','act gold')+button('build:decor','庭院装饰','act mild')+'</div>'
}
function fair(s,parts) {
  const round=progress(s),done=mask(s),[title,pal,cargos]=fairs[round%fairs.length]
  const rank=done?s.counts.townRoute:/^[0-2]$/.test(parts[1])?+parts[1]:0
  const r=routes[rank],open=ready(s,r),left=Math.max(0,r.total-total(s))
  const deadline=(s.counts.townStarted||0)+3600*r.hours
  const time=new Date(deadline*1000),pad=x=>String(x).padStart(2,'0')
  const bonus=done?(deadline<now()?'冲刺已结束，基础奖励保留':(time.getMonth()+1)+' 月 '+time.getDate()+' 日 '+pad(time.getHours())+':'+pad(time.getMinutes())+' 前集齐，再得 '+r.bonus+' 星线'):'首舱装船后 '+r.hours+' 小时内集齐，再得 '+r.bonus+' 星线'
  return '<section class="bt-plan"><div class="bt-hero">'+image('piro'+pal)+'<div><small>第 '+(round+1)+' 届 · 已冲刺 '+(s.counts.townFast||0)+' 次</small><h3>'+title+'</h3><p>任选路线，装满三舱就出发。四个主题轮换，超时也能继续。</p></div></div>'+
    '<div class="bt-choice bt-routes">'+routes.map((a,i)=>link('fair_'+i,a.name+'线'+(!ready(s,a)?' · '+a.total+'级':''),i===rank?'bt-on':'',!!done&&i!==rank)).join('')+'</div>'+
    '<div class="bt-buff"><strong>满船额外奖励　心星 +'+r.finish+' · 星线 +'+r.thread+'</strong><small>'+bonus+'</small></div>'+
    (open?'':'<p class="bt-lock">需要共建 '+r.total+' 级、农场 Lv. '+r.lv+'。'+(left?'还差 '+left+' 项工程。':'继续提升农场等级。')+'</p>')+
    cargos[rank].map((goods,k)=>{
      const shipped=!!(done&(1<<k)),err=missing(s,r.lv,r.fee,goods)
      return '<div class="bt-cargo"><div class="bt-heading"><strong>'+['田园舱','渔获舱','点心舱'][k]+'</strong>'+
        (shipped?'<b class="bt-shipped">✓ 已装船</b>':'<span>'+star(r.stars)+button('village:send_'+round+'_'+rank+'_'+k,'装船','act tiny',!open||!!err)+'</span>')+'</div>'+
        (shipped?'':costs(s,r.fee,goods))+'</div>'
    }).join('')+
    '<p class="bt-note">'+(done?'本届已选定'+r.name+'线，下一届可更换路线。':'装船会扣除该舱的物品和金币，并锁定本届路线。')+' 每舱另得 '+r.xp+' 基础经验。</p></section>'+shortcuts()
}

export function townView(s,key='',info) {
  const parts=String(key||'dock').split('_'),index=branches.findIndex(b=>b.key===parts[0])
  const page=index<0&&!['fair','book'].includes(parts[0])?'dock':parts[0]
  const tab=page==='fair'?3:page==='book'?4:Math.max(0,index)
  return '<div class="bt-root bt-t'+tab+'">'+nav(s,page)+(page==='fair'?fair(s,parts):page==='book'?book(s):projectView(s,tab,parts))+'</div>'
}

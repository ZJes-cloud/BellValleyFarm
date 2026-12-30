import {btn,act,card,money,img,esc,wrap} from './views.js'
import {pals,crops} from './catalog.js'
import {portrait,STAR_PRICE} from './logic.js'
import {activityNote,preference} from './activity.js'
const image=id=>pals.find(p=>p.id===id)?.img||'piro0'
const note=t=>`<p class="hint">${t}</p>`
const entry=(id,val,place,max=12)=>`<input autocomplete="off" id="${id}" maxlength="${max}" value="${esc(val)}" placeholder="${place}">`
const line=(...items)=>`<div class="nb-line">${items.join('')}</div>`
const tool=(a,t,c='',disabled=false)=>act('net:'+a,t,'tiny '+c,disabled)
const empty=(t,i='hud1')=>`<div class="nb-empty">${img(i)}<b>${t}</b></div>`
const status=(s,n)=>n.ready?s.syncDirty?'正在保存':'已连接云端':navigator.onLine?esc(n.status):'当前离线 · 仅保存在本机'
function idCard(s,n){
 return `<div class="nb-card">${img(portrait(s).img)}<div><b>${esc(s.name)}</b><small>ID　${s.farmID}　·　Lv.${s.lv}</small><small class="${n.ready?'good':'loss'}">${status(s,n)}${s.linkedFarm?' · 已配对':''}</small></div>${n.ready?tool('copy','复制 ID','mild'):tool('sync','重新连接','gold')}</div>`
}
function pair(n,s){
 if(s.linkedFarm)return card(`<h3>正在使用配对农场</h3>${note('退出后回到这台设备原有的农场。配对农场的进度仍保留在云端。')}${tool('pairLeave','退出配对，返回原农场')}`)
 const valid=n.code&&Date.now()<n.until
 return `<div class="col">${card(`<h3>在微信上继续这座农场</h3>${note('在小游戏中点头像，输入下方配对码并核对 ID。仅限自己的设备，配对后可操作整座农场。')}${valid?`<div class="nb-code">${n.code.match(/.{4}/g).join(' ')}</div><small>仅一次有效 · 五分钟后过期</small>`:''}${line(tool('pairIssue','生成配对码','gold'),tool('pairRevoke','收回授权','mild'))}`)}
 ${card(`<h3>在电脑上继续微信农场</h3>${note('点微信小游戏左上角的头像，生成配对码。两份进度各自保留，切换设备前请等同步完成。')}${line(entry('pairInput',n.input,'微信端配对码',16),tool('pairLook','核对农场'))}
 ${n.owner?line(img(image(n.owner.avatar)),`<div class="spread">${esc(n.owner.name)}<small>ID　${n.owner.id}</small></div>`,tool('pairUse','确认切换','gold')):''}`)}</div>`
}
function friendRow(p,relation){
 const id=p.id
 const actions=relation==='friends'?tool('visit:'+id,'去访问','gold')+(!p.wechat?tool('askRemove:'+id,'解除','mild'):''):
 relation==='sent'?tool('cancel:'+id,'撤回','mild'):relation==='received'?tool('accept:'+id,'同意')+tool('decline:'+id,'婉拒','mild'):tool('request:'+id,'申请好友')
 const label=p.away?(relation==='none'?'离线可添加':'离线'):p.online?'在线':''
 const status=[label,relation==='sent'?'等待同意':''].filter(Boolean).join(' · ')
 return `<div class="nb-person">${img(image(p.avatar))}<div class="spread"><b>${esc(p.name)}</b>${status?'<em>'+status+'</em>':''}<small>Lv.${p.lv}　ID ${id}</small></div>${actions}</div>`
}
function journal(n){
 const from=n.notePage*6,rows=n.notes.slice(from,from+6)
 return `<div class="col">${rows.map(o=>{
  const time=new Date(o.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
  return `<div class="nb-person journal">${img(image(o.who.avatar))}<div class="spread"><b>${esc(o.who.name)}</b><small>${esc(o.what)}${o.cost?' · 自付 '+o.cost+' 金':''}</small></div><small>${time}</small>${o.kind==='dig'?img('hud3'):o.crop!=null?img(crops[o.crop]?.img):img('hud2')}</div>`
 }).join('')||empty('还没有人来串门','hud2')}${pages(n.notePage,n.notes.length,'journal')}${note('保留最近 80 条到访和农事记录。五分钟内重复进入合并显示。')}</div>`
}
function pages(page,total,action){
 const count=Math.ceil(total/6)
 return count>1?line(tool(action+':'+(page-1),'上一页','mild',page<=0),`<b>${page+1} / ${count}</b>`,tool(action+':'+(page+1),'下一页','mild',page>=count-1)):''
}
function nearby(n){
 const l=n.lan
 if(!l.available)return card('<h3>局域网发现</h3>'+note('请在两台电脑上用 3.6.4 或更高版本的 Windows 启动器进入游戏。单文件网页版可通过好友 ID 添加。'))
 const msg={save:'未能保存偏好，请在启动器检查设置。',bridge:'未能连接启动器，请检查托盘设置并重新进入游戏。',network:'请连接家庭 Wi-Fi 或有线局域网。',socket:'未能加入局域网，请检查网络和防火墙权限。'}[l.error]
 const rows=l.ids.slice(l.page*6,l.page*6+6).map(id=>{
  const c=l.cards.get(id)
  if(c)return friendRow({...c.found,online:true,away:l.offline.includes(id)},c.relation)
  return '<div class="nb-person">'+img('hud1')+'<div class="spread"><b>农场 '+id+'</b><small>'+(c===null?'名片暂不可用':'等待云端核对…')+'</small></div></div>'
 }).join('')
 const top=line('<b class="spread">'+(l.on?'发现 '+l.ids.length+' 座农场':'局域网发现')+'</b>',l.on?tool('nearRefresh','刷新','mild'):'',tool('discover',l.changing?'保存中…':l.on?'关闭发现':'开启发现',l.on?'mild':'gold',l.changing))
 return '<div class="col">'+card(top+note('默认开启，手动关闭后会记住。退游后启动器留在托盘，继续向本地网络公布农场 ID，其他人可发送申请。请仅在可信网络使用。'))+
  (msg?note(msg):!l.on?empty('已关闭发现，同网玩家将无法通过此列表发现你','hud1'):!n.ready?line(note('需连接云端核对名片'),tool('sync','重新连接')):rows?rows+pages(l.page,l.ids.length,'nearPage'):empty('正在寻找同一局域网里的农场','hud1'))+
  note('添加前请核对 ID。访客网络或路由器隔离可能阻止发现，可在「好友」中搜索 ID。')+'</div>'
}
function roster(s,n,door){
 const tab=n.tab
 const tabs=[['friends','好友'],['received','申请'+(n.requests?' '+n.requests:'')],['sent','已发出'],['notes','访客记录'+(n.unread?' · '+n.unread:'')]]
 const near=n.lan?.open
 const description=tab==='received'?'没有待处理的申请':tab==='sent'?'没有发出的申请':'搜索农场 ID，邀请第一位好友吧'
 const list=n.found?friendRow(n.found,n.relation):n.rows.map(p=>friendRow(p,tab)).join('')||empty(n.ready?description:n.busy?'正在连接农场…':'离线中，点击重新连接')
 return wrap(door?'访问农场':'我的好友',door?'hud2':'hud1',`<div class="col">${idCard(s,n)}
 <div class="tabs nb-tabs">${tabs.map(([k,t])=>btn('net:list:'+k,t,'tab '+(!near&&!n.found&&tab===k?'current':''))).join('')}${btn('net:near','局域网','tab '+(near?'current':''))}</div>
 ${near?nearby(n):tab==='notes'?journal(n):`${line(entry('searchID',n.query,'输入 9 位农场 ID',9),tool('find','搜索'),tool('list:'+tab,'刷新','mild'))}${list}${n.found?'':pages(n.listPage,n.total,'page')}${note('互为好友后可种菜、浇水、收获和铲除。访客种菜自己付费，成熟后谁先收就归谁。')}`}</div>`)
}
export function socialPanel(type,s,n,info){
 const pal=portrait(s)
 switch(type){
 case 'naming':return wrap('给农场起个名字',5,`<div class="nb-welcome">${img(pal.img)}<h2>${pal.name}在等你</h2>
 ${entry('farmTitle',s.name==='孢绒绒农场'?'':s.name,'孢绒绒农场')}${note('留空使用「孢绒绒农场」，以后可以点头像修改。')}${tool('title','进入农场','gold')}
 ${note('联网时分配唯一 ID。'+activityNote)}<label class="row"><input type="checkbox" style="width:18px;height:18px" id="shareActivity" ${preference()==='on'?'checked':''}>允许本机操作统计（可选）</label></div>`)
 case 'mycard':return wrap('农场名片',pal.img,`<div class="col">${idCard(s,n)}
 ${line(entry('farmTitle',s.name,'孢绒绒农场'),tool('title','保存名字'))}
 ${n.ready&&n.publicName!==s.name?note('当前对外展示为「'+esc(n.publicName)+'」，可在微信端保存名字进行审核。'):''}
 ${line(tool('pair','双端互通','gold'),act('neighbors','好友','tiny'),act('stars','换心星','tiny mild'))}
 <div><h3>我的头像</h3>${note('从已结识的伙伴中选择，不影响同行与排班。')}</div>
 <div class="nb-faces">${pals.filter(p=>s.owned[p.id]).map(p=>btn('net:avatar:'+p.id,img(p.img)+'<b>'+p.name+'</b>','nb-face '+(p.id===pal.id?'picked':''))).join('')}</div>
 ${tool('backup','导出上次冲突备份','mild',!info.backup)}</div>`)
 case 'pair':return wrap('双端互通','hud2',`<div class="col">${idCard(s,n)}${pair(n,s)}${act('mycard','返回名片','mild')}</div>`)
 case 'stars':{
 const cap=Math.floor(s.coin/STAR_PRICE),qty=Math.min(Math.max(1,cap),info.qty||1)
 return wrap('心星兑换',9,`<div class="nb-welcome"><div class="nb-trade">${money(qty*STAR_PRICE)}<b>换</b>${money(qty,9)}</div>
 <h3>每 1000 金币可换 1 颗心星</h3>${note('持有 '+s.coin+' 金币 · '+s.star+' 颗心星')}
 ${line(tool('qty:1','−','mild',qty<=1),`<b>${qty} 颗</b>`,tool('qty:2','＋','mild',qty>=cap),tool('qty:3','最大','mild',!cap))}
 ${tool('redeem:'+qty,cap?'确认兑换':'还差 '+(STAR_PRICE-s.coin)+' 金币','gold',!cap)}${act('orders','做心愿单赚心星','tiny mild')}</div>`)
 }
 case 'door':case 'neighbors':return roster(s,n,type==='door')
 case 'removePeer':return wrap('解除好友','hud1',card(`<h3>确定解除与 ${info.who} 的好友关系？</h3>${note('解除后双方无法继续访问彼此的农场。')}${line(act('neighbors','取消','mild'),tool('remove:'+info.who,'确认解除','pink'))}`))
 case 'discard':{
 const d=info.dig
 return wrap('铲除作物','hud3',`<div class="nb-welcome">${img(crops[d.tile.id].img)}<h3>确定铲除${d.guest?'好友':''}第 ${d.index+1} 块地的${crops[d.tile.id].name}？</h3>${note('成熟的作物也会消失，不获得收成，不退还种费。')}${line(act('close','保留作物','mild'),tool('dig','确认铲除','pink'))}</div>`)
 }
 case 'guestSeeds':return wrap('帮好友播种',0,`<div class="col">${note('花费你的金币，播种后记得浇水。成熟后农场主和其他好友也能收获。')}<div class="grid">${crops.filter(c=>c.level<=s.lv).map(c=>btn('net:sow:'+c.id,img(c.img)+`<b>${c.name}</b>${money(n.garden.prices[c.id])}`,'tilecard careitem',s.coin<n.garden.prices[c.id])).join('')}</div></div>`,money(s.coin))
 }
}
export function awayHud(g,s,mode){
 return `<div class="nb-host">${img(image(g.avatar))}<div><b>${esc(g.name)}</b><small>好友农场 · ID ${g.id}</small></div>${tool('return','回家','gold')}</div>
 <div class="farmhub"><div class="turnbar">${btn('net:turn:'+(g.page-1),'‹','',!g.page)}${btn('net:turn:'+g.page,'农田 '+(g.page+1)+' / '+g.pages)}${btn('net:turn:'+(g.page+1),'›','',g.page+1>=g.pages)}</div></div>
 <div id="tray">${[['seed',0,'播种'],['water',1,'浇水'],['harvest',2,'收菜'],['shovel','hud3','铲子'],['net:turn:'+g.page,'hud2','刷新'],['door','hud1','好友']].map(([a,i,t])=>btn(a,img(i)+'<b>'+t+'</b>','tool '+(a===mode?'sel':''))).join('')}</div>
 <div class="nb-purse">${money(s.coin)} 我的金币</div>`
}

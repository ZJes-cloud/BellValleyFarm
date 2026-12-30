// Optional PC game events. Never send command strings, form values, files or credentials.
const choice='valley.activity.v1',prefix=choice+'.queue.'
export const activityNote='电脑版联网会保存进度和互访记录。可选统计会按农场 ID 记录游戏内操作、物品与收支，供管理员排查问题和调整玩法，按收录日保留 30 天。可在设置中随时关闭。'
export function preference(){
 try{return localStorage.getItem(choice)}catch{return 'off'}
}
export function setPreference(enabled){
 try{
  localStorage.setItem(choice,enabled?'on':'off')
  if(!enabled)for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i)
   if(key?.startsWith(prefix))localStorage.removeItem(key)
  }
  return true
 }catch{return false}
}
function read(id){
 try{const q=JSON.parse(localStorage.getItem(prefix+id));if(Array.isArray(q))return q.filter(e=>e&&Date.now()-e.at<86400000).slice(-512)}catch{}
 return []
}
function write(id,q){
 if(q.length)localStorage.setItem(prefix+id,JSON.stringify(q.slice(-512)))
 else localStorage.removeItem(prefix+id)
}
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
export function record(s,code,{item,pal,n,slot,coin,star,prizes,set,job,dust,goods,lv}={}){
 try{
  if(preference()!=='on'||!s?.named||!s.farmID)return
  const q=read(s.farmID)
  q.push({id:nonce(),at:Date.now(),code,item,pal,n,slot,coin,star,prizes,set,job,dust,goods,lv})
  write(s.farmID,q)
 }catch{} // An unavailable browser store must never interrupt a game action.
}
export function packet(id){
 const on=preference()==='on'
 return {v:362,on,rows:on?read(id).slice(0,32):[]}
}
export function acknowledge(id,batch,reply){
 if(!batch.rows.length||!reply?.activityAck)return
 try{
  const sent=new Set(batch.rows.map(e=>e.id))
  if(reply.activityAck!==batch.rows.at(-1).id)return
  write(id,read(id).filter(e=>!sent.has(e.id)))
 }catch{}
}

const panels=new Set('mycard stars seed estate whole mill bag market build sail guild stand fish quest settings help calendar orders town visit sheet odds box pals tree crew pair gift feed home pal shopfront wishes blind book'.split(' '))
const ordinary=new Set('claim welcome festival roll ship cook take improve consign assign learn convert study focus upgrade deco move hide equip exchange eat give castskill draw quick expand rename toggle export zoom clean fullscreen screen scenery'.split(' '))
export function observe(s,cmd,info,visit,run){
 if(preference()!=='on'||visit)return run()
 const [a,k,j,num]=cmd.split(':'),farm=['choose','plot','all','bulk','net:dig'].includes(a==='net'?'net:'+k:a)
 const before={coin:s.coin,star:s.star,lv:s.lv,dust:s.dust,work:s.work?.[+k]?.id,cover:info.cover,step:info.stand?.step}
 const plots=farm?s.fields.map(t=>t&&{id:t.id,wet:t.wet}):null
 // Only compare the pieces touched by this action. A refused purchase or an
 // unconfirmed shovel must never show up as a completed transaction.
 const section=({focus:'pool',assign:'teams',move:'slots',hide:'slots',equip:'active',eat:'bag',give:'bag',exchange:'owned',take:'work',cook:'work',roll:'roll',consign:'coop',toggle:'options',rename:'name',net:k==='title'?'name':'avatar',fleet:'ship',village:'town',shop:'counts',lake:'lake'})[a]
 const prev=section?JSON.stringify(s[section]):null
 const result=run()
 try{
  const coin=s.coin-before.coin,star=s.star-before.star,dust=s.dust-before.dust,lv=s.lv-before.lv
  const emit=(code,extra)=>record(s,code,{coin,star,dust,lv,...extra})
  if(farm){
   const changed=[]
   plots.forEach((p,i)=>{
    const q=s.fields[i]
    if(!p&&q||p&&!q||p&&q&&!p.wet&&q.wet)changed.push(i)
   })
   if(changed.length){
    const i=changed[0],q=s.fields[i]
    const code=!plots[i]?'sow':q?'water':a==='net'?'dig':k==='cash'||s.coop&&k!=='store'?'cash':'harvest'
    const kinds=new Map()
    for(const i of changed){
     const id=(plots[i]||s.fields[i]).id
     kinds.set(id,(kinds.get(id)||0)+1)
    }
    emit(code,{item:kinds.size===1?[...kinds.keys()][0]:undefined,goods:kinds.size>1?[...kinds]:undefined,n:changed.length,slot:changed.length===1?i+1:undefined})
   }
  }else if(panels.has(a))emit('view_'+a)
  else if(a==='ex'&&['buy','sell'].includes(k)&&coin)emit(k,{item:+j,n:+num})
  else if(a==='draw'&&star<0)emit('draw',{set:k,n:info.results.length,prizes:info.results.map(p=>p.id).filter(Boolean)})
  else if(a==='fleet'&&k==='insure'&&info.cover!==before.cover)emit('fleet_insure')
  else if(a==='shop'&&k==='serve'&&before.step!==info.stand?.step)emit(coin>0?'shop_serve':'shop_miss',{item:+j})
  else if(coin||star||dust||result===true||section&&prev!==JSON.stringify(s[section])||['screen','export','zoom','clean','fullscreen','scenery'].includes(a)){
   if(a==='net'&&['redeem','avatar','title'].includes(k))emit(k,{pal:k==='avatar'?j:undefined})
   else if(['fleet','guildact','shop','village','lake'].includes(a))emit(a+'_'+k.split('_')[0],{pal:a==='lake'?j:undefined})
   else if(ordinary.has(a)&&a!=='draw')emit(a,{item:a==='cook'?+k:a==='take'?before.work:['give','eat'].includes(a)?+j:undefined,
    n:a==='cook'?+j||1:undefined,slot:a==='improve'?+k+1:['learn','castskill'].includes(a)?+j+1:undefined,
    pal:a==='assign'?j:['focus','equip','exchange','give','eat','learn','castskill','convert','study'].includes(a)?k:undefined,job:a==='assign'?k:undefined})
  }
 }catch{}
 return result
}

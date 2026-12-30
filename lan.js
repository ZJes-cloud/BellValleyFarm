// The launcher exchanges only IDs. Resolve cards through the authenticated game service.
export function localPlayers(net,state,watching,refresh){
 const bridge=location.protocol==='file:'&&/^#desktop:(\d{1,5}):([a-f0-9]{32})$/.exec(location.hash)
 const l={available:!!bridge,open:false,on:false,changing:false,ids:[],offline:[],cards:new Map(),error:'',page:0}
 let busy=false,epoch=0,seen='',calls=[],next=0,signature=''
 const url=bridge&&'http://127.0.0.1:'+bridge[1]+'/presence'
 const visible=()=>l.ids.slice(l.page*6,l.page*6+6)
 function notify(){
  const value=JSON.stringify([l.error,l.on,l.changing,l.ids,l.offline,visible().map(id=>l.cards.get(id)),l.page])
  if(value!==signature&&watching()&&l.open)refresh()
  signature=value
 }
 async function resolve(){
  if(!watching()||!l.open||net.busy||!net.ready||!l.on||document.hidden)return
  const id=visible().find(x=>!l.cards.has(x))
  if(!id)return
  const now=Date.now()
  calls=calls.filter(t=>t>now-30000)
  if(calls.length>=12)return
  calls.push(now)
  const key=epoch
  let card
  try{card=await net.lookup(id)}catch{}
  if(epoch!==key||!l.ids.includes(id))return
  if(net.found?.id===id&&l.cards.has(id))return
  l.cards.set(id,card||null)
  notify()
 }
 const exchange=(action,leaving=false)=>fetch(url,{
  method:'POST',headers:{'X-Valley':bridge[2],'X-Farm':action},
  signal:AbortSignal.timeout(3500),credentials:'omit',redirect:'error',cache:'no-store',keepalive:leaving
 })
 let pending='',leaving=false,saveError=false
 function reset(){
  epoch++;l.page=0;l.cards.clear();l.ids=[];l.offline=[]
 }
 async function pulse(){
  if(!bridge||busy||leaving)return
  const s=state()
  const id=s?.named&&net.ready&&!net.revoked?s.farmID:''
  const clear=seen&&(net.revoked||!s?.named||seen!==s.farmID)
  if(clear||id&&seen!==id)next=0
  if(pending||Date.now()>=next){
   const change=pending
   pending='';busy=true
   const action=change||(clear?'clear':id?(document.hidden?'hidden:':'')+id:'status')
   try{
    const result=await (await exchange(action,!!change)).json()
    if(leaving)return
    if(typeof result.enabled!=='boolean')throw Error()
    if(action==='clear'||action===id||action.startsWith('hidden:')){
     const active=action==='clear'?'':id
     if(active!==seen){reset();seen=active}
    }
    if(l.on!==result.enabled){reset();l.on=result.enabled}
    if(change)saveError=result.error==='save'
    l.error=saveError?'save':result.error
    l.ids=result.ids.filter(x=>typeof x==='string'&&/^[1-9][0-9]{8}$/.test(x)&&x!==seen)
    l.offline=result.offline||[]
   }catch{l.error='bridge';l.ids=[]}
   finally{
    busy=false
    if(change)l.changing=false
    next=change||action==='clear'?0:Date.now()+2300
   }
   for(const id of l.cards.keys())if(!l.ids.includes(id))l.cards.delete(id)
   l.page=Math.min(l.page,Math.max(0,Math.ceil(l.ids.length/6)-1))
   notify()
   if(pending)return pulse()
  }
  if(!l.lookup){
   l.lookup=true
   try{await resolve()}finally{l.lookup=false}
  }
 }
 l.toggle=on=>{
  if(!bridge||l.changing)return
  l.changing=true;pending=on?'on':'off'
  notify();pulse()
 }
 l.reload=()=>{l.cards.clear();epoch++;next=0;pulse()}
 if(bridge){
  setInterval(pulse,600)
  document.addEventListener('visibilitychange',()=>{
   next=0
   if(!document.hidden)pulse()
   else setTimeout(pulse,200)
  })
  addEventListener('pagehide',()=>{
   leaving=true
   if(pending)exchange(pending,true).catch(()=>{})
   if(seen)exchange('away:'+seen,true).catch(()=>{})
  })
  addEventListener('pageshow',()=>{leaving=false;next=0})
 }
 return l
}

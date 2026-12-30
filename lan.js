// The launcher exchanges only IDs. Resolve cards through the authenticated game service.
export function localPlayers(net,state,watching,refresh){
 const bridge=location.protocol==='file:'&&/^#desktop:(\d{1,5}):([a-f0-9]{32})$/.exec(location.hash)
 const l={available:!!bridge,open:false,on:false,ids:[],cards:new Map(),error:'',page:0}
 let busy=false,epoch=0,seen='',calls=[],next=0,signature=''
 const url=bridge&&'http://127.0.0.1:'+bridge[1]+'/presence'
 const visible=()=>l.ids.slice(l.page*6,l.page*6+6)
 function notify(){
  const value=JSON.stringify([l.error,l.on,l.ids,visible().map(id=>l.cards.get(id)),l.page])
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
 async function pulse(force=false){
  if(!bridge||busy||!l.on)return
  const s=state()
  if(s.farmID!==seen||!s.named||net.revoked){l.toggle(false);return}
  if(force||Date.now()>next){
   const key=epoch
   busy=true
   try{
    const r=await fetch(url,{method:'POST',headers:{'X-Valley':bridge[2],'X-Farm':seen},signal:AbortSignal.timeout(3500),credentials:'omit',redirect:'error',cache:'no-store'})
    const result=await r.json()
    if(key!==epoch)return
    l.ids=result.ids.filter(x=>typeof x==='string'&&/^[1-9][0-9]{8}$/.test(x)&&x!==seen)
    l.error=result.error
   }catch{if(key===epoch){l.error='bridge';l.ids=[]}}
   finally{busy=false;next=Date.now()+2300}
   for(const id of l.cards.keys())if(!l.ids.includes(id))l.cards.delete(id)
   l.page=Math.min(l.page,Math.max(0,Math.ceil(l.ids.length/6)-1))
   notify()
  }
  if(!l.lookup){
   l.lookup=true
   try{await resolve()}finally{l.lookup=false}
  }
 }
 l.toggle=on=>{
  epoch++;l.on=!!on&&!!bridge;l.page=0;l.cards.clear();l.ids=[];l.error='';seen=state().farmID
  if(l.on){next=0;pulse(true)}
  else if(bridge)fetch(url,{method:'POST',headers:{'X-Valley':bridge[2],'X-Farm':'off'},credentials:'omit',redirect:'error',keepalive:true}).catch(()=>{})
  notify()
 }
 l.reload=()=>{l.cards.clear();epoch++;next=0;pulse(true)}
 if(bridge){
  setInterval(()=>{if(l.on)pulse()},600)
  addEventListener('pagehide',()=>{if(l.on)l.toggle(false)})
 }
 return l
}

import {KEY,load,validFarmID} from './logic.js'
import {packet,acknowledge} from './activity.js'

// This credential is separate from portable game saves. It is never a farm ID.
const endpoint='https://grain-d4gvbnrgb44cedcc7-1584935670.ap-shanghai.app.tcloudbase.com/valley/desktop/v1'
const device=KEY+'.device',backup=KEY+'.previous.'
function token(){
 let value=localStorage.getItem(device)
 if(!value){
  value=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
  localStorage.setItem(device,value)
 }
 if(!/^[0-9a-f]{64}$/.test(value))throw Error('设备凭据无效')
 return value
}
async function call(payload){
 const controller=new AbortController(),t=setTimeout(()=>controller.abort(),14500)
 try{
  const body=JSON.stringify(payload)
  const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal,keepalive:body.length<18000,
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token()},body})
  const r=await res.json()
  if(typeof r.ok!=='boolean')throw Error()
  return r
 }finally{clearTimeout(t)}
}
export function connect(host,send=call){
 const n={busy:false,ready:false,locked:false,revoked:false,status:'等待连接',next:0,stamp:0,unread:0,requests:0,
  garden:null,visitSeq:0,tab:'friends',rows:[],notes:[],listPage:0,total:0,query:'',found:null,relation:'',code:'',until:0,owner:null,input:''}
 const state=host.state
 // A game left open overnight must not keep the database awake.
 let activeUntil=Date.now()+90000
 function wake(){
  const now=Date.now()
  if(now>=activeUntil)n.next=0
  activeUntil=now+90000
 }
 function touch(){
  const s=state()
  if(!s.named)return
  wake()
  s.syncDirty=true;n.stamp++;n.next=Date.now()+1050
 }
 function cache(s){
  if(!s.named)return
  localStorage.setItem(backup+s.farmID,JSON.stringify(s))
 }
 function summary(r){
  if(!r.id)return
  if(!validFarmID(r.id)||!Number.isSafeInteger(r.rev))throw Error()
  const s=state()
  s.farmID=r.id;s.syncRev=r.rev
  n.ready=true;n.revoked=false;n.status='已连接';n.publicName=r.publicName
  n.unread=r.unread||0;n.requests=r.requests||0
 }
 function apply(r,switching=false){
  if(r.restore){
   const old=state(),fresh=load(r.restore)
   if(fresh.farmID!==r.id||!fresh.welcomed||!fresh.named)throw Error()
   if(switching||old.syncDirty&&!r.ok)cache(old)
   if(r.linked)fresh.linkedFarm=true
   if(!switching&&old.farmID===fresh.farmID)fresh.page=Math.min(old.page,Math.ceil(fresh.fields.length/fresh.pageSize)-1)
   fresh.options=old.options
   host.replace(fresh,switching)
  }
  summary(r)
  if(r.restore)host.save()
 }
 function fail(r){
  if(r.revoked)n.revoked=true
  n.ready=false;n.status=r.msg||'连接中断'
  return false
 }
 const ids=()=>({id:state().farmID,rev:state().syncRev,linked:!!state().linkedFarm})
 n.lookup=async who=>{
  const mine=ids()
  if(!validFarmID(who)||who===mine.id)return
  const r=await send({...mine,op:'find',who})
  if(r.ok&&r.found?.id===who&&state().farmID===mine.id)return {found:r.found,relation:r.relation}
 }
 async function sync(){
  const s=state(),at=n.stamp,req={...ids(),op:'sync'}
  if(!s.syncRev||s.syncDirty){
   req.save=JSON.stringify(s);req.checkName=!s.syncRev||s.name!==n.lastName
  }
  req.stats=packet(req.id)
  const r=await send(req)
  acknowledge(req.id,req.stats,r)
  if(!r.id)return fail(r)
  if(r.restore&&(n.stamp!==at||host.defer()))return false
  apply(r)
  if(n.stamp===at){state().syncDirty=false;n.lastName=state().name}
  host.save()
  if(r.msg)host.notice(r.msg)
  return r.ok
 }
 async function request(op='sync',data={},silent=false){
  if(n.busy){
   if(!silent&&op!=='sync'&&!n.locked)n.pending=[op,data]
   return
  }
  if(!state().named||!state().welcomed)return
  n.busy=true;n.locked=!silent
  host.lock(n.locked)
  try{
   if(!(op==='pairLeave'&&n.revoked)&&(op==='sync'||!n.ready||state().syncDirty)){
    if(!await sync()){
     if(!n.ready&&!silent)host.notice(n.status)
     return
    }
   }
   if(op==='sync')return
   const r=await send({...ids(),...data,op,...(op==='pairLeave'?{linked:false}:{})})
   if(r.revoked){fail(r);host.notice(n.status);return}
   if(op==='pairLeave'||op==='pairUse'){
    if(!r.ok)return host.notice(r.msg)
    const a=op==='pairLeave'?await send({op:'resume'}):r
    if(!a.restore)return host.notice('请重新连接原农场')
    apply(a,true);Object.assign(n,{garden:null,rows:[],notes:[],found:null,code:'',input:'',owner:null,tab:'friends',query:''})
    n.lastName=state().name
    host.notice('已进入 '+state().name);return
   }
   apply(r)
   if(r.garden){
    n.garden=r.garden
    if(op==='visit')n.visitSeq=r.visitSeq||0
    host.scene()
   }
   if(r.msg)host.notice(r.msg)
   if(!r.ok){
    if(op==='find')n.found=null
    if(['visit','work'].includes(op)&&!r.garden){n.garden=null;host.scene()}
    return
   }
   if(op==='pairIssue'){n.code=r.code;n.until=Date.now()+300000}
   if(op==='pairLook')n.owner=r.owner
   if(op==='pairRevoke')n.code=''
   if(r.found){n.found=r.found;n.relation=r.relation}
   if(n.lan?.open&&data.who){
    if(r.found)n.lan.cards.set(data.who,{found:r.found,relation:r.relation})
    else n.lan.cards.delete(data.who)
   }
   if(['accept','decline','cancel','remove'].includes(op)){
    n.found=null;n.pending=['list',{tab:op==='accept'?'friends':n.tab}]
   }
   if(op==='list'){
    n.tab=r.tab;n.found=null
    if(r.tab==='notes'){n.notes=r.notes||[];n.newCount=r.newCount;n.notePage=0}
    else{n.rows=r.list||[];n.total=r.listTotal;n.listPage=r.listPage}
   }
   if(op==='work')host.reward(data.action)
  }catch{
   fail({msg:'连接中断，进度暂存本机'})
   if(!silent)host.notice('连接中断，请刷新核对结果')
  }finally{
   n.locked=n.busy=false;host.lock(false)
   n.next=Date.now()+(!n.ready?20000:state().syncDirty?1200:45000)
   host.refresh()
   if(n.pending){const task=n.pending;n.pending=null;request(...task)}
  }
 }
 function tick(){
  if(document.hidden||n.busy||n.revoked||!state().named||host.defer()||Date.now()<n.next||!navigator.onLine)return
  if(Date.now()>=activeUntil&&(!state().syncDirty||!n.ready))return
  request('sync',{},true)
 }
 function reset(){
  if(n.busy)return false
  const s=state()
  cache(s)
  const key=localStorage.getItem(device)
  if(key)localStorage.setItem(backup+s.farmID+'.device',key)
  localStorage.removeItem(device)
  Object.assign(n,{ready:false,revoked:false,status:'等待连接',next:0,unread:0,requests:0,rows:[],notes:[],found:null,garden:null,code:'',owner:null,query:'',input:''})
  return true
 }
 return Object.assign(n,{request,tick,touch,wake,reset,cache,backup})
}

import {pals} from './catalog.js'
const hour=3600000
// One stable stroll per save. Changing the lead swaps a slot without resetting the timer.
export function walkers(s,now=Date.now()){
 const own=pals.filter(a=>s.owned[a.id]).map(p=>p.id)
 const take=xs=>xs.splice(Math.floor(Math.random()*xs.length),1)[0]
 let w=s.walk
 if(!w||now>=w.until){
  const ids=[s.active],fresh=own.filter(id=>!w?.ids.includes(id)&&id!==s.active)
  if(fresh.length)ids.push(take(fresh))
  w=s.walk={ids,since:now,until:now+hour+Math.floor(Math.random()*(hour+1)),route:Math.floor(Math.random()*100000)}
 }
 const ids=w.ids.filter(id=>own.includes(id))
 const i=ids.indexOf(s.active)
 if(i>0)[ids[0],ids[i]]=[ids[i],ids[0]]
 else if(i<0)ids[0]=s.active
 const pool=own.filter(id=>!ids.includes(id))
 while(pool.length&&ids.length<3)ids.push(take(pool))
 w.ids=ids
 return ids.map(id=>pals.find(p=>p.id===id))
}
export function validWalk(s){
 const w=s.walk
 return w==null||Array.isArray(w.ids)&&w.ids.length>=1&&w.ids.length<=3&&new Set(w.ids).size===w.ids.length&&
 w.ids.every(k=>typeof k==='string'&&Object.hasOwn(s.owned,k)&&s.owned[k]>0)&&
 [w.since,w.until,w.route].every(t=>Number.isSafeInteger(t)&&t>=0&&t<=1e14)&&w.until-w.since>=hour&&w.until-w.since<=hour*2
}

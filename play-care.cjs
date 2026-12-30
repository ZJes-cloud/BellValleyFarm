// Offline QA in a fresh Edge profile. Isolated fixture includes products and a near-guaranteed return.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
const KEY='bellvalley.farm.harvest.3'
;(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},offline:true})
 p.setDefaultTimeout(13000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
 const state=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY)
 const el=k=>p.locator('[data-a="'+k+'"]').first()
 const click=async k=>{console.log('click',k);await el(k).click()}
 const blocked=async(k,reason)=>{
  const before=await state()
  await click(k)
  assert.match(await p.locator('#toasts .toast').last().innerText(),reason)
  const after=await state()
  assert.equal(before.dust,after.dust)
  for(const field of ['xp','extra','nodes'])assert.deepEqual(before.heroes.mugi[field],after.heroes.mugi[field])
 }
 const shot=async name=>{await p.waitForTimeout(410);await p.screenshot({path:'care-'+name+'.png'})}
 const reload=async()=>{await p.reload();await p.waitForSelector('body.on');await p.waitForTimeout(850)}
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'game.html')).href)
 await p.waitForSelector('.goFarm');await shot('start');await p.locator('.goFarm').click();await p.locator('[data-a="net:title"]').click()
 assert.equal(await p.locator('.walker').count(),1)
 await click('meet:mugi');await shot('intro')
 for(const key of ['Walk','Joy','Idle']){
  const btn=p.locator('[data-motion="'+key+'"]');await btn.click()
  assert.equal(await btn.getAttribute('aria-pressed'),'true')
  await p.waitForTimeout(180)
 }
 await click('tree:mugi')
 assert.match(await el('learn:mugi:2').innerText(),/伙伴 Lv.3 解锁/)
 await blocked('learn:mugi:2',/需要伙伴 Lv.3，当前 Lv.1，还差 2 级/)
 await shot('need-level')
 await blocked('study:mugi',/还差 5 星砂/)
 await blocked('convert:mugi',/还差 20 星砂/)
 await click('learn:mugi:0')
 assert.deepEqual((await state()).heroes.mugi.nodes,[0])
 await blocked('learn:mugi:0',/还差 1 个/)
 await blocked('learn:mugi:1',/还差 1 个/)
 await click('close');await click('meet:mugi')
 await click('feed:mugi');await shot('empty');await click('mill:meal')
 assert.equal(await p.locator('.recipe').count(),11);await click('close')
 await p.addInitScript(key=>{
  if(sessionStorage.added)return
  let s=JSON.parse(localStorage.getItem(key))
  s.owned={mugi:1,sky:1,deer:1,apple:1};s.heroes.mugi.full=8;s.heroes.mugi.dry=7;s.bond.mugi=18
  s.bag={0:8,13:3,15:3,18:1,31:1};s.dust=70;s.walk=null
  s.teams.farm=['mugi'];localStorage.setItem(key,JSON.stringify(s));sessionStorage.added='1'
 },KEY)
 await reload()
 assert.equal(await p.locator('.walker').count(),3)
 await shot('three')
 const before=await el('meet:mugi').boundingBox()
 await p.mouse.move(2,2)
 await p.waitForFunction(b=>{
  const rect=document.querySelector('[data-a="meet:mugi"]').getBoundingClientRect()
  return Math.abs(rect.x-b.x)+Math.abs(rect.y-b.y)>8
 },before,{timeout:9000})
 await click('meet:mugi');await shot('hungry')
 await click('tree:mugi')
 for(const k of ['convert:mugi','study:mugi','learn:mugi:1'])await blocked(k,/先喂养/)
 await click('close');await click('crew:farm')
 await click('assign:farm:mugi');await click('pickstaff:farm')
 assert(await el('assign:farm:mugi').isDisabled())
 await click('feed:mugi');assert.equal(await p.locator('[data-a^="eat:"]').count(),1)
 await shot('feed');await click('eat:mugi:13')
 const s=await state()
 assert(s.heroes.mugi.full>39);assert.equal(s.heroes.mugi.gifts,0)
 await shot('friend');await click('gift:mugi');await shot('gift')
 await click('give:mugi:0')
 const reward=await state()
 assert.equal(reward.bag[32],1);assert.equal(reward.bond.mugi,21)
 await shot('return')
 for(let i=0;i<2;i++){await click('gift:mugi');await click('give:mugi:0')}
 await click('gift:mugi');assert(await el('give:mugi:0').isDisabled());await shot('cap')
 await click('close')
 await reload();assert.equal((await state()).heroes.mugi.gifts,3)
 await click('meet:mugi');await click('gift:mugi');assert(await el('give:mugi:0').isDisabled())
 await click('close');await click('orders');await click('visit:0');await click('welcome:0')
 assert.equal((await state()).guests[0],1)
 await click('box');await shot('box');await click('box:breeze');await click('odds:breeze');await shot('rules');await click('close')
 const until=(await state()).walk.until
 await p.evaluate(u=>{Date.now=()=>u+1},until);await p.waitForTimeout(900)
 const r=await state()
 assert(r.walk.until>until);assert.equal(r.walk.ids.length,3)
 await p.setViewportSize({width:390,height:844});await shot('phone')
 for(const id of r.walk.ids){
  await click('meet:'+id);await shot('phone-'+id)
  assert(await el('gift:'+id).isVisible())
  await click('close')
 }
 // Full pages must leave their plots and each moving companion independently clickable.
 await p.addInitScript(key=>{
  const s=JSON.parse(localStorage.getItem(key))
  while(s.fields.length<18){s.fields.push(null);s.tiers.push(1);s.soil.push(null)}
  localStorage.setItem(key,JSON.stringify(s))
 },KEY)
 await reload()
 for(const [width,height] of [[1366,768],[1024,600],[390,844],[320,568],[844,390]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(350)
  if(width===1366||width===390)await shot('full'+width)
  const grid=await p.evaluate(()=>{
   const all=[...document.querySelectorAll('#targets .walker,#targets .tile')]
   const blocked=all.filter(b=>{
    const a=b.getBoundingClientRect(),target=document.elementFromPoint(a.x+a.width*.5,a.y+a.height*.5)
    return !b.contains(target)||b.matches('.walker')&&(a.left<-1||a.right>innerWidth+1)
   }).map(b=>b.dataset.a)
   return {count:all.length,blocked}
  })
  console.log('Full page',width,grid)
  assert.equal(grid.count,12)
  assert.deepEqual(grid.blocked,[])
 }
 assert.deepEqual(errors,[])
 console.log('PASS walking, hungry locks, return, daily limit, reload, letter, draw odds and mobile',r.walk.ids)
 }finally{await b.close()}
})()

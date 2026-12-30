// Drive the built game offline with a controlled clock.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
const KEY='bellvalley.farm.harvest.3'
;(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},offline:true})
 p.setDefaultTimeout(13000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
 const state=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY)
 const el=k=>p.locator('[data-a="'+k+'"]').first()
 const click=async k=>{console.log('click',k);await el(k).click()}

 const shot=async name=>{await p.waitForTimeout(310);await p.screenshot({path:'river-'+name+'.png'})}
 const fit=async()=>{
  const sizes=await p.locator('.pane').evaluate(e=>[e.clientWidth,e.scrollWidth])
  assert(sizes[0]+1>=sizes[1],sizes)
 }
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'game.html')).href)
 await p.waitForSelector('.goFarm');await p.locator('.goFarm').click();await p.locator('[data-a="net:title"]').click()
 await p.addInitScript(key=>{
  if(!sessionStorage.angling){
   const s=JSON.parse(localStorage.getItem(key))
   s.owned={mugi:1,sky:1,deer:1,apple:1}
   s.heroes.mugi.extra=7;s.heroes.mugi.full=65;s.bag={13:2};s.walk=null
   sessionStorage.angling='yes'
   localStorage.setItem(key,JSON.stringify(s))
  }
  window.simTime=Math.max(Date.now(),+sessionStorage.testNow||0)
  Date.now=()=>simTime
 },KEY)
 const reload=async()=>{await p.reload();await p.waitForSelector('body.on');await p.waitForTimeout(610)}
 const elapse=async ms=>{await p.evaluate(n=>{window.simTime+=n;sessionStorage.testNow=simTime},ms);await p.waitForTimeout(200)}
 const run=async k=>{await p.locator('[data-fish="'+k+'"]').click()}
 const enter=()=>p.locator('.pin[data-a="fish"]').click()

 // A controlled draw lets the browser test hit and miss at the very same position.
 const center=async roll=>p.evaluate(roll=>new Promise((resolve,reject)=>{
  let ticks=0
  const step=()=>{
   if(++ticks>135)return reject(new Error('No center crossing'))
   const n=document.querySelector('#dock-meter b'),z=document.querySelector('#dock-meter i')
   if(Math.abs(parseFloat(n.style.left)-parseFloat(z.style.left)-parseFloat(z.style.width)/2)<parseFloat(z.style.width)*.1){
    const original=Math.random
    try{
     let first=true
     Math.random=()=>{if(first){first=false;return roll}return .7}
     document.querySelector('[data-fish=reel]').click()
    }finally{Math.random=original}
    return resolve()
   }
   window.simTime+=23;sessionStorage.testNow=simTime
   requestAnimationFrame(step)
  }
  step()
 }),roll)
 const signals=async()=>{
  await p.waitForSelector('#dock-meter:visible')
  assert.equal(await p.locator('.recommend,[data-a="lake:tips"],#dock-meter.hook').count(),0)
  assert.equal(await p.locator('.dock-clock').isVisible(),false)
  const text=await p.locator('.rod-foot div').innerText()
  assert.doesNotMatch(text,/秒|还剩|%|选择|进青区|正确|推荐/)
  const controls=await p.locator('.rod-method').innerText()
  assert.doesNotMatch(controls,/竿尖|竿身|浮漂|水纹|鱼尾/)
  const area=p.locator('#dock-meter i')
  const before=await area.getAttribute('style')
  const values=[text.includes('竿尖')?0:text.includes('竿身')?1:2,text.includes('斜')?1:0,text.includes('鱼尾')?1:0]
  await p.evaluate(picks=>picks.forEach((v,i)=>document.querySelector(`[data-axis="${i}"][data-choice="${v}"]`).click()),values)
  await p.waitForTimeout(70)
  assert.equal(await area.getAttribute('style'),before)
  assert.equal(await p.locator('.rod-method [aria-pressed=true]').count(),3)
  assert.equal(await p.locator('.recommend').count(),0)
 }
 await reload()
 await click('pals');await click('pal:mugi');await click('tree:mugi')
 for(let rank=1;rank<=3;rank++){
  await click('learn:mugi:0')
  assert.match(await el('learn:mugi:0').innerText(),new RegExp(rank+'/3'))
 }
 assert.equal((await state()).heroes.mugi.mastery[0],3)
 await click('learn:mugi:0')
 assert.match(await p.locator('#toasts .toast').last().innerText(),/最高级/)
 await shot('skill');await click('close')
 await enter();await click('fish:staff')
 await click('lake:staff:sky');await click('lake:staff:deer')
 assert(await el('lake:staff:apple').isDisabled())
 await click('fish:pick')
 assert.equal(await el('lake:pick:sky').count(),0)
 await click('lake:pick:mugi')
 let s=await state()
 assert.deepEqual(s.teams.fish,['sky','deer'])
 assert.equal(s.lake.angler,'mugi')
 await click('lake:spot:1');await shot('mill')
 await click('fish:staff');await shot('team')
 await click('lake:staff:sky');await click('lake:staff:sky')
 await p.locator('#modal [data-a="fish"]').first().click()
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  await p.setViewportSize({width,height})
  await fit()
  await run('cast')
  await elapse(7600)
  await signals()
  await fit()
  await shot(width)
  if(width!==1366)await run('stop')
 }
 await center(.59)
 await shot('won')
 s=await state()
 assert.equal(s.counts.perfect,1)
 assert.equal(s.heroes.deer.energy,98);assert.equal(s.heroes.sky.energy,98)
 assert(s.heroes.mugi.energy<99&&s.heroes.mugi.energy>98)
 assert.equal(s.heroes.mugi.shifts.length,0)
 await reload()
 assert.equal((await state()).heroes.mugi.mastery[0],3)
 await enter();await click('lake:visit:1')
 assert.equal((await state()).lake.shells,5)
 await click('fish:kit');await click('lake:buy:1');await click('lake:tool:1')
 await p.locator('#modal [data-a="fish"]').first().click()
 await run('cast');await elapse(3000);await p.keyboard.press('Escape')
 s=await state()
 assert.equal(s.lake.kit[0],2)
 assert.equal(s.heroes.mugi.shifts.length,0)
 const n=s.heroes.mugi.energy
 await enter();await run('cast');await elapse(2500)
 await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{value:true,configurable:true})
   document.dispatchEvent(new Event('visibilitychange'))
 })
 s=await state()
 assert.equal(s.heroes.mugi.shifts.length,0)
 assert(Math.abs(n-s.heroes.mugi.energy-2500/18000)<1e-6)
 await elapse(60000)
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
 await p.setViewportSize({width:320,height:568})
 for(const key of ['pick','staff','bait','kit','log','guide']){
  await click('fish:'+key);await fit()
 }
 await click('fish:staff');await click('fish:pick')
 await p.locator('.dock-meal summary').first().click()
 await click('lake:meal:mugi:13')
 assert.equal((await state()).bag[13],1)
 await click('lake:off');await click('fish:staff')
 await click('lake:staff:sky');await click('lake:staff:deer')
 s=await state()
 assert(!s.lake.angler);assert.deepEqual(s.teams.fish,[])
 assert.equal(s.heroes.sky.shifts.length,0)

 await p.setViewportSize({width:1366,height:768})
 await click('fish:pick');await click('lake:pick:mugi')
 await elapse(3600000)
 for(let k=1;k<=6;k++){
  // Natural bait and a low draw force an ordinary fish and the +3 adjustment.
  await p.evaluate(()=>{
   const original=Math.random
   try{Math.random=()=>0;document.querySelector('[data-fish=cast]').click()}finally{Math.random=original}
  })
  await elapse(450)
  assert.doesNotMatch(await p.locator('.rod-foot').innerText(),/秒|[0-9]:[0-9]|进青区/)
  await elapse(7150)
  await signals()
  if(k===6){
   assert(await p.locator('#dock-divine').isVisible())
   await shot('divine')
  }
  await center(.81)
  const result=await state()
  assert.equal(result.lake.streak,k===6?0:k)
  assert.equal(await p.locator('#dock-divine').isVisible(),k===5)
  if(k===5){
   await p.getByText('连续上鱼 5 次，进入神钓状态！').waitFor()
   await shot('divine-entry')
   await reload();await enter()
   assert(await p.locator('#dock-divine').isVisible())
  }
 }
 assert.match(await p.locator('#dock-console').innerText(),/鱼脱钩了/)
 await click('fish:guide')
 assert.doesNotMatch(await p.locator('.lake-v2').innerText(),/手法提示|推荐|用轻挑|用直提|金色中心|游标进/)
 assert.deepEqual(errors,[])
 console.log('PASS embedded fishing, staff, timing, reload, skills, visibility and narrow displays')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

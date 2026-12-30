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

 const shot=async name=>{await p.waitForTimeout(310);await p.screenshot({path:'year-'+name+'.png'})}
 const fit=async()=>{
  const sizes=await p.locator('.pane').evaluate(e=>[e.clientWidth,e.scrollWidth])
  assert(sizes[0]+1>=sizes[1],sizes)
 }
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'game.html')).href)
 await p.waitForSelector('.goFarm');await p.locator('.goFarm').click();await p.locator('[data-a="net:title"]').click()
 await p.addInitScript(key=>{
  window.simTime=Math.max(Date.now(),+sessionStorage.testNow||0)
  Date.now=()=>simTime
 },KEY)
 const reload=async()=>{await p.reload();await p.waitForSelector('body.on');await p.waitForTimeout(610)}
 const elapse=async ms=>{await p.evaluate(n=>{window.simTime+=n;sessionStorage.testNow=simTime},ms);await p.waitForTimeout(200)}

 await reload()
 const day=3600000
 const before=await state()
 await click('calendar');await fit();await shot('calendar')
 await click('scenery:0')
 for(const [i,name] of ['spring','summer','autumn','winter'].entries()){
  await click('scenery:'+i);await shot(name)
  assert.equal(await p.locator('.tile').count(),0)
  assert.equal(await el('scenery:'+i).getAttribute('aria-pressed'),'true')
 }
 await p.keyboard.press('Escape')
 const after=await state()
 for(const key of ['day','coin','fields','holiday','star','bag','counts'])assert.deepEqual(after[key],before[key])
 await click('estate');await fit()
 assert.match(await p.locator('.pane').innerText(),/开垦后余 386 金/)
 await p.keyboard.press('Escape')
 await click('seed');await fit();await shot('seeds')
 assert.match(await p.locator('.pane').innerText(),/反季 -18%/)
 await p.keyboard.press('Escape')
 // Set up enough goods for two claims of each festival. Check day rollover
 // from an open panel and make sure restarting cannot grant it twice.
 await p.addInitScript(key=>{
  if(sessionStorage.seeded)return
  sessionStorage.seeded='yes'
  const game=JSON.parse(localStorage.getItem(key));game.bag={0:12,20:6,2:12,12:4}
  localStorage.setItem(key,JSON.stringify(game))
 },KEY)
 await reload()
 const festival=async()=>{
  await click('calendar');await click('festival')
  assert(await el('festival').isDisabled())
  await p.keyboard.press('Escape')
 }
 await festival()
 await reload()
 await click('calendar')
 assert(await el('festival').isDisabled())
 for(const [n,label] of [[92,'夏 6/1'],[92,'秋 9/1'],[91,'冬 12/1'],[31,'冬 1/1'],[59,'春 3/1']]){
  await elapse(n*day)
  await p.waitForFunction(label=>document.querySelector('.weather b')?.innerText===label,label)
  if(await p.locator('#modal .pane').count())await p.keyboard.press('Escape')
  if(n!==31)await festival()
  else{
   await click('calendar')
   assert(await el('festival').isDisabled())
   await p.keyboard.press('Escape')
  }
  if(n===91){await p.locator('.pin[data-a="fish"]').click();await p.waitForTimeout(650);await shot('river');await p.keyboard.press('Escape')}
 }
 const result=await state()
 assert.equal(result.day,before.day+365)
 assert.equal(Object.keys(result.holiday).length,5)
 assert.deepEqual(result.bag,{0:0,20:3,2:6,12:2})
 await p.setViewportSize({width:375,height:760})
 await click('calendar');await fit();await p.waitForTimeout(2150);await shot('phone')
 assert.match(await p.locator('.pane').innerText(),/第 2 年/)
 await click('scenery:0');await click('scenery:3');await shot('phone-tour')
 await click('leaveTour')
 await click('seed');await fit();await shot('phone-seeds')
 assert.deepEqual(errors,[])
 console.log('PASS seasons, preview, date rollover and plots')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

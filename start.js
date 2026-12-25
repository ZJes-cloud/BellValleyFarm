import {work,team,perk,theme,effects} from './crew.js'
import {pals,series,skills} from './catalog.js'
import {showroom} from './display.js'
import {img,svg} from './views.js'
export function arrival(onStart){
 const root=document.createElement('div')
 root.id='arrival'
 root.setAttribute('role','dialog')
 root.setAttribute('aria-label','选择初始伙伴')
 root.setAttribute('aria-modal','true')
 root.innerHTML=`<div class="front">
 <section class="cover">
 <div class="titlePiro"><div>${img('foods1')}孢 绒 绒${img('foods1')}</div>
 <h1>${[...'风铃谷农场'].map((t,i)=>`<b style="--r:${[-8,-4,0,4,8][i]}deg;--y:${[.19,.04,0,.04,.19][i]}em">${t}</b>`).join('')}</h1></div>
 <div class="podium"><div class="grass"></div><div id="firstLook"></div><i>✦</i><i>✦</i><i>✦</i><i>✦</i></div>
 <div class="tagName" aria-live="polite"></div>
 </section>
 <section class="book">
 <div class="binding"></div>
 <h2>选一位伙伴同行</h2>
 <div class="bonus"><button class="jumpEcho">${img(9)}爱意回响 ›</button><span></span>500 金币 · 6 块农田</div>
 <div class="faces">${pals.map((p,i)=>`<button class="portrait ${p.set==='mail'?'xmas':p.set==='echo'?'valentine':''}" data-pick="${i}" aria-label="${p.name}${p.rare?'，隐藏款':''}" title="${p.name}${p.rare?' · 隐藏款':''}">${img(p.img)}${p.rare?'<i>★</i>':''}</button>`).join('')}</div>
 <button type="button" class="goFarm">开始试玩 ${svg('right')}</button>
 </section></div>`
 document.body.appendChild(root)
 document.getElementById('farm').inert=true
 let index=0,stop,closed=false
 const preview=root.querySelector('#firstLook'),label=root.querySelector('.tagName'),cards=Array.from(root.querySelectorAll('[data-pick]'))
 function select(i){
   index=(i+pals.length)%pals.length
   const p=pals[index],skill=effects[theme(p)[1]],seriesName=series.find(s=>s.id===p.set).name
   cards.forEach((c,j)=>c.setAttribute('aria-pressed',String(j===index)))
   if(stop)stop()
   stop=showroom(preview,580).interactive(p.model,true)
   label.innerHTML=`<small>${seriesName}${p.rare?' · 隐藏款':''}</small><b>${p.name}</b><span>${theme(p)[0]} · ${skill[0]}</span>`
   if(cards.length>16){
    const reel=cards[index].parentElement,dy=cards[index].getBoundingClientRect().top-reel.getBoundingClientRect().top
    if(dy<0||dy+cards[index].offsetHeight>reel.clientHeight)reel.scrollTop+=dy-reel.clientHeight*.24
   }
 }
 function begin(){
   if(closed)return
   closed=true
   stop()
   root.remove()
   document.getElementById('farm').inert=false
   document.removeEventListener('keydown',keys,true)
   onStart(pals[index])
 }
 function keys(e){
   if(e.altKey||e.metaKey||e.ctrlKey)return
   const cols=getComputedStyle(root.querySelector('.faces')).gridTemplateColumns.split(' ').length
   const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key]
   if(dir){e.preventDefault();select(index+dir);cards[index].focus({preventScroll:true})}
   if(e.key==='Enter'&&!e.repeat){e.preventDefault();begin()}
   e.stopPropagation()
 }
 document.addEventListener('keydown',keys,true)
 root.addEventListener('click',e=>{
   e.stopPropagation()
   const button=e.target.closest('button')
   if(!button)return
   if(button.matches('.jumpEcho')){select(pals.findIndex(p=>p.set==='echo'));window.FarmAudio.play('tap')}
   else if(button.matches('[data-pick]')){select(Number(button.dataset.pick));window.FarmAudio.play('tap')}
   else if(button.classList.contains('goFarm'))begin()
 })
 select(0)
}


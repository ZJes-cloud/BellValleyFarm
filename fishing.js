// 涟漪池塘 · Stand-alone fishing scene. Fish are supplied in increasing rarity order.
(() => {
  'use strict';
  const styles = `
.fgpond {
  --ink:#634329; --gold:#ffbe47; --leaf:#438358;
  position:relative; width:100%; container-type:inline-size; user-select:none;
  color:var(--ink); font:inherit; text-align:left; text-shadow:none; line-height:1.3;
}
.fgpond * {box-sizing:border-box}
.fgpond button {font:inherit;margin:0;cursor:pointer;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.fgpond button:focus-visible {outline:3px solid #3185a8;outline-offset:2px}
.fgpond button:disabled {pointer-events:none}
.fgpond .fp-scene {
  display:block; position:relative; width:100%; height:clamp(192px,min(49cqw,37vh),320px);
  overflow:hidden; background:linear-gradient(#7acbbf,#4594a9); isolation:isolate;
  border-radius:19px; border:2px solid #b28047; box-shadow:0 2px #fff9e8;
  cursor:pointer; touch-action:manipulation;
}
.fgpond .fp-bg,.fgpond .fp-fx,.fgpond .fp-light {
  position:absolute;display:block;inset:0;width:100%;height:100%;max-height:none;
  object-fit:cover;object-position:50% 76%;pointer-events:none; border-radius:0;
}
.fgpond .fp-light {box-shadow:inset 0 1px 8px #51392647; background:var(--sky)}
.fgpond .fp-badges {
  display:flex;justify-content:space-between;position:absolute;top:9px;left:9px;right:9px;
  font-size:clamp(11px,2.35cqw,13px);font-weight:800;pointer-events:none;
}
.fgpond .fp-weather,.fgpond .fp-streak {
  background:#224747d9; color:#fff8dd; border:1px solid #ffffffe0; border-radius:30px; padding:5px 10px;
  display:flex; align-items:center; gap:6px; box-shadow:0 2px 4px #39210f26;
}
.fgpond .fp-streak {background:#7f451bd9; color:#ffdf89}
.fgpond .fp-progress {
  position:absolute;bottom:8%;left:15%;width:70%;height:13px;
  border-radius:14px;background:#22575cbb;overflow:hidden;
  border:2px solid #fff9d9;box-shadow:0 2px 2px #4431215c;
}
.fgpond .fp-progress i {display:block;height:100%;background:linear-gradient(90deg,#85dda8,#ffe35a);transition:width .3s}
.fgpond .fp-progress:after {content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(100% / 18 - 1px),#f7f8d782 calc(100% / 18 - 1px) calc(100% / 18))}
.fgpond .fp-streak[hidden],.fgpond .fp-gauge[hidden],.fgpond .fp-result[hidden] {display:none}
.fgpond .fp-gauge {
  position:absolute; bottom:8%; left:9%; width:82%; height:clamp(22px,4.3cqw,28px);
  padding:3px; border:2px solid #694523; border-radius:32px; background:#ffe6a5;
  box-shadow:0 0 0 2px #fff9d9,0 4px 0 #60442f,0 6px 9px #35241357;
}
.fgpond .fp-track {
  position:relative;width:100%;height:100%;border-radius:20px;
  background:linear-gradient(#99543b,#bb6944);box-shadow:inset 0 2px 3px #3c1e1b8f;
}
.fgpond .fp-ok,.fgpond .fp-best {position:absolute;top:0;height:100%;border-radius:2px}
.fgpond .fp-ok {background:linear-gradient(#aff184,#72c060);border-inline:2px solid #dcffcf}
.fgpond .fp-best {background:linear-gradient(#fff793,#ffb127);border-inline:2px solid #fff6ca}
.fgpond .fp-needle {
  position:absolute;top:-6px;bottom:-6px; width:8px; margin-left:-4px;
  background:white; border:2px solid #654323; border-radius:6px;box-shadow:0 2px 4px #46291d80;
}
.fgpond .fp-needle:before {
  content:''; position:absolute; display:block; bottom:100%; left:-6px; background:white; border:2px solid #654323;
  width:12px;height:12px;border-radius:12px 12px 3px 12px;transform:rotate(45deg);box-shadow:inset 0 0 0 2px #ffebe4;
}
.fgpond .fp-result {
  position:absolute; left:50%;top:56%;transform:translate(-50%,-50%);width:60%;height:76%;
  display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;
}
.fgpond .fp-result img {
  display:block; width:min(90%,208px);height:69%;object-fit:contain;
  filter:drop-shadow(0 2px 1px #fff8db) drop-shadow(0 4px 5px #462d294d);
  animation:fp-catch .44s cubic-bezier(.18,.98,.26,1.25) both;
}
.fgpond .fp-result.fp-unknown img {filter:grayscale(1) brightness(.42) drop-shadow(0 2px 2px #fff4bc)}
.fgpond .fp-grade {
  margin-top:6px; display:block; padding:4px 14px; border:2px solid #fff9df;
  background:var(--grade); color:#fff; border-radius:30px; font-size:clamp(12px,2.6cqw,15px);
  box-shadow:0 3px 4px #1b352b55; font-weight:900; white-space:nowrap; letter-spacing:1px;
}
@keyframes fp-catch {from{transform:translateY(50px) rotate(-24deg) scale(.2);opacity:0} to{transform:none;opacity:1}}
.fgpond .fp-info {display:flex;align-items:center;gap:8px;padding:12px 2px 13px;min-height:71px}
.fgpond .fp-text {flex:1;min-width:0}
.fgpond .fp-title {font-size:clamp(15px,3.2cqw,19px); font-weight:900; line-height:1.45}
.fgpond .fp-note {font-size:clamp(11px,2.48cqw,14px); font-weight:600;color:#825c40;line-height:1.55}
.fgpond .fp-action {
  flex:none; min-width:clamp(84px,23cqw,140px);padding:10px 12px; border-radius:15px;
  background:linear-gradient(#84c66a,#509954);color:#fff9db;font-weight:900;
  border:2px solid #3d703f;border-bottom-color:#396939;box-shadow:inset 0 2px #e6ffc382,0 3px #376239;
  text-shadow:0 2px #37623999; font-size:clamp(16px,3.35cqw,19px);line-height:1.25;
}
.fgpond .fp-action.fp-hook {background:linear-gradient(#ffc851,#f99427);color:#653613;border-color:#a15727;box-shadow:inset 0 2px #ffefad,0 3px #884a21;text-shadow:0 1px #ffefae}
.fgpond .fp-action:disabled {opacity:1;filter:saturate(.46)}
.fgpond .fp-action:hover {filter:brightness(1.07)}
.fgpond .fp-action:active {transform:translateY(2px);box-shadow:inset 0 2px #ffffff77,0 1px #604323}
.fgpond .fp-album {
  display:grid;grid-template-columns:.94fr repeat(6,1fr);gap:clamp(4px,1.3cqw,7px);
  align-items:center;border-top:1px dashed #be9b65b0;padding:10px 0 3px; justify-items:stretch;
}
.fgpond .fp-count {font-size:clamp(11px,2.3cqw,14px);font-weight:900;text-align:center;line-height:1.5;color:#845637}
.fgpond .fp-count b {display:block;color:var(--leaf);white-space:nowrap}
.fgpond .fp-species {
  position:relative;display:flex; flex-direction:column;align-items:center; justify-content:center;
  padding:3px; min-width:0; gap:2px; height:100%; background:#fffae9;border:1.5px solid #dcbd83;
  border-radius:12px;box-shadow:0 2px #dfbb82;transition:transform .15s ease;
}
.fgpond .fp-species[aria-pressed=true] {background:#fff1b7;border-color:#de982e;box-shadow:0 2px #de982e}
.fgpond .fp-species:not(:disabled):hover {transform:translateY(-2px)}
.fgpond .fp-species:disabled {opacity:1;filter:none}
.fgpond .fp-species img {width:100%;height:clamp(27px,7.4cqw,41px);display:block;object-fit:contain}
.fgpond .fp-species.fp-hidden {background:#f6e9d0}
.fgpond .fp-species.fp-hidden img {filter:grayscale(1) sepia(.65) brightness(.5);opacity:.43}
.fgpond .fp-species span {
  max-width:100%;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size:clamp(11px,2.3cqw,12px);font-weight:800;
}
@container (max-width:435px) {
 .fgpond .fp-species span {display:none}
 .fgpond .fp-badges {top:6px;left:6px;right:6px}
 .fgpond .fp-weather,.fgpond .fp-streak {padding:4px 7px}
 .fgpond .fp-info {padding:9px 0 10px;min-height:72px}
 .fgpond .fp-action {padding:9px}
}
@media(prefers-reduced-motion:reduce) {
 .fgpond .fp-result img {animation:none}
 .fgpond .fp-species {transition:none}
}
`;
  const ranks = ['常见','常见','少见','少见','珍稀','传说'];
  const colors = ['#35745a','#35745a','#226f90','#226f90','#7950a0','#ae5427'];
  const hints = ['全天都能遇到','全天都能遇到','晴朗时更活跃','起风时更活跃','下雨时更活跃','夜晚更活跃'];
  const labels = {sun:'晴天',rain:'细雨',wind:'微风',cloud:'多云'};
  const live = new WeakMap();
  const tau = Math.PI*2;
  const limit = (x,a,b) => Math.max(a,Math.min(b,x));
  function mount(host, options) {
    if(live.has(host)) live.get(host)();
    const {art,level=1,play=()=>{},catchFish}=options;
    let {weather='sun',night=false}=options;
    const fish=options.fish.map(f=>({...f,caught:Number(f.caught)||0}));
    if(!document.getElementById('fp-pond-style')){
      const css=document.createElement('style');
      css.id='fp-pond-style'; css.textContent=styles;
      document.head.appendChild(css);
    }
    const root=document.createElement('div');
    root.className='fgpond';
    root.innerHTML=`
      <div class="fp-scene">
        <img class="fp-bg" draggable="false" alt="">
        <div class="fp-light"></div>
        <canvas class="fp-fx" aria-hidden="true"></canvas>
        <div class="fp-badges"><div class="fp-weather"></div><div class="fp-streak" hidden></div></div>
        <div class="fp-progress" hidden><i></i></div>
        <div class="fp-gauge" hidden>
          <div class="fp-track"><i class="fp-ok"></i><i class="fp-best"></i><i class="fp-needle"></i></div>
        </div>
        <div class="fp-result" hidden><img alt="" draggable="false"><div class="fp-grade"></div></div>
      </div>
      <div class="fp-info">
        <div class="fp-text" aria-live="polite" aria-atomic="true"><div class="fp-title"></div><div class="fp-note"></div></div>
        <button type="button" class="fp-action">抛竿</button>
      </div>
      <div class="fp-album"><div class="fp-count">鱼谱<b></b></div></div>`;
    host.replaceChildren(root);
    const get=s=>root.querySelector('.fp-'+s);
    const scene=get('scene'),canvas=get('fx'),ctx=canvas.getContext('2d');
    const reel=get('action'),result=get('result'),needle=get('needle'),gauge=get('gauge');
    const streak=get('streak'),cards=[];
    let boost=-1,gear={};
    function conditions(){
      weather=gear.weather||weather;
      night=gear.night??night;
      boost=night?5:({sun:2,wind:3,rain:4,cloud:-1}[weather]??-1);
      get('weather').textContent=(night?'夜晚':labels[weather]||'晴天')+' · '+(gear.wild?'浅水守钓':boost>=0?fish[boost].name+'更活跃':'鱼群悠闲');
      root.style.setProperty('--sky',night?'linear-gradient(#262a66a8,#291e682b)':weather==='rain'?'#23446747':weather==='cloud'?'#43497f19':'transparent');
    }
    get('bg').src=art;
    conditions();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w=0,h=0,frame=0,closed=false,phase='idle',combo=options.combo||0,selected=-1,wait=.94;
    let t=0,entered=0,previous=performance.now(),x=.5,y=.5,middle=.5,zone=.34,gold=.10,pointer=0;
    function album() {
      get('count b').textContent=fish.filter(f=>f.caught).length+' / '+fish.length;
      fish.forEach((f,i)=>{
        const button=cards[i];
        const status=f.caught?'已钓到 '+f.caught+' 条':'尚未钓到';
        button.title=f.name+' · '+ranks[i]+' · '+status;
        button.setAttribute('aria-label',button.title);
        button.classList.toggle('fp-hidden',!f.caught);
        button.setAttribute('aria-pressed',String(selected===i));
        button.disabled=phase==='cast'||phase==='bite';
      });
    }
    function update(status,title,note,label){
      phase=status; entered=t;
      reel.disabled=status==='cast';
      reel.classList.toggle('fp-hook',status==='bite');
      reel.textContent=label;
      get('title').textContent=title;
      get('note').textContent=note;
      streak.hidden=!combo;
      streak.textContent='连钓 × '+combo;
      gauge.hidden=status!=='bite';
      get('progress').hidden=status!=='cast'||!gear.wild;
      get('progress i').style.width=(gear.pull||0)*100/18+'%';
      result.hidden=status!=='got'&&status!=='inspect';
      album();
      options.status?.(status,selected);
    }
    function start(){
      selected=-1;
      gear=options.gear?.()||{};
      conditions();
      update('idle',gear.wild?'浅水守钓 · 不用饵':'来钓一条鱼吧',gear.wild?'多次收线满 18 格，带走一条普通鱼。':'指针入绿提竿，金区更易钓到珍稀鱼。','抛竿');
    }
    function display(i,caption){
      result.classList.toggle('fp-unknown',!fish[i].caught);
      result.style.setProperty('--grade',colors[i]);
      const image=get('result img');
      image.src=fish[i].img;
      get('grade').textContent=caption;
    }
    fish.forEach((f,i)=>{
      const button=document.createElement('button'),thumb=document.createElement('img'),title=document.createElement('span');
      button.type='button'; button.className='fp-species';
      thumb.alt=''; thumb.draggable=false; thumb.src=f.img;
      title.textContent=f.name;
      button.append(thumb,title);
      cards.push(button); get('album').appendChild(button);
      button.onclick=()=>{
        if(phase==='bite'||phase==='cast') return;
        play('tap');
        if(phase==='inspect'&&i===selected){start(); return;}
        selected=i;
        display(i,ranks[i]+' · '+(f.caught?'共钓到 '+f.caught+' 条':'尚未钓到'));
        update('inspect',f.name+'  ·  '+f.value+' 金币基价',f.hint||hints[i]+'，'+(i<2?'留意绿区的指针。':'瞄准金色区域试试。'),'抛竿');
      };
    });
    // Perfect strikes and uninterrupted streaks boost higher ranks. No bait or loss on misses.
    function choose(perfect){
      const weights=[40,32,14,9,4,1].map((base,i)=>{
        const bonus=i>=2?1+Math.min(5,combo)*.1:1;
        const luck=perfect?[.72,.72,1.25,1.25,2.25,3.2][i]:1;
        return base*bonus*luck*(i===boost?1.85:1)*(fish[i].caught?1:1.15);
      });
      let roll=Math.random()*weights.reduce((sum,n)=>sum+n,0);
      return Math.max(0,weights.findIndex(n=>(roll-=n)<0));
    }
    function placeGauge(){
      for(const [name,size] of [['ok',zone],['best',gold]]){
        const bar=get(name);
        bar.style.width=size*100+'%'; bar.style.left=(middle-size*.5)*100+'%';
      }
      pointer=0; needle.style.left='0%';
    }
    function cast(again=false){
      gear=options.gear?.()||{};
      conditions();
      wait=gear.wait||.94;
      selected=-1;
      x=.37+Math.random()*.24; y=.48+Math.random()*.07;
      middle=.32+.36*Math.random();
      zone=.355+Math.min(10,level)*.005+(weather==='cloud' ? .04 : 0)+(gear.zone||0);
      gold=.105+Math.min(10,level)*.0015+(gear.gold||0);
      placeGauge();
      if(!again)play('tap');
      update('cast',gear.wild?(again?'收紧鱼线，慢慢来':'鱼儿正向岸边游来'):'浮漂落水了',gear.wild?'守钓进度 '+gear.pull+' / 18　绿区 +2，金区 +3':'等一等，鱼群正在靠近。','等待中');
    }
    function hook(){
      const delta=Math.abs(pointer-middle);
      if(delta>zone/2){
        combo=0;play('fail');
        options.miss?.();
        update('miss','鱼儿溜走了',gear.wild?'守钓进度保留，再试一次吧。':'鱼饵还在，等指针进绿区再提竿。','再抛竿');
        return;
      }
      const perfect=delta<=gold/2;
      const index=options.choose?options.choose({perfect,combo,boost,gear}):choose(perfect);
      if(index===-1){play(perfect?'fish':'water');cast(true);return;}
      const f=fish[index];
      combo++; selected=index; f.caught++;
      const suffix=(f.caught===1?'新发现 · ':'')+ranks[index];
      display(index,(perfect?'完美提竿 · ':'')+suffix);
      update('got',f.name+'  ·  '+f.value+' 金币基价','背包 +1','再抛竿');
      play(index>=4||perfect?'rare':'fish');
      const reward=catchFish(f.id,{perfect,combo,gear});
      if(reward?.title)get('title').textContent=reward.title;
      if(reward)get('note').textContent=reward.note||reward;
    }
    function act(){
      if(closed||!root.isConnected||phase==='cast') return;
      if(phase==='bite') hook(); else cast();
    }
    reel.onclick=scene.onclick=act;
    function key(e){
      if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||!root.isConnected||e.defaultPrevented) return;
      if(e.target!==document.body&&e.target!==reel&&e.target!==root&&e.target!==host) return;
      e.preventDefault();
      if(!e.repeat) act();
    }
    document.addEventListener('keydown',key);
    function resize(){
      const dpr=Math.min(2,window.devicePixelRatio||1);
      w=scene.clientWidth;h=scene.clientHeight;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    const resizer=new ResizeObserver(resize);
    resizer.observe(scene); resize(); start();
    function destroy(){
      if(closed) return;
      closed=true;cancelAnimationFrame(frame);
      resizer.disconnect(); observer.disconnect();
      document.removeEventListener('keydown',key);
      live.delete(host);
    }
    const observer=new MutationObserver(()=>{if(!root.isConnected)destroy()});
    observer.observe(document.documentElement,{subtree:true,childList:true});
    live.set(host,destroy);
    function ellipse(a,b,r,s,color){
      ctx.beginPath();ctx.ellipse(a,b,r,s,0,0,tau);ctx.fillStyle=color;ctx.fill();
    }
    function stroke(color,width){
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    function sparkle(a,b,r,color){
      ctx.save();ctx.translate(a,b);
      ctx.fillStyle=color;ctx.beginPath();
      for(let i=0;i<4;i++){
        ctx.lineTo(0,-r);
        ctx.quadraticCurveTo(r*.12,-r*.12,r,0);
        ctx.rotate(Math.PI/2);
      }
      ctx.closePath();ctx.fill();ctx.restore();
    }
    function ripple(a,b,r,progress){
      const size=2+r*progress;
      ctx.beginPath();ctx.ellipse(a,b,size,size*.29,0,0,tau);
      stroke('rgba(255,254,225,'+(.88*(1-progress))+')',1.9-progress);
    }
    function shoal(time){
      for(let i=0;i<4;i++){
        const s=time*(.48+i*.037)+i*1.81;
        const a=w*(.49+Math.sin(s)*(.25+i*.019)),b=h*(.46+.117*Math.sin(s*1.76+i)+i*.032);
        const r=Math.min(w/40,13)*(1+i*.14);
        ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(.15*Math.cos(s*1.76+i),.46*Math.cos(s)));
        ctx.globalAlpha=.31;
        ellipse(0,0,r,r*.4,'#10575b');
        ctx.beginPath();ctx.moveTo(-r*.75,0);
        const wag=Math.sin(7*time+i)*r*.2;
        ctx.lineTo(-r*1.38,wag-r*.36);ctx.lineTo(-r*1.38,wag+r*.36);ctx.closePath();ctx.fill();
        ctx.restore();
      }
    }
    function rod(time,elapsed){
      const active=phase==='cast'||phase==='bite';
      const progress=phase==='cast'?limit(elapsed/.46,0,1):active?1:0;
      const lean=active?1-Math.pow(1-progress,3):0;
      const k=limit(w/500,.72,1.1);
      const tipX=w*(.84-.095*lean),tipY=h*(.32+.1*lean);
      const bx=(1-progress)*tipX+(x*w)*progress;
      const by=(1-progress)*(tipY+49*k)+progress*y*h+Math.sin(4*time)*2-Math.sin(progress*Math.PI)*h*.30;
      ctx.save();
      ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(w*.968,h+12);
      ctx.quadraticCurveTo(w*.88,h*.47,tipX,tipY);
      stroke('#6c3924',7*k);stroke('#e9a84f',4.4*k);stroke('#ffdf91',1.4*k);
      ctx.beginPath();ctx.moveTo(tipX,tipY);
      ctx.quadraticCurveTo((tipX+bx)/2,Math.max(tipY,by)-5+10*lean,bx,by-7*k);
      stroke('#34434877',2.4);stroke('#fffbe4',1);
      ellipse(tipX,tipY,3,3,'#754329');
      if(progress===1){
        ellipse(bx,by+4*k,13*k,4*k,'#1e576469');
        ripple(bx,by+4*k,45*k,(elapsed*.74)%1);
        ripple(bx,by+4*k,45*k,(elapsed*.74+.5)%1);
      }
      ctx.translate(bx,by);ctx.scale(k,k);ctx.rotate(Math.sin(time*3)*.13);
      ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(0,1);stroke('#874036',4);stroke('#ffe9ab',2);
      ellipse(0,-25,3,3,'#ed5f3a');
      ellipse(0,-5,8.5,10,'#fff9e5');stroke('#743d35',2);
      ctx.beginPath();ctx.ellipse(0,-5,8,9.5,0,Math.PI,tau);ctx.fillStyle='#ff6148';ctx.fill();
      ellipse(-3,-10,2,1.5,'#fff');
      if(phase==='bite'){
        ctx.translate(0,-46+Math.sin(time*6)*2);
        ctx.font='900 27px sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#633724';ctx.textAlign='center';
        ctx.strokeText('!',0,8);ctx.fillStyle='#ffdb46';ctx.fillText('!',0,8);
      }
      ctx.restore();
    }
    function showFish(time){
      const a=w/2,b=h*.49,r=h*.52;
      const gradient=ctx.createRadialGradient(a,b,0,a,b,r);
      gradient.addColorStop(0,'#fff7d8');gradient.addColorStop(.46,'#fff0a8cf');gradient.addColorStop(1,'#ffe99c00');
      ellipse(a,b,r,r,gradient);
      for(let i=0;i<14;i++){
        const turn=i*tau/14+time*.16;
        sparkle(a+Math.cos(turn)*r*.81,b+Math.sin(turn)*r*.61,5+Math.sin(4*time+i)*3,i%2?'#fff':'#ffe789');
      }
    }
    function render(now){
      if(closed||!root.isConnected){destroy();return;}
      frame=requestAnimationFrame(render);
      if(now-previous<29&&phase!=='bite')return;
      const dt=limit((now-previous)/1000,0,.08);
      previous=now;t+=dt;
      const elapsed=t-entered;
      if(phase==='cast'&&elapsed>=.46&&elapsed-dt<.46)play('water');
      if(phase==='cast'&&gear.wild){
        const label=Math.ceil(Math.max(.01,wait-elapsed))+' 秒';
        if(reel.textContent!==label)reel.textContent=label;
      }
      if(phase==='cast'&&elapsed>=wait){
        play('ready');
        update('bite',gear.wild?'稳住，收线！':'有鱼咬钩了！',gear.wild?'守钓进度 '+gear.pull+' / 18　绿区 +2，金区 +3':'指针入绿提竿，金区更易钓到珍稀鱼。',gear.wild?'收线':'提竿');
      }
      if(phase==='bite'){
        const speed=(1.64-.034*Math.min(combo,6))*(reduced?1.32:1);
        pointer=1-Math.abs(1-((t-entered)/speed)%2);
        needle.style.left=(100*pointer)+'%';
      }
      const time=reduced?0:t;
      ctx.clearRect(0,0,w,h);
      shoal(time);
      for(let i=0;i<20;i++){
        const a=w*(.12+((i*37)%79)*.01),b=h*(.21+(i*19%54)*.01);
        const r=Math.max(0,Math.sin(time*1.64+i*1.73)*4.8);
        if(weather==='rain')ripple(a,b,15,(time*1.23+i*.74)%1);
        else if(r>0)sparkle(a,b,r,night?'#ffefa7':'#fff9d9d9');
      }
      if(phase==='got'||phase==='inspect')showFish(time);
      else rod(time,t-entered);
    }
    frame=requestAnimationFrame(render);
    return destroy;
  }
  window.Fishing={mount};
})();

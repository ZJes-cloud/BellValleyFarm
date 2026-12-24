/* Original 6/8 score and synthesized sound effects. No downloads or autoplay. */
(() => {
  'use strict';
  const opt = {music:true, sfx:true, volume:.65, weather:'sun', night:false};
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rand = (a,b) => a + Math.random() * (b-a);
  const tiny = .00001;
  let ac, master, music, effects, air, airFilter, noise, wave, clock, sleepTimer;
  let bar = 0, beat = 0, next = 0, nextBird = 0, nextDrop = 0, hidden = false;
  const recent = Object.create(null);
  const ramp = (param, value, seconds=.03) => {
    param.cancelScheduledValues(ac.currentTime);
    param.setTargetAtTime(value,ac.currentTime,seconds);
  };
  function gain(parent,value=1) {
    const node=ac.createGain();
    node.gain.value=value;
    node.connect(parent);
    return node;
  }
  function pan(parent, amount) {
    if (!amount || !ac.createStereoPanner) return parent;
    const node=ac.createStereoPanner();
    node.pan.value=amount;
    node.connect(parent);
    return node;
  }
  function filter(parent,type,cutoff,q=.42) {
    const f=ac.createBiquadFilter();
    f.type=type; f.frequency.value=cutoff; f.Q.value=q; f.connect(parent);
    return f;
  }
  function harmonics(parts) {
    return ac.createPeriodicWave(new Float32Array(parts.length+1),new Float32Array([0,...parts]));
  }
  function build() {
    const Audio=window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ac=new Audio();
    const limit=ac.createDynamicsCompressor();
    limit.threshold.value=-12; limit.knee.value=12; limit.ratio.value=4;
    limit.attack.value=.004; limit.release.value=.12;
    // Preserve ordinary dynamics while gently limiting overlapping fanfares.
    const ceiling=ac.createWaveShaper();
    ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
      const x=i/2048-1, mag=Math.abs(x);
      return mag<.64 ? x : Math.sign(x)*(.64+.28*Math.tanh((mag-.64)/.28));
    });
    limit.connect(ceiling); ceiling.connect(ac.destination);
    master=gain(limit,0);
    music=gain(master,0); effects=gain(master,0);
    // Dark, short stereo reflections keep the dry attacks clear.
    for (const side of [-1,1]) {
      const delay=ac.createDelay(.5);
      delay.delayTime.value=side===1 ? .183 : .127;
      const damp=filter(pan(master,side*.75),'lowpass',2400);
      delay.connect(damp);
      damp.connect(gain(delay,.22));
      music.connect(gain(delay,.155)); effects.connect(gain(delay,.085));
    }
    wave={
      felt:harmonics([1,.36,.21,.08,.052,.035,.015]),
      harp:harmonics([1,.58,.14,.055,.09,.029,.012,.009]),
      bass:harmonics([1,.59,.20,.07,.026]),
      glass:harmonics([1,.08,.028,.19,.012,.013,.049]),
      reed:harmonics([1,.075,.18,.023,.027]),
      wood:harmonics([1,.32,.16,.045,.093,.01,.017])
    };
    noise=ac.createBuffer(2,Math.round(ac.sampleRate*3.79),ac.sampleRate);
    for(let ch=0;ch<2;ch++) {
      const data=noise.getChannelData(ch);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    air=gain(music,0);
    airFilter=filter(filter(air,'highpass',155),'lowpass',1200);
    const breeze=ac.createBufferSource();
    breeze.buffer=noise; breeze.loop=true;
    breeze.connect(airFilter); breeze.start();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',pause);
    window.addEventListener('pageshow',visibility);
    hidden=!!document.hidden;
    sync();
  }
  function sync() {
    if (!ac) return;
    ramp(master.gain,hidden ? 0 : opt.volume);
    ramp(music.gain,opt.music ? 1 : 0,.045);
    ramp(effects.gain,opt.sfx ? 1 : 0,.012);
    const [vol,cut]=({sun:[.017,1300],wind:[.069,880],cloud:[.033,1050],rain:[.067,4900]})[opt.weather];
    ramp(air.gain,vol,.5); ramp(airFilter.frequency,cut,.6);
    if (!hidden && opt.music && opt.volume>0) {
      if (!clock) {
        next=ac.currentTime+.065;
        nextBird=next+rand(4,9); nextDrop=next+1;
        schedule();
        clock=setInterval(schedule,80);
      }
    } else {clearInterval(clock); clock=null;}
  }
  function pause() {
    hidden=true; sync(); clearTimeout(sleepTimer);
    sleepTimer=setTimeout(()=>{
      if (hidden && ac.state==='running') ac.suspend().catch(()=>{});
    },170);
  }
  function visibility() {
    if (document.hidden) return pause();
    hidden=false; clearTimeout(sleepTimer); unlock(); sync();
  }
  function unlock() {
    try {
      if(!ac) build();
      if(ac && !hidden && (ac.state==='suspended' || ac.state==='interrupted')) ac.resume().catch(()=>{});
    } catch (_) { /* A blocked audio device must never prevent a game action. */ }
  }
  function set(patch={}) {
    for(const k of ['music','sfx','night']) if(typeof patch[k]==='boolean') opt[k]=patch[k];
    if(Number.isFinite(patch.volume)) opt.volume=Math.min(1,Math.max(0,patch.volume));
    if(['sun','rain','wind','cloud'].includes(patch.weather)) opt.weather=patch.weather;
    sync();
  }
  function envelope(parent,t,v,d,a) {
    const env=gain(parent,0), g=env.gain;
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime(v,t+a);
    g.exponentialRampToValueAtTime(v*.11,t+a+(d-a)*.55);
    g.exponentialRampToValueAtTime(tiny,t+d);
    return env;
  }
  function tone(bus,t,f,v,d,kind='sine',p=0,end=0,attack=.007) {
    const env=envelope(pan(bus,p),t,v,d,attack);
    const osc=ac.createOscillator();
    if(kind!=='sine') osc.setPeriodicWave(wave[kind]);
    osc.frequency.setValueAtTime(f,t);
    if(end) osc.frequency.exponentialRampToValueAtTime(end,t+d*.72);
    osc.connect(env); osc.start(t); osc.stop(t+d+.008);
  }
  function rustle(bus,t,v,d,cut,p=0,q=.72,a=.009) {
    const env=envelope(pan(bus,p),t,v,d,a);
    const src=ac.createBufferSource();
    src.buffer=noise;
    src.connect(filter(env,'bandpass',cut,q));
    src.start(t,rand(0,1.9)); src.stop(t+d+.01);
  }
  function note(t,n,v,d,kind,p) {
    const f=hz(n);
    v*=rand(.91,1.04);
    tone(music,t,f,v,d,kind,p,0,kind==='bass' ? .032 : .012);
    // The upper partials decay sooner than the fundamental.
    if(kind==='felt' || kind==='glass') {
      tone(music,t+.007,f*1.0023,v*.24,d*.78,'sine',-p*.5);
      tone(music,t,f*(kind==='glass'?2.756:3.008),v*.115,d*.19,'sine',p);
    }
  }
  // MIDI voicings from bass up, followed by two alternating melodic lines.
  const chords={
    G:[43,55,59,62,69], B:[47,54,59,62,69], C:[48,55,60,64,71],
    D:[38,50,57,62,67], E:[40,52,55,59,62], A:[45,52,57,60,67],
    g:[47,55,59,62,67], d:[42,54,57,62,69]
  };
  const score=[
    ['G',[71,0,74,76,0,74],[67,0,0,71]],
    ['C',[72,0,0,67,0,69],[0,0,67,64]],
    ['B',[71,0,69,66],[62,0,0,66,0,67]],
    ['E',[67,0,0,0,0,71],[64]],
    ['A',[72,0,71,69,0,67],[60,0,64,67]],
    ['g',[62,0,0,67,0,71],[0,0,62,59]],
    ['C',[69,0,67,64],[60,0,0,64]],
    ['D',[62,0,0,0,0,69],[62]],
    ['E',[71,0,0,67,0,64],[67,0,0,71,0,74]],
    ['C',[67,0,0,0,0,64],[72,0,0,67]],
    ['G',[62,0,67,71],[71,0,69,67,0,62]],
    ['d',[69,0,0,66],[66]],
    ['A',[64,0,0,69,0,72],[64,0,0,60,0,62]],
    ['B',[71,0,0,69,0,66],[59,0,0,62]],
    ['C',[67,0,64,62],[64,0,67,71]],
    ['D',[69],[69]],
    ['C',[76,0,74,72,0,67],[67,0,0,64]],
    ['B',[71,0,0,69],[66,0,62,59]],
    ['A',[72,0,71,69,0,64],[60,0,0,64]],
    ['g',[67],[62]],
    ['E',[64,0,67,71,0,74],[59,0,0,64]],
    ['B',[78,0,0,74],[66,0,0,62]],
    ['C',[76,0,74,72,0,71],[67,0,0,71,0,72]],
    ['D',[69,0,0,0,0,74],[69]],
    ['G',[71,0,74,76,0,74],[67,0,0,71]],
    ['C',[72,0,0,67,0,69],[0,0,67,64]],
    ['B',[71,0,69,66],[62,0,0,66,0,67]],
    ['E',[67,0,0,0,0,71],[64]],
    ['A',[72,0,71,69,0,67],[60,0,64,67]],
    ['D',[62,0,0,66,0,69],[66,0,0,62]],
    ['G',[67,0,0,0,0,62],[59,0,0,62]],
    ['G',[67],[55]]
  ];
  const plucks=[[0,2,3,0,4,3],[0,3,2,0,1,2],[0,2,0,3,0,2],[0,1,2,0,3,0]];
  function step(t) {
    const dark=opt.night, wet=opt.weather==='rain';
    const m=bar%score.length, [key,day,moon]=score[m], c=chords[key];
    const phrase=dark ? moon : day;
    const cycle=Math.floor(bar/score.length);
    const pattern=plucks[dark ? 2 : (m+cycle)%4];
    const light=dark ? .79 : wet ? .9 : 1;
    const tune=phrase[beat];
    if(beat===0) note(t,c[0],.128*light,2.25,'bass',-.055);
    if(beat===3 && m!==31) note(t,c[1],.071*light,1.44,'harp',-.24);
    if(pattern[beat] && m!==31) {
      const k=pattern[beat];
      note(t+rand(.008,.024),c[k],(tune ? .049 : .069)*light,1.48,'harp',.24+k*.04);
    }
    if(tune) {
      const ring=dark || (cycle%2===1 && m>=16 && m<24);
      note(t+.009,tune,(beat===0 ? .164 : .139)*light,phrase[beat+2]?1.33:2.14,ring?'glass':'felt',-.16);
      if((m+cycle)%8===0 && beat===0 && !wet) note(t+.027,tune+12,.036,2.48,'glass',.39);
    }
    if(beat===5 && m%8===7 && cycle%2===1) note(t,74,.044,1.7,'glass',.47);
  }
  function schedule() {
    if(hidden || !opt.music || ac.state==='closed') return;
    const now=ac.currentTime;
    if(next<now-.1) next=now+.035;
    while(next<now+.21) {
      step(Math.max(next,now+.003));
      next+=(opt.night ? .412 : opt.weather==='rain' ? .379 : .349)*(beat%3===0?1.02:.99);
      if(++beat===6) {beat=0; bar++;}
    }
    if(now>=nextBird) {
      const p=rand(-.8,.8), t=now+.018;
      if(opt.night) {
        for(let i=0;i<4;i++) tone(music,t+.099*i,3530,.009,.085,'sine',p,3820,.022);
      } else if(opt.weather!=='rain') {
        const f=rand(1650,2250);
        tone(music,t,f,.018,.152,'sine',p,f*1.38,.027);
        tone(music,t+.175,f*1.28,.013,.208,'sine',p,f*.84,.02);
      }
      nextBird=now+rand(11,24);
    }
    if(now>=nextDrop) {
      const t=now+.014, p=rand(-.8,.8);
      if(opt.weather==='rain') {
        rustle(music,t,.047,.11,rand(1000,3800),p);
        if(Math.random()<.23) tone(music,t,620,.014,.122,'sine',p,970);
      } else if(opt.weather==='wind') {
        rustle(music,t,.086,1.74,670,p,.87,.48);
      }
      nextDrop=now+(opt.weather==='rain'?rand(.23,.72):rand(1.3,3.2));
    }
  }
  function play(name) {
    if(!ac || hidden || !opt.sfx || !opt.volume || ac.state==='closed') return;
    const t=ac.currentTime+.008;
    if(t-(recent[name]??-1)<(name==='tap' ? .046 : .083)) return;
    recent[name]=t;
    const fx=(offset,f,v,d,end=0,k='sine',p=0)=>tone(effects,t+offset,f,v,d,k,p,end,.004);
    const dust=(offset,v,d,cut,p=0)=>rustle(effects,t+offset,v,d,cut,p);
    const chime=(ns,interval,d=.59,v=.205,delay=0,k='glass')=>{
      ns.forEach((n,i)=>fx(delay+i*interval,hz(n),v*(1-i*.035),d,0,k,(i%3-1)*.15));
    };
    const x=rand(.957,1.045);
    switch(name) {
      case 'tap':
        fx(0,565*x,.136,.086,316*x,'wood'); dust(0,.072,.038,2500); break;
      case 'plant':
        dust(0,.27,.155,790); fx(0,238*x,.195,.15,103,'wood');
        fx(.072,374*x,.159,.164,648); break;
      case 'water':
        dust(0,.163,.59,2490);
        for(let i=0;i<5;i++) {
          const f=rand(435,926);
          fx(i*.064,f,.12-i*.009,.128,f*1.61,'sine',rand(-.4,.4));
        }
        break;
      case 'harvest':
        dust(0,.21,.231,1650); fx(0,264*x,.186,.127,492,'wood');
        chime(pick([[71,74,79],[67,71,74],[69,74,76]]),.057,.43,.2,.055); break;
      case 'sell':
        chime([79,83,86],.064,.51,.2); dust(.054,.112,.083,6170); break;
      case 'buy':
        chime([86,79],.082,.42,.16); fx(.07,352,.126,.14,219,'wood'); break;
      case 'level':
        chime([62,67,71,74,79,83,86],.102,.89,.214);
        chime([55,62,67],.024,1.45,.162,.61,'felt'); break;
      case 'open':
        dust(0,.113,.207,1750); fx(0,240*x,.17,.17,427,'wood');
        fx(.059,658,.091,.26,697); break;
      case 'close':
        dust(0,.087,.143,1580); fx(0,395*x,.142,.15,237,'wood'); break;
      case 'draw':
        dust(0,.202,.49,1480); chime([59,62,67,71,74,79],.072,.56,.153,.047,'harp');
        chime([83,86],.054,.95,.143,.43); break;
      case 'rare':
        chime([55,62,67,71,74],.049,1.5,.16,0,'felt');
        chime([79,83,86,88,91,95,98],.074,.975,.174,.105);
        chime([83,79,76,74,71],.093,1,.11,.68); break;
      case 'quest':
        chime([67,71,74,79],.089,.695,.195);
        chime([59,62],.025,.928,.143,.237,'felt'); break;
      case 'fish':
        dust(0,.22,.451,1230); dust(.082,.122,.34,4560);
        fx(.02,218,.186,.212,569); fx(.152,476,.146,.24,980);
        chime([74,79],.094,.68,.15,.213); break;
      case 'fail':
        fx(0,337,.112,.163,292,'wood'); fx(.112,286,.128,.242,191,'wood'); break;
      case 'ready':
        chime([79,86],.132,.83,.125); break;
      case 'friend':
        fx(0,473*x,.147,.133,698*x,'reed'); fx(.124,668*x,.139,.201,853*x,'reed');
        fx(.305,742*x,.092,.199,597*x,'reed'); break;
      case 'craft':
        dust(0,.129,.123,1665); fx(0,287*x,.17,.17,245,'wood');
        dust(.132,.128,.148,2290); fx(.132,376*x,.16,.178,311,'wood');
        chime([74,83],.077,.6,.164,.257); break;
    }
  }
  window.FarmAudio=Object.freeze({unlock,set,play});
})();

/* DNB Visualiser Lab - extracted from single-file build. */
(() => {
    'use strict';

    const BASSDRIVE_URL = 'https://bassdrive.radioca.st/;stream.mp3';

    const palettes = {
      'Kush Night': ['#06130d', '#0aff99', '#b6ff57', '#f8d477', '#f4fff9'],
      'Neuro Ice': ['#050813', '#00d9ff', '#3d74ff', '#d7f8ff', '#ffffff'],
      'Jungle Amber': ['#050806', '#1dff73', '#ffb020', '#ff5d2e', '#fff2aa'],
      'Liquid Violet': ['#070510', '#8b5cff', '#00c8ff', '#ff70d7', '#f0eaff'],
      'Redline': ['#090405', '#ff1744', '#ff7a00', '#ffd36b', '#fff5e7'],
      'Chrome Midnight': ['#070a10', '#7fdcff', '#c7d0dd', '#566b88', '#ffffff'],
      'Acid Signal': ['#050705', '#d7ff00', '#00ff66', '#ff00d4', '#ffffff']
    };

    const visualDefs = [
      {
        id:'geometry', name:'Geometry Reactor', tag:'flagship',
        desc:'Morphing 3D wireframes, crystal forms, knots and lattices. This is the upgraded descendant of the original spinning object.',
        best:'Best for dark rolling DnB and long full-screen listening.'
      },
      {
        id:'classic', name:'Classic Wire Object', tag:'original spirit',
        desc:'A cleaner central geometric object: bold wireframe forms, bounce, pulse, trails and slow shape changes. Closer to the simple original, but smoother and stronger.',
        best:'Best when you want one beautiful object rather than a whole scene.'
      },
      {
        id:'tunnel', name:'Bass Tunnel', tag:'forward drive',
        desc:'Rings, stars, waveform ribs and bass pulses travelling into the screen.',
        best:'Best for fast rollers and hypnotic bassline movement.'
      },
      {
        id:'fractal', name:'Fractal Kaleidoscope', tag:'shader feel',
        desc:'Recursive-looking symmetry, neon curves and folding radial patterns.',
        best:'Best for psychedelic, full-screen, old-school visualiser energy.'
      },
      {
        id:'particles', name:'Particle Galaxy', tag:'particle flow',
        desc:'A live particle system that scatters, pulses and forms spirals without click-driven effects.',
        best:'Best when you want a dense kinetic starfield that runs hands-free.'
      },
      {
        id:'neurogrid', name:'Neuro Grid', tag:'technical',
        desc:'Wire terrain, EQ towers, glitch beams and bass shockwaves.',
        best:'Best for neurofunk, techstep and harder darker sets.'
      },
      {
        id:'liquid', name:'Liquid Waveform', tag:'smooth',
        desc:'Flowing wave surfaces, ribbons, ripples and softer colour drift.',
        best:'Best for liquid, atmospheric or melodic drum and bass.'
      },
      {
        id:'arcade', name:'Arcade Bass Maze', tag:'playful',
        desc:'A neon maze of pellets, chasers, pulses and bass-reactive arcade motion. Inspired by classic maze-game energy, not a clone.',
        best:'Best when you want a playful visual instead of abstract geometry.'
      }
    ];

    const defaultControls = {
      intensity: 68,
      motion: 54,
      bassPunch: 72,
      trails: 45,
      glow: 66,
      complexity: 58,
      morph: 35,
      bpm: 174,
      paletteName: 'Neuro Ice'
    };

    const controlsMeta = [
      ['intensity','Intensity'],
      ['motion','Motion'],
      ['bassPunch','Bass punch'],
      ['trails','Trails'],
      ['glow','Glow'],
      ['complexity','Complexity'],
      ['morph','Morph']
    ];

    const state = {
      ...defaultControls,
      currentVisual: 'geometry',
      stageOpen: false,
      uiHidden: false,
      uiRevealArmedAt: 0,
      autoControls: false,
      autoPhase: 0,
      autoPaletteTimer: 0,
      paletteFromName: 'Neuro Ice',
      paletteToName: 'Neuro Ice',
      paletteBlend: 0,
      autoShow: false,
      autoShowTimer: 0,
      smoothMode: true,
      running: true,
      localObjectUrl: null,
      audioReady: false,
      analyserValid: false,
      pointer: { x:0, y:0, nx:0, ny:0, down:false, lastX:0, lastY:0, dx:0, dy:0, orbitX:0.2, orbitY:-0.25, shock:0, paint:[] },
      pulse: { bass:0, mid:0, high:0, level:0, beat:0, synthetic:1 }
    };

    const els = {
      deck: document.getElementById('deck'),
      stage: document.getElementById('stage'),
      canvas: document.getElementById('visualCanvas'),
      audio: document.getElementById('audio'),
      playBtn: document.getElementById('playBtn'),
      stopBtn: document.getElementById('stopBtn'),
      sourceSelect: document.getElementById('sourceSelect'),
      customUrlWrap: document.getElementById('customUrlWrap'),
      customUrl: document.getElementById('customUrl'),
      fileWrap: document.getElementById('fileWrap'),
      fileInput: document.getElementById('fileInput'),
      volume: document.getElementById('volume'),
      volumeVal: document.getElementById('volumeVal'),
      bpm: document.getElementById('bpm'),
      audioStatus: document.getElementById('audioStatus'),
      meterBar: document.getElementById('meterBar'),
      deckControls: document.getElementById('deckControls'),
      visualGrid: document.getElementById('visualGrid'),
      stageName: document.getElementById('stageName'),
      stageDesc: document.getElementById('stageDesc'),
      stageControls: document.getElementById('stageControls'),
      palette: document.getElementById('palette'),
      backBtn: document.getElementById('backBtn'),
      prevBtn: document.getElementById('prevBtn'),
      nextBtn: document.getElementById('nextBtn'),
      randomBtn: document.getElementById('randomBtn'),
      fullscreenBtn: document.getElementById('fullscreenBtn'),
      hideBtn: document.getElementById('hideBtn'),
      topbar: document.getElementById('topbar'),
      stagePanel: document.getElementById('stagePanel'),
      stageHelp: document.getElementById('stageHelp'),
      autoControlsBtn: document.getElementById('autoControlsBtn'),
      autoShowBtn: document.getElementById('autoShowBtn'),
      randomiseLookBtn: document.getElementById('randomiseLookBtn'),
      resetLookBtn: document.getElementById('resetLookBtn'),
      smoothModeBtn: document.getElementById('smoothModeBtn'),
      toast: document.getElementById('toast')
    };

    let ctx = els.canvas.getContext('2d', { alpha: false, desynchronized: true }) || els.canvas.getContext('2d', { alpha: false });
    let W = 1, H = 1, DPR = 1, CX = .5, CY = .5;
    let raf = 0, lastTime = performance.now();
    let audioCtx = null, analyser = null, sourceNode = null, freqData = null, timeData = null;
    let lowEnergyFrames = 0;
    let currentModule = null;
    let thumbnailRaf = 0;
    let lastAutoUiSync = 0;
    let lastMeterUiSync = 0;
    let fps = 60;
    let fpsFrames = 0;
    let fpsLast = performance.now();
    let paletteBlendCacheKey = '';
    let paletteBlendCache = null;

    const AUTO_LOOK_PROFILES = {
      intensity:  { min:45, max:92, speed:.28, offset:0.0 },
      motion:     { min:35, max:88, speed:.21, offset:1.7 },
      bassPunch:  { min:50, max:96, speed:.34, offset:.7 },
      trails:     { min:20, max:75, speed:.16, offset:3.2 },
      glow:       { min:40, max:90, speed:.19, offset:2.6 },
      complexity: { min:35, max:82, speed:.11, offset:4.0 },
      morph:      { min:0,  max:100, speed:.24, offset:5.1 }
    };
    const AUTO_PALETTE_INTERVAL = 9;
    const AUTO_PALETTE_BLEND_SECONDS = 3.2;
    const AUTO_VISUAL_INTERVAL = 7;

    function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
    function lerp(a,b,t){return a+(b-a)*t;}
    function inv(v){return v/100;}
    function rand(a=1,b=0){return b + Math.random()*(a-b);}
    function smoothstep(edge0,edge1,x){const t=clamp((x-edge0)/(edge1-edge0),0,1);return t*t*(3-2*t);}
    const rgbCache = new Map();
    function hexToRgb(hex){
      let cached = rgbCache.get(hex);
      if(cached) return cached;
      const v=parseInt(hex.slice(1),16);
      cached=[(v>>16)&255,(v>>8)&255,v&255];
      rgbCache.set(hex,cached);
      return cached;
    }
    function rgba(hex,a){const [r,g,b]=hexToRgb(hex);return `rgba(${r},${g},${b},${a})`;}
    function hexByte(v){return clamp(Math.round(v),0,255).toString(16).padStart(2,'0');}
    function mixHex(a,b,t){
      const ar=hexToRgb(a), br=hexToRgb(b);
      return `#${hexByte(lerp(ar[0],br[0],t))}${hexByte(lerp(ar[1],br[1],t))}${hexByte(lerp(ar[2],br[2],t))}`;
    }
    function palette(){
      const active = palettes[state.paletteName] || palettes['Neuro Ice'];
      const blend = clamp(state.paletteBlend || 0,0,1);
      if(state.paletteFromName === state.paletteToName) return active;
      const from = palettes[state.paletteFromName] || active;
      const to = palettes[state.paletteToName] || active;
      const cacheKey = `${state.paletteFromName}>${state.paletteToName}:${Math.round(blend*80)}`;
      if(cacheKey === paletteBlendCacheKey && paletteBlendCache) return paletteBlendCache;
      paletteBlendCacheKey = cacheKey;
      paletteBlendCache = to.map((colour,i)=>mixHex(from[i % from.length], colour, blend));
      return paletteBlendCache;
    }
    function pickColor(i, alpha=1){const p=palette(); return rgba(p[Math.abs(i)%p.length], alpha);}
    function cssColor(i){const p=palette(); return p[Math.abs(i)%p.length];}
    function dist2(ax,ay,bx,by){const dx=ax-bx,dy=ay-by;return dx*dx+dy*dy;}
    function easeOutCubic(t){return 1-Math.pow(1-t,3);}
    function complexity(){return inv(state.complexity) * (state.smoothMode ? 0.58 : 1);}
    function glow(){return inv(state.glow) * (state.smoothMode ? 0.66 : 1);}
    function renderDpr(){
      const device = devicePixelRatio || 1;
      if(state.smoothMode) return clamp(Math.min(device, 1) * 0.82, 0.62, 0.92);
      return clamp(Math.min(device, 1.45), 0.9, 1.45);
    }

    function resize(){
      DPR = renderDpr();
      W = Math.floor(innerWidth); H = Math.floor(innerHeight); CX = W/2; CY = H/2;
      els.canvas.width = Math.floor(W*DPR); els.canvas.height = Math.floor(H*DPR);
      els.canvas.style.width = W+'px'; els.canvas.style.height = H+'px';
      ctx.setTransform(DPR,0,0,DPR,0,0);
      if(currentModule && currentModule.resize) currentModule.resize();
    }

    function buildControls(targetEl){
      targetEl.innerHTML = '';
      controlsMeta.forEach(([key,label])=>{
        const wrap = document.createElement('div');
        wrap.className = targetEl === els.deckControls ? 'control-panel' : 'stage-control';
        const valueId = `${targetEl.id}-${key}-value`;
        if(targetEl === els.deckControls){
          wrap.innerHTML = `<div class="control-head"><span>${label}</span><span class="control-value" id="${valueId}">${state[key]}</span></div><input type="range" min="0" max="100" value="${state[key]}" data-control="${key}">`;
        }else{
          wrap.innerHTML = `<label>${label}</label><input type="range" min="0" max="100" value="${state[key]}" data-control="${key}"><output id="${valueId}">${state[key]}</output>`;
        }
        targetEl.appendChild(wrap);
      });
      targetEl.querySelectorAll('input[type="range"]').forEach(slider=>{
        slider.addEventListener('input', e=>{
          const key = e.currentTarget.dataset.control;
          state[key] = Number(e.currentTarget.value);
          syncControlDisplays(key);
        });
      });
    }

    function syncControlDisplays(changedKey){
      document.querySelectorAll(`[data-control="${changedKey}"]`).forEach(el=>{ if(Number(el.value)!==state[changedKey]) el.value = state[changedKey]; });
      document.querySelectorAll(`[id$="-${changedKey}-value"]`).forEach(el=> el.textContent = Math.round(state[changedKey]));
    }

    function syncAllControls(){
      controlsMeta.forEach(([key])=>syncControlDisplays(key));
      els.palette.value = state.paletteName;
      els.bpm.value = state.bpm;
    }

    function buildPaletteSelect(){
      els.palette.innerHTML = Object.keys(palettes).map(name=>`<option value="${name}">${name}</option>`).join('');
      els.palette.value = state.paletteName;
    }

    function buildVisualGrid(){
      els.visualGrid.innerHTML = '';
      visualDefs.forEach((def, index)=>{
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <div class="thumb"><canvas data-thumb="${def.id}"></canvas></div>
          <div><h2>${def.name}</h2><p>${def.desc}</p></div>
          <div class="card-actions"><span class="tag">${def.tag}</span><button class="primary" data-launch="${def.id}">Launch ${index+1}</button></div>`;
        els.visualGrid.appendChild(card);
      });
      els.visualGrid.querySelectorAll('[data-launch]').forEach(btn=>{
        btn.addEventListener('click',()=>openStage(btn.dataset.launch));
      });
      startThumbnails();
    }

    function startThumbnails(){
      const canvases = Array.from(document.querySelectorAll('[data-thumb]'));
      const tctxs = canvases.map(c=>({ c, ctx:c.getContext('2d'), id:c.dataset.thumb }));
      function thumbLoop(now){
        if(state.stageOpen){ thumbnailRaf = 0; return; }
        for(const item of tctxs){
          const rect = item.c.getBoundingClientRect();
          const dpr = Math.min(devicePixelRatio || 1, state.smoothMode ? 1 : 1.25);
          const w = Math.max(1,Math.floor(rect.width*dpr));
          const h = Math.max(1,Math.floor(rect.height*dpr));
          if(item.c.width !== w || item.c.height !== h){ item.c.width = w; item.c.height = h; }
          const c = item.ctx; c.setTransform(dpr,0,0,dpr,0,0);
          drawThumb(c, rect.width, rect.height, item.id, now/1000);
        }
        thumbnailRaf = requestAnimationFrame(thumbLoop);
      }
      cancelAnimationFrame(thumbnailRaf);
      thumbnailRaf = requestAnimationFrame(thumbLoop);
    }

    function drawThumb(c,w,h,id,t){
      const p = palette();
      c.fillStyle = '#04050a'; c.fillRect(0,0,w,h);
      c.save(); c.translate(w/2,h/2);
      c.globalCompositeOperation = 'lighter';
      if(id==='geometry'){
        for(let i=0;i<8;i++){ const a=t*.7+i*Math.PI/4; const r=18+i*5; c.strokeStyle=rgba(p[(i+1)%p.length],.36); c.lineWidth=1.3; c.beginPath(); c.ellipse(Math.cos(a)*5,Math.sin(a)*5,r,r*.55,a,0,Math.PI*2); c.stroke(); }
      } else if(id==='tunnel'){
        for(let i=0;i<11;i++){ const z=i/11; const r=lerp(8,w*.58,z); c.strokeStyle=rgba(p[i%p.length],.08+z*.28); c.lineWidth=1+z*2; c.beginPath(); c.arc(Math.sin(t+i)*10,Math.cos(t*.8+i)*6,r,0,Math.PI*2); c.stroke(); }
      } else if(id==='fractal'){
        const n=10; for(let k=0;k<34;k++){ const a=k*Math.PI*2/34+t*.28; c.strokeStyle=rgba(p[k%p.length],.22); c.beginPath(); for(let j=0;j<n;j++){ const r=8+j*7+Math.sin(t*2+j+k)*5; const aa=a+j*.28; const x=Math.cos(aa)*r,y=Math.sin(aa)*r; if(j===0)c.moveTo(x,y); else c.lineTo(x,y);} c.stroke(); }
      } else if(id==='particles'){
        for(let i=0;i<100;i++){ const a=i*2.399+t*.55; const r=Math.sqrt(i)*6; c.fillStyle=rgba(p[i%p.length],.34); c.beginPath(); c.arc(Math.cos(a)*r,Math.sin(a)*r,1.2,0,7); c.fill(); }
      } else if(id==='neurogrid'){
        c.strokeStyle=rgba(p[1],.36); for(let i=-8;i<=8;i++){ c.beginPath(); c.moveTo(i*w/16,-h/2); c.lineTo(i*w/3,h/2); c.stroke(); c.beginPath(); c.moveTo(-w/2,i*h/16); c.lineTo(w/2,i*h/6); c.stroke(); }
        for(let i=0;i<12;i++){ c.fillStyle=rgba(p[(i+2)%p.length],.25); c.fillRect(-w/2+i*w/12,h/2-10-Math.abs(Math.sin(t+i))*60,w/20,80); }
      } else if(id==='liquid'){
        for(let y=-30;y<=30;y+=10){ c.strokeStyle=rgba(p[(y+60)%p.length],.22); c.beginPath(); for(let x=-w/2;x<=w/2;x+=4){ const yy=y+Math.sin(x*.04+t*2+y)*8+Math.sin(x*.09-t*1.3)*5; if(x===-w/2)c.moveTo(x,yy); else c.lineTo(x,yy);} c.stroke(); }
      } else {
        c.strokeStyle=rgba(p[1],.25); for(let x=-w/2;x<=w/2;x+=18){c.beginPath();c.moveTo(x,-h/2);c.lineTo(x,h/2);c.stroke();} for(let y=-h/2;y<=h/2;y+=18){c.beginPath();c.moveTo(-w/2,y);c.lineTo(w/2,y);c.stroke();}
        for(let i=0;i<14;i++){ c.fillStyle=rgba(p[(i+1)%p.length],.55); c.beginPath(); c.arc(Math.sin(t+i)*w*.35,Math.cos(t*.8+i*1.7)*h*.35,2.5,0,7); c.fill(); }
      }
      c.restore();
      const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7); g.addColorStop(0,'rgba(255,255,255,.03)'); g.addColorStop(1,'rgba(0,0,0,.55)'); c.fillStyle=g; c.fillRect(0,0,w,h);
    }

    function setupAudioSource(){
      const type = els.sourceSelect.value;
      if(state.localObjectUrl){ URL.revokeObjectURL(state.localObjectUrl); state.localObjectUrl = null; }
      if(type === 'bassdrive'){
        els.audio.src = BASSDRIVE_URL;
        els.audio.crossOrigin = 'anonymous';
      } else if(type === 'custom'){
        els.audio.src = els.customUrl.value.trim() || BASSDRIVE_URL;
        els.audio.crossOrigin = 'anonymous';
      } else if(type === 'local'){
        const file = els.fileInput.files && els.fileInput.files[0];
        if(file){
          state.localObjectUrl = URL.createObjectURL(file);
          els.audio.removeAttribute('crossorigin');
          els.audio.src = state.localObjectUrl;
        }
      }
      els.audio.volume = Number(els.volume.value)/100;
      state.audioReady = Boolean(els.audio.src);
    }

    async function ensureAudioContext(){
      if(!audioCtx){
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = state.smoothMode ? 512 : 1024;
        analyser.smoothingTimeConstant = 0.78;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        timeData = new Uint8Array(analyser.frequencyBinCount);
      }
      if(audioCtx.state === 'suspended') await audioCtx.resume();
      if(!sourceNode){
        sourceNode = audioCtx.createMediaElementSource(els.audio);
        sourceNode.connect(analyser);
        analyser.connect(audioCtx.destination);
      }
    }

    async function playAudio(){
      setupAudioSource();
      if(!els.audio.src){ showToast('Choose a local file first.'); return; }
      try{
        await ensureAudioContext();
        await els.audio.play();
        els.playBtn.textContent = 'Pause';
        updateAudioStatus('Playing. Visuals will use analyser data if the browser allows it; otherwise the 174 BPM pulse engine keeps movement alive.');
      }catch(err){
        updateAudioStatus('Playback failed. Some browsers block autoplay or some streams reject browser access. Try pressing Play again, using a local file, or using a different stream URL.');
        console.warn(err);
      }
    }

    function pauseAudio(){
      els.audio.pause();
      els.playBtn.textContent = 'Play';
      updateAudioStatus('Paused. Visuals continue on fallback pulse if a stage is open.');
    }

    function stopAudio(){
      els.audio.pause();
      try{ els.audio.currentTime = 0; }catch(e){}
      els.playBtn.textContent = 'Play';
      updateAudioStatus('Stopped.');
    }

    function updateAudioStatus(text){
      els.audioStatus.childNodes[0].nodeValue = text + '\n';
    }

    function updateAudioData(t, dt){
      let bass=0, mid=0, high=0, level=0, valid=false;
      if(analyser && !els.audio.paused){
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);
        const n=freqData.length;
        let b=0,m=0,h=0,bb=0,mm=0,hh=0;
        for(let i=0;i<n;i++){
          const v=freqData[i]/255;
          if(i<Math.floor(n*.08)){b+=v;bb++;}
          else if(i<Math.floor(n*.36)){m+=v;mm++;}
          else {h+=v;hh++;}
        }
        bass=b/Math.max(1,bb); mid=m/Math.max(1,mm); high=h/Math.max(1,hh); level=(bass*1.8+mid+high*.5)/3.3;
        valid = level > .012 || bass > .018;
        lowEnergyFrames = valid ? 0 : lowEnergyFrames + 1;
      }
      state.analyserValid = valid && lowEnergyFrames < 120;
      const bpm = clamp(Number(els.bpm.value)||174,80,220); state.bpm = bpm;
      const phase = (t * bpm / 60) % 1;
      const kick = Math.pow(Math.max(0, Math.sin(phase*Math.PI)), 12);
      const offbeat = Math.pow(Math.max(0, Math.sin(((phase+.5)%1)*Math.PI)), 18)*.45;
      const amen = Math.pow(Math.max(0, Math.sin((phase*2.0+.15)*Math.PI)), 16)*.35;
      const synthBeat = clamp(kick + offbeat + amen, 0, 1);
      const synthBass = .18 + synthBeat*.82;
      const useSynth = !state.analyserValid;
      const targetBass = useSynth ? synthBass : clamp(bass*2.4 + synthBeat*.18,0,1);
      const targetMid = useSynth ? (.28 + Math.sin(t*3.1)*.08 + amen*.45) : clamp(mid*1.8,0,1);
      const targetHigh = useSynth ? (.22 + Math.sin(t*7.2)*.06 + offbeat*.4) : clamp(high*1.65,0,1);
      state.pulse.bass = lerp(state.pulse.bass,targetBass,.18);
      state.pulse.mid = lerp(state.pulse.mid,targetMid,.15);
      state.pulse.high = lerp(state.pulse.high,targetHigh,.12);
      state.pulse.level = lerp(state.pulse.level,useSynth ? (synthBeat*.7+.18) : level,.16);
      state.pulse.beat = lerp(state.pulse.beat, useSynth ? synthBeat : clamp(targetBass*.9+synthBeat*.18,0,1), .24);
      state.pulse.synthetic = useSynth ? 1 : 0;
      const uiNow = performance.now();
      if(uiNow - lastMeterUiSync > 120){
        els.meterBar.style.width = `${Math.round(clamp(state.pulse.level*120,2,100))}%`;
        const mode = useSynth ? 'fallback BPM pulse' : 'live analyser';
        const playing = els.audio.paused ? 'audio paused' : 'audio playing';
        els.audioStatus.title = `${mode}, ${playing}`;
        lastMeterUiSync = uiNow;
      }
    }

    function openStage(id){
      state.currentVisual = id;
      const def = visualDefs.find(v=>v.id===id) || visualDefs[0];
      els.stageName.textContent = def.name;
      els.stageDesc.textContent = def.desc;
      els.stage.classList.add('active');
      els.deck.style.display = 'none';
      state.stageOpen = true;
      cancelAnimationFrame(thumbnailRaf); thumbnailRaf = 0;
      setUIHidden(false);
      resize();
      switchVisual(id);
      showToast(`${def.name} launched`);
    }

    function closeStage(){
      if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
      els.stage.classList.remove('active');
      els.deck.style.display = 'block';
      state.stageOpen = false;
      state.autoShow = false;
      state.autoShowTimer = 0;
      syncAutoShowButton();
      setUIHidden(false);
      destroyCurrentModule();
      startThumbnails();
    }

    function switchVisual(id){
      destroyCurrentModule();
      state.currentVisual = id;
      const def = visualDefs.find(v=>v.id===id) || visualDefs[0];
      els.stageName.textContent = def.name;
      els.stageDesc.textContent = def.desc;
      currentModule = createVisualModule(id);
      if(currentModule.init) currentModule.init();
    }

    function nextVisual(dir=1, silent=false){
      const index = visualDefs.findIndex(v=>v.id===state.currentVisual);
      const next = visualDefs[(index + dir + visualDefs.length) % visualDefs.length];
      switchVisual(next.id);
      if(!silent) showToast(next.name);
    }

    function randomVisual(){
      let next = visualDefs[Math.floor(Math.random()*visualDefs.length)];
      if(next.id === state.currentVisual) next = visualDefs[(visualDefs.findIndex(v=>v.id===next.id)+1)%visualDefs.length];
      switchVisual(next.id);
      showToast(next.name);
    }

    function destroyCurrentModule(){
      if(currentModule && currentModule.destroy) currentModule.destroy();
      currentModule = null;
    }

    function fillBackground(alpha){
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      ctx.fillRect(0,0,W,H);
    }

    // Mouse-reactive paint and shockwave rendering was removed for hands-free playback.

    function wave01(phase, speed=1, offset=0){
      return (Math.sin(phase * Math.PI * 2 * speed + offset) + 1) / 2;
    }

    function updatePaletteAutomation(dt){
      if(!state.autoControls || !state.stageOpen) return;
      const names = Object.keys(palettes);
      if(!names.length) return;
      state.autoPaletteTimer += dt;
      if(state.paletteFromName !== state.paletteToName){
        state.paletteBlend = clamp(state.paletteBlend + dt / AUTO_PALETTE_BLEND_SECONDS, 0, 1);
        if(state.paletteBlend >= 1){
          state.paletteFromName = state.paletteToName;
          state.paletteName = state.paletteToName;
          state.paletteBlend = 0;
          paletteBlendCacheKey = '';
          paletteBlendCache = null;
        }
        return;
      }
      if(state.autoPaletteTimer >= AUTO_PALETTE_INTERVAL){
        state.autoPaletteTimer = 0;
        const currentIndex = Math.max(0, names.indexOf(state.paletteName));
        const nextName = names[(currentIndex + 1) % names.length];
        state.paletteFromName = state.paletteName;
        state.paletteToName = nextName;
        state.paletteName = nextName;
        state.paletteBlend = 0;
        paletteBlendCacheKey = '';
        paletteBlendCache = null;
        if(els.palette) els.palette.value = state.paletteName;
      }
    }

    function updateAutoControls(dt, nowMs){
      if(!state.autoControls || !state.stageOpen) return;
      updatePaletteAutomation(dt);
      state.autoPhase += dt;
      for(const [key] of controlsMeta){
        const spec = AUTO_LOOK_PROFILES[key];
        const shaped = smoothstep(0,1,wave01(state.autoPhase, spec.speed, spec.offset));
        state[key] = Math.round(lerp(spec.min, spec.max, shaped));
      }
      if(nowMs - lastAutoUiSync > 120){
        for(const [key] of controlsMeta){ syncControlDisplays(key); }
        els.palette.value = state.paletteName;
        lastAutoUiSync = nowMs;
      }
    }

    function playVisualTransition(){
      els.canvas.classList.remove('visual-switching');
      void els.canvas.offsetWidth;
      els.canvas.classList.add('visual-switching');
      clearTimeout(playVisualTransition._t);
      playVisualTransition._t = setTimeout(()=>els.canvas.classList.remove('visual-switching'), 760);
    }

    function updateAutoShow(dt){
      if(!state.autoShow || !state.stageOpen) return;
      state.autoShowTimer += dt;
      if(state.autoShowTimer >= AUTO_VISUAL_INTERVAL){
        state.autoShowTimer = 0;
        const index = visualDefs.findIndex(v=>v.id===state.currentVisual);
        const next = visualDefs[(index + 1 + visualDefs.length) % visualDefs.length];
        switchVisual(next.id);
        playVisualTransition();
        if(!state.uiHidden) showToast(`Visual: ${next.name}`);
      }
    }

    function updatePerfEstimate(now){
      fpsFrames++;
      if(now - fpsLast > 1000){
        fps = Math.round(fpsFrames * 1000 / (now - fpsLast));
        fpsFrames = 0; fpsLast = now;
        if(state.smoothMode && state.stageOpen && fps < 28 && DPR > 0.64){ resize(); }
        if(els.smoothModeBtn){ els.smoothModeBtn.title = `Approx. ${fps} fps. Smooth mode lowers resolution and detail for steadier motion.`; }
      }
    }

    function frame(now){
      const t = now/1000;
      const dt = Math.min(.05, (now-lastTime)/1000 || .016);
      lastTime = now;
      updateAudioData(t, dt);
      updateAutoControls(dt, now);
      updateAutoShow(dt);
      updatePerfEstimate(now);
      if(state.stageOpen && currentModule){
        if(currentModule.update) currentModule.update(t, dt);
        // Pointer-driven paint and shockwave effects intentionally removed for hands-free playback.
      }
      raf = requestAnimationFrame(frame);
    }

    function project3D(x,y,z,scale=520){
      const zoom = 3.2;
      const zz = z + zoom;
      const f = scale / Math.max(.12, zz);
      return [CX + x*f, CY + y*f, f];
    }
    function rot3(v, ax, ay, az=0){
      let [x,y,z]=v;
      let cy=Math.cos(ay), sy=Math.sin(ay); let x1=x*cy-z*sy, z1=x*sy+z*cy; x=x1; z=z1;
      let cx=Math.cos(ax), sx=Math.sin(ax); let y1=y*cx-z*sx, z2=y*sx+z*cx; y=y1; z=z2;
      let cz=Math.cos(az), sz=Math.sin(az); let x2=x*cz-y*sz, y2=x*sz+y*cz; return [x2,y2,z];
    }

    function shapePoint(i,n,type){
      const u = i/n;
      const a = u*Math.PI*2;
      if(type===0){
        // torus knot style
        const p=2,q=3; const r=1.05+.38*Math.cos(q*a);
        return [r*Math.cos(p*a), r*Math.sin(p*a), .55*Math.sin(q*a)];
      }
      if(type===1){
        // spiked sphere phyllotaxis
        const y = 1 - 2*u;
        const rr = Math.sqrt(Math.max(0,1-y*y));
        const theta = i*2.399963;
        const spike = 1 + .28*Math.sin(theta*5);
        return [Math.cos(theta)*rr*spike, y*spike, Math.sin(theta)*rr*spike];
      }
      if(type===2){
        // cube lattice surface
        const side = Math.floor(u*6); const v=(u*6)%1; const w=(i*0.6180339)%1; const a1=lerp(-1,1,v), b1=lerp(-1,1,w);
        if(side===0)return [1,a1,b1]; if(side===1)return [-1,a1,b1]; if(side===2)return [a1,1,b1]; if(side===3)return [a1,-1,b1]; if(side===4)return [a1,b1,1]; return [a1,b1,-1];
      }
      if(type===3){
        // helix double ribbon
        const r=.75+.22*Math.sin(a*6); const h=lerp(-1.3,1.3,u); const offset=(i%2)*Math.PI;
        return [Math.cos(a*4+offset)*r,h,Math.sin(a*4+offset)*r];
      }
      // crystalline star
      const k = 5 + (i%7); const r = .55 + .65*Math.abs(Math.sin(a*k));
      return [Math.cos(a)*r, Math.sin(a*1.7)*.95, Math.sin(a)*r];
    }

    function createGeometryModule(){
      let n=520, points=[], lastComplexity=-1;
      function rebuild(){
        n = Math.floor(220 + complexity()*760);
        points = new Array(n).fill(0).map((_,i)=>i);
        lastComplexity = state.complexity;
      }
      return {
        init(){ rebuild(); },
        update(t,dt){
          if(Math.abs(lastComplexity-state.complexity)>6) rebuild();
          const tr = lerp(.32,.045,inv(state.trails)); fillBackground(tr);
          const p = palette(); const beat=state.pulse.beat, bass=state.pulse.bass;
          const motion = .15 + inv(state.motion)*1.7;
          const punch = inv(state.bassPunch);
          const morphValue = inv(state.morph);
          const shapeA = Math.floor(morphValue*5)%5; const shapeB=(shapeA+1)%5; const mt=(morphValue*5)%1;
          const ax = state.pointer.orbitX + Math.sin(t*.17*motion)*.22;
          const ay = state.pointer.orbitY + t*.12*motion;
          const az = t*.08*motion;
          const scale = 1 + bass*punch*.32 + inv(state.intensity)*.18;
          ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round'; ctx.lineJoin='round';
          ctx.shadowBlur = 4 + glow()*28; ctx.shadowColor = cssColor(1);
          const prev=[];
          for(let ii=0; ii<n; ii++){
            const a = shapePoint(ii,n,shapeA), b=shapePoint(ii,n,shapeB);
            let x=lerp(a[0],b[0],mt), y=lerp(a[1],b[1],mt), z=lerp(a[2],b[2],mt);
            const pulse = 1 + Math.sin(t*4+ii*.06)*.025 + beat*punch*.18;
            x*=scale*pulse; y*=scale*pulse; z*=scale*pulse;
            const r = rot3([x,y,z],ax,ay,az);
            const pr = project3D(r[0],r[1],r[2],Math.min(W,H)*.52);
            prev.push(pr);
            const alpha = .16 + inv(state.intensity)*.42 + beat*.12;
            ctx.fillStyle = rgba(p[(ii+shapeA)%p.length], alpha);
            const size = clamp(pr[2]*.009*(1+beat*1.7),.65,3.8+glow()*2);
            ctx.beginPath(); ctx.arc(pr[0],pr[1],size,0,Math.PI*2); ctx.fill();
            if(ii>0 && ii%2===0){
              const q=prev[ii-1];
              ctx.strokeStyle = rgba(p[(ii+2)%p.length], .10 + glow()*.22);
              ctx.lineWidth = .7 + beat*punch*2.2;
              ctx.beginPath(); ctx.moveTo(q[0],q[1]); ctx.lineTo(pr[0],pr[1]); ctx.stroke();
            }
            if(ii>16 && ii%17===0){
              const q=prev[ii-17];
              ctx.strokeStyle = rgba(p[(ii+3)%p.length], .035 + inv(state.intensity)*.08);
              ctx.lineWidth = .4 + glow();
              ctx.beginPath(); ctx.moveTo(q[0],q[1]); ctx.lineTo(pr[0],pr[1]); ctx.stroke();
            }
          }
          ctx.restore();
        }
      };
    }


    function createClassicModule(){
      let dots=[];
      function rebuild(){
        const count = Math.floor(70 + complexity()*190);
        dots = Array.from({length:count},()=>({
          x:rand(W), y:rand(H), z:rand(1,.2), a:rand(Math.PI*2), r:rand(2.2,.4)
        }));
      }
      function drawParamShape(shape, ax, ay, az, scale, colourOffset, t, beat, punch){
        const pts=[];
        const n = state.smoothMode ? 190 : 270;
        for(let i=0;i<n;i++){
          const v = shapePoint(i,n,shape);
          const wobble = 1 + Math.sin(t*3.2+i*.09)*.018 + beat*punch*.15;
          const r = rot3([v[0]*scale*wobble, v[1]*scale*wobble, v[2]*scale*wobble], ax, ay, az);
          pts.push(project3D(r[0],r[1],r[2],Math.min(W,H)*.46));
        }
        ctx.strokeStyle=rgba(palette()[(colourOffset+1)%palette().length], .34 + glow()*.20 + beat*.10);
        ctx.lineWidth=1.15 + glow()*1.3 + beat*punch*3.2;
        ctx.beginPath();
        for(let i=0;i<pts.length;i++){
          const q=pts[i]; if(i===0) ctx.moveTo(q[0],q[1]); else ctx.lineTo(q[0],q[1]);
        }
        ctx.closePath(); ctx.stroke();
        // internal wire chords, giving the old central-object visual a stronger crystalline form
        const skip = Math.floor(10 + inv(state.morph)*18);
        ctx.lineWidth=.55 + beat*punch*1.3;
        ctx.strokeStyle=rgba(palette()[(colourOffset+3)%palette().length], .10 + glow()*.13);
        for(let i=0;i<pts.length;i+=skip){
          const a=pts[i], b=pts[(i+Math.floor(pts.length/3))%pts.length];
          ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
        }
        // glowing points
        ctx.fillStyle=rgba(palette()[(colourOffset+2)%palette().length], .30 + beat*.18);
        for(let i=0;i<pts.length;i+=state.smoothMode?9:6){
          const q=pts[i]; const r=clamp(q[2]*.010*(1+beat*2.5), .9, 4.5+glow()*2);
          ctx.beginPath(); ctx.arc(q[0],q[1],r,0,7); ctx.fill();
        }
      }
      return {
        init(){ rebuild(); }, resize(){ rebuild(); },
        update(t,dt){
          fillBackground(lerp(.34,.045,inv(state.trails)));
          const p=palette(); const beat=state.pulse.beat, bass=state.pulse.bass; const motion=.2+inv(state.motion)*1.9; const punch=inv(state.bassPunch);
          const cx = CX + Math.sin(t*.37*motion)*W*.055 + state.pointer.nx*18;
          const cy = CY + Math.cos(t*.31*motion)*H*.045 + state.pointer.ny*14;
          // star/debris field wraps continuously, so the object never looks like a five-second clip.
          ctx.save(); ctx.globalCompositeOperation='lighter';
          for(const d of dots){
            d.z -= dt*.10*motion*(.4+d.r*.25);
            d.a += dt*.05*motion;
            if(d.z<.05){ d.z=1; d.x=rand(W); d.y=rand(H); }
            const sx = ((d.x + Math.cos(d.a)*30*(1-d.z)) % W + W) % W;
            const sy = ((d.y + Math.sin(d.a)*22*(1-d.z)) % H + H) % H;
            ctx.fillStyle=rgba(p[Math.floor(d.r*3)%p.length], .03+(1-d.z)*.18);
            ctx.beginPath(); ctx.arc(sx,sy,clamp((1-d.z)*3,.35,3.8),0,7); ctx.fill();
          }
          ctx.translate(cx-CX,cy-CY);
          ctx.shadowBlur = 5 + glow()*31;
          ctx.shadowColor = cssColor(1);
          const shapeFloat = (t*.075*motion + inv(state.morph)*4.8) % 5;
          const shape = Math.floor(shapeFloat);
          const nextShape = (shape+1)%5;
          const blend = shapeFloat % 1;
          const ax = state.pointer.orbitX + Math.sin(t*.21*motion)*.35;
          const ay = state.pointer.orbitY + t*.20*motion;
          const az = t*.13*motion;
          const scale = .82 + inv(state.intensity)*.44 + bass*punch*.28;
          drawParamShape(shape, ax, ay, az, scale*(1-blend*.18), 0, t, beat, punch);
          drawParamShape(nextShape, ax*.93+.2, ay*1.05, -az*.7, scale*(.55+blend*.25), 2, t+.8, beat, punch);
          // bass halo
          ctx.strokeStyle=rgba(p[2], .10 + beat*.22);
          ctx.lineWidth=2 + beat*punch*8;
          ctx.beginPath(); ctx.arc(CX,CY,Math.min(W,H)*(.18+beat*punch*.07+inv(state.intensity)*.05),0,7); ctx.stroke();
          ctx.restore();
        }
      };
    }

    function createTunnelModule(){
      let stars=[]; function rebuild(){ const count=Math.floor(140+complexity()*760); stars=Array.from({length:count},()=>({a:rand(Math.PI*2),r:rand(1,.03),z:rand(1,.05),s:rand(1.6,.4)})); }
      return { init(){rebuild();}, update(t,dt){ if(stars.length < 130+complexity()*730) rebuild(); fillBackground(lerp(.22,.035,inv(state.trails))); const p=palette(); const motion=.4+inv(state.motion)*2.8; const bass=state.pulse.bass, beat=state.pulse.beat, punch=inv(state.bassPunch); const bendX=0; const bendY=0; ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=5+glow()*22; ctx.shadowColor=cssColor(1); for(const s of stars){ s.z -= dt*.18*motion*(.5+s.s); if(s.z<.02){s.z=1;s.a=rand(Math.PI*2);s.r=rand(1,.05);} const warp=1/s.z; const x=CX+Math.cos(s.a+t*.06)*s.r*warp*W*.22+bendX*(1-s.z); const y=CY+Math.sin(s.a+t*.07)*s.r*warp*H*.22+bendY*(1-s.z); const alpha=clamp((1-s.z)*.5,.05,.85); ctx.fillStyle=rgba(p[Math.floor(s.r*10)%p.length],alpha); ctx.beginPath(); ctx.arc(x,y,clamp((1-s.z)*3.8,.4,4.8),0,7);ctx.fill(); }
        const rings=Math.floor(18+complexity()*40); for(let i=0;i<rings;i++){ const z=((i/rings + t*.08*motion)%1); const rr=lerp(24,Math.max(W,H)*.76,easeOutCubic(z))*(1+beat*punch*.14*Math.sin(i)); const cx=CX+bendX*z+Math.sin(t+i)*12; const cy=CY+bendY*z+Math.cos(t*.8+i)*10; ctx.strokeStyle=rgba(p[(i+1)%p.length],.05+z*.28+beat*.08); ctx.lineWidth=1+z*3.5+beat*punch*4; ctx.beginPath(); const ribs=96; for(let j=0;j<=ribs;j++){ const a=j/ribs*Math.PI*2; const wave=Math.sin(a*8+t*4+i)*bass*punch*16 + Math.sin(a*3+i)*inv(state.morph)*18; const x=cx+Math.cos(a)*(rr+wave); const y=cy+Math.sin(a)*(rr*.58+wave*.55); if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);} ctx.stroke(); }
        ctx.restore(); }, destroy(){} };
    }

    function createFractalModule(){
      return { update(t,dt){ fillBackground(lerp(.18,.025,inv(state.trails))); const p=palette(); const bass=state.pulse.bass, beat=state.pulse.beat; const motion=.2+inv(state.motion)*2.2; const symmetry=Math.floor(5+complexity()*22+inv(state.morph)*8); const warp=.3+inv(state.morph)*2.4; ctx.save(); ctx.translate(CX,CY); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=4+glow()*24; ctx.shadowColor=cssColor(2); const baseR=Math.min(W,H)*(.1+inv(state.intensity)*.18)*(1+beat*inv(state.bassPunch)*.25); for(let layer=0;layer<9+complexity()*10;layer++){ const rot=t*.05*motion*(layer%2?-1:1)+layer*.19; const radius=baseR+layer*Math.min(W,H)*.032; ctx.rotate(rot*.01); for(let s=0;s<symmetry;s++){ const a=s*Math.PI*2/symmetry+rot; ctx.save(); ctx.rotate(a); ctx.strokeStyle=rgba(p[(s+layer)%p.length],.07+glow()*.12+beat*.04); ctx.lineWidth=.6+layer*.08+beat*2.2*inv(state.bassPunch); ctx.beginPath(); const steps=36; for(let i=0;i<steps;i++){ const u=i/(steps-1); const rr=radius*(.4+u*.95)+Math.sin(u*8+t*motion+layer)*18*warp; const aa=Math.sin(u*Math.PI*2*warp+t*.7+layer)*.36; const x=Math.cos(aa)*rr; const y=Math.sin(aa)*(rr*.54+Math.sin(layer+t)*20); if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y); } ctx.stroke(); ctx.restore(); }
        }
        // centre recursive polygons
        for(let k=0;k<8;k++){ const r=baseR*(1.8+k*.55)*(1+Math.sin(t*motion+k)*.04); ctx.strokeStyle=rgba(p[(k+2)%p.length],.15); ctx.lineWidth=1+beat*3; ctx.beginPath(); for(let i=0;i<=symmetry;i++){ const a=i*Math.PI*2/symmetry+t*.12*motion+k*.33; const rr=r*(1+Math.sin(i*3+t*2)*.08*warp); const x=Math.cos(a)*rr,y=Math.sin(a)*rr; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke(); }
        ctx.restore(); } };
    }

    function createParticlesModule(){
      let particles=[]; let lastN=0;
      function rebuild(){ const n=Math.floor(260+complexity()*1500); particles=Array.from({length:n},(_,i)=>({x:rand(W),y:rand(H),vx:rand(.8,-.8),vy:rand(.8,-.8),a:rand(Math.PI*2),r:rand(2,.5),seed:Math.random(),life:Math.random()})); lastN=n; }
      return { init(){rebuild();}, resize(){rebuild();}, update(t,dt){ const desired=Math.floor(260+complexity()*1500); if(Math.abs(desired-lastN)>120) rebuild(); fillBackground(lerp(.28,.035,inv(state.trails))); const p=palette(); const beat=state.pulse.beat,bass=state.pulse.bass; const motion=.35+inv(state.motion)*2.3; const punch=inv(state.bassPunch); const cx=CX+Math.sin(t*.13)*W*.06,cy=CY+Math.cos(t*.11)*H*.05; ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=2+glow()*18; ctx.shadowColor=cssColor(1); for(let i=0;i<particles.length;i++){ const q=particles[i]; const dx=q.x-cx,dy=q.y-cy; const d=Math.sqrt(dx*dx+dy*dy)+.01; const spiral=.0009*motion*(1+inv(state.morph)*3); q.vx += (-dy*spiral + -dx/d*.006)*motion; q.vy += ( dx*spiral + -dy/d*.006)*motion; if(beat>.25){ q.vx += dx/d*beat*punch*.045; q.vy += dy/d*beat*punch*.045; }
            q.vx*=.982; q.vy*=.982; q.x+=q.vx*motion*dt*60; q.y+=q.vy*motion*dt*60; if(q.x<-50)q.x=W+50;if(q.x>W+50)q.x=-50;if(q.y<-50)q.y=H+50;if(q.y>H+50)q.y=-50; const alpha=.08+inv(state.intensity)*.26+beat*.08; ctx.fillStyle=rgba(p[(i+Math.floor(t))%p.length],alpha); ctx.beginPath(); ctx.arc(q.x,q.y,q.r*(.8+bass*punch*2.0),0,7); ctx.fill(); if(i%5===0){ ctx.strokeStyle=rgba(p[(i+2)%p.length],.035+glow()*.05); ctx.lineWidth=.45; ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(q.x-q.vx*12,q.y-q.vy*12); ctx.stroke(); } }
        ctx.restore(); } };
    }

    function createNeuroGridModule(){
      return { update(t,dt){ fillBackground(lerp(.24,.04,inv(state.trails))); const p=palette(); const beat=state.pulse.beat,bass=state.pulse.bass; const motion=.3+inv(state.motion)*2.6; const punch=inv(state.bassPunch); const horizon=H*.45; ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=3+glow()*18; ctx.shadowColor=cssColor(1); // terrain grid
        const cols=Math.floor(18+complexity()*36); const rows=Math.floor(18+complexity()*30); for(let r=1;r<rows;r++){ const z=r/rows; const y=lerp(horizon,H*1.15,easeOutCubic(z)); ctx.strokeStyle=rgba(p[r%p.length],.04+z*.22); ctx.lineWidth=.7+z*2+beat*punch*1.2; ctx.beginPath(); for(let c=-cols;c<=cols;c++){ const x=CX + c*(W/(cols*1.8))*z; const wave=Math.sin(c*.6+t*motion*2+r*.5)*25*z*inv(state.morph) + bass*punch*28*Math.sin((z*8)-t*3); const yy=y-wave; if(c===-cols)ctx.moveTo(x,yy); else ctx.lineTo(x,yy); } ctx.stroke(); }
        for(let c=-cols;c<=cols;c+=2){ ctx.strokeStyle=rgba(p[(c+cols)%p.length],.07); ctx.beginPath(); ctx.moveTo(CX+c*8,horizon); ctx.lineTo(CX+c*(W/(cols*1.6)),H*1.08); ctx.stroke(); }
        // towers
        const towers=Math.floor(18+complexity()*34); for(let i=0;i<towers;i++){ const z=(i/towers); const x=((i*97)%towers)/towers*W; const base=lerp(H*.82,H*.48,(i%7)/7); const h=(40+Math.sin(t*motion*2+i)*30+Math.pow(Math.sin(t*1.8+i),2)*80)*(1+beat*punch*1.5)*(0.5+inv(state.intensity)); const w=lerp(8,24,z); ctx.fillStyle=rgba(p[(i+2)%p.length],.08+beat*.14); ctx.fillRect(x,base-h,w,h); ctx.strokeStyle=rgba(p[(i+1)%p.length],.22); ctx.strokeRect(x,base-h,w,h); }
        // glitch beams
        const glitches=Math.floor(inv(state.morph)*10 + beat*8); for(let i=0;i<glitches;i++){ const y=rand(H), hh=rand(28,4); ctx.fillStyle=rgba(p[(i+3)%p.length],.05+beat*.12); ctx.fillRect(rand(W*.2,-W*.1),y,rand(W*.8,W*.2),hh); }
        ctx.restore(); } };
    }

    function createLiquidModule(){
      return { update(t,dt){ fillBackground(lerp(.20,.03,inv(state.trails))); const p=palette(); const beat=state.pulse.beat,bass=state.pulse.bass; const motion=.2+inv(state.motion)*1.8; const punch=inv(state.bassPunch); ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=5+glow()*26; ctx.shadowColor=cssColor(2); const lines=Math.floor(24+complexity()*54); for(let j=0;j<lines;j++){ const yy=lerp(H*.18,H*.86,j/(lines-1)); const amp=(16+inv(state.intensity)*54)*(1+bass*punch*.55); const phase=t*motion*(.55+j*.015)+j*.28; ctx.strokeStyle=rgba(p[(j+1)%p.length],.045+glow()*.11); ctx.lineWidth=1.0+beat*punch*2.2+(j%3)*.15; ctx.beginPath(); const step=10; for(let x=-40;x<=W+40;x+=step){ const n=Math.sin(x*.008*(1+inv(state.morph)*2.2)+phase)*amp + Math.sin(x*.022-phase*1.7)*amp*.34 + Math.sin(x*.045+j)*8*state.pulse.high; const y=yy+n; if(x===-40)ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke(); }
        // blobs
        for(let i=0;i<14+complexity()*20;i++){ const a=t*.12*motion+i*1.7; const x=CX+Math.cos(a*.7+i)*W*.32; const y=CY+Math.sin(a+i*.4)*H*.22; const r=(28+Math.sin(a*2)*12+beat*punch*36)*(0.6+inv(state.intensity)); const g=ctx.createRadialGradient(x,y,0,x,y,r*2.3); g.addColorStop(0,rgba(p[(i+2)%p.length],.10+beat*.08)); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.beginPath();ctx.arc(x,y,r*2.3,0,7);ctx.fill(); }
        ctx.restore(); } };
    }

    function createArcadeModule(){
      let pellets=[], chasers=[]; let lastComplexity=-1;
      function rebuild(){
        const cell=Math.max(24,Math.floor(60-complexity()*30));
        pellets=[];
        for(let y=cell*.8;y<H;y+=cell){
          for(let x=cell*.8;x<W;x+=cell){
            if(Math.random()>.18) pellets.push({x,y,eaten:Math.random()<.12,p:Math.random()});
          }
        }
        const count = 10 + Math.floor(complexity()*22);
        chasers=Array.from({length:count},(_,i)=>({
          x:rand(W), y:rand(H),
          a:rand(Math.PI*2),
          speed:rand(1.8,.7),
          wobble:rand(3,.8),
          c:i,
          trail:[]
        }));
        lastComplexity=state.complexity;
      }
      function wrap(q, margin=34){
        // Proper arcade wrap: off one edge, reappear on the opposite edge.
        if(q.x < -margin) q.x = W + margin;
        if(q.x > W + margin) q.x = -margin;
        if(q.y < -margin) q.y = H + margin;
        if(q.y > H + margin) q.y = -margin;
      }
      return {
        init(){rebuild();}, resize(){rebuild();},
        update(t,dt){
          if(Math.abs(lastComplexity-state.complexity)>9) rebuild();
          fillBackground(lerp(.26,.045,inv(state.trails)));
          const p=palette(); const beat=state.pulse.beat,bass=state.pulse.bass; const motion=.45+inv(state.motion)*2.6; const punch=inv(state.bassPunch); const cell=Math.max(24,Math.floor(60-complexity()*30));
          ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=3+glow()*18; ctx.shadowColor=cssColor(1);
          // scrolling neon maze grid
          const offset=(t*motion*18)%cell;
          ctx.strokeStyle=rgba(p[1],.10+beat*.08); ctx.lineWidth=1.2+beat*punch*1.8;
          for(let x=-cell+offset;x<W+cell;x+=cell){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
          for(let y=-cell+offset*.55;y<H+cell;y+=cell){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
          // pellets continuously respawn and pulse
          for(const pel of pellets){
            const flash=.55+.45*Math.sin(t*5+pel.p*8);
            ctx.fillStyle=rgba(p[2],pel.eaten?.025:.11+.16*flash+beat*.05);
            ctx.beginPath(); ctx.arc(pel.x,pel.y,pel.eaten?1.1:2.0+beat*punch*2.2,0,7); ctx.fill();
            if(Math.random()<.0035*motion) pel.eaten=false;
          }
          // many chasers move like a continuous snake/traffic system, not a short animation clip
          chasers.forEach((q,i)=>{
            const turn = Math.sin(t*q.wobble+i*1.7)*.020*motion + Math.sin(t*.7+i)*.010;
            q.a += turn;
            const speed = (1.2+q.speed+beat*punch*2.0) * motion * dt * 54;
            q.x += Math.cos(q.a)*speed;
            q.y += Math.sin(q.a)*speed;
            wrap(q);
            q.trail.push({x:q.x,y:q.y});
            const maxTrail = Math.floor(8+inv(state.trails)*34);
            if(q.trail.length>maxTrail) q.trail.splice(0,q.trail.length-maxTrail);
            // eat/restore nearby pellets so the maze remains alive
            for(let k=0;k<pellets.length;k+=Math.max(1,Math.floor(6-complexity()*3))){
              const pel=pellets[k];
              if(!pel.eaten && dist2(q.x,q.y,pel.x,pel.y)<260){ pel.eaten=true; break; }
            }
            ctx.strokeStyle=rgba(p[(i+2)%p.length],.05+glow()*.08);
            ctx.lineWidth=2.2+beat*punch*2.8;
            ctx.beginPath();
            q.trail.forEach((pt,j)=>{ if(j===0)ctx.moveTo(pt.x,pt.y); else ctx.lineTo(pt.x,pt.y); });
            ctx.stroke();
            const r=8+inv(state.intensity)*12+beat*punch*15+bass*punch*8;
            const mouth=.28+.25*Math.sin(t*14+i);
            ctx.fillStyle=rgba(p[(i+1)%p.length],.32+beat*.22);
            ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.arc(q.x,q.y,r,q.a+mouth,q.a+Math.PI*2-mouth); ctx.closePath(); ctx.fill();
            ctx.strokeStyle=rgba(p[(i+3)%p.length],.28+glow()*.20); ctx.lineWidth=1.2; ctx.stroke();
            // eye/direction spark
            ctx.fillStyle=rgba(p[4],.55);
            ctx.beginPath(); ctx.arc(q.x+Math.cos(q.a-.55)*r*.45,q.y+Math.sin(q.a-.55)*r*.45,Math.max(1.3,r*.12),0,7); ctx.fill();
          });
          ctx.restore();
        }
      };
    }

    function createVisualModule(id){
      if(id==='geometry') return createGeometryModule();
      if(id==='classic') return createClassicModule();
      if(id==='tunnel') return createTunnelModule();
      if(id==='fractal') return createFractalModule();
      if(id==='particles') return createParticlesModule();
      if(id==='neurogrid') return createNeuroGridModule();
      if(id==='liquid') return createLiquidModule();
      if(id==='arcade') return createArcadeModule();
      return createGeometryModule();
    }

    function setUIHidden(hidden){
      state.uiHidden = hidden;
      state.uiRevealArmedAt = hidden ? performance.now() + 380 : 0;
      els.stage.classList.toggle('clean-view', hidden);
      els.topbar.classList.toggle('hidden', hidden);
      els.stagePanel.classList.toggle('hidden', hidden);
      els.stageHelp.style.opacity = hidden ? 0 : 1;
      els.hideBtn.textContent = hidden ? 'Show UI' : 'Hide UI';
      if(hidden){
        showToast('Clean view — move mouse or press any key to show controls');
        if(!document.fullscreenElement) els.stage.requestFullscreen?.().catch(()=>{});
      }
    }

    function toggleUI(){
      setUIHidden(!state.uiHidden);
    }

    function revealUIFromActivity(){
      if(!state.stageOpen || !state.uiHidden) return false;
      if(performance.now() < state.uiRevealArmedAt) return false;
      setUIHidden(false);
      return true;
    }

    function toggleSmoothMode(){
      state.smoothMode = !state.smoothMode;
      els.smoothModeBtn.textContent = state.smoothMode ? 'Smooth mode: On' : 'Smooth mode: Off';
      els.smoothModeBtn.classList.toggle('primary', state.smoothMode);
      els.smoothModeBtn.classList.toggle('ghost', !state.smoothMode);
      if(analyser) analyser.fftSize = state.smoothMode ? 512 : 1024;
      resize();
      if(currentModule && currentModule.init){ currentModule.init(); }
      showToast(state.smoothMode ? 'Smooth mode on: lower resolution, fewer particles' : 'Smooth mode off: higher detail');
    }

    function syncAutoControlsButton(){
      els.autoControlsBtn.textContent = state.autoControls ? 'Stop auto look' : 'Auto animate look';
      els.autoControlsBtn.classList.toggle('danger', state.autoControls);
      els.autoControlsBtn.classList.toggle('primary', !state.autoControls);
    }

    function syncAutoShowButton(){
      els.autoShowBtn.textContent = state.autoShow ? 'Stop visual cycle' : 'Auto cycle visuals';
      els.autoShowBtn.classList.toggle('danger', state.autoShow);
      els.autoShowBtn.classList.toggle('primary', !state.autoShow);
    }

    function toggleAutoControls(){
      state.autoControls = !state.autoControls;
      syncAutoControlsButton();
      showToast(state.autoControls ? 'Auto look running: sliders and palette will evolve' : 'Auto look stopped');
    }

    function toggleAutoShow(){
      state.autoShow = !state.autoShow;
      state.autoShowTimer = 0;
      syncAutoShowButton();
      showToast(state.autoShow ? 'Auto visual cycle running' : 'Auto visual cycle stopped');
    }

    function showToast(text){
      els.toast.textContent=text; els.toast.classList.add('show');
      clearTimeout(showToast._t); showToast._t=setTimeout(()=>els.toast.classList.remove('show'),1100);
    }

    function randomiseLook(){
      state.intensity = Math.floor(rand(96,35)); state.motion = Math.floor(rand(90,25)); state.bassPunch = Math.floor(rand(98,40)); state.trails = Math.floor(rand(88,15)); state.glow = Math.floor(rand(98,35)); state.complexity = Math.floor(rand(95,30)); state.morph = Math.floor(rand(100,0));
      const names=Object.keys(palettes); state.paletteName=names[Math.floor(Math.random()*names.length)];
      state.paletteFromName = state.paletteName; state.paletteToName = state.paletteName; state.paletteBlend = 0; paletteBlendCacheKey = ''; paletteBlendCache = null;
      syncAllControls(); showToast('Look randomised');
    }

    function resetLook(){
      state.autoControls = false;
      syncAutoControlsButton();
      Object.assign(state, {...defaultControls, currentVisual: state.currentVisual, stageOpen: state.stageOpen, pointer: state.pointer, pulse: state.pulse, uiHidden: state.uiHidden, uiRevealArmedAt: state.uiRevealArmedAt, autoControls: state.autoControls, autoPhase: state.autoPhase, autoPaletteTimer: 0, paletteFromName: defaultControls.paletteName, paletteToName: defaultControls.paletteName, paletteBlend: 0, autoShow: state.autoShow, autoShowTimer: state.autoShowTimer, smoothMode: state.smoothMode});
      paletteBlendCacheKey = ''; paletteBlendCache = null;
      syncAllControls(); showToast('Controls reset');
    }

    function onPointerDown(){
      revealUIFromActivity();
      resetPointerInfluence();
    }
    function onPointerMove(){
      revealUIFromActivity();
      resetPointerInfluence();
    }
    function onPointerUp(){
      resetPointerInfluence();
    }
    function resetPointerInfluence(){
      state.pointer.x = CX;
      state.pointer.y = CY;
      state.pointer.nx = 0;
      state.pointer.ny = 0;
      state.pointer.down = false;
      state.pointer.dx = 0;
      state.pointer.dy = 0;
      state.pointer.shock = 0;
      state.pointer.paint.length = 0;
    }
    function addPaint(){}

    function bindEvents(){
      els.playBtn.addEventListener('click',()=> els.audio.paused ? playAudio() : pauseAudio());
      els.stopBtn.addEventListener('click',stopAudio);
      els.volume.addEventListener('input',()=>{ els.audio.volume=Number(els.volume.value)/100; els.volumeVal.textContent=els.volume.value; });
      els.bpm.addEventListener('input',()=>{ state.bpm=Number(els.bpm.value)||174; });
      els.sourceSelect.addEventListener('change',()=>{
        els.customUrlWrap.style.display = els.sourceSelect.value==='custom' ? 'grid' : 'none';
        els.fileWrap.style.display = els.sourceSelect.value==='local' ? 'grid' : 'none';
        stopAudio(); setupAudioSource();
      });
      els.customUrl.addEventListener('change',setupAudioSource);
      els.fileInput.addEventListener('change',()=>{ setupAudioSource(); updateAudioStatus('Local file loaded. Press Play.'); });
      els.palette.addEventListener('change',()=>{ state.paletteName=els.palette.value; state.paletteFromName=state.paletteName; state.paletteToName=state.paletteName; state.paletteBlend=0; paletteBlendCacheKey=''; paletteBlendCache=null; });
      els.backBtn.addEventListener('click',closeStage);
      els.prevBtn.addEventListener('click',()=>nextVisual(-1)); els.nextBtn.addEventListener('click',()=>nextVisual(1)); els.randomBtn.addEventListener('click',randomVisual);
      els.fullscreenBtn.addEventListener('click',()=>{ if(!document.fullscreenElement) els.stage.requestFullscreen?.(); else document.exitFullscreen?.(); });
      els.hideBtn.addEventListener('click',toggleUI);
      els.autoControlsBtn.addEventListener('click',toggleAutoControls);
      els.autoShowBtn.addEventListener('click',toggleAutoShow);
      els.randomiseLookBtn.addEventListener('click',randomiseLook); els.resetLookBtn.addEventListener('click',resetLook); els.smoothModeBtn.addEventListener('click',toggleSmoothMode);
      [els.topbar, els.stagePanel].forEach(el=>{
        el.addEventListener('pointerdown',e=>e.stopPropagation());
        el.addEventListener('pointermove',e=>e.stopPropagation());
        el.addEventListener('click',e=>e.stopPropagation());
      });
      els.canvas.addEventListener('pointerdown',onPointerDown); els.canvas.addEventListener('pointermove',onPointerMove); els.canvas.addEventListener('pointerup',onPointerUp); els.canvas.addEventListener('pointercancel',onPointerUp);
      els.canvas.addEventListener('dblclick',()=>{ if(state.stageOpen && state.uiHidden) setUIHidden(false); });
      window.addEventListener('resize',resize);
      document.addEventListener('fullscreenchange',()=>{ els.fullscreenBtn.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
      window.addEventListener('keydown',e=>{
        const tag=document.activeElement && document.activeElement.tagName && document.activeElement.tagName.toLowerCase();
        if(['input','select','textarea'].includes(tag)) return;
        if(state.stageOpen && state.uiHidden){
          if(e.key === 'Escape'){ closeStage(); return; }
          revealUIFromActivity();
          if(e.key.toLowerCase() !== 'h') return;
        }
        if(e.key===' '){ e.preventDefault(); els.audio.paused ? playAudio() : pauseAudio(); }
        else if(e.key==='Escape' && state.stageOpen){ closeStage(); }
        else if(e.key.toLowerCase()==='f' && state.stageOpen){ if(!document.fullscreenElement) els.stage.requestFullscreen?.(); else document.exitFullscreen?.(); }
        else if(e.key.toLowerCase()==='n' && state.stageOpen){ nextVisual(1); }
        else if(e.key.toLowerCase()==='r' && state.stageOpen){ randomVisual(); }
        else if(e.key.toLowerCase()==='h' && state.stageOpen){ toggleUI(); }
        else if(e.key.toLowerCase()==='a' && state.stageOpen){ toggleAutoControls(); }
        else if(e.key.toLowerCase()==='v' && state.stageOpen){ toggleAutoShow(); }
        else if(e.key.toLowerCase()==='p' && state.stageOpen){ toggleSmoothMode(); }
        else if(/^[1-8]$/.test(e.key)){ openStage(visualDefs[Number(e.key)-1].id); }
      });
    }

    function init(){
      buildControls(els.deckControls); buildControls(els.stageControls); buildPaletteSelect(); buildVisualGrid(); bindEvents(); setupAudioSource(); syncAllControls(); resize();
      updateAudioStatus('Ready. Bassdrive is selected. Press Play, then launch a visual. Smooth mode is on by default for steadier browser animation. Use a local file for the strongest audio-reactive analysis. A toggles auto look; V toggles visual cycling.');
      raf = requestAnimationFrame(frame);
    }

    init();
  })();

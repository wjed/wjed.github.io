(() => {
  'use strict';
  const root = document.documentElement;
  const one = (selector, parent = document) => parent.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const clamp = x => Math.max(0, Math.min(1,x));
  function step(a,b,x) {
    const t = clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  }
  const intro = one('#about'), story = one('.story'), opening = one('.opening');
  const planet = one('.planet'), stars = one('#stars'), marker = one('.location');
  const [first,last] = all('h1 span');
  const tagline = one('.hero-copy p'), actions = one('.actions'), base = one('.hero-base');
  const storyImg = one('.story img'), storyCopy = one('.story-copy');
  const stack = all('.stack img'), photos = all('.school-photos img');
  const keynote = one('.keynote'), speech = one('.keynote img'), footer = one('#contact');
  const projects = one('#projects'), showcase = one('.showcase'), rail = one('.rail');
  const slides = all('.rail article'), heading = one('#project-title');
  const bar = one('.rail-progress span'), count = one('.count'), status = one('.rail-status');
  const [back,forward] = all('.rail-controls button');
  const mast = one('.mast'), menu = one('.menu-button'), more = one('.more');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileNav = matchMedia('(max-width: 820px)');
  const motion = one('.motion'), setting = one('.motion-setting');
  const chapters = all('nav a').map(link => [link, one(link.hash)]);
  const swatches = [[19,60,103],[108,49,21],[10,75,65],[77,33,96]];
  let enhanced = false, pinned = false, rolling = false, pending = 0, current = -1;
  let stageH, railH, stride, viewH;
  stack.at(-1).classList.add('front');
  root.classList.add('js');

  // A separate layer keeps the stars stationary while the camera approaches Earth.
  function drawStars() {
    const w = intro.clientWidth, h = intro.clientHeight;
    const d = Math.min(devicePixelRatio,2);
    stars.width = w*d;
    stars.height = h*d;
    const g = stars.getContext('2d');
    if (!g) return;
    g.scale(d,d);
    const style = getComputedStyle(planet);
    const centerX = w * parseFloat(style.getPropertyValue('--x')) / 100;
    const centerY = h * parseFloat(style.getPropertyValue('--y')) / 100;
    const scale = one('.sphere').clientWidth / 1.5;
    let seed = 4517;
    const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
    for (let i=0;i<w*h/780;i++) {
      const x = random()*w, y = random()*h;
      const r = Math.hypot((x-centerX)/scale-.485,(y-centerY)/scale-.665);
      if (r < 1.04) continue;
      const size = .32 + Math.pow(random(),5)*.73;
      const strength = (.22+.58*random()) * step(1.04,1.25,r);
      g.fillStyle = 'rgba(208,225,255,' + strength + ')';
      g.beginPath();
      g.arc(x,y,size,0,2*Math.PI);
      g.fill();
      if (size>.94) {
        g.fillStyle = 'rgba(146,193,255,.10)';
        g.beginPath();
        g.arc(x,y,size*2.3,0,2*Math.PI);
        g.fill();
      }
    }
  }

  function layout() {
    viewH = innerHeight;
    pinned = enhanced && viewH >= 660 && innerWidth >= 340;
    root.classList.toggle('pinned', pinned);
    // Zoom, larger type and short windows must never trap content in a pin.
    if (pinned && (one('.hero-copy').offsetHeight > intro.clientHeight - mast.offsetHeight - base.offsetHeight - 60 ||
        storyCopy.offsetHeight > intro.clientHeight - mast.offsetHeight - 70)) {
      pinned = false;
      root.classList.remove('pinned');
    }
    stageH = one('.stage').clientHeight;
    drawStars();

    rolling = enhanced && viewH >= 650 && innerWidth >= 340;
    root.classList.toggle('rolling', rolling);
    rail.style.removeProperty('--text-h');
    if (rolling) {
      const height = Math.max(...all('.project-text').map(el => el.offsetHeight));
      rail.style.setProperty('--text-h', height+'px');
      if (one('.art').clientHeight < 155 || showcase.scrollHeight > showcase.clientHeight+2) {
        rolling = false;
        root.classList.remove('rolling');
      }
    }
    stride = slides[0].offsetWidth + Math.min(72,innerWidth*.04);
    railH = projects.offsetHeight-showcase.offsetHeight;
    if (!rolling) {
      for (const node of [...slides,...all('.art img'),...all('.project-text'),showcase,heading]) node.removeAttribute('style');
    }
    current = -1;
    paint();
  }

  function move(node, transform, opacity = 1) {
    node.style.transform = transform;
    node.style.opacity = opacity;
  }

  function hero(y) {
    const progress = pinned ? clamp(y/(opening.clientHeight-stageH)) : 0;
    window.orbit?.(enhanced && !document.hidden && y < intro.clientHeight && progress < .77, step(.01,.87,progress));
    if (y > opening.offsetHeight + 100 && actions.inert === pinned) return;

    // The two baselines separate, the horizon rolls, then a tilted photograph
    // moves through the camera plane and takes over the whole viewport.
    const leave = step(0,.49,progress), pan = step(0,.9,progress);
    const photo = step(.17,.83,progress), words = step(.53,.87,progress);
    const release = pinned ? step(0,stageH,y-(opening.clientHeight-stageH)) : 0;
    move(first, `translate3d(${-44*leave}vw,${-27*leave}svh,0) rotate(${-7*leave}deg)`, 1-step(.13,.46,progress));
    move(last, `translate3d(${36*leave}vw,${-10*leave}svh,0) scale(${1+leave*.52})`,1-step(.12,.4,progress));
    move(tagline, `translate3d(0,${leave*13}svh,0)`,1-step(.03,.31,progress));
    move(actions, `translate3d(0,${leave*19}svh,0)`,1-step(.02,.29,progress));
    move(base, `translate3d(0,${leave*15}svh,0)`,1-step(0,.21,progress));
    move(stars,`translateY(${-pan*10}%) scale(${1+pan*.15})`,1-photo);
    move(planet,`translate3d(${-pan*22}vw,${-pan*18}svh,0) rotate(${-pan*29}deg) scale(${1+1.75*pan})`);
    marker.style.opacity = 1-step(.01,.22,progress);
    actions.inert = pinned && progress > .24;
    one('.instruments').inert = pinned && progress > .18;
    story.style.pointerEvents = pinned && progress < .8 ? 'none' : '';
    if (!pinned) {
      [story,storyCopy,storyImg].forEach(el => el.removeAttribute('style'));
      return;
    }
    const t = 1-photo;
    move(story, `translate3d(${-32*t}vw,${106*t}svh,${-580*t}px) rotateZ(${-16*t}deg) rotateY(${28*t}deg) scale(${1-.58*t})`);
    story.style.borderRadius = (46*t)+'px';
    move(storyImg, `translateY(${release*16}%) scale(${1.025+(.32*t)+release*.3})`);
    move(storyCopy, `translate3d(${(1-words)*32}%,${(1-words)*56+release*28}%,0)`,words);
  }

  // The rail follows native vertical scroll. Each panel eases into its own
  // resting position. The gap between panels is traversed in perspective.
  function panelPosition(fraction) {
    const raw = clamp(fraction)*(slides.length-1);
    const start = Math.floor(raw);
    return start + step(.17,.83,raw-start);
  }

  function paintRail(rect) {
    const entered = step(viewH,0,rect.top);
    const pos = panelPosition(-rect.top / railH);
    const index = Math.round(pos);
    const firstColor = swatches[Math.floor(pos)], nextColor = swatches[Math.ceil(pos)];
    const color = firstColor.map((c,i) => Math.round(c+(nextColor[i]-c)*(pos%1)));
    showcase.style.setProperty('--glow', 'rgb('+color.join(' ')+')');
    showcase.style.clipPath = entered===1 ? '' : `inset(0 ${(1-entered)*11}% round ${(1-entered)*64}px)`;
    move(heading, `translateX(${(entered-1)*53}vw)`);
    slides.forEach((el,i)=>{
      const offset = i - pos;
      const side = Math.min(Math.abs(offset),1.4);
      const x = offset * stride, lift = (1-entered)*32;
      move(el, `translate3d(${x}px,${side*8+lift}%,${-side*185}px)
        rotateY(${offset*-19}deg) rotateZ(${offset*8 + (1-entered)*13}deg)`,1-.51*step(.32,1.15,side));
      move(one('.art img',el),`scale(${1.035+side*.15}) translateX(${offset*-4}%)`);
      move(one('.project-text',el),`translateY(${side*12}px)`,1-step(.21,.62,side));
    });
    bar.style.transform = 'scaleX('+((pos+1)/slides.length)+')';
    if (index===current) return;
    current = index;
    count.textContent = '0'+(index+1)+' / 0'+slides.length;
    status.textContent = 'Project '+(index+1)+' of '+slides.length+'. '+one('h3',slides[index]).textContent;
    back.setAttribute('aria-disabled',String(index===0));
    forward.setAttribute('aria-disabled',String(index===slides.length-1));
  }

  function paint() {
    pending = 0;
    const y = scrollY;
    const rect = projects.getBoundingClientRect();
    const selected = chapters.filter(([,target]) => target.getBoundingClientRect().top <= mast.offsetHeight + 28).pop();
    root.classList.toggle('scrolled', y>32);
    for (const [link] of chapters) {
      if (link===selected?.[0]) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    hero(y);
    if (rolling && rect.top < viewH && rect.bottom > -50) paintRail(rect);
    if (!enhanced) return;

    const work = one('#work').getBoundingClientRect();
    if (work.top < viewH && work.bottom > 0) {
      const p = step(viewH,-work.height*.18,work.top);
      const fan = step(0,work.height-viewH*.42,-work.top);
      stack.forEach((img,i)=>{
        const side = i-1;
        const spin = [-11-12*fan,9+12*fan,-5+9*fan][i];
        move(img,`translate3d(${(1-p)*side*65 + [-8-14*fan, 6+14*fan,0][i]}%,${(1-p)*(48+14*i)-fan*(i===2?-8:14)}%,0)
          rotate(${spin + (1-p)*side*20}deg) rotateY(${(1-p)*side*35}deg)`);
      });
    }
    const school = one('#education').getBoundingClientRect();
    if (school.top < viewH && school.bottom>0) {
      const p = step(viewH,0,school.top);
      const spread = step(viewH,-school.height,school.top);
      move(photos[0],`translate(-${(1-p)*74}%,${(1-p)*37}%) rotate(${-15+spread*18}deg)`);
      move(photos[1],`translate(${(1-p)*65}%,${(1-p)*85 - spread*16}%) rotate(${21-spread*23}deg)`);
    }
    const shot = keynote.getBoundingClientRect();
    if (shot.top < viewH && shot.bottom>0) {
      const zoom = step(viewH,0,shot.top);
      const travel = step(viewH,-shot.height,shot.top);
      keynote.style.clipPath = `inset(0 ${15*(1-zoom)}% round ${64*(1-zoom)}px)`;
      move(speech,`scale(${1.33-zoom*.22}) translateY(${(travel-.46)*9}%)`);
    }
    const end = footer.getBoundingClientRect();
    if (end.top < viewH) footer.style.setProperty('--rise',(39-24*step(viewH,0,end.top))+'%');
  }

  function queue() {
    if (!pending) pending = requestAnimationFrame(paint);
  }
  function choose(index) {
    if (index < 0 || index >= slides.length || !rolling) return;
    scrollTo({top: scrollY + projects.getBoundingClientRect().top + railH*index/(slides.length-1), behavior:'smooth'});
  }
  back.onclick = () => choose(current-1);
  forward.onclick = () => choose(current+1);
  showcase.addEventListener('keydown', e => {
    if (!rolling || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    choose(current+(e.key==='ArrowRight' ? 1 : -1));
  });
  let touch;
  rail.addEventListener('touchstart',e=>{touch = e.touches.length===1 ? e.touches[0] : null}, {passive:true});
  rail.addEventListener('touchend',e=>{
    if (!touch || !rolling) return;
    const dx = e.changedTouches[0].clientX-touch.clientX;
    const dy = e.changedTouches[0].clientY-touch.clientY;
    if (Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.6) choose(current-Math.sign(dx));
    touch = null;
  },{passive:true});

  function setMotion(value, keepPosition = false) {
    // Keep the same section in view if someone switches to linear reading.
    const reference = [intro,story,one('#work'),projects,one('#education'),one('#recognition'),keynote,one('#words'),footer]
      .filter(el => el.getBoundingClientRect().top <= viewH*.4 && !(el===story && pinned && !actions.inert)).pop();
    const top = reference?.getBoundingClientRect().top || 0;
    enhanced = value;
    root.classList.toggle('enhanced', enhanced);
    motion.title = enhanced ? 'Pause motion' : 'Enable motion';
    motion.setAttribute('aria-label',motion.title);
    setting.textContent = enhanced ? 'Reduce motion' : 'Enable motion';
    if (!enhanced) {
      // Stop any in-flight CSS transitions and photo animations immediately.
      for (const animation of document.getAnimations()) animation.cancel();
      for (const el of [...stack,...photos,keynote,speech,footer]) el.removeAttribute('style');
    }
    layout();
    if (keepPosition && reference) {
      const delta = reference.getBoundingClientRect().top - (reference===projects ? 0 : top);
      scrollBy({top:delta,behavior:'instant'});
      paint();
    }
  }
  function setMenu(open) {
    root.classList.toggle('menu',open);
    more.open = mobileNav.matches;
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  }
  setMenu(false);
  mobileNav.addEventListener('change',()=>setMenu(false));
  menu.onclick = () => {
    const open = !root.classList.contains('menu');
    setMenu(open);
    if (open) one('nav a').focus();
  };
  mast.addEventListener('click',e=>{if (e.target.closest('a')) setMenu(false)});
  document.addEventListener('click',e=>{
    if (!mast.contains(e.target) || (!mobileNav.matches && !more.contains(e.target))) setMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && (root.classList.contains('menu') || more.open && !mobileNav.matches)) {
      setMenu(false);
      (mobileNav.matches ? menu : one('summary',more)).focus();
    }
  });
  document.addEventListener('focusin',e=>{
    if (!mast.contains(e.target)) setMenu(false);
  });
  motion.onclick = setting.onclick = () => {
    if (document.activeElement===setting) (mobileNav.matches ? menu : one('summary',more)).focus();
    setMenu(false);
    setMotion(!enhanced,true);
  };
  systemMotion.addEventListener('change', () => setMotion(!systemMotion.matches,true));
  addEventListener('scroll',queue,{passive:true});
  document.addEventListener('visibilitychange',queue);
  addEventListener('resize',layout);
  addEventListener('pageshow',queue);
  document.fonts.ready.then(layout);
  setMotion(!systemMotion.matches);

  one('.next-photo').onclick = () => {
    const last = stack.pop();
    last.classList.remove('front');
    stack.unshift(last);
    const front = stack.at(-1);
    front.classList.add('front');
    one('.stack [role]').textContent = front.alt;
    if (enhanced) {
      front.animate([
        {translate:'-32% -10%',rotate:'-14deg',scale:'.9'},
        {translate:'0 0',rotate:'0deg',scale:'1'}
      ], {duration:530,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    queue();
  };
  for (const image of all('.art')) {
    image.addEventListener('pointermove',e=>{
      if (!enhanced || e.pointerType !== 'mouse') return;
      const bounds = image.getBoundingClientRect();
      image.style.setProperty('--rx', (4 - 8*(e.clientY-bounds.top)/bounds.height)+'deg');
      image.style.setProperty('--ry', (-5 + 10*(e.clientX-bounds.left)/bounds.width)+'deg');
    });
    image.addEventListener('pointerleave', ()=>image.removeAttribute('style'));
  }
  const roles = all('.roles details'), expand = one('.all-roles');
  expand.onclick = () => {
    const open = roles.some(el => !el.open);
    roles.forEach(el => {el.open = open});
  };
  for (const role of roles) role.ontoggle = () => {
    expand.textContent = roles.every(el=>el.open) ? 'Collapse all' : 'Expand all';
    queue();
  };
  // Only the arrival uses time-based motion. Scrolling takes over immediately.
  if (enhanced && !location.hash && scrollY===0) {
    const entrances = [first,last,tagline,actions].map((el,i) =>
      el.animate([{translate:'0 32px',clipPath:'inset(0 0 100% 0)'},{translate:'0 0',clipPath:'inset(0 0 -32% -5%)'}],
        {duration:720,delay:i*85,fill:'backwards',easing:'cubic-bezier(.2,.74,.18,1)'}));
    const cancel = () => entrances.forEach(effect=>effect.cancel());
    addEventListener('scroll',cancel,{once:true,passive:true});
    systemMotion.addEventListener('change',cancel,{once:true});
    motion.addEventListener('click',cancel,{once:true});
  }
  let beforePrint;
  addEventListener('beforeprint',()=>{
    beforePrint = roles.map(el=>el.open);
    roles.forEach(el=>{el.open=true});
  });
  addEventListener('afterprint',()=>roles.forEach((el,i)=>{el.open=beforePrint[i]}));

  const quotes = all('blockquote');
  let quote = 0;
  function showQuote(offset) {
    quote = (quote + offset + quotes.length) % quotes.length;
    quotes.forEach((el,i)=>{el.hidden = i!==quote});
  }
  one('#words .next').onclick = () => showQuote(1);
  one('#words .prev').onclick = () => showQuote(-1);
  showQuote(0);
  const dc = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York',timeZoneName:'short'});
  function clock() { one('.dc-time').textContent = dc.format(new Date()) }
  clock();
  setInterval(clock,15000);

  let copyTimer;
  one('.copy').onclick = async () => {
    const email = one('.email a'), note = one('.email [role]');
    try {
      await navigator.clipboard.writeText(email.textContent);
      note.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      note.textContent = 'Email selected';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(()=>{note.textContent=''},2200);
  };

  // Opt-in, locally synthesized pad. No audio resources or autoplay.
  const sound = one('.sound');
  let audio, volume, playing = false, suspendTimer;
  function pad() {
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = 0;
    volume.connect(audio.destination);
    [110,164.81,220.3,246.94,329.63,440,554.37].forEach((hz,i)=>{
      const tone = audio.createOscillator(), level = audio.createGain();
      const swell = audio.createOscillator(), depth = audio.createGain();
      tone.frequency.value = hz;
      level.gain.value = .06/(i+1);
      depth.gain.value = level.gain.value*.84;
      swell.frequency.value = .035 + i*.011;
      swell.connect(depth).connect(level.gain);
      tone.connect(level).connect(volume);
      tone.start();
      swell.start();
    });
  }
  one('.mute').onclick = () => {
    if (playing) sound.click();
    (mobileNav.matches ? menu : one('summary',more)).focus();
    setMenu(false);
  };
  if (!window.AudioContext) sound.hidden = true;
  sound.onclick = async () => {
    if (!audio) pad();
    playing = !playing;
    clearTimeout(suspendTimer);
    if (playing) await audio.resume();
    volume.gain.setTargetAtTime(playing ? .42 : 0, audio.currentTime,playing ? .46 : .07);
    if (!playing) suspendTimer = setTimeout(()=>audio.suspend(),450);
    sound.setAttribute('aria-pressed',String(playing));
    one('.sound-state').textContent = playing ? 'Sound on' : 'Sound off';
    one('.mute').hidden = !playing;
  };
  document.addEventListener('visibilitychange',()=>{
    if (!playing) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });
})();

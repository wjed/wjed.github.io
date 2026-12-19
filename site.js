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
  const viewport = document.createElement('div');
  viewport.className = 'viewport-size';
  document.body.append(viewport);
  const stage = one('.stage'), work = one('#work'), school = one('#education');
  const heroCopy = one('.hero-copy'), sphere = one('.sphere');
  const slideArt = all('.art img'), captions = all('.project-text');
  const sections = [opening, work, projects, school, one('#recognition'), one('#press'), keynote, one('#words'), footer];
  const geometry = new Map();
  const swatches = ['#133c67', '#6c3115', '#155446', '#4d2160'];
  let enhanced = false, pinned = false, rolling = false, pending = 0, current = -1;
  let stageH, railH, viewH, viewW, navH, activeLink;
  let measureNeeded = true, lastStarSize;
  stack.at(-1).classList.add('front');
  root.classList.add('js');

  // A separate layer keeps the stars stationary while the camera approaches Earth.
  function drawStars() {
    const w = intro.clientWidth, h = intro.clientHeight;
    const d = Math.min(devicePixelRatio,1.25);
    const size = [w,h,d,pinned].join('/');
    if (lastStarSize===size) return;
    lastStarSize = size;
    stars.width = w*d;
    stars.height = h*d;
    const g = stars.getContext('2d');
    if (!g) return;
    g.scale(d,d);
    const style = getComputedStyle(planet);
    const centerX = w * parseFloat(style.getPropertyValue('--x')) / 100;
    const centerY = h * parseFloat(style.getPropertyValue('--y')) / 100;
    const scale = sphere.clientWidth / 1.5;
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

  // Only font, viewport or content size changes invalidate document positions.
  // Scrolling itself needs just scrollY and never forces a layout read.
  function measure(y) {
    for (const node of sections) {
      // The keynote link is scaled on entry. Read its untransformed parent.
      const rect = node === keynote
        ? {top: keynote.parentElement.getBoundingClientRect().top, height: keynote.offsetHeight}
        : node.getBoundingClientRect();
      geometry.set(node, {top: rect.top + y, height: rect.height, bottom: rect.top + rect.height + y});
    }
    navH = mast.offsetHeight;
    stageH = stage.clientHeight;
    railH = projects.offsetHeight - showcase.offsetHeight;
    measureNeeded = false;
  }
  function invalidate() {
    measureNeeded = true;
    queue();
  }
  function layout() {
    for (const anim of animations) anim.cancel();
    animations.length = manual.length = 0;
    viewH = viewport.clientHeight;
    viewW = viewport.clientWidth;
    const fits = enhanced && viewH >= 650 && viewW >= 340;
    pinned = fits && viewH >= 660;
    rolling = fits;
    root.classList.toggle('pinned', pinned);
    root.classList.toggle('rolling', rolling);
    rail.style.removeProperty('--text-h');

    // Large type and short windows get normal document flow instead of clipping.
    if (pinned && (heroCopy.offsetHeight > intro.clientHeight - mast.offsetHeight - base.offsetHeight - 60 ||
        storyCopy.offsetHeight > intro.clientHeight - mast.offsetHeight - 70)) {
      pinned = false;
      root.classList.remove('pinned');
    }
    if (!pinned) actions.inert = motion.inert = false;
    if (rolling) {
      const height = Math.max(...captions.map(el => el.offsetHeight));
      rail.style.setProperty('--text-h', height+'px');
      if (one('.art').clientHeight < 155 || showcase.scrollHeight > showcase.clientHeight+2) {
        rolling = false;
        root.classList.remove('rolling');
      }
    }
    if (pinned) openingSequence();
    if (rolling) projectSequence();
    drawStars();
    current = -1;
    measureNeeded = true;
    queue();
  }

  function move(node, transform) {
    node.style.transform = transform;
  }

  // Hand both pinned sequences to the browser. The browser can sample the same
  // scroll offset as its sticky layers, without waiting for a JS event per frame.
  // Older engines scrub the same keyframes using the cached section geometry.
  const animations = [];
  const manual = [];
  function scene(subject, rangeStart, rangeEnd, progress) {
    const native = typeof ViewTimeline === 'function' && CSS.supports('animation-range: contain 0px contain 1px');
    const timeline = native && new ViewTimeline({subject, axis:'block', inset:'0px'});
    return (element, frames) => {
      // Hold partial sequences at both ends instead of interpolating back
      // to the unanimated style outside their explicit keyframes.
      if (frames[0].offset > 0) frames.unshift({...frames[0], offset:0});
      if (frames.at(-1).offset < 1) frames.push({...frames.at(-1), offset:1});
      const timing = native
        ? {timeline, rangeStart, rangeEnd}
        : {duration: 1000};
      const animation = element.animate(frames, {...timing, fill:'both'});
      animations.push(animation);
      if (!native) {
        animation.pause();
        let previous;
        manual.push(y => {
          const time = 1000 * clamp(progress(y));
          if (time !== previous) animation.currentTime = time;
          previous = time;
        });
      }
    };
  }

  function openingSequence() {
    // Match the sticky travel in CSS pixels even when mobile toolbars retract.
    const distance = opening.offsetHeight - stage.clientHeight;
    const end = 'contain '+distance+'px';
    const pin = scene(opening, 'contain 0%', end, y => y/distance);
    const release = scene(opening, end, 'exit 100%', y => (y-distance)/stageH);
    const out = 'cubic-bezier(.36,.24,.58,1)';
    const sweep = 'cubic-bezier(.37,.04,.44,1)';
    function depart(target, transform, end) {
      pin(target, [
        {transform:'none', opacity:1, easing:out, offset:0},
        {transform, opacity:0, offset:end}
      ]);
    }
    depart(first, 'translate(-44vw,-27svh) rotate(-7deg)', .46);
    depart(last, 'translate(36vw,-10svh) scale(1.52)', .43);
    depart(tagline, 'translateY(13svh)', .31);
    depart(actions, 'translateY(19svh)', .29);
    depart(base, 'translateY(15svh)', .21);
    pin(marker, [{opacity:1,offset:0},{opacity:0,offset:.2}]);
    pin(stars, [{opacity:1,offset:0},{opacity:0,offset:.36}]);
    pin(planet, [
      {transform:'none', easing:out, offset:0},
      {transform:'translate(-21vw,-16svh) scale(1.76)', offset:.84}
    ]);
    pin(story, [
      {transform:'translate(-32vw,108svh) rotate(-16deg) skewY(6deg) scale(.42)', offset:.12, easing:sweep},
      {transform:'none', offset:.94}
    ]);
    pin(storyCopy, [
      {transform:'translate(32%,56%)', opacity:0, offset:.54, easing:sweep},
      {transform:'none', opacity:1, offset:1}
    ]);
    release(storyImg, [{transform:'none'}, {transform:'translateY(11%)'}]);
  }

  function projectSequence() {
    const stride = slides[0].offsetWidth + Math.min(72,viewW*.04);
    const start = () => geometry.get(projects).top;
    const distance = projects.offsetHeight - showcase.offsetHeight;
    const enter = scene(projects, 'entry 0%', 'entry 100%', y => 1+(y-start())/viewH);
    const pin = scene(projects, 'contain 0%', 'contain '+distance+'px', y => (y-start())/distance);
    const smooth = 'cubic-bezier(.33,.17,.67,.83)';
    enter(rail, [{transform:'translateY(18%) rotate(9deg)', easing:smooth}, {transform:'none'}]);
    enter(heading, [{transform:'translateX(-53vw)', easing:smooth}, {transform:'none'}]);
    const stops = slides.map((_,i) => i);
    // Ease through each card with non-zero velocity, even at the centers.
    // A wheel tick always moves the gallery, including when reversing direction.
    const track = (target, frame) => pin(target, stops.map(i => ({...frame(i), easing:smooth})));
    slides.forEach((el,i) => {
      track(el, n => {
        const distance = i-n;
        const side = Math.min(Math.abs(distance), 1);
        return {transform: `translate(${distance*stride}px,${side*8}%) rotate(${distance*8}deg) skewY(${-distance*2}deg) scale(${1-side*.11})`};
      });
      track(slideArt[i], n => ({opacity: n===i ? 1 : .52}));
      pin(captions[i], stops.map(n => ({
        opacity:n===i ? 1 : 0,
        transform:n===i ? 'translateY(0)' : 'translateY(15px)',
        easing:n===i ? 'cubic-bezier(.32,0,.21,1)' : 'cubic-bezier(.79,0,.68,1)'
      })));
    });
    track(bar, i => ({transform:'scaleX('+((i+1)/slides.length)+')'}));
  }

  function updateProject(top) {
    const index = Math.round(clamp(-top/railH)*(slides.length-1));
    if (index===current) return;
    current = index;
    showcase.style.setProperty('--glow', swatches[index]);
    count.textContent = '0'+(index+1)+' / 0'+slides.length;
    status.textContent = 'Project '+(index+1)+' of '+slides.length+'. '+one('h3',slides[index]).textContent;
    back.setAttribute('aria-disabled',String(index===0));
    forward.setAttribute('aria-disabled',String(index===slides.length-1));
  }

  function paint() {
    pending = 0;
    const y = scrollY;
    if (measureNeeded) measure(y);
    const visible = box => box.top < y+viewH && box.bottom > y;
    let selected;
    for (const [link,target] of chapters) {
      if (geometry.get(target).top <= y + navH + 28) selected = link;
    }
    root.classList.toggle('scrolled', y>32);
    if (activeLink !== selected) {
      activeLink?.removeAttribute('aria-current');
      selected?.setAttribute('aria-current','location');
      activeLink = selected;
    }
    if (!enhanced) return;
    for (const scrub of manual) scrub(y);
    if (pinned) {
      const {height} = geometry.get(opening);
      const progress = y/(height-stageH);
      if (actions.inert !== (progress > .24)) actions.inert = progress > .24;
      if (motion.inert !== (progress > .18)) motion.inert = progress > .18;
    }
    const gallery = geometry.get(projects);
    if (rolling && visible(gallery)) updateProject(gallery.top-y);

    const jobs = geometry.get(work);
    if (visible(jobs)) {
      const p = step(viewH,-jobs.height*.18,jobs.top-y);
      const fan = step(0,jobs.height-viewH*.42,y-jobs.top);
      stack.forEach((img,i)=>{
        const side = i-1;
        const spin = [-11-12*fan,9+12*fan,-5+9*fan][i];
        move(img,`translate3d(${(1-p)*side*65 + [-8-14*fan, 6+14*fan,0][i]}%,${(1-p)*(48+14*i)-fan*(i===2?-8:14)}%,0)
          rotate(${spin + (1-p)*side*20}deg) scaleX(${1-(1-p)*Math.abs(side)*.16})`);
      });
    }
    const study = geometry.get(school);
    if (visible(study)) {
      const p = step(viewH,0,study.top-y);
      const spread = step(viewH,-study.height,study.top-y);
      move(photos[0],`translate(-${(1-p)*74}%,${(1-p)*37}%) rotate(${-15+spread*18}deg)`);
      move(photos[1],`translate(${(1-p)*65}%,${(1-p)*85 - spread*16}%) rotate(${21-spread*23}deg)`);
    }
    const shot = geometry.get(keynote);
    if (visible(shot)) {
      const zoom = step(viewH,0,shot.top-y);
      const travel = step(viewH,-shot.height,shot.top-y);
      move(keynote,`scale(${.84+.16*zoom})`);
      move(speech,`scale(${1.33-zoom*.22}) translateY(${(travel-.46)*9}%)`);
    }
    const end = geometry.get(footer);
    if (visible(end)) footer.style.setProperty('--rise',(39-24*step(viewH,0,end.top-y))+'%');
  }

  function queue() {
    if (!pending) pending = requestAnimationFrame(paint);
  }
  function choose(index) {
    if (index < 0 || index >= slides.length || !rolling) return;
    scrollTo({top: geometry.get(projects).top + railH*index/(slides.length-1), behavior:'smooth'});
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
      queue();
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
  // The browser bar on mobile can resize the visual viewport throughout a swipe.
  // Only resize the scenes when the CSS viewport they use changes size.
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (viewport.clientHeight!==viewH || viewport.clientWidth!==viewW) layout();
    }).observe(viewport);
    const content = new ResizeObserver(invalidate);
    for (const node of sections) content.observe(node);
  } else {
    addEventListener('resize',layout);
  }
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
  // Don't read the transformed card's bounding box on every pointer event.
  for (const art of all('.art')) {
    let box;
    art.addEventListener('pointerenter', e => {
      if (enhanced && e.pointerType === 'mouse') box = art.getBoundingClientRect();
    });
    art.addEventListener('pointermove', e => {
      if (!enhanced || !box || e.pointerType !== 'mouse') return;
      art.style.setProperty('--rx', (4 - 8*clamp((e.clientY-box.top)/box.height))+'deg');
      art.style.setProperty('--ry', (-5 + 10*clamp((e.clientX-box.left)/box.width))+'deg');
    });
    art.addEventListener('pointerleave', () => {box = null; art.removeAttribute('style')});
  }
  const roles = all('.roles details'), expand = one('.all-roles');
  expand.onclick = () => {
    const open = roles.some(el => !el.open);
    roles.forEach(el => {el.open = open});
  };
  for (const role of roles) role.ontoggle = () => {
    expand.textContent = roles.every(el=>el.open) ? 'Collapse all' : 'Expand all';
    invalidate();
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
    invalidate();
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

})();

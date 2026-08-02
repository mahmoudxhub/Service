(() => {
  'use strict';

  /* =========================================================
     Countdown Timer — cinematic reveal
     Phase 1: starts at 5 hours and rushes down (eased) over ~6s
     Phase 2: settles at 10 seconds, then ticks down for real (1s/tick)
     Phase 3: reveals "Coming Soon" under the counter
  ========================================================= */
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const comingSoonEl = document.getElementById('comingSoon');

  const START_SECONDS = 5 * 60 * 60; // 5 hours
  const SETTLE_SECONDS = 10;         // where the fast phase lands
  const FAST_DURATION_MS = 6000;     // ~6s rush, feels fast without being jarring

  function pad(n){ return String(Math.max(0, n)).padStart(2, '0'); }

  function renderTime(totalSeconds){
    const s = Math.max(0, Math.round(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    hoursEl.textContent = pad(h);
    minutesEl.textContent = pad(m);
    secondsEl.textContent = pad(sec);
  }

  // ease-out cubic — fast at first, smoothly decelerating into the settle point
  function easeOutCubic(p){ return 1 - Math.pow(1 - p, 3); }

  let fastStart = null;
  function runFastPhase(timestamp){
    if (fastStart === null) fastStart = timestamp;
    const elapsed = timestamp - fastStart;
    const progress = Math.min(elapsed / FAST_DURATION_MS, 1);
    const eased = easeOutCubic(progress);
    const current = START_SECONDS - (START_SECONDS - SETTLE_SECONDS) * eased;

    renderTime(current);

    if (progress < 1){
      requestAnimationFrame(runFastPhase);
    } else {
      renderTime(SETTLE_SECONDS);
      setTimeout(runSlowPhase, 250); // tiny beat before the real tick begins
    }
  }

  function runSlowPhase(){
    let remaining = SETTLE_SECONDS;
    const tick = setInterval(() => {
      remaining -= 1;
      renderTime(remaining);
      if (remaining <= 0){
        clearInterval(tick);
        revealComingSoon();
      }
    }, 1000);
  }

  function revealComingSoon(){
    comingSoonEl.textContent = 'Coming Soon';
    requestAnimationFrame(() => comingSoonEl.classList.add('show'));
    setTimeout(runStatusUpdateSequence, 900);
  }

  renderTime(START_SECONDS);
  requestAnimationFrame(runFastPhase);

  /* =========================================================
     Sequential status-panel update animation
     Runs top to bottom: each item shows a loading spinner for
     ~3-4s, then flips to a green "Updated" state, then the
     next item begins.
  ========================================================= */
  function setLoadingBadge(badge){
    badge.className = 'status-badge badge-loading';
    badge.innerHTML = '<i class="spinner-ring"></i>Updating...';
  }

  function setUpdatedBadge(badge){
    badge.className = 'status-badge badge-updated';
    badge.innerHTML = '<i class="pulse-dot"></i>Updated';
  }

  function flashRow(item){
    item.classList.add('flash');
    setTimeout(() => item.classList.remove('flash'), 700);
  }

  function runStatusUpdateSequence(){
    const items = Array.from(document.querySelectorAll('.status-item'));
    let index = 0;

    function processNext(){
      if (index >= items.length) return;

      const item = items[index];
      const badge = item.querySelector('.status-badge');

      setLoadingBadge(badge);
      flashRow(item);

      const loadDuration = 3000 + Math.random() * 1000; // 3–4s per item

      setTimeout(() => {
        setUpdatedBadge(badge);
        flashRow(item);
        index += 1;
        setTimeout(processNext, 400);
      }, loadDuration);
    }

    processNext();
  }

  /* =========================================================
     "Refreshed Xs ago" live label
  ========================================================= */
  const refreshLabel = document.getElementById('refresh-label');
  let secondsSinceRefresh = 0;

  function updateRefreshLabel(){
    secondsSinceRefresh += 1;
    if (secondsSinceRefresh < 60){
      refreshLabel.textContent = `live · refreshed ${secondsSinceRefresh}s ago`;
    } else {
      const mins = Math.floor(secondsSinceRefresh / 60);
      refreshLabel.textContent = `live · refreshed ${mins}m ago`;
    }
  }
  setInterval(updateRefreshLabel, 1000);

  // Simulate an occasional live re-check to keep the panel feeling alive
  setInterval(() => {
    secondsSinceRefresh = 0;
    refreshLabel.textContent = 'live · refreshed just now';
  }, 45000);

  /* =========================================================
     Ambient particle network background (canvas)
  ========================================================= */
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');

  let width, height, dpr;
  let particles = [];

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CONFIG = {
    baseDensity: 1 / 14000, // particles per pixel^2
    maxParticles: 90,
    linkDistance: 130,
    speed: 0.18,
    colorA: '79, 216, 255',
    colorB: '109, 139, 255'
  };

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles(){
    const count = Math.min(
      CONFIG.maxParticles,
      Math.floor(width * height * CONFIG.baseDensity)
    );
    particles = new Array(count).fill(null).map(() => createParticle());
  }

  function createParticle(){
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * CONFIG.speed * (0.4 + Math.random()),
      vy: Math.sin(angle) * CONFIG.speed * (0.4 + Math.random()),
      r: 1 + Math.random() * 1.6,
      hue: Math.random() > 0.5 ? CONFIG.colorA : CONFIG.colorB,
      twinkle: Math.random() * Math.PI * 2
    };
  }

  function step(){
    ctx.clearRect(0, 0, width, height);

    // update + draw particles
    for (const p of particles){
      p.x += p.vx;
      p.y += p.vy;
      p.twinkle += 0.02;

      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;

      const alpha = 0.35 + Math.sin(p.twinkle) * 0.2;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.hue}, ${alpha.toFixed(2)})`;
      ctx.fill();
    }

    // draw connecting lines between nearby particles
    for (let i = 0; i < particles.length; i++){
      for (let j = i + 1; j < particles.length; j++){
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONFIG.linkDistance){
          const opacity = (1 - dist / CONFIG.linkDistance) * 0.14;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(79, 216, 255, ${opacity.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    if (!prefersReducedMotion){
      requestAnimationFrame(step);
    }
  }

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resize, 150);
  });

  resize();

  if (!prefersReducedMotion){
    requestAnimationFrame(step);
  } else {
    // draw a single static frame
    step();
  }
})();
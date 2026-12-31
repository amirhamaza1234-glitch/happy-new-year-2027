/* ==========================================================================
   Happy New Year 2027 — Interactive 3D Experience Script
   Real-time IST countdown (UTC+05:30), auto-transition to Page 3 at midnight,
   canvas stars, 3D-shaded hearts, balloons, colorful confetti, fireworks,
   3D pointer tilt, and optional Web Audio music-box melody.
   ========================================================================== */

(() => {
  'use strict';

  // Exact Indian Standard Time (IST, UTC+05:30) target timestamp
  const TARGET_TIME = new Date('2027-01-01T00:00:00+05:30').getTime();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const openedAfterMidnight = Date.now() >= TARGET_TIME;

  /* ------------------------------------------------------------------------
     1. Page Routing & Smooth Transitions (3 Pages + Hash Sync)
     ------------------------------------------------------------------------ */
  const stepDots = Array.from(document.querySelectorAll('.step-dot'));
  const pageHashes = { 1: '#welcome', 2: '#countdown', 3: '#2027' };
  let currentPage = 1;
  let isTransitioning = false;
  let autoRedirectTimer = null;
  let celebrationStarted = false;

  function resolvePageFromHash() {
    const h = window.location.hash.toLowerCase();
    if (h === '#countdown' || h === '#memories' || h === '#page-2') return 2;
    if (h === '#2027' || h === '#new-year' || h === '#page-3') return 3;
    return 1;
  }

  function updateNavDots(pageNum) {
    stepDots.forEach((dot) => {
      const target = Number(dot.dataset.goto);
      const active = target === pageNum;
      dot.classList.toggle('is-active', active);
      if (active) {
        dot.setAttribute('aria-current', 'page');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
  }

  function cancelAutoRedirect() {
    if (autoRedirectTimer) {
      window.clearTimeout(autoRedirectTimer);
      autoRedirectTimer = null;
    }
  }

  function enterCelebrationMode() {
    if (celebrationStarted) {
      launchCelebrationSalvo(3);
      return;
    }
    celebrationStarted = true;
    seedBalloons();
    seedConfetti();
    launchCelebrationSalvo(5);
  }

  function isUnlocked() {
    return Date.now() >= TARGET_TIME;
  }

  function updateUnlockUI() {
    const dot3 = stepDots.find((d) => Number(d.dataset.goto) === 3);
    if (!dot3) return;
    const unlocked = isUnlocked();
    dot3.classList.toggle('is-locked', !unlocked);
    if (unlocked) {
      dot3.removeAttribute('aria-disabled');
      dot3.setAttribute('aria-label', 'Page 3: 2027');
    } else {
      dot3.setAttribute('aria-disabled', 'true');
      dot3.setAttribute('aria-label', 'Page 3: 2027 (unlocks at midnight IST)');
    }
  }

  function goToPage(targetNum, { pushHash = true, manual = true } = {}) {
    if (manual) cancelAutoRedirect();
    const num = Math.max(1, Math.min(3, Number(targetNum)));

    // Strictly lock Page 3 until 12:00:00 AM IST on Jan 1, 2027
    if (num === 3 && !isUnlocked()) {
      showToast('Unlocks automatically at 12:00 AM IST on Jan 1, 2027 ✨');
      return;
    }

    if (num === currentPage || isTransitioning) return;

    isTransitioning = true;
    const fromPage = document.getElementById(`page-${currentPage}`);
    const toPage = document.getElementById(`page-${num}`);

    currentPage = num;
    document.body.dataset.page = String(num);
    updateNavDots(num);

    if (pushHash && pageHashes[num]) {
      history.replaceState(null, '', pageHashes[num]);
    }

    if (fromPage) {
      fromPage.classList.remove('is-active');
      fromPage.classList.add('is-leaving');
    }

    window.setTimeout(() => {
      if (fromPage) {
        fromPage.hidden = true;
        fromPage.classList.remove('is-leaving');
      }

      if (toPage) {
        toPage.hidden = false;
        window.scrollTo(0, 0);
        // Force reflow so smooth entrance animations replay cleanly
        void toPage.offsetWidth;
        toPage.classList.add('is-active');
      }

      if (num === 3) {
        enterCelebrationMode();
      } else if (num === 2) {
        spawnSparkleBurst(width * 0.5, height * 0.45, 22, '#ff9ec4');
        updateCountdown();
      }

      isTransitioning = false;
    }, prefersReducedMotion ? 100 : 380);
  }

  // Bind navigation dots & buttons
  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => goToPage(el.dataset.goto));
  });

  // Welcome CTA button adapts cleanly if already past midnight
  const welcomeCta = document.getElementById('welcome-cta');
  const welcomeCtaText = document.getElementById('welcome-cta-text');
  const welcomeHint = document.getElementById('welcome-hint');

  if (openedAfterMidnight) {
    if (welcomeCtaText) welcomeCtaText.textContent = 'Open Your 2027 Surprise';
    if (welcomeHint) welcomeHint.textContent = 'It’s 2027! Taking you straight to your celebration… ✨';
  }

  if (welcomeCta) {
    welcomeCta.addEventListener('click', () => {
      const target = Date.now() >= TARGET_TIME ? 3 : 2;
      goToPage(target);
    });
  }

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      if (currentPage === 1) goToPage(2);
      else if (currentPage === 2 && isUnlocked()) goToPage(3);
    }
    if (e.key === 'ArrowLeft' && currentPage > 1) goToPage(currentPage - 1);
  });

  // Always open on Welcome (Page 1) first!
  // Before midnight IST, block direct #2027 hash access.
  let initialPage = resolvePageFromHash();
  if (initialPage === 3 && !isUnlocked()) {
    initialPage = 1;
    history.replaceState(null, '', pageHashes[1]);
  }
  // If user opens without a hash, always start on Page 1 (Welcome).
  if (!window.location.hash) {
    initialPage = 1;
  }
  updateUnlockUI();
  if (initialPage !== 1) {
    const p1 = document.getElementById('page-1');
    p1.classList.remove('is-active');
    p1.hidden = true;
    const startEl = document.getElementById(`page-${initialPage}`);
    startEl.hidden = false;
    startEl.classList.add('is-active');
    currentPage = initialPage;
    document.body.dataset.page = String(initialPage);
    updateNavDots(initialPage);
  }

  window.addEventListener('hashchange', () => {
    goToPage(resolvePageFromHash(), { pushHash: false });
  });

  /* ------------------------------------------------------------------------
     2. Subtle Toast Notification
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3000);
  }

  /* ------------------------------------------------------------------------
     3. Interactive 3D Pointer Tilt
     ------------------------------------------------------------------------ */
  const tiltCards = Array.from(document.querySelectorAll('.tilt-card'));
  const year3d = document.getElementById('year-3d');
  const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };

  function updateTiltFromPointer(clientX, clientY) {
    pointer.targetX = Math.max(0, Math.min(1, clientX / Math.max(1, window.innerWidth)));
    pointer.targetY = Math.max(0, Math.min(1, clientY / Math.max(1, window.innerHeight)));

    if (prefersReducedMotion) return;

    tiltCards.forEach((card) => {
      if (card.closest('.page')?.hidden) return;
      const rect = card.getBoundingClientRect();
      const maxTilt = Number(card.dataset.tiltMax || 9);
      const nx = (clientX - rect.left) / Math.max(1, rect.width);
      const ny = (clientY - rect.top) / Math.max(1, rect.height);
      const clampedX = Math.max(-0.4, Math.min(1.4, nx));
      const clampedY = Math.max(-0.4, Math.min(1.4, ny));
      const rx = (0.5 - clampedY) * maxTilt * 1.4;
      const ry = (clampedX - 0.5) * maxTilt * 1.4;
      card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
    });

    if (year3d && currentPage === 3) {
      const yrx = (0.5 - pointer.targetY) * 20;
      const yry = (pointer.targetX - 0.5) * 24;
      year3d.style.setProperty('--yrx', `${yrx.toFixed(2)}deg`);
      year3d.style.setProperty('--yry', `${yry.toFixed(2)}deg`);
    }
  }

  window.addEventListener('pointermove', (e) => {
    updateTiltFromPointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    tiltCards.forEach((card) => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  // Tap anywhere on empty sky for stardust / fireworks
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input, form')) return;
    if (currentPage === 3) {
      launchFirework(e.clientX, e.clientY);
    } else {
      spawnSparkleBurst(e.clientX, e.clientY, 22);
    }
  });

  /* ------------------------------------------------------------------------
     4. Page 2: Real-Time IST Countdown (new Date("2027-01-01T00:00:00+05:30"))
     ------------------------------------------------------------------------ */
  const cdWrap = document.getElementById('countdown-3d');
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');
  const finalTenNote = document.getElementById('final-ten-note');

  let prevValues = { d: '', h: '', m: '', s: '' };
  let midnightAutoOpened = false;

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function setDigit(el, value, key) {
    if (!el) return;
    if (prevValues[key] !== value) {
      el.textContent = value;
      if (prevValues[key] !== '' && !prefersReducedMotion) {
        el.classList.remove('is-tick');
        void el.offsetWidth;
        el.classList.add('is-tick');
      }
      prevValues[key] = value;
    }
  }

  function updateCountdown() {
    const remaining = Math.max(0, TARGET_TIME - Date.now());

    const totalSeconds = Math.floor(remaining / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    setDigit(cdDays, pad(days), 'd');
    setDigit(cdHours, pad(hours), 'h');
    setDigit(cdMinutes, pad(minutes), 'm');
    setDigit(cdSeconds, pad(seconds), 's');

    // Last 10 seconds: gentle heartbeat and golden glowing animation
    const inFinalTen = remaining > 0 && remaining <= 10000;
    if (cdWrap) cdWrap.classList.toggle('is-final-ten', inFinalTen);
    if (finalTenNote) finalTenNote.hidden = !inFinalTen;

    // Exactly when countdown reaches zero -> unlock & automatically open Page 3!
    if (remaining === 0 && !midnightAutoOpened) {
      midnightAutoOpened = true;
      updateUnlockUI();
      if (!openedAfterMidnight) {
        // Live midnight moment! Open Page 3 immediately without any click.
        if (currentPage !== 3) {
          goToPage(3, { manual: false });
          showToast('🎊 Happy New Year 2027! 🎊');
        } else {
          enterCelebrationMode();
        }
      }
    }
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  // Recalculate cleanly if tab regains focus or page returns from bfcache
  window.addEventListener('pageshow', updateCountdown);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateCountdown();
  });

  // Fireworks Finale button on Page 3
  const fireworksBtn = document.getElementById('fireworks-btn');
  if (fireworksBtn) {
    fireworksBtn.addEventListener('click', () => {
      launchCelebrationSalvo(5);
      showToast('Happy New Year 2027! 🎊');
    });
  }

  /* ------------------------------------------------------------------------
     5. Optional Soft Music-Box Audio (Web Audio API — zero external files)
     ------------------------------------------------------------------------ */
  const soundToggle = document.getElementById('sound-toggle');
  let audioCtx = null;
  let musicTimer = null;
  let isPlaying = false;
  let noteStep = 0;

  const melody = [
    261.63, 349.23, 349.23, 440.0, 392.0, 349.23, 392.0, 440.0,
    349.23, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0,
    523.25, 587.33, 523.25, 440.0, 392.0, 349.23, 392.0, 440.0,
    293.66, 261.63, 349.23, 440.0, 392.0, 349.23, 0, 0,
  ];

  function playMusicBoxNote(freq) {
    if (!audioCtx || freq === 0) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const shimmer = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, now);

    const shimmerGain = audioCtx.createGain();
    shimmerGain.gain.setValueAtTime(0.018, now);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    shimmer.start(now);
    osc.stop(now + 1.85);
    shimmer.stop(now + 1.85);
  }

  function startMusic() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      showToast('Audio is not supported in this browser');
      return;
    }
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    isPlaying = true;
    soundToggle.setAttribute('aria-pressed', 'true');
    playMusicBoxNote(melody[noteStep++ % melody.length]);
    musicTimer = window.setInterval(() => {
      if (!isPlaying) return;
      playMusicBoxNote(melody[noteStep++ % melody.length]);
    }, 560);
  }

  function stopMusic() {
    isPlaying = false;
    soundToggle.setAttribute('aria-pressed', 'false');
    window.clearInterval(musicTimer);
    musicTimer = null;
  }

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      if (isPlaying) stopMusic();
      else startMusic();
    });
  }

  /* ------------------------------------------------------------------------
     6. Lightweight 3D-Feel Canvas Engine
        - Multi-depth twinkling stars with parallax
        - Soft drifting dust particles
        - Floating 3D-shaded glossy hearts
        - Occasional shooting stars
        - Floating glossy 3D balloons with waving strings (Page 3)
        - Colorful tumbling confetti falling from the top (Page 3)
        - Animated fireworks bursts (Page 3 + sky tap)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const stars = [];
  const particles = [];
  const hearts = [];
  const bursts = [];
  const shootingStars = [];
  const balloons = [];
  const confetti = [];

  const HEART_PALETTES = [
    { core: '#fff5fa', mid: '#ff9ec9', edge: '#c23a7e' },
    { core: '#fff0f7', mid: '#ff7eb9', edge: '#a6266b' },
    { core: '#fff7fc', mid: '#ffc1de', edge: '#d45a98' },
    { core: '#fff9ec', mid: '#ffd8a8', edge: '#d47c8e' },
  ];

  const BALLOON_PALETTES = [
    { hi: '#fff4f9', mid: '#ff85c0', lo: '#b53471' },
    { hi: '#fff7e8', mid: '#ffd08a', lo: '#c47b35' },
    { hi: '#ffedf5', mid: '#ffadd2', lo: '#c45184' },
    { hi: '#ffeef6', mid: '#f759ab', lo: '#9e1068' },
    { hi: '#fff1eb', mid: '#ff9e9e', lo: '#bf4b64' },
  ];

  const CONFETTI_COLORS = ['#ff85c0', '#ffc6e3', '#ffe0a3', '#ffffff', '#ff5ca8', '#ffb8d9', '#ffd6b5'];
  const FIREWORK_COLORS = ['#ff85c0', '#ffc6e3', '#ffe0a3', '#ffffff', '#ff5ca8', '#ffb899', '#ffd1e8'];

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbientScene() {
    stars.length = 0;
    particles.length = 0;
    hearts.length = 0;

    const starCount = Math.min(130, Math.floor((width * height) / 9500));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.8 + 0.4,
        depth: Math.random() * 0.85 + 0.15,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008,
        tint: Math.random() < 0.25 ? '#ffe0a3' : Math.random() < 0.58 ? '#ffc6e3' : '#ffffff',
      });
    }

    const dustCount = Math.min(46, Math.floor((width * height) / 26000));
    for (let i = 0; i < dustCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.4 + 0.9,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(Math.random() * 0.35 + 0.1),
        alpha: Math.random() * 0.45 + 0.18,
        color: Math.random() < 0.3 ? '#ffe0a3' : Math.random() < 0.65 ? '#ffadd2' : '#ff7eb9',
      });
    }

    const heartCount = width < 640 ? 9 : 15;
    for (let i = 0; i < heartCount; i++) {
      const depth = Math.random() * 0.75 + 0.28;
      hearts.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: (11 + Math.random() * 13) * depth,
        depth,
        vy: -(0.22 + Math.random() * 0.34) * depth,
        swayAmp: 12 + Math.random() * 18,
        swayFreq: 0.4 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: 0.5 + Math.random() * 0.75,
        palette: HEART_PALETTES[i % HEART_PALETTES.length],
        alpha: 0.38 + depth * 0.42,
      });
    }

    if (currentPage === 3) {
      seedBalloons();
      seedConfetti();
    }
  }

  function seedBalloons() {
    balloons.length = 0;
    const count = width < 640 ? 6 : 10;
    for (let i = 0; i < count; i++) {
      const depth = 0.5 + Math.random() * 0.55;
      balloons.push({
        x: Math.random() * width,
        y: height * (0.2 + Math.random() * 1.1),
        rx: (16 + Math.random() * 11) * depth,
        ry: (21 + Math.random() * 13) * depth,
        vy: -(0.45 + Math.random() * 0.45) * depth,
        swayAmp: 14 + Math.random() * 16,
        swayFreq: 0.45 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        stringLen: (44 + Math.random() * 24) * depth,
        palette: BALLOON_PALETTES[i % BALLOON_PALETTES.length],
        alpha: 0.65 + depth * 0.25,
      });
    }
  }

  function seedConfetti() {
    confetti.length = 0;
    const count = width < 640 ? 48 : 88;
    for (let i = 0; i < count; i++) {
      confetti.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.85 - height * 0.55,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 1.15 + Math.random() * 1.65,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.08,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 2 + Math.random() * 3.2,
        swayFreq: 0.8 + Math.random() * 1.2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        alpha: 0.72 + Math.random() * 0.26,
      });
    }
  }

  function drawHeartPath(c, size) {
    c.beginPath();
    const topCurve = size * 0.3;
    c.moveTo(0, topCurve);
    c.bezierCurveTo(0, 0, -size, 0, -size, topCurve);
    c.bezierCurveTo(-size, size * 0.8, 0, size * 1.08, 0, size * 1.38);
    c.bezierCurveTo(0, size * 1.08, size, size * 0.8, size, topCurve);
    c.bezierCurveTo(size, 0, 0, 0, 0, topCurve);
    c.closePath();
  }

  function draw3DHeart(h, time) {
    const px = (pointer.x - 0.5) * -32 * h.depth;
    const py = (pointer.y - 0.5) * -22 * h.depth;
    const x = h.x + Math.sin(time * h.swayFreq + h.phase) * h.swayAmp + px;
    const y = h.y + py;
    const spinCos = Math.cos(time * h.spinSpeed + h.spin);
    const scaleX = Math.max(0.28, Math.abs(spinCos));
    const tilt = Math.sin(time * h.swayFreq * 0.8 + h.phase) * 0.22;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scaleX, 1);
    ctx.translate(0, -h.size * 0.55);
    ctx.globalAlpha = h.alpha;
    ctx.shadowColor = h.palette.mid;
    ctx.shadowBlur = 16 * h.depth;

    const grad = ctx.createRadialGradient(-h.size * 0.32, h.size * 0.22, h.size * 0.08, 0, h.size * 0.55, h.size * 1.25);
    grad.addColorStop(0, h.palette.core);
    grad.addColorStop(0.45, h.palette.mid);
    grad.addColorStop(1, h.palette.edge);

    drawHeartPath(ctx, h.size);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(-h.size * 0.36, h.size * 0.32, h.size * 0.18, h.size * 0.09, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
    ctx.restore();
  }

  function drawBalloon(b, time) {
    const x = b.x + Math.sin(time * b.swayFreq + b.phase) * b.swayAmp;
    const y = b.y;
    const sway = Math.sin(time * b.swayFreq * 1.4 + b.phase) * 8;

    ctx.save();
    ctx.globalAlpha = b.alpha;
    ctx.translate(x, y);

    // Waving string
    ctx.strokeStyle = 'rgba(255, 240, 214, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, b.ry + 4);
    ctx.quadraticCurveTo(sway, b.ry + b.stringLen * 0.5, -sway * 0.6, b.ry + b.stringLen);
    ctx.stroke();

    // Knot
    ctx.fillStyle = b.palette.lo;
    ctx.beginPath();
    ctx.moveTo(-4, b.ry + 4);
    ctx.lineTo(4, b.ry + 4);
    ctx.lineTo(0, b.ry - 2);
    ctx.closePath();
    ctx.fill();

    // Glossy 3D balloon body
    const grad = ctx.createRadialGradient(-b.rx * 0.35, -b.ry * 0.35, b.rx * 0.12, 0, 0, b.ry * 1.15);
    grad.addColorStop(0, b.palette.hi);
    grad.addColorStop(0.45, b.palette.mid);
    grad.addColorStop(1, b.palette.lo);

    ctx.shadowColor = b.palette.mid;
    ctx.shadowBlur = 14;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-b.rx * 0.36, -b.ry * 0.34, b.rx * 0.22, b.ry * 0.14, -0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function spawnSparkleBurst(x, y, count = 20, forcedColor = null) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 1.2 + Math.random() * 3.4;
      const color = forcedColor || FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      bursts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.035,
        friction: 0.96,
        life: 1,
        decay: 0.016 + Math.random() * 0.016,
        r: 1.6 + Math.random() * 2.2,
        color,
        isHeart: Math.random() < 0.18,
      });
    }
  }

  function launchFirework(x, y) {
    const colorA = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const colorB = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const count = prefersReducedMotion ? 16 : 44;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const speed = 1.4 + Math.random() * 4.9;
      bursts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.048,
        friction: 0.965,
        life: 1,
        decay: 0.011 + Math.random() * 0.012,
        r: 1.8 + Math.random() * 2.4,
        color: i % 2 === 0 ? colorA : colorB,
        isHeart: i % 9 === 0,
      });
    }
  }

  function launchCelebrationSalvo(count = 4) {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const fx = width * (0.16 + Math.random() * 0.68);
        const fy = height * (0.14 + Math.random() * 0.34);
        launchFirework(fx, fy);
      }, i * 320);
    }
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * width * 0.7,
      y: Math.random() * height * 0.35,
      vx: 7 + Math.random() * 5,
      vy: 3.2 + Math.random() * 2.2,
      len: 75 + Math.random() * 55,
      life: 1,
    });
  }

  let lastFrame = performance.now();
  let shootingCooldown = 4.5;
  let autoFireworkCooldown = 2.0;

  function render(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = now * 0.001;

    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    ctx.clearRect(0, 0, width, height);

    // 1. Twinkling parallax stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.42 + 0.58 * Math.sin(t * s.speed * 60 + s.phase);
      const px = (pointer.x - 0.5) * -22 * s.depth;
      const py = (pointer.y - 0.5) * -16 * s.depth;
      ctx.save();
      ctx.globalAlpha = twinkle * (0.45 + s.depth * 0.55);
      ctx.fillStyle = s.tint;
      ctx.shadowColor = s.tint;
      ctx.shadowBlur = s.r > 1.3 ? 8 : 3;
      ctx.beginPath();
      ctx.arc(s.x + px, s.y + py, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Soft drifting stardust particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!prefersReducedMotion) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Occasional shooting stars
    if (!prefersReducedMotion) {
      shootingCooldown -= dt;
      if (shootingCooldown <= 0) {
        spawnShootingStar();
        shootingCooldown = 5.5 + Math.random() * 6.5;
      }
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life -= dt * 0.85;
      if (st.life <= 0) { shootingStars.splice(i, 1); continue; }
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.vx * (st.len / 7), st.y - st.vy * (st.len / 7));
      grad.addColorStop(0, `rgba(255, 250, 232, ${st.life})`);
      grad.addColorStop(1, 'rgba(201, 171, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * (st.len / 7), st.y - st.vy * (st.len / 7));
      ctx.stroke();
    }

    // 4. Floating 3D-shaded hearts
    for (let i = 0; i < hearts.length; i++) {
      const h = hearts[i];
      if (!prefersReducedMotion) {
        h.y += h.vy;
        if (h.y < -h.size * 2.5) {
          h.y = height + h.size * 2.2;
          h.x = Math.random() * width;
        }
      }
      draw3DHeart(h, t);
    }

    // 5. Page 3 celebration: balloons, falling colorful confetti, and ambient fireworks
    if (currentPage === 3) {
      for (let i = 0; i < balloons.length; i++) {
        const b = balloons[i];
        if (!prefersReducedMotion) {
          b.y += b.vy;
          if (b.y < -b.ry - b.stringLen - 20) {
            b.y = height + b.ry + 30;
            b.x = Math.random() * width;
          }
        }
        drawBalloon(b, t);
      }

      for (let i = 0; i < confetti.length; i++) {
        const c = confetti[i];
        if (!prefersReducedMotion) {
          c.y += c.vy;
          c.x += c.vx + Math.sin(t * c.swayFreq + c.flipPhase) * 0.45;
          c.rot += c.rotSpeed;
          if (c.y > height + 20) {
            c.y = -20 - Math.random() * 60;
            c.x = Math.random() * width;
          }
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.max(0.2, Math.abs(Math.cos(t * c.flipSpeed + c.flipPhase))));
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        autoFireworkCooldown -= dt;
        if (autoFireworkCooldown <= 0) {
          launchFirework(width * (0.12 + Math.random() * 0.76), height * (0.12 + Math.random() * 0.34));
          autoFireworkCooldown = 2.0 + Math.random() * 2.2;
        }
      }
    }

    // 6. Interactive sparkles & firework particles
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.vx *= b.friction;
      b.vy = b.vy * b.friction + b.gravity;
      b.x += b.vx;
      b.y += b.vy;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      if (b.isHeart) {
        ctx.translate(b.x, b.y);
        drawHeartPath(ctx, b.r * 1.45);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    window.requestAnimationFrame(render);
  }

  resizeCanvas();
  initAmbientScene();
  window.addEventListener('resize', () => {
    resizeCanvas();
    initAmbientScene();
  });

  // If opened fresh after midnight IST on the Welcome screen, automatically
  // transition to Page 3 after a brief welcome moment.
  if (openedAfterMidnight && initialPage === 1) {
    autoRedirectTimer = window.setTimeout(() => {
      goToPage(3, { manual: false });
    }, 3200);
  } else if (initialPage === 3) {
    enterCelebrationMode();
  }

  window.requestAnimationFrame(render);
})();

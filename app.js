(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const TAU = Math.PI * 2;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const body = document.body;
  const cover = $('#cover');
  const wish = $('#wish');
  const openGift = $('#openGift');
  const soundToggle = $('#soundToggle');
  const soundLabel = $('.sound-label', soundToggle);
  const cakeStage = $('#cakeStage');
  const cakeTip = $('#cakeTip');
  const wishBubble = $('#wishBubble');
  const resetCandles = $('#resetCandles');
  const fireworksBtn = $('#fireworksBtn');
  const fireworksStatus = $('#fireworksStatus');
  const coverYear = $('#coverYear');

  coverYear.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
   * Floating petals and stars
   * ---------------------------------------------------------------------- */
  const petalBox = $('#petals');
  if (!reduceMotion) {
    const glyphs = ['✿', '❀', '♥', '✦', '❁'];
    const colors = [
      'rgba(255, 186, 213, 0.74)',
      'rgba(255, 222, 167, 0.64)',
      'rgba(224, 198, 255, 0.54)',
      'rgba(255, 213, 204, 0.62)',
    ];
    for (let i = 0; i < 16; i += 1) {
      const petal = document.createElement('span');
      const duration = rand(15, 28);
      petal.className = 'petal';
      petal.textContent = pick(glyphs);
      petal.style.setProperty('--x', `${rand(-3, 103)}%`);
      petal.style.setProperty('--size', `${rand(10, 22)}px`);
      petal.style.setProperty('--duration', `${duration}s`);
      petal.style.setProperty('--delay', `-${rand(0, duration)}s`);
      petal.style.setProperty('--drift', `${rand(-90, 90)}px`);
      petal.style.setProperty('--spin', `${rand(-330, 330)}deg`);
      petal.style.setProperty('--color', pick(colors));
      petalBox.appendChild(petal);
    }
  }

  /* ------------------------------------------------------------------------
   * Fullscreen canvas: confetti + fireworks
   * ---------------------------------------------------------------------- */
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = 1;
  let particles = [];
  let running = false;
  let lastFrame = 0;

  const confettiColors = ['#ffd77a', '#ff9dbd', '#ffe3d6', '#fff4d7', '#ef6e9f', '#d8b4fe', '#ffbe76'];
  const fireworkPalettes = [
    ['#ffd77a', '#ffeab5', '#ffb86b', '#fff3d0'],
    ['#ff9cc4', '#ffd3e6', '#c7a6ff', '#fff0fb'],
    ['#a5f3fc', '#bbf7d0', '#fef08a', '#ffffff'],
    ['#ff8baf', '#ffd28e', '#ffe7bb', '#ffc7dd'],
  ];

  function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  function frame(now) {
    const dt = Math.min(2.5, Math.max(0.3, (now - lastFrame) / 16.667));
    lastFrame = now;
    ctx.clearRect(0, 0, W, H);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.px = p.x;
      p.py = p.y;
      p.vx *= Math.pow(p.drag, dt);
      p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.rotation += p.spin * dt;

      if (p.life <= 0 || p.y > H + 70 || p.x < -90 || p.x > W + 90) {
        particles.splice(i, 1);
        continue;
      }

      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));

      if (p.kind === 'confetti') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha * 1.8);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64);
        }
        ctx.restore();
      } else {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * (0.45 + alpha * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (particles.length) {
      window.requestAnimationFrame(frame);
    } else {
      running = false;
      lastFrame = 0;
      ctx.clearRect(0, 0, W, H);
    }
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastFrame = performance.now();
    window.requestAnimationFrame(frame);
  }

  function spawnConfetti(x, y, count = 70, power = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + rand(-1.12, 1.12);
      const speed = rand(3.4, 11.5) * power;
      const life = rand(82, 165);
      particles.push({
        kind: 'confetti',
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed + rand(-1.4, 1.4),
        vy: Math.sin(angle) * speed,
        gravity: 0.19,
        drag: 0.984,
        life,
        maxLife: life,
        size: rand(5, 12),
        color: pick(confettiColors),
        round: Math.random() < 0.35,
        rotation: rand(0, TAU),
        spin: rand(-0.24, 0.24),
      });
    }
    startLoop();
  }

  function burstFirework(x, y, palette, count = 68) {
    for (let i = 0; i < count; i += 1) {
      const angle = rand(0, TAU);
      const speed = Math.random() < 0.72 ? rand(3.8, 8.4) : rand(0.7, 4.2);
      const life = rand(38, 78);
      particles.push({
        kind: 'spark',
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.052,
        drag: 0.965,
        life,
        maxLife: life,
        size: rand(1.5, 3),
        color: pick(palette),
        rotation: 0,
        spin: 0,
      });
    }
    startLoop();
  }

  function fireworksShow(quick = false) {
    const shots = quick
      ? [
          [0.5, 0.28],
          [0.25, 0.23],
          [0.74, 0.34],
        ]
      : [
          [0.5, 0.24],
          [0.22, 0.3],
          [0.78, 0.27],
          [0.36, 0.42],
          [0.67, 0.45],
        ];
    shots.forEach(([rx, ry], i) => {
      window.setTimeout(() => {
        const x = W * rx;
        const y = H * ry;
        burstFirework(x, y, fireworkPalettes[i % fireworkPalettes.length], quick ? 55 : 72);
        if (i % 2 === 0) spawnConfetti(x, y, 16, 0.5);
      }, i * (quick ? 330 : 430));
    });
  }

  /* ------------------------------------------------------------------------
   * Open the gift
   * ---------------------------------------------------------------------- */
  let opened = false;

  function openCard() {
    if (opened) return;
    opened = true;

    cover.classList.add('is-leaving');
    cover.setAttribute('aria-hidden', 'true');
    cover.inert = true;

    body.classList.remove('is-locked');
    body.classList.add('is-open');
    wish.inert = false;
    wish.removeAttribute('aria-hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });

    startMusic();

    if (!reduceMotion) {
      window.setTimeout(() => spawnConfetti(W / 2, H * 0.48, 100, 1), 420);
    }

    window.setTimeout(() => {
      wish.setAttribute('tabindex', '-1');
      wish.focus({ preventScroll: true });
    }, 850);
  }

  openGift.addEventListener('click', openCard);

  /* ------------------------------------------------------------------------
   * Candle wish interaction
   * ---------------------------------------------------------------------- */
  const candles = $$('.candle');
  let outCount = 0;

  function candlesRemainText() {
    if (outCount === 1) return '烛光听见了第一个愿望，还有 2 支蜡烛。';
    if (outCount === 2) return '还有最后 1 支蜡烛，慢慢许愿。';
    return '三支蜡烛都吹灭了，愿望已经收好。';
  }

  candles.forEach((candle, index) => {
    candle.addEventListener('click', () => {
      if (candle.classList.contains('is-out')) return;

      candle.classList.add('is-out');
      candle.disabled = true;
      candle.setAttribute('aria-pressed', 'true');
      candle.setAttribute('aria-label', `第 ${index + 1} 支蜡烛已吹灭`);
      outCount += 1;
      cakeTip.textContent = candlesRemainText();

      if (outCount === candles.length) {
        wishBubble.classList.add('show');
        resetCandles.hidden = false;
        const rect = cakeStage.getBoundingClientRect();
        window.setTimeout(() => {
          if (!reduceMotion) {
            spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height * 0.28, 85, 1.05);
          }
        }, 80);
        window.setTimeout(() => fireworksShow(true), 520);
      }
    });
  });

  resetCandles.addEventListener('click', () => {
    outCount = 0;
    candles.forEach((candle, index) => {
      candle.classList.remove('is-out');
      candle.disabled = false;
      candle.setAttribute('aria-pressed', 'false');
      candle.setAttribute('aria-label', `吹灭第 ${index + 1} 支蜡烛`);
    });
    wishBubble.classList.remove('show');
    resetCandles.hidden = true;
    cakeTip.textContent = '烛光已经重新点亮，再许一个愿望吧。';
  });

  /* ------------------------------------------------------------------------
   * Flip the three blessing cards
   * ---------------------------------------------------------------------- */
  $$('.blessing-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
    });
  });

  /* ------------------------------------------------------------------------
   * Fireworks button
   * ---------------------------------------------------------------------- */
  let fireworksCooldown = false;
  fireworksBtn.addEventListener('click', () => {
    if (fireworksCooldown) return;
    fireworksCooldown = true;
    fireworksBtn.disabled = true;
    fireworksStatus.textContent = '烟花已点亮，愿好运与欢喜常伴妈妈左右。';
    fireworksShow(false);
    window.setTimeout(() => {
      fireworksCooldown = false;
      fireworksBtn.disabled = false;
    }, 4200);
  });

  /* ------------------------------------------------------------------------
   * Scroll reveal
   * ---------------------------------------------------------------------- */
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
   * A tiny synthesized music-box version of "Happy Birthday".
   * No audio file or external service is required. Audio starts only after
   * the user taps the gift button, which satisfies mobile autoplay rules.
   * ---------------------------------------------------------------------- */
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  let masterGain = null;
  let musicTimer = null;
  let musicOn = false;
  let activeSources = [];

  const NOTE = {
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
  };

  const MELODY = [
    ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
    ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
    ['G4', 0.5], ['G4', 0.5], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
    ['F5', 0.5], ['F5', 0.5], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2.5],
  ];

  const BEAT = 0.43;

  function updateSoundUi() {
    soundToggle.classList.toggle('is-on', musicOn);
    soundToggle.setAttribute('aria-pressed', String(musicOn));
    soundToggle.setAttribute('aria-label', musicOn ? '关闭生日歌' : '开启生日歌');
    soundLabel.textContent = musicOn ? '音乐开' : '音乐';
  }

  function addSource(oscillator) {
    activeSources.push(oscillator);
    oscillator.onended = () => {
      activeSources = activeSources.filter((source) => source !== oscillator);
    };
  }

  function playBell(frequency, start, duration) {
    const fundamental = audioCtx.createOscillator();
    const tone = audioCtx.createGain();
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(frequency, start);
    tone.gain.setValueAtTime(0.0001, start);
    tone.gain.exponentialRampToValueAtTime(0.092, start + 0.025);
    tone.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.38);
    fundamental.connect(tone);
    tone.connect(masterGain);
    fundamental.start(start);
    fundamental.stop(start + duration + 0.44);
    addSource(fundamental);

    const overtone = audioCtx.createOscillator();
    const overtoneGain = audioCtx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(frequency * 2, start);
    overtoneGain.gain.setValueAtTime(0.0001, start);
    overtoneGain.gain.exponentialRampToValueAtTime(0.018, start + 0.02);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.62 + 0.12);
    overtone.connect(overtoneGain);
    overtoneGain.connect(masterGain);
    overtone.start(start);
    overtone.stop(start + duration + 0.2);
    addSource(overtone);
  }

  function scheduleMelodyLoop() {
    if (!musicOn || !audioCtx) return;
    const start = audioCtx.currentTime + 0.1;
    let cursor = start;
    MELODY.forEach(([note, beats]) => {
      const noteDuration = beats * BEAT;
      playBell(NOTE[note], cursor, Math.max(0.24, noteDuration * 0.8));
      cursor += noteDuration;
    });
    const waitMs = (cursor - start) * 1000 + 2300;
    musicTimer = window.setTimeout(scheduleMelodyLoop, waitMs);
  }

  function startMusic() {
    if (musicOn || !AudioEngine) return;
    try {
      if (!audioCtx) {
        audioCtx = new AudioEngine();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.62;
        masterGain.connect(audioCtx.destination);
      }
      musicOn = true;
      updateSoundUi();
      const begin = () => {
        if (!musicOn) return;
        if (musicTimer) window.clearTimeout(musicTimer);
        scheduleMelodyLoop();
      };
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(begin).catch(() => {
          musicOn = false;
          updateSoundUi();
        });
      } else {
        begin();
      }
    } catch {
      musicOn = false;
      updateSoundUi();
    }
  }

  function stopMusic() {
    musicOn = false;
    window.clearTimeout(musicTimer);
    musicTimer = null;
    activeSources.forEach((source) => {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    });
    activeSources = [];
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      masterGain = null;
    }
    updateSoundUi();
  }

  soundToggle.addEventListener('click', () => {
    if (musicOn) stopMusic();
    else startMusic();
  });

  if (!AudioEngine) {
    soundToggle.hidden = true;
  }
})();

(() => {
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const total = scenes.length;
  let current = 0;
  let autoTimer = null;
  let typeTimer = null;
  let countdownTimer = null;
  let soundOn = false;
  let audioCtx = null;
  let musicInterval = null;
  const poppedSet = new Set();

  const introGate = document.getElementById('introGate');
  const startWithSound = document.getElementById('startWithSound');
  const startSilent = document.getElementById('startSilent');
  const soundToggle = document.getElementById('soundToggle');
  const reelBar = document.getElementById('reelBar');
  const stageEl = document.getElementById('stage');
  const phoneCard = document.querySelector('.phone-card');
  const typedMsg = document.getElementById('typedMsg');
  const chatNote = document.getElementById('chatNote');
  const balloonStage = document.getElementById('balloonStage');
  const popCount = document.getElementById('popCount');
  const wishBox = document.getElementById('wishBox');
  const countdownNum = document.getElementById('countdownNum');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchHint = document.getElementById('scratchHint');
  const vibeStampBadge = document.getElementById('vibeStampBadge');
  const copyHandleBtn = document.getElementById('copyHandleBtn');
  const copyStatus = document.getElementById('copyStatus');
  const confettiBlastBtn = document.getElementById('confettiBlastBtn');
  const replayBtn = document.getElementById('replayBtn');

  const balloons = [
    { color: '#ff8fb1', emoji: '01', wish: 'Someone who listens to you just as gently as you always listen.' },
    { color: '#ffd66b', emoji: '02', wish: 'Zero burnt toast mornings & endless good coffee.' },
    { color: '#b6a6ff', emoji: '03', wish: 'Giggles so loud you forget what was even funny.' },
    { color: '#8be8c9', emoji: '04', wish: 'Dream trips turning into real camera-roll memories.' },
    { color: '#ffb3c6', emoji: '05', wish: 'Lighter shoulders and peace that stays all year.' },
    { color: '#ffe599', emoji: '06', wish: 'Being cared for loudly, gently, and always.' }
  ];

  // ---------- Confetti Canvas ----------
  const canvas = document.getElementById('confettiCanvas');
  const ctx = canvas.getContext('2d');
  let W = 0; let H = 0;
  const bits = [];
  const palette = ['#ff8fb1', '#ffd66b', '#b6a6ff', '#8be8c9', '#f06292', '#fff'];

  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }

  function burstConfetti(cx = W / 2, cy = H / 3, count = 48) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = Math.random() * 8 + 2.5;
      bits.push({
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 3.5,
        w: Math.random() * 10 + 5, h: Math.random() * 6 + 4,
        rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.25,
        color: palette[Math.floor(Math.random() * palette.length)], life: 1
      });
    }
  }

  function tickConfetti() {
    ctx.clearRect(0, 0, W, H);
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.x += b.vx; b.y += b.vy; b.vy += 0.22; b.vx *= 0.99; b.rot += b.vrot; b.life -= 0.0085;
      if (b.life <= 0 || b.y > H + 40) { bits.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = b.life; ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.fillStyle = b.color; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    requestAnimationFrame(tickConfetti);
  }
  window.addEventListener('resize', resize);
  resize();
  tickConfetti();

  // ---------- Kalimba / Marimba Audio ----------
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playPluck(freq, vol = 0.075, dur = 0.42) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(now); osc.stop(now + dur + 0.04);
  }

  function playPopSfx() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(ac.destination);
    osc.start(now); osc.stop(now + 0.16);
  }

  const tune = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 659.25, 783.99, 1046.5, 783.99, 698.46, 659.25, 587.33, 523.25];
  let step = 0;

  function startMusic() {
    soundOn = true;
    soundToggle.classList.add('playing');
    soundToggle.setAttribute('aria-pressed', 'true');
    ensureAudio();
    if (musicInterval) clearInterval(musicInterval);
    musicInterval = setInterval(() => {
      if (!soundOn) return;
      playPluck(tune[step % tune.length], 0.045, 0.36);
      step++;
    }, 380);
  }

  function stopMusic() {
    soundOn = false;
    soundToggle.classList.remove('playing');
    soundToggle.setAttribute('aria-pressed', 'false');
    if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
  }
  soundToggle.addEventListener('click', () => (soundOn ? stopMusic() : startMusic()));

  // ---------- Live Story Reel ----------
  const reelFills = [];
  scenes.forEach(() => {
    const seg = document.createElement('div');
    seg.className = 'reel-seg';
    const fill = document.createElement('span');
    fill.className = 'reel-fill';
    seg.appendChild(fill);
    reelBar.appendChild(seg);
    reelFills.push(fill);
  });

  function updateReel(idx, ms) {
    reelFills.forEach((fill, i) => {
      fill.style.transition = 'none';
      if (i < idx) fill.style.width = '100%';
      else if (i === idx) {
        fill.style.width = '0%';
        void fill.offsetWidth;
        if (ms > 0) { fill.style.transition = `width ${ms}ms linear`; fill.style.width = '100%'; }
        else { fill.style.transition = 'width 0.4s ease'; fill.style.width = '100%'; }
      } else fill.style.width = '0%';
    });
  }

  let scratching = false;
  window.addEventListener('pointermove', (e) => {
    if (scratching) return;
    const dx = (e.clientX / window.innerWidth - 0.5) * -8;
    const dy = (e.clientY / window.innerHeight - 0.5) * -6;
    stageEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });

  // ---------- Balloons ----------
  function buildBalloons() {
    balloonStage.innerHTML = '';
    balloons.forEach((b, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'balloon-btn';
      btn.setAttribute('aria-label', `Pop balloon ${idx + 1}`);
      btn.innerHTML = `<span class="balloon-oval" style="background:${b.color}">${b.emoji}</span><span class="balloon-string"></span>`;
      btn.addEventListener('click', () => {
        if (poppedSet.has(idx)) return;
        poppedSet.add(idx);
        btn.classList.add('popped');
        popCount.textContent = String(poppedSet.size);
        wishBox.textContent = b.wish;
        const r = btn.getBoundingClientRect();
        burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 28);
        if (soundOn) playPopSfx();
        if (poppedSet.size === balloons.length) {
          burstConfetti(W / 2, H / 2, 85);
          clearAuto();
          autoTimer = setTimeout(() => goTo(current + 1), 2400);
        }
      });
      balloonStage.appendChild(btn);
    });
  }
  buildBalloons();

  // ---------- Chat Typing ----------
  function runTyping() {
    clearInterval(typeTimer);
    phoneCard.classList.remove('rejected');
    chatNote.textContent = 'Nope. Refusing to let that leave drafts...';
    const text = 'hny 2027 lasya!! hope u have a good yr';
    let i = 0;
    typedMsg.textContent = '';
    typeTimer = setInterval(() => {
      typedMsg.textContent = text.slice(0, i++);
      if (i > text.length) {
        clearInterval(typeTimer);
        setTimeout(() => {
          phoneCard.classList.add('rejected');
          chatNote.textContent = 'Absolutely not. Let me do it properly!';
          if (soundOn) playPluck(260, 0.08, 0.35);
        }, 900);
      }
    }, 70);
  }

  // ---------- Countdown ----------
  function runCountdown() {
    clearInterval(countdownTimer);
    let n = 3;
    countdownNum.textContent = '3';
    countdownNum.classList.add('pop');
    setTimeout(() => countdownNum.classList.remove('pop'), 320);
    if (soundOn) playPluck(523.25, 0.08, 0.45);
    countdownTimer = setInterval(() => {
      n--;
      if (n <= 0) {
        clearInterval(countdownTimer);
        countdownNum.textContent = '♥';
        burstConfetti(W / 2, H / 2, 65);
        return;
      }
      countdownNum.textContent = String(n);
      countdownNum.classList.add('pop');
      setTimeout(() => countdownNum.classList.remove('pop'), 320);
      if (soundOn) playPluck(n === 2 ? 659.25 : 783.99, 0.08, 0.45);
    }, 2100);
  }

  // ---------- Scratch Foil ----------
  let scratchCtx = null;
  let scratchCleared = false;

  function setupScratch() {
    const size = 340;
    scratchCanvas.width = size;
    scratchCanvas.height = size;
    scratchCanvas.classList.remove('cleared');
    scratchHint.classList.remove('hidden');
    scratchCleared = false;
    scratchCtx = scratchCanvas.getContext('2d');
    const grad = scratchCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ffd66b'); grad.addColorStop(0.5, '#ff8fb1'); grad.addColorStop(1, '#b6a6ff');
    scratchCtx.fillStyle = grad;
    scratchCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
      scratchCtx.fillStyle = 'rgba(255,255,255,0.45)';
      scratchCtx.beginPath();
      scratchCtx.arc(Math.random() * size, Math.random() * size, Math.random() * 4 + 1.5, 0, Math.PI * 2);
      scratchCtx.fill();
    }
    scratchCtx.globalCompositeOperation = 'destination-out';
  }

  function scratchAt(cx, cy) {
    if (scratchCleared || !scratchCtx) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = ((cx - rect.left) / rect.width) * scratchCanvas.width;
    const y = ((cy - rect.top) / rect.height) * scratchCanvas.height;
    scratchCtx.beginPath(); scratchCtx.arc(x, y, 38, 0, Math.PI * 2); scratchCtx.fill();
    scratchHint.classList.add('hidden');
    const imgData = scratchCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    let cleared = 0; const totalPx = imgData.length / 16;
    for (let i = 3; i < imgData.length; i += 16) if (imgData[i] === 0) cleared++;
    if (cleared / totalPx > 0.34) {
      scratchCleared = true;
      scratchCanvas.classList.add('cleared');
      burstConfetti(W * 0.35, H * 0.45, 70);
      if (soundOn) {
        playPluck(523.25, 0.08, 0.5);
        setTimeout(() => playPluck(659.25, 0.08, 0.5), 90);
        setTimeout(() => playPluck(783.99, 0.09, 0.6), 180);
      }
    }
  }

  scratchCanvas.addEventListener('pointerdown', (e) => { scratching = true; scratchAt(e.clientX, e.clientY); });
  window.addEventListener('pointermove', (e) => { if (scratching) scratchAt(e.clientX, e.clientY); });
  window.addEventListener('pointerup', () => (scratching = false));
  setupScratch();

  document.querySelectorAll('.vibe-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.vibe-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      vibeStampBadge.textContent = btn.dataset.vibe;
      vibeStampBadge.classList.remove('hidden');
      burstConfetti(W * 0.4, H * 0.4, 30);
      if (soundOn) playPluck(880, 0.07, 0.4);
    });
  });

  // ---------- Auto-Play Film Engine ----------
  function clearAuto() { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }
  function schedule(ms) { clearAuto(); autoTimer = setTimeout(() => { if (current < total - 1) goTo(current + 1); }, ms); }

  function goTo(idx) {
    clearAuto(); clearInterval(typeTimer); clearInterval(countdownTimer);
    current = Math.max(0, Math.min(total - 1, idx));
    scenes.forEach((sc, i) => sc.classList.toggle('active', i === current));
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const sc = scenes[current];
    const kind = sc.dataset.scene || '';
    const isInteractive = sc.dataset.interactive === 'true';
    const dur = Number(sc.dataset.duration || 0);

    updateReel(current, isInteractive ? 0 : dur);

    if (kind === 'chat') runTyping();
    if (kind === 'countdown') runCountdown();
    if (kind === 'celebrate') { burstConfetti(W * 0.3, H * 0.35, 65); burstConfetti(W * 0.7, H * 0.35, 65); }
    if (kind === 'finale') burstConfetti(W / 2, H / 3, 80);
    if (current === 9) burstConfetti(W / 2, H / 2, 48);

    if (!isInteractive && dur > 0) schedule(dur);
  }

  copyHandleBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('@i_m_manish_chouhan');
      copyStatus.textContent = 'Copied @i_m_manish_chouhan — tag me in your story!';
    } catch {
      copyStatus.textContent = 'Mention @i_m_manish_chouhan in your story!';
    }
    if (soundOn) playPluck(783.99, 0.07, 0.45);
  });

  confettiBlastBtn.addEventListener('click', () => {
    burstConfetti(W * 0.3, H * 0.35, 55);
    burstConfetti(W * 0.7, H * 0.35, 55);
    if (soundOn) playPopSfx();
  });

  replayBtn.addEventListener('click', () => {
    poppedSet.clear();
    popCount.textContent = '0';
    wishBox.textContent = 'Tap a balloon to hear it pop!';
    vibeStampBadge.classList.add('hidden');
    document.querySelectorAll('.vibe-btn').forEach((b) => b.classList.remove('selected'));
    buildBalloons();
    setupScratch();
    goTo(0);
  });

  startWithSound.addEventListener('click', () => { introGate.classList.add('hidden'); startMusic(); goTo(0); });
  startSilent.addEventListener('click', () => { introGate.classList.add('hidden'); goTo(0); });
})();

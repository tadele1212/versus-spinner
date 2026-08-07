/* ==========================================================================
   VERSUS SPINNER - ORIGINAL GAME ENGINE & PHYSICS SYSTEM (js/game.js)
   ========================================================================== */

/* 1. DEFAULT AVATAR SVG DATA STRINGS */
const DEFAULT_AVATARS = {
  left: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="bgL" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%231e3a8a"/><stop offset="100%" stop-color="%233b82f6"/></linearGradient></defs><circle cx="100" cy="100" r="100" fill="url(%23bgL)"/><path d="M100 45c-22 0-38 18-38 40 0 16 9 30 22 36-28 10-48 35-48 69h128c0-34-20-59-48-69 13-6 22-20 22-36 0-22-16-40-38-40z" fill="%23ffffff" opacity="0.95"/><circle cx="100" cy="80" r="18" fill="%23f59e0b"/><path d="M70 185c10-25 30-35 30-35s20 10 30 35z" fill="%23e0f2fe"/></svg>`,
  right: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="bgR" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23831843"/><stop offset="100%" stop-color="%23ec4899"/></linearGradient></defs><circle cx="100" cy="100" r="100" fill="url(%23bgR)"/><path d="M100 45c-22 0-38 18-38 40 0 16 9 30 22 36-28 10-48 35-48 69h128c0-34-20-59-48-69 13-6 22-20 22-36 0-22-16-40-38-40z" fill="%23ffffff" opacity="0.95"/><circle cx="100" cy="80" r="18" fill="%2310b981"/><path d="M70 185c10-25 30-35 30-35s20 10 30 35z" fill="%23fce7f3"/></svg>`
};

/* 2. GAME STATE MANAGEMENT */
const state = {
  scoreLeft: 0,
  scoreRight: 0,
  targetScore: 50,
  isSpinning: false,
  isGameOver: false,
  currentAngle: 0,
  soundMuted: false
};

/* 3. DOM ELEMENTS REFERENCES */
let dom = {};

/* 4. WEB AUDIO SYNTHESIZER ENGINE */
let audioCtx = null;
let pegClickBuffer = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function createPegClickBuffer(ctx) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 0.016);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const snap = (Math.random() * 2 - 1) * Math.exp(-t / 0.001);
    const body = Math.sin(2 * Math.PI * 900 * t) * Math.exp(-t / 0.0035);
    const thud = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t / 0.007);
    data[i] = snap * 0.45 + body * 0.35 + thud * 0.3;
  }
  return buffer;
}

const soundEngine = {
  resumeContext() {
    getAudioContext();
  },

  playTick(speedRatio = 1.0) {
    if (state.soundMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    if (!pegClickBuffer) {
      pegClickBuffer = createPegClickBuffer(ctx);
    }

    const source = ctx.createBufferSource();
    source.buffer = pegClickBuffer;
    const pitchVariation = (Math.random() - 0.5) * 0.08;
    source.playbackRate.value = Math.max(0.65, 0.82 + (speedRatio * 0.38) + pitchVariation);

    const gain = ctx.createGain();
    const volume = Math.min(0.45, 0.12 + (speedRatio * 0.28));
    gain.gain.setValueAtTime(volume, ctx.currentTime);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime);
  },

  playSpinStart() {
    if (state.soundMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.5);
    osc.frequency.exponentialRampToValueAtTime(350, now + 1.2);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 1.2);
  },

  playPointScore() {
    if (state.soundMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 830.61, 987.77, 1244.51, 1318.51];
    
    notes.forEach((freq, idx) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.value = freq;
      
      osc2.type = 'triangle';
      osc2.frequency.value = freq * 2.01;
      
      const startTime = now + idx * 0.07;
      const duration = 0.45;
      
      gain.gain.setValueAtTime(0.22, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration);
      osc2.stop(startTime + duration);
    });
  },

  playVictoryFanfare() {
    if (state.soundMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chords = [
      { notes: [523.25, 659.25, 783.99], time: 0, duration: 0.25 },
      { notes: [587.33, 698.46, 880.00], time: 0.25, duration: 0.25 },
      { notes: [659.25, 783.99, 987.77], time: 0.5, duration: 0.3 },
      { notes: [783.99, 987.77, 1174.66, 1567.98], time: 0.8, duration: 1.2 }
    ];

    chords.forEach(chord => {
      chord.notes.forEach(freq => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        
        const startTime = now + chord.time;
        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + chord.duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + chord.duration);
      });
    });
  }
};

/* 5. CANVAS CONFETTI PARTICLE ENGINE */
let confettiAnimationId = null;
let confettiParticles = [];

function startConfetti() {
  const canvas = dom.confettiCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  
  confettiParticles = [];
  const colors = ['#f59e0b', '#3b82f6', '#ec4899', '#10b981', '#a855f7', '#ffffff'];

  for (let i = 0; i < 130; i++) {
    confettiParticles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 4 + 2,
      vx: Math.random() * 3 - 1.5,
      rotation: Math.random() * 360,
      vRot: Math.random() * 6 - 3
    });
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    confettiParticles.forEach(p => {
      p.y += p.vy;
      p.x += p.vx;
      p.rotation += p.vRot;

      if (p.y > canvas.height) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });

    confettiAnimationId = requestAnimationFrame(loop);
  }

  cancelAnimationFrame(confettiAnimationId);
  loop();
}

function stopConfetti() {
  if (confettiAnimationId) {
    cancelAnimationFrame(confettiAnimationId);
  }
  if (dom.confettiCanvas) {
    const ctx = dom.confettiCanvas.getContext('2d');
    ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
  }
}

/* 6. INITIALIZATION & CORE GAME LOGIC */
function init() {
  dom = {
    targetInput: document.getElementById('target-score'),
    btnReset: document.getElementById('btn-reset'),
    btnSound: document.getElementById('btn-sound'),
    soundIcon: document.getElementById('sound-icon'),
    soundText: document.getElementById('sound-text'),
    cardLeft: document.getElementById('card-left'),
    cardRight: document.getElementById('card-right'),
    avatarImgLeft: document.getElementById('avatar-img-left'),
    avatarImgRight: document.getElementById('avatar-img-right'),
    fileInputLeft: document.getElementById('file-input-left'),
    fileInputRight: document.getElementById('file-input-right'),
    nameLeft: document.getElementById('name-left'),
    nameRight: document.getElementById('name-right'),
    scoreLeft: document.getElementById('score-left'),
    scoreRight: document.getElementById('score-right'),
    progressBarLeft: document.getElementById('progress-bar-left'),
    progressBarRight: document.getElementById('progress-bar-right'),
    progressTextLeft: document.getElementById('progress-text-left'),
    progressTextRight: document.getElementById('progress-text-right'),
    spinnerPointer: document.getElementById('spinner-pointer'),
    btnSpin: document.getElementById('btn-spin'),
    roundMessage: document.getElementById('round-message'),
    victoryOverlay: document.getElementById('victory-overlay'),
    victoryAvatar: document.getElementById('victory-avatar'),
    winnerTitle: document.getElementById('winner-title'),
    statFinalScore: document.getElementById('stat-final-score'),
    statDiff: document.getElementById('stat-diff'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    confettiCanvas: document.getElementById('confetti-canvas'),
    avatarBtnLeft: document.getElementById('avatar-btn-left'),
    avatarBtnRight: document.getElementById('avatar-btn-right')
  };

  if (!dom.btnSpin) return; // Exit if not on game arena page

  // Set default SVG avatars
  dom.avatarImgLeft.src = DEFAULT_AVATARS.left;
  dom.avatarImgRight.src = DEFAULT_AVATARS.right;

  // Setup Event Handlers
  dom.btnSpin.addEventListener('click', triggerSpin);
  dom.btnReset.addEventListener('click', resetMatch);
  dom.btnPlayAgain.addEventListener('click', resetMatch);

  // Keyboard shortcut (Spacebar or Enter to Spin)
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      triggerSpin();
    }
  });

  // Target Score Input
  dom.targetInput.addEventListener('change', () => {
    let val = parseInt(dom.targetInput.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 999) val = 999;
    
    state.targetScore = val;
    dom.targetInput.value = val;
    updateProgressBars();
  });

  // Avatar Upload Handlers
  if (dom.avatarBtnLeft) dom.avatarBtnLeft.addEventListener('click', () => dom.fileInputLeft.click());
  if (dom.avatarBtnRight) dom.avatarBtnRight.addEventListener('click', () => dom.fileInputRight.click());

  if (dom.fileInputLeft) dom.fileInputLeft.addEventListener('change', (e) => handleImageUpload(e, dom.avatarImgLeft));
  if (dom.fileInputRight) dom.fileInputRight.addEventListener('change', (e) => handleImageUpload(e, dom.avatarImgRight));

  // Sound Toggle
  dom.btnSound.addEventListener('click', () => {
    state.soundMuted = !state.soundMuted;
    dom.soundIcon.textContent = state.soundMuted ? '🔇' : '🔊';
    dom.soundText.textContent = state.soundMuted ? 'Sound OFF' : 'Sound ON';
  });

  setMessage("Ready to battle! Press SPIN or Spacebar.");
  updateUIState();
}

function handleImageUpload(event, targetImgElement) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      targetImgElement.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

function setMessage(msg) {
  if (!dom.roundMessage) return;
  dom.roundMessage.textContent = msg;
  dom.roundMessage.classList.add('visible');
}

function triggerSpin() {
  if (state.isSpinning || state.isGameOver) return;
  
  soundEngine.resumeContext();
  state.isSpinning = true;
  dom.btnSpin.disabled = true;
  
  soundEngine.playSpinStart();
  setMessage("Spinning... Who will score?");

  // Pick winner with 50/50 probability
  const winningSide = Math.random() < 0.5 ? 'left' : 'right';
  
  // Target angle: Left = 180deg, Right = 360deg
  const baseTargetAngle = winningSide === 'left' ? 180 : 360;
  
  // Spin between 8 and 14 full revolutions (2880deg to 5040deg)
  const fullRotations = (Math.floor(Math.random() * 7) + 8) * 360;
  
  // Calculate target angle
  const currentMod = state.currentAngle % 360;
  let targetAngle = state.currentAngle + fullRotations + (baseTargetAngle - currentMod);
  if (targetAngle <= state.currentAngle + fullRotations) {
    targetAngle += 360;
  }

  const duration = 4000 + Math.random() * 1000;
  const startTime = performance.now();
  const startAngle = state.currentAngle;

  let lastClickDegree = startAngle;

  function animateSpin(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Smooth Ease Out Quartic
    const easeOut = 1 - Math.pow(1 - progress, 4);
    const currentRot = startAngle + (targetAngle - startAngle) * easeOut;
    
    state.currentAngle = currentRot;
    dom.spinnerPointer.style.transform = `rotate(${currentRot}deg)`;

    // Play tick sound every ~28 degrees rotated
    if (Math.abs(currentRot - lastClickDegree) >= 28) {
      soundEngine.playTick(1 - progress);
      lastClickDegree = currentRot;
    }

    if (progress < 1) {
      requestAnimationFrame(animateSpin);
    } else {
      // Snap EXACTLY to target angle (0deg or 180deg)
      state.currentAngle = targetAngle;
      dom.spinnerPointer.style.transform = `rotate(${targetAngle}deg)`;
      
      handleSpinComplete(winningSide);
    }
  }

  requestAnimationFrame(animateSpin);
}

function handleSpinComplete(winner) {
  state.isSpinning = false;
  soundEngine.playPointScore();

  if (winner === 'left') {
    state.scoreLeft += 1;
    dom.scoreLeft.classList.add('score-pop');
    dom.cardLeft.classList.add('scoring-glow-left');
    
    setTimeout(() => {
      dom.scoreLeft.classList.remove('score-pop');
      dom.cardLeft.classList.remove('scoring-glow-left');
    }, 800);

    const leftName = dom.nameLeft.value.trim() || 'Player 1';
    setMessage(`⬅ ${leftName} scores a point! (${state.scoreLeft} - ${state.scoreRight})`);
  } else {
    state.scoreRight += 1;
    dom.scoreRight.classList.add('score-pop');
    dom.cardRight.classList.add('scoring-glow-right');
    
    setTimeout(() => {
      dom.scoreRight.classList.remove('score-pop');
      dom.cardRight.classList.remove('scoring-glow-right');
    }, 800);

    const rightName = dom.nameRight.value.trim() || 'Player 2';
    setMessage(`➡ ${rightName} scores a point! (${state.scoreLeft} - ${state.scoreRight})`);
  }

  updateUIState();

  // Check Winner
  if (state.scoreLeft >= state.targetScore || state.scoreRight >= state.targetScore) {
    state.isGameOver = true;
    dom.btnSpin.disabled = true;
    setTimeout(() => triggerVictory(state.scoreLeft >= state.targetScore ? 'left' : 'right'), 600);
  } else {
    dom.btnSpin.disabled = false;
  }
}

function updateUIState() {
  dom.scoreLeft.textContent = state.scoreLeft;
  dom.scoreRight.textContent = state.scoreRight;

  updateProgressBars();
}

function updateProgressBars() {
  const pctLeft = Math.min(100, Math.round((state.scoreLeft / state.targetScore) * 100));
  const pctRight = Math.min(100, Math.round((state.scoreRight / state.targetScore) * 100));

  dom.progressBarLeft.style.width = `${pctLeft}%`;
  dom.progressBarRight.style.width = `${pctRight}%`;

  dom.progressTextLeft.textContent = `${state.scoreLeft} / ${state.targetScore}`;
  dom.progressTextRight.textContent = `${state.scoreRight} / ${state.targetScore}`;
}

function triggerVictory(winningSide) {
  const winnerName = (winningSide === 'left' ? dom.nameLeft.value : dom.nameRight.value).trim() || 'Player';
  const winnerAvatarSrc = winningSide === 'left' ? dom.avatarImgLeft.src : dom.avatarImgRight.src;
  
  dom.winnerTitle.textContent = `${winnerName.toUpperCase()} WINS THE MATCH!`;
  dom.victoryAvatar.src = winnerAvatarSrc;
  dom.statFinalScore.textContent = `${state.scoreLeft} : ${state.scoreRight}`;
  
  const diff = Math.abs(state.scoreLeft - state.scoreRight);
  dom.statDiff.textContent = `+${diff}`;

  dom.victoryOverlay.classList.add('active');
  dom.victoryOverlay.setAttribute('aria-hidden', 'false');

  soundEngine.playVictoryFanfare();
  startConfetti();
}

function resetMatch() {
  state.scoreLeft = 0;
  state.scoreRight = 0;
  state.isGameOver = false;
  state.isSpinning = false;
  state.currentAngle = 0;

  dom.btnSpin.disabled = false;
  dom.spinnerPointer.style.transform = 'rotate(0deg)';
  dom.victoryOverlay.classList.remove('active');
  dom.victoryOverlay.setAttribute('aria-hidden', 'true');
  stopConfetti();

  updateUIState();
  setMessage("Match reset! Ready to spin.");
}

document.addEventListener('DOMContentLoaded', init);

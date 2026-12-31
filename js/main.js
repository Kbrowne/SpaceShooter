// =========================================================================
// 9. MAIN LOOP & UI LISTENERS
// =========================================================================
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  update(dt);
  render();

  if (game.state === 'title') {
    drawTitlePreview();
  }

  requestAnimationFrame(gameLoop);
}

// Speed selector buttons (Slow / Normal / Fast — classic PegLeg option)
const speedButtons = document.querySelectorAll('[data-speed]');
speedButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    game.speedMode = btn.dataset.speed;
    speedButtons.forEach(b => b.classList.toggle('active', b === btn));
  });
});

// Control mode selector (Mouse + Keys vs Keys Only)
const ctrlButtons = document.querySelectorAll('[data-ctrl]');
ctrlButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    controlMode = btn.dataset.ctrl;
    ctrlButtons.forEach(b => b.classList.toggle('active', b === btn));
  });
});

function openInstructions() {
  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('instructions-overlay').classList.remove('hidden');
}

function closeInstructions() {
  document.getElementById('instructions-overlay').classList.add('hidden');
  document.getElementById('start-overlay').classList.remove('hidden');
  drawTitlePreview();
}

document.getElementById('start-btn').addEventListener('click', () => startGame());
document.getElementById('instructions-btn').addEventListener('click', () => openInstructions());
document.getElementById('instructions-back-btn').addEventListener('click', () => closeInstructions());
document.getElementById('restart-btn').addEventListener('click', () => startGame());
document.getElementById('end-title-btn').addEventListener('click', () => returnToTitle());
document.getElementById('pause-btn').addEventListener('click', () => togglePause());
document.getElementById('resume-btn').addEventListener('click', () => togglePause());
document.getElementById('pause-restart-btn').addEventListener('click', () => startGame());
document.getElementById('pause-title-btn').addEventListener('click', () => returnToTitle());

document.getElementById('mute-btn').addEventListener('click', () => {
  AudioEngine.init();
  const muted = AudioEngine.toggleMute();
  document.getElementById('mute-btn').textContent = muted ? 'OFF' : 'SFX';
});

const fullscreenBtn = document.getElementById('fullscreen-btn');
const fullscreenIcon = document.getElementById('fullscreen-icon');
function updateFullscreenIcon() {
  const isFS = !!document.fullscreenElement;
  fullscreenBtn.title = isFS ? 'Exit Fullscreen' : 'Toggle Fullscreen';
  fullscreenIcon.innerHTML = isFS
    ? '<path d="M8 3v3H5m14 0h-3V3m0 18v-3h3M5 18h3v3"/>'
    : '<path d="M8 3H5v3m14-3h-3m3 0v3m0 12v3h-3M5 18v3h3"/>';
}
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    const req = document.documentElement.requestFullscreen?.();
    if (req && req.catch) req.catch(() => {});
  } else {
    const exit = document.exitFullscreen?.();
    if (exit && exit.catch) exit.catch(() => {});
  }
  fullscreenBtn.blur();
});
document.addEventListener('fullscreenchange', () => {
  updateFullscreenIcon();
  resizeCanvas();
});

window.onload = () => {
  resizeCanvas();
  initStarfield();
  saveHiScore();
  drawTitlePreview();
  requestAnimationFrame(gameLoop);
};

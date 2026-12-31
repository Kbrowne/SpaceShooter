// =========================================================================
// 2. CANVAS, CONSTANTS & RETRO PALETTE
// =========================================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

let VIEW_W = 960;
let VIEW_H = 600;
let DPR = 1;

// Crisp pixel size for slightly pixelated 70's arcade sprites
const PIXEL = 3;

const COLORS = {
  bg: '#05060a',
  player: '#39ff14',
  playerCore: '#d9ffd0',
  playerThrust: '#facc15',
  laser: '#39ff14',
  twin: '#22d3ee',
  spread: '#f43f8e',
  rapid: '#facc15',
  squid: '#22d3ee',
  crab: '#39ff14',
  seeker: '#f43f8e',
  lancer: '#facc15',
  saucer: '#ff3b5c',
  asteroid: '#94a3b8',
  asteroidHi: '#cbd5e1',
  enemyShot: '#ff5f7e',
  enemyShotCore: '#fff1f2',
  shield: '#38bdf8',
  white: '#f8fafc'
};

// PegLeg-inspired game speed settings
const SPEED_PROFILES = {
  slow: {
    label: 'SLOW',
    enemySpeedMult: 0.76,
    bulletSpeedMult: 0.78,
    fireRateMult: 0.76,
    spawnRateMult: 0.82
  },
  normal: {
    label: 'NORMAL',
    enemySpeedMult: 1.0,
    bulletSpeedMult: 1.0,
    fireRateMult: 1.0,
    spawnRateMult: 1.0
  },
  fast: {
    label: 'FAST',
    enemySpeedMult: 1.28,
    bulletSpeedMult: 1.24,
    fireRateMult: 1.28,
    spawnRateMult: 1.22
  }
};

function resizeCanvas() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  canvas.width = Math.floor(w * DPR);
  canvas.height = Math.floor(h * DPR);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';

  // Keep a crisp, generous arcade playfield across aspect ratios
  const targetH = w < 640 ? 640 : 600;
  const scale = h / targetH;
  VIEW_H = targetH;
  VIEW_W = Math.max(420, Math.round(w / scale));
  ctx.imageSmoothingEnabled = false;
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeCanvas);
}

// =========================================================================
// 6. GAME STATE, PLAYER SHIP, POWER-UPS & HUD
// =========================================================================
let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let powerups = [];
let particles = [];
let bursts = [];
let floatingTexts = [];
let stars = [];
let waveQueue = [];

let hiScore = 0;
try {
  hiScore = Number(localStorage.getItem('starDrifter_hiScore') || 0) || 0;
} catch (_) {}

const WEAPON_INFO = {
  laser: { label: 'LASER', color: COLORS.laser, cooldown: 0.21 },
  twin: { label: 'TWIN', color: COLORS.twin, cooldown: 0.20 },
  spread: { label: 'SPREAD', color: COLORS.spread, cooldown: 0.26 },
  rapid: { label: 'RAPID', color: COLORS.rapid, cooldown: 0.105 }
};

const player = {
  x: 480,
  y: 480,
  vx: 0,
  vy: 0,
  radius: 14,
  lives: 3,
  maxLives: 5,
  invuln: 0,
  shield: false,
  weapon: 'laser',
  weaponTimer: 0,
  fireCooldown: 0,
  thrustLevel: 0,
  alive: true
};

const game = {
  state: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
  speedMode: 'normal',
  score: 0,
  kills: 0,
  wave: 1,
  waveElapsed: 0,
  waveBreakTimer: 0,
  time: 0,
  shake: 0,
  marchTimer: 0.7,
  saucerSoundTimer: 0,
  newRecord: false
};

let bannerTimer = null;

function initStarfield() {
  stars = [];
  const count = 85;
  for (let i = 0; i < count; i++) {
    const layer = i % 3; // 0 = far, 1 = mid, 2 = near
    stars.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      size: layer === 2 ? 2 : 1.5,
      speed: layer === 0 ? 14 : (layer === 1 ? 30 : 52),
      alpha: layer === 0 ? 0.35 : (layer === 1 ? 0.6 : 0.88),
      twinkleOffset: Math.random() * Math.PI * 2
    });
  }
}

function formatScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function saveHiScore() {
  if (game.score > hiScore) {
    hiScore = game.score;
    game.newRecord = true;
    try {
      localStorage.setItem('starDrifter_hiScore', String(hiScore));
    } catch (_) {}
  }
  const titleHi = document.getElementById('title-hiscore');
  if (titleHi) titleHi.textContent = `HI-SCORE ${formatScore(hiScore)}`;
}

function showBanner(title, sub = '', duration = 2000) {
  const el = document.getElementById('banner-toast');
  const tEl = document.getElementById('banner-title');
  const sEl = document.getElementById('banner-sub');
  if (!el || !tEl || !sEl) return;
  tEl.textContent = title;
  sEl.textContent = sub;
  sEl.style.display = sub ? 'block' : 'none';
  el.classList.remove('hidden');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, duration);
}

function addFloatingText(x, y, text, color = COLORS.white) {
  floatingTexts.push({
    x,
    y,
    vy: -36,
    text,
    color,
    life: 0.95,
    maxLife: 0.95
  });
}

function spawnPixelParticles(x, y, count, color, speed = 135, size = 3) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      color,
      size: Math.random() < 0.35 ? size + 1 : size,
      life: 0.28 + Math.random() * 0.38,
      maxLife: 0.66
    });
  }
}

function spawnBurst(x, y, color = COLORS.white, scale = PIXEL) {
  bursts.push({ x, y, color, scale, life: 0.16, maxLife: 0.16 });
}

// Purely visual, harmless pixelated firework with varied color schemes & burst patterns
function spawnFirework(x, y) {
  // 1. Choose color scheme: Multicolor, 2-Color, or Pure White
  const colorRoll = Math.random();
  let palette;
  if (colorRoll < 0.40) {
    // Multicolor palettes
    const multiPalettes = [
      ['#facc15', '#f43f8e', '#22d3ee', '#39ff14'],
      ['#ff3b5c', '#fb923c', '#fde047', '#38bdf8', '#c084fc'],
      ['#22d3ee', '#f472b6', '#facc15', '#ffffff'],
      ['#39ff14', '#facc15', '#f43f8e', '#38bdf8']
    ];
    palette = multiPalettes[Math.floor(Math.random() * multiPalettes.length)];
  } else if (colorRoll < 0.75) {
    // Strictly 2-color palettes
    const twoColorPalettes = [
      ['#22d3ee', '#f43f8e'],
      ['#facc15', '#ff3b5c'],
      ['#39ff14', '#22d3ee'],
      ['#facc15', '#c084fc'],
      ['#fb923c', '#38bdf8']
    ];
    palette = twoColorPalettes[Math.floor(Math.random() * twoColorPalettes.length)];
  } else {
    // Pure white / silver sparkle palette
    palette = ['#ffffff', '#e2e8f0'];
  }

  // 2. Choose firework burst pattern
  const styles = ['chrysanthemum', 'willow', 'starburst', 'doubleRing'];
  const style = styles[Math.floor(Math.random() * styles.length)];

  const pickColor = (idx) => palette[idx % palette.length];
  const pushSpark = (angle, spd, color, opts = {}) => {
    const life = opts.life || randRange(0.7, 1.05);
    particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      color,
      size: opts.size || 3,
      gravity: opts.gravity !== undefined ? opts.gravity : 65,
      drag: opts.drag !== undefined ? opts.drag : 1.85,
      twinkle: true,
      twinklePhase: Math.random() * Math.PI * 2,
      life,
      maxLife: life
    });
  };

  if (style === 'chrysanthemum') {
    bursts.push({
      x, y,
      color: palette[0],
      secondaryColor: palette[1 % palette.length],
      isRing: true,
      life: 0.40,
      maxLife: 0.40
    });
    const outerCount = 20;
    for (let i = 0; i < outerCount; i++) {
      const a = (i / outerCount) * Math.PI * 2 + randRange(-0.07, 0.07);
      pushSpark(a, randRange(135, 195), pickColor(i), {
        size: Math.random() < 0.4 ? 4 : 3,
        gravity: 66,
        drag: 1.85
      });
    }
    const innerCount = 12;
    for (let i = 0; i < innerCount; i++) {
      const a = (i / innerCount) * Math.PI * 2 + 0.16;
      pushSpark(a, randRange(60, 102), pickColor(i + 1), {
        size: 3,
        gravity: 48,
        drag: 2.1,
        life: randRange(0.55, 0.85)
      });
    }
  } else if (style === 'willow') {
    // Graceful drooping trails with longer hang time
    const count = 24;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + randRange(-0.1, 0.1);
      pushSpark(a, randRange(95, 170), pickColor(i), {
        size: 3,
        gravity: 135,
        drag: 1.55,
        life: randRange(0.95, 1.35)
      });
    }
    spawnBurst(x, y, palette[0], PIXEL + 1);
  } else if (style === 'starburst') {
    // Crisp 6- or 8-pointed pixel star rays
    const arms = Math.random() < 0.5 ? 6 : 8;
    const baseRot = Math.random() * Math.PI;
    for (let arm = 0; arm < arms; arm++) {
      const a = baseRot + (arm / arms) * Math.PI * 2;
      const armColor = pickColor(arm);
      for (let tier = 0; tier < 4; tier++) {
        const spd = 65 + tier * 42 + randRange(-6, 6);
        pushSpark(a + randRange(-0.04, 0.04), spd, tier === 3 ? pickColor(arm + 1) : armColor, {
          size: tier >= 2 ? 4 : 3,
          gravity: 42,
          drag: 1.9,
          life: randRange(0.68, 0.98)
        });
      }
    }
    bursts.push({
      x, y,
      color: palette[0],
      secondaryColor: palette[1 % palette.length],
      isRing: true,
      life: 0.34,
      maxLife: 0.34
    });
  } else {
    // Double concentric pixel rings + twinkling core
    bursts.push({
      x, y,
      color: palette[0],
      secondaryColor: palette[1 % palette.length],
      isRing: true,
      life: 0.48,
      maxLife: 0.48
    });
    const outerN = 18;
    for (let i = 0; i < outerN; i++) {
      const a = (i / outerN) * Math.PI * 2;
      pushSpark(a, 175, palette[0], { size: 3, gravity: 35, drag: 1.95, life: 0.85 });
    }
    const innerN = 14;
    for (let i = 0; i < innerN; i++) {
      const a = (i / innerN) * Math.PI * 2 + 0.22;
      pushSpark(a, 108, pickColor(i + 1), { size: 3, gravity: 35, drag: 2.05, life: 0.72 });
    }
    for (let i = 0; i < 6; i++) {
      pushSpark(Math.random() * Math.PI * 2, randRange(25, 55), pickColor(i), {
        size: 3, gravity: 20, drag: 2.2, life: 0.55
      });
    }
  }

  return palette[0];
}

function maybeSpawnPowerup(x, y, forced = false) {
  const chance = forced ? 1.0 : 0.15;
  if (Math.random() > chance) return;

  const roll = Math.random();
  let kind = 'twin';
  if (roll < 0.26) kind = 'twin';
  else if (roll < 0.50) kind = 'spread';
  else if (roll < 0.72) kind = 'rapid';
  else if (roll < 0.92) kind = 'shield';
  else kind = player.lives < player.maxLives ? 'life' : 'shield';

  const meta = {
    twin: { letter: 'T', color: COLORS.twin, label: 'TWIN BLASTER' },
    spread: { letter: 'S', color: COLORS.spread, label: 'SPREAD SHOT' },
    rapid: { letter: 'R', color: COLORS.rapid, label: 'RAPID PULSE' },
    shield: { letter: 'B', color: COLORS.shield, label: 'SHIELD UP' },
    life: { letter: '+', color: COLORS.saucer, label: '1-UP!' }
  }[kind];

  powerups.push({
    x,
    y,
    vx: randRange(-22, 22),
    vy: 66,
    radius: 13,
    kind,
    letter: meta.letter,
    color: meta.color,
    label: meta.label,
    age: 0,
    alive: true
  });
}

function addScore(points, x = null, y = null, color = COLORS.white) {
  game.score += points;
  saveHiScore();
  if (x !== null && y !== null) {
    addFloatingText(x, y, `+${points}`, color);
  }
  updateHUD();
}

function updateHUD() {
  const scoreEl = document.getElementById('hud-score');
  const hiEl = document.getElementById('hud-hiscore');
  const waveEl = document.getElementById('hud-wave');
  const weaponEl = document.getElementById('hud-weapon');
  const livesEl = document.getElementById('hud-lives');

  if (scoreEl) scoreEl.textContent = formatScore(game.score);
  if (hiEl) hiEl.textContent = formatScore(hiScore);
  if (waveEl) waveEl.textContent = String(game.wave).padStart(2, '0');

  if (weaponEl) {
    const info = WEAPON_INFO[player.weapon] || WEAPON_INFO.laser;
    weaponEl.textContent = player.weapon === 'laser'
      ? info.label
      : `${info.label} ${Math.ceil(player.weaponTimer)}s`;
    weaponEl.style.color = info.color;
  }

  if (livesEl) {
    livesEl.innerHTML = '';
    for (let i = 0; i < player.lives; i++) {
      const span = document.createElement('span');
      span.innerHTML = buildMiniShipSVG(COLORS.player);
      livesEl.appendChild(span);
    }
  }
}

function startWave(waveNum) {
  game.wave = waveNum;
  game.waveElapsed = 0;
  game.waveBreakTimer = 0;
  waveQueue = buildWaveQueue(waveNum);
  const sub = waveNum === 1 ? 'DEFEND THE SECTOR' : 'INCOMING ALIEN RAIDERS';
  showBanner(`WAVE ${String(waveNum).padStart(2, '0')}`, sub, 1900);
  updateHUD();
}

function startGame() {
  AudioEngine.init();
  enemies = [];
  playerBullets = [];
  enemyBullets = [];
  powerups = [];
  particles = [];
  bursts = [];
  floatingTexts = [];

  player.x = VIEW_W / 2;
  player.y = VIEW_H * 0.80;
  player.vx = 0;
  player.vy = 0;
  player.lives = 3;
  player.invuln = 1.6;
  player.shield = false;
  player.weapon = 'laser';
  player.weaponTimer = 0;
  player.fireCooldown = 0;
  player.thrustLevel = 0;
  player.alive = true;

  pointer.x = player.x;
  pointer.y = player.y;
  pointer.active = false;
  pointer.down = false;

  game.state = 'playing';
  game.score = 0;
  game.kills = 0;
  game.wave = 1;
  game.shake = 0;
  game.marchTimer = 0.72;
  game.newRecord = false;

  document.body.classList.add('playing-cursor-hidden');
  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('instructions-overlay').classList.add('hidden');
  document.getElementById('pause-overlay').classList.add('hidden');
  document.getElementById('end-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('pause-btn').textContent = 'II';

  startWave(1);
}

function togglePause() {
  if (game.state === 'playing') {
    game.state = 'paused';
    game.shake = 0;
    pointer.down = false;
    document.body.classList.remove('playing-cursor-hidden');
    document.getElementById('pause-overlay').classList.remove('hidden');
    document.getElementById('pause-btn').textContent = '▶';
  } else if (game.state === 'paused') {
    game.state = 'playing';
    document.body.classList.add('playing-cursor-hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    document.getElementById('pause-btn').textContent = 'II';
  }
}

function returnToTitle() {
  if (bannerTimer) {
    clearTimeout(bannerTimer);
    bannerTimer = null;
  }
  game.state = 'title';
  game.shake = 0;
  pointer.down = false;
  document.body.classList.remove('playing-cursor-hidden');
  document.getElementById('pause-overlay').classList.add('hidden');
  document.getElementById('instructions-overlay').classList.add('hidden');
  document.getElementById('end-overlay').classList.add('hidden');
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('banner-toast').classList.add('hidden');
  document.getElementById('start-overlay').classList.remove('hidden');
  saveHiScore();
  drawTitlePreview();
}

function endGame() {
  game.state = 'gameover';
  player.alive = false;
  pointer.down = false;
  document.body.classList.remove('playing-cursor-hidden');
  saveHiScore();
  AudioEngine.gameOver();

  document.getElementById('end-score').textContent = formatScore(game.score);
  document.getElementById('end-hiscore').textContent = formatScore(hiScore);
  document.getElementById('end-wave').textContent = String(game.wave).padStart(2, '0');
  document.getElementById('end-kills').textContent = String(game.kills);

  const recEl = document.getElementById('end-new-record');
  if (recEl) {
    recEl.classList.toggle('hidden', !game.newRecord);
  }

  setTimeout(() => {
    if (game.state === 'gameover') {
      game.shake = 0;
      document.getElementById('end-overlay').classList.remove('hidden');
    }
  }, 550);
}

function damagePlayer() {
  if (game.state !== 'playing' || !player.alive || player.invuln > 0) return;

  if (player.shield) {
    player.shield = false;
    player.invuln = 1.2;
    game.shake = 8;
    AudioEngine.shieldBlock();
    spawnPixelParticles(player.x, player.y, 16, COLORS.shield, 170, 3);
    addFloatingText(player.x, player.y - 18, 'SHIELD HIT!', COLORS.shield);
    updateHUD();
    return;
  }

  player.lives -= 1;
  game.shake = 14;
  AudioEngine.playerExplode();
  spawnBurst(player.x, player.y, COLORS.player, PIXEL + 1);
  spawnPixelParticles(player.x, player.y, 24, COLORS.player, 195, 3);
  spawnPixelParticles(player.x, player.y, 12, COLORS.playerThrust, 150, 3);

  // Clear nearby enemy shots so respawning feels fair
  enemyBullets = enemyBullets.filter(b => Math.hypot(b.x - player.x, b.y - player.y) > 130);

  if (player.lives <= 0) {
    updateHUD();
    endGame();
    return;
  }

  // Respawn with brief invulnerability blink and downgrade special weapon to standard laser
  player.invuln = 2.2;
  player.weapon = 'laser';
  player.weaponTimer = 0;
  player.vx *= 0.25;
  player.vy *= 0.25;
  updateHUD();
}

// =========================================================================
// 5. FREE-FORM WAVE DIRECTOR & ENEMY FACTORY (PegLeg + 70s Invaders)
// =========================================================================
const ENEMY_SPECS = {
  squid: {
    spriteKey: 'squid',
    color: COLORS.squid,
    hp: 1,
    score: 100,
    radius: 13,
    fireRate: [1.8, 3.3],
    speed: 105
  },
  crab: {
    spriteKey: 'crab',
    color: COLORS.crab,
    hp: 1,
    score: 150,
    radius: 15,
    fireRate: [1.5, 2.9],
    speed: 122
  },
  seeker: {
    spriteKey: 'seeker',
    color: COLORS.seeker,
    hp: 2,
    score: 200,
    radius: 16,
    fireRate: [1.9, 3.4],
    speed: 98
  },
  lancer: {
    spriteKey: 'lancer',
    color: COLORS.lancer,
    hp: 2,
    score: 250,
    radius: 15,
    fireRate: [1.2, 2.2],
    speed: 175
  },
  saucer: {
    spriteKey: 'saucer',
    color: COLORS.saucer,
    hp: 3,
    score: 500,
    radius: 19,
    fireRate: [1.1, 1.9],
    speed: 138
  },
  asteroidLg: {
    spriteKey: 'asteroidLg',
    color: COLORS.asteroid,
    accent: COLORS.asteroidHi,
    hp: 2,
    score: 80,
    radius: 16,
    fireRate: null,
    speed: 78
  },
  asteroidSm: {
    spriteKey: 'asteroidSm',
    color: COLORS.asteroid,
    accent: COLORS.asteroidHi,
    hp: 1,
    score: 50,
    radius: 10,
    fireRate: null,
    speed: 118
  }
};

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function createEnemy(type, x, y, opts = {}) {
  const spec = ENEMY_SPECS[type];
  const prof = SPEED_PROFILES[game.speedMode] || SPEED_PROFILES.normal;
  const waveScale = 1 + Math.min(0.65, (game.wave - 1) * 0.055);
  const speed = (opts.speed || spec.speed) * prof.enemySpeedMult * waveScale;

  let vx = opts.vx !== undefined ? opts.vx : randRange(-speed * 0.75, speed * 0.75);
  let vy = opts.vy !== undefined ? opts.vy : randRange(speed * 0.45, speed * 0.9);

  if (type === 'crab') {
    vx = opts.vx !== undefined ? opts.vx : (Math.random() < 0.5 ? -1 : 1) * speed * 0.75;
    vy = opts.vy !== undefined ? opts.vy : speed * 0.45;
  } else if (type === 'lancer') {
    const dir = opts.dir || (x < VIEW_W / 2 ? 1 : -1);
    vx = dir * speed;
    vy = randRange(18, 42);
  } else if (type === 'saucer') {
    const dir = opts.dir || (x < VIEW_W / 2 ? 1 : -1);
    vx = dir * speed;
    vy = 0;
  }

  return {
    type,
    spriteKey: spec.spriteKey,
    color: spec.color,
    accent: spec.accent || COLORS.white,
    x,
    y,
    vx,
    vy,
    speed,
    radius: spec.radius,
    hp: opts.hp || spec.hp,
    maxHp: opts.hp || spec.hp,
    score: spec.score,
    age: 0,
    phase: randRange(0, Math.PI * 2),
    animTimer: randRange(0, 0.35),
    animFrame: 0,
    hitFlash: 0,
    diveTimer: randRange(2.4, 5.2),
    burstLeft: 0,
    burstGap: 0,
    fireTimer: spec.fireRate
      ? randRange(spec.fireRate[0], spec.fireRate[1]) / (prof.fireRateMult * Math.min(1.45, waveScale))
      : 999,
    guaranteedDrop: !!opts.guaranteedDrop,
    isFirework: !!opts.isFirework,
    isFormation: !!opts.isFormation,
    formationBreakTime: opts.formationBreakTime || 0,
    alive: true
  };
}

// Spawn a small loose 3-ship V-wing homage that breaks into free-form hunters
function spawnMiniWing() {
  const cx = randRange(VIEW_W * 0.24, VIEW_W * 0.76);
  const startY = -28;
  const vx = (cx < VIEW_W * 0.5 ? 1 : -1) * randRange(42, 72);
  const offsets = [
    { dx: 0, dy: 0, type: 'crab' },
    { dx: -44, dy: -26, type: 'squid' },
    { dx: 44, dy: -26, type: 'squid' }
  ];
  offsets.forEach((o) => {
    enemies.push(createEnemy(o.type, cx + o.dx, startY + o.dy, {
      vx,
      vy: 64,
      isFormation: true,
      formationBreakTime: randRange(2.0, 3.1)
    }));
  });
}

// Build a staggered queue of free-form encounters for a wave
function buildWaveQueue(waveNum) {
  const queue = [];
  const prof = SPEED_PROFILES[game.speedMode] || SPEED_PROFILES.normal;
  const pace = 1 / prof.spawnRateMult;

  // Total encounter groups scale smoothly without ever turning into giant static blocks
  const groupCount = Math.min(11, 4 + Math.floor(waveNum * 0.85));
  let t = 0.45;

  for (let i = 0; i < groupCount; i++) {
    const roll = Math.random();

    if (waveNum === 1 && i === 0) {
      // Friendly opening pair of classic drifting squids
      queue.push({ time: t, kind: 'drifterPack', count: 2, enemyType: 'squid' });
    } else if (waveNum >= 2 && i === Math.floor(groupCount / 2) && Math.random() < 0.75) {
      // Compact 3-alien mini-wing that splits apart mid-flight
      queue.push({ time: t, kind: 'miniWing' });
    } else if (roll < 0.28) {
      const count = Math.random() < 0.45 ? 3 : 2;
      queue.push({ time: t, kind: 'drifterPack', count, enemyType: 'squid' });
    } else if (roll < 0.52) {
      const count = waveNum >= 3 && Math.random() < 0.45 ? 3 : 2;
      queue.push({ time: t, kind: 'swoopPair', count });
    } else if (roll < 0.72 && waveNum >= 2) {
      const count = waveNum >= 5 ? 2 : 1;
      queue.push({ time: t, kind: 'seekers', count });
    } else if (roll < 0.86 && waveNum >= 3) {
      queue.push({ time: t, kind: 'lancers', count: waveNum >= 6 ? 2 : 1 });
    } else {
      const count = waveNum >= 4 ? 2 : 1;
      queue.push({ time: t, kind: 'asteroids', count });
    }

    const gap = Math.max(0.85, (2.35 - Math.min(1.15, waveNum * 0.08)) * pace);
    t += randRange(gap * 0.75, gap * 1.15);
  }

  // Ensure every wave includes at least one asteroid so players can trigger New Year's fireworks
  if (!queue.some(e => e.kind === 'asteroids')) {
    queue.push({
      time: Math.max(1.8, t * 0.45),
      kind: 'asteroids',
      count: 1
    });
  }

  // Schedule a Mystery Saucer on waves 2+ (guaranteed power-up drop when destroyed!)
  if (waveNum >= 2) {
    queue.push({
      time: Math.max(2.6, t * 0.58),
      kind: 'saucer'
    });
  }

  queue.sort((a, b) => a.time - b.time);
  return queue;
}

function executeSpawnEvent(evt) {
  const pad = 54;
  switch (evt.kind) {
    case 'drifterPack': {
      const baseX = randRange(pad + 40, VIEW_W - pad - 40);
      for (let i = 0; i < evt.count; i++) {
        const x = Math.max(pad, Math.min(VIEW_W - pad, baseX + (i - (evt.count - 1) / 2) * randRange(48, 72)));
        const y = -24 - i * randRange(12, 26);
        enemies.push(createEnemy(evt.enemyType || 'squid', x, y));
      }
      break;
    }
    case 'swoopPair': {
      const fromLeft = Math.random() < 0.5;
      for (let i = 0; i < evt.count; i++) {
        const x = fromLeft ? -22 - i * 44 : VIEW_W + 22 + i * 44;
        const y = randRange(64, 155) + i * 18;
        enemies.push(createEnemy('crab', x, y, {
          vx: (fromLeft ? 1 : -1) * randRange(105, 138),
          vy: randRange(34, 58)
        }));
      }
      break;
    }
    case 'seekers': {
      for (let i = 0; i < evt.count; i++) {
        const edge = Math.random();
        let x, y;
        if (edge < 0.6) {
          x = randRange(pad, VIEW_W - pad);
          y = -24;
        } else if (edge < 0.8) {
          x = -24;
          y = randRange(70, VIEW_H * 0.42);
        } else {
          x = VIEW_W + 24;
          y = randRange(70, VIEW_H * 0.42);
        }
        enemies.push(createEnemy('seeker', x, y));
      }
      break;
    }
    case 'lancers': {
      const firstLeft = Math.random() < 0.5;
      for (let i = 0; i < evt.count; i++) {
        const fromLeft = (i % 2 === 0) ? firstLeft : !firstLeft;
        const x = fromLeft ? -26 : VIEW_W + 26;
        const y = randRange(78, VIEW_H * 0.36);
        enemies.push(createEnemy('lancer', x, y, { dir: fromLeft ? 1 : -1 }));
      }
      break;
    }
    case 'asteroids': {
      for (let i = 0; i < evt.count; i++) {
        const x = randRange(pad, VIEW_W - pad);
        const y = -26 - i * 24;
        enemies.push(createEnemy('asteroidLg', x, y, {
          vx: randRange(-62, 62),
          vy: randRange(58, 92)
        }));
      }
      break;
    }
    case 'miniWing': {
      spawnMiniWing();
      break;
    }
    case 'saucer': {
      const fromLeft = Math.random() < 0.5;
      const x = fromLeft ? -34 : VIEW_W + 34;
      const y = randRange(72, 118);
      enemies.push(createEnemy('saucer', x, y, {
        dir: fromLeft ? 1 : -1,
        guaranteedDrop: true
      }));
      AudioEngine.saucerPulse();
      break;
    }
  }
}

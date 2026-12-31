// =========================================================================
// 7. UPDATE LOOP (PegLeg Drift Physics, Free-Form AI, Collisions)
// =========================================================================
function updateStars(dt) {
  const driftBoost = game.state === 'playing' ? 1.0 : 0.45;
  for (const s of stars) {
    s.y += s.speed * driftBoost * dt;
    if (s.y > VIEW_H + 4) {
      s.y = -4;
      s.x = Math.random() * VIEW_W;
    }
  }
}

function firePlayerWeapon() {
  const info = WEAPON_INFO[player.weapon] || WEAPON_INFO.laser;
  player.fireCooldown = info.cooldown;
  AudioEngine.shoot(player.weapon);

  const bx = player.x;
  const by = player.y - 16;

  if (player.weapon === 'twin') {
    playerBullets.push(
      { x: bx - 10, y: by + 4, vx: 0, vy: -610, w: 4, h: 14, color: COLORS.twin, alive: true },
      { x: bx + 10, y: by + 4, vx: 0, vy: -610, w: 4, h: 14, color: COLORS.twin, alive: true }
    );
  } else if (player.weapon === 'spread') {
    const angles = [-0.24, 0, 0.24];
    const spd = 580;
    for (const a of angles) {
      playerBullets.push({
        x: bx,
        y: by,
        vx: Math.sin(a) * spd,
        vy: -Math.cos(a) * spd,
        w: 5,
        h: 12,
        color: COLORS.spread,
        alive: true
      });
    }
  } else if (player.weapon === 'rapid') {
    const jitter = (Math.random() - 0.5) * 28;
    playerBullets.push({
      x: bx + (Math.random() - 0.5) * 6,
      y: by,
      vx: jitter,
      vy: -680,
      w: 4,
      h: 14,
      color: COLORS.rapid,
      alive: true
    });
  } else {
    playerBullets.push({
      x: bx,
      y: by,
      vx: 0,
      vy: -610,
      w: 4,
      h: 15,
      color: COLORS.laser,
      alive: true
    });
  }
}

function fireEnemyShot(e, aimed = false, speedOverride = null) {
  const prof = SPEED_PROFILES[game.speedMode] || SPEED_PROFILES.normal;
  const baseSpd = (speedOverride || 235) * prof.bulletSpeedMult * (1 + Math.min(0.4, (game.wave - 1) * 0.035));

  let vx = 0;
  let vy = baseSpd;

  if (aimed && player.alive) {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    vx = (dx / dist) * baseSpd;
    vy = (dy / dist) * baseSpd;
  } else {
    vx = randRange(-26, 26);
    vy = baseSpd;
  }

  enemyBullets.push({
    x: e.x,
    y: e.y + e.radius * 0.7,
    vx,
    vy,
    radius: 5,
    age: 0,
    zigzag: !aimed,
    alive: true
  });
  AudioEngine.enemyShoot();
}

function updatePlayer(dt) {
  if (!player.alive) return;

  if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
  if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);

  // Special weapon timer
  if (player.weapon !== 'laser') {
    const prevSec = Math.ceil(player.weaponTimer);
    player.weaponTimer -= dt;
    if (player.weaponTimer <= 0) {
      player.weapon = 'laser';
      player.weaponTimer = 0;
      updateHUD();
    } else if (Math.ceil(player.weaponTimer) !== prevSec) {
      updateHUD();
    }
  }

  // Movement input: PegLeg-style inertial drift via mouse OR keyboard/joystick
  let ax = 0;
  let ay = 0;
  const maxSpeed = 410;

  const keyX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const keyY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

  if (joy.active && (joy.x !== 0 || joy.y !== 0)) {
    ax = joy.x * 1650;
    ay = joy.y * 1650;
    player.thrustLevel = Math.min(1, Math.hypot(joy.x, joy.y));
  } else if (keyX !== 0 || keyY !== 0) {
    const len = Math.hypot(keyX, keyY) || 1;
    ax = (keyX / len) * 1650;
    ay = (keyY / len) * 1650;
    player.thrustLevel = 1;
  } else if (controlMode === 'hybrid' && pointer.active) {
    // Smooth PegLeg-like inertial pursuit toward the mouse cursor
    const dx = pointer.x - player.x;
    const dy = pointer.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const pull = Math.min(1, dist / 95);
      const maxAccel = 2050;
      ax = (dx / dist) * maxAccel * pull;
      ay = (dy / dist) * maxAccel * pull;
      player.thrustLevel = pull;
    } else {
      player.thrustLevel = 0;
    }
  } else {
    player.thrustLevel = 0;
  }

  player.vx += ax * dt;
  player.vy += ay * dt;

  // Inertial space drag (lets the ship glide smoothly like PegLeg without spinning out)
  const drag = Math.exp(-4.3 * dt);
  player.vx *= drag;
  player.vy *= drag;

  const spd = Math.hypot(player.vx, player.vy);
  if (spd > maxSpeed) {
    player.vx = (player.vx / spd) * maxSpeed;
    player.vy = (player.vy / spd) * maxSpeed;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Clamp cleanly within the arcade arena (keeping top HUD legible)
  const padX = 22;
  const minY = 66;
  const maxY = VIEW_H - 28;

  if (player.x < padX) { player.x = padX; player.vx = Math.max(0, player.vx * -0.25); }
  if (player.x > VIEW_W - padX) { player.x = VIEW_W - padX; player.vx = Math.min(0, player.vx * -0.25); }
  if (player.y < minY) { player.y = minY; player.vy = Math.max(0, player.vy * -0.25); }
  if (player.y > maxY) { player.y = maxY; player.vy = Math.min(0, player.vy * -0.25); }

  // Firing (hold Space / Z / J or hold Left Mouse Button)
  if ((keys.fire || pointer.down) && player.fireCooldown <= 0) {
    firePlayerWeapon();
  }
}

function destroyEnemy(e) {
  e.alive = false;
  game.kills += 1;

  // Firework bonus for special small asteroids (purely visual, harmless to ship!)
  if (e.type === 'asteroidSm' && e.isFirework) {
    AudioEngine.firework();
    const fireworkColor = spawnFirework(e.x, e.y);
    addScore(200, e.x, e.y - 8, fireworkColor);
    return;
  }

  const big = e.type === 'saucer' || e.type === 'asteroidLg' || e.type === 'seeker';
  AudioEngine.enemyExplode(big);
  spawnBurst(e.x, e.y, e.color, big ? PIXEL + 1 : PIXEL);
  spawnPixelParticles(e.x, e.y, big ? 16 : 10, e.color, big ? 175 : 135, 3);

  // Classic Mystery Saucer awards randomized bonus score (300–750)
  const pts = e.type === 'saucer'
    ? [300, 450, 500, 600, 750][Math.floor(Math.random() * 5)]
    : e.score;
  addScore(pts, e.x, e.y - 8, e.color);

  if (e.type === 'saucer') {
    game.shake = Math.max(game.shake, 7);
    maybeSpawnPowerup(e.x, e.y, true);
  } else if (e.type === 'asteroidLg') {
    // Large pixel asteroids crack into two smaller drifting rocks; some hide a New Year's firework!
    const fireworkSlot = Math.random() < 0.75 ? (Math.random() < 0.5 ? 0 : 1) : -1;
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1;
      const isFirework = (i === fireworkSlot) || Math.random() < 0.25;
      enemies.push(createEnemy('asteroidSm', e.x + sign * 12, e.y, {
        vx: e.vx + sign * randRange(55, 105),
        vy: Math.max(55, e.vy + randRange(-20, 35)),
        isFirework
      }));
    }
    maybeSpawnPowerup(e.x, e.y, false);
  } else if (e.type !== 'asteroidSm') {
    maybeSpawnPowerup(e.x, e.y, e.guaranteedDrop);
  }
}

function updateEnemies(dt) {
  const prof = SPEED_PROFILES[game.speedMode] || SPEED_PROFILES.normal;
  let saucerActive = false;

  for (const e of enemies) {
    if (!e.alive) continue;
    e.age += dt;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

    // 2-frame retro pixel animation
    e.animTimer += dt;
    const animInterval = e.type === 'saucer' ? 0.16 : 0.34;
    if (e.animTimer >= animInterval) {
      e.animTimer -= animInterval;
      e.animFrame = e.animFrame === 0 ? 1 : 0;
    }

    // Mini-wing breaks loose into free-roaming raiders after brief entry
    if (e.isFormation && e.age >= e.formationBreakTime) {
      e.isFormation = false;
      e.vx += randRange(-75, 75);
      e.vy = randRange(50, 105);
    }

    // Archetype AI movement
    if (e.isFormation) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < 34 || e.x > VIEW_W - 34) e.vx *= -1;
    } else if (e.type === 'squid') {
      // Free-roaming drifter that occasionally dives toward lower space
      e.diveTimer -= dt;
      if (e.diveTimer <= 0 && e.y < VIEW_H * 0.65) {
        e.diveTimer = randRange(3.0, 5.5);
        const targetDx = player.x - e.x;
        e.vx = Math.max(-e.speed, Math.min(e.speed, targetDx * 0.65));
        e.vy = e.speed * 1.15;
      } else {
        e.vx += Math.sin(e.age * 2.1 + e.phase) * 38 * dt;
        e.vy = Math.max(36, Math.min(e.speed * 1.2, e.vy * (1 - 0.35 * dt) + 32 * dt));
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.x < 24) { e.x = 24; e.vx = Math.abs(e.vx); }
      if (e.x > VIEW_W - 24) { e.x = VIEW_W - 24; e.vx = -Math.abs(e.vx); }
      if (e.y > VIEW_H + 26) {
        e.y = -24;
        e.x = randRange(40, VIEW_W - 40);
        e.vy = randRange(52, 86);
      }
    } else if (e.type === 'crab') {
      // Sweeping sinusoidal swooper
      e.x += e.vx * dt;
      e.y += (e.vy + Math.sin(e.age * 3.1 + e.phase) * 68) * dt;
      if (e.x < 26 && e.vx < 0) e.vx = Math.abs(e.vx);
      if (e.x > VIEW_W - 26 && e.vx > 0) e.vx = -Math.abs(e.vx);
      if (e.y > VIEW_H + 28) {
        e.y = -24;
        e.x = randRange(45, VIEW_W - 45);
      }
    } else if (e.type === 'seeker') {
      // PegLeg-style alien pirate that smoothly pursues the player with drift
      if (player.alive) {
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const steer = 195 * prof.enemySpeedMult;
        e.vx += (dx / dist) * steer * dt;
        e.vy += (dy / dist) * steer * dt;
      }
      const maxSpd = e.speed * 1.18;
      const curSpd = Math.hypot(e.vx, e.vy);
      if (curSpd > maxSpd) {
        e.vx = (e.vx / curSpd) * maxSpd;
        e.vy = (e.vy / curSpd) * maxSpd;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.x < 24 && e.vx < 0) { e.x = 24; e.vx = Math.abs(e.vx) * 0.7; }
      if (e.x > VIEW_W - 24 && e.vx > 0) { e.x = VIEW_W - 24; e.vx = -Math.abs(e.vx) * 0.7; }
      if (e.y > VIEW_H + 28) {
        e.y = -24;
        e.x = randRange(40, VIEW_W - 40);
      }
    } else if (e.type === 'lancer') {
      // Fast horizontal strafer that weaves across upper/mid space
      e.x += e.vx * dt;
      e.y += (e.vy + Math.cos(e.age * 3.8 + e.phase) * 35) * dt;
      if (e.x < 26 && e.vx < 0) e.vx = Math.abs(e.vx);
      if (e.x > VIEW_W - 26 && e.vx > 0) e.vx = -Math.abs(e.vx);
      if (e.y > VIEW_H * 0.58) e.vy = -Math.abs(e.vy);
      if (e.y < 64 && e.age > 1.2) e.vy = Math.abs(e.vy);
    } else if (e.type === 'saucer') {
      saucerActive = true;
      e.x += e.vx * dt;
      e.y += Math.sin(e.age * 4.0) * 16 * dt;
      if ((e.vx > 0 && e.x > VIEW_W + 46) || (e.vx < 0 && e.x < -46)) {
        e.alive = false;
        continue;
      }
    } else if (e.type === 'asteroidLg' || e.type === 'asteroidSm') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < -34) e.x = VIEW_W + 30;
      if (e.x > VIEW_W + 34) e.x = -30;
      if (e.y > VIEW_H + 34) {
        e.alive = false;
        continue;
      }
    }

    // Enemy firing (only while comfortably inside the screen and not right on top of the player)
    const spec = ENEMY_SPECS[e.type];
    if (spec.fireRate && e.y > 32 && e.y < VIEW_H - 95 && e.x > 16 && e.x < VIEW_W - 16) {
      e.fireTimer -= dt;
      if (e.burstLeft > 0) {
        e.burstGap -= dt;
        if (e.burstGap <= 0) {
          fireEnemyShot(e, false, 265);
          e.burstLeft -= 1;
          e.burstGap = 0.17;
        }
      } else if (e.fireTimer <= 0) {
        const waveScale = 1 + Math.min(0.45, (game.wave - 1) * 0.05);
        e.fireTimer = randRange(spec.fireRate[0], spec.fireRate[1]) / (prof.fireRateMult * waveScale);
        if (e.type === 'lancer') {
          fireEnemyShot(e, false, 265);
          e.burstLeft = 1;
          e.burstGap = 0.17;
        } else if (e.type === 'saucer' || e.type === 'seeker') {
          fireEnemyShot(e, true, e.type === 'saucer' ? 250 : 215);
        } else {
          fireEnemyShot(e, Math.random() < 0.25);
        }
      }
    }

    // Direct ship-to-enemy collision check
    if (player.alive && player.invuln <= 0) {
      const dist = Math.hypot(e.x - player.x, e.y - player.y);
      if (dist < e.radius + player.radius * 0.82) {
        damagePlayer();
        if (e.type !== 'saucer') {
          e.hp -= 1;
          if (e.hp <= 0) destroyEnemy(e);
        }
      }
    }
  }

  // Periodic saucer warble while UFO is on screen
  if (saucerActive) {
    game.saucerSoundTimer -= dt;
    if (game.saucerSoundTimer <= 0) {
      AudioEngine.saucerPulse();
      game.saucerSoundTimer = 0.45;
    }
  } else {
    game.saucerSoundTimer = 0;
  }
}

function updateBullets(dt) {
  // Player projectiles
  for (const b of playerBullets) {
    if (!b.alive) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > VIEW_W + 20) {
      b.alive = false;
      continue;
    }

    for (const e of enemies) {
      if (!e.alive) continue;
      const dist = Math.hypot(b.x - e.x, b.y - e.y);
      if (dist <= e.radius + 5) {
        b.alive = false;
        e.hp -= 1;
        e.hitFlash = 0.09;
        if (e.hp <= 0) {
          destroyEnemy(e);
        } else {
          AudioEngine.enemyHit();
          spawnPixelParticles(b.x, b.y, 4, COLORS.white, 90, 2);
        }
        break;
      }
    }
  }

  // Enemy projectiles
  for (const b of enemyBullets) {
    if (!b.alive) continue;
    b.age += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y > VIEW_H + 20 || b.y < -20 || b.x < -20 || b.x > VIEW_W + 20) {
      b.alive = false;
      continue;
    }

    if (player.alive && player.invuln <= 0) {
      const dist = Math.hypot(b.x - player.x, b.y - player.y);
      if (dist < b.radius + player.radius * 0.78) {
        b.alive = false;
        damagePlayer();
      }
    }
  }
}

function updatePowerups(dt) {
  for (const p of powerups) {
    if (!p.alive) continue;
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 20 || p.x > VIEW_W - 20) p.vx *= -1;
    if (p.y > VIEW_H + 24) {
      p.alive = false;
      continue;
    }

    if (player.alive) {
      const dist = Math.hypot(p.x - player.x, p.y - player.y);
      if (dist < p.radius + player.radius + 4) {
        p.alive = false;
        if (p.kind === 'shield') {
          player.shield = true;
          AudioEngine.powerup();
        } else if (p.kind === 'life') {
          player.lives = Math.min(player.maxLives, player.lives + 1);
          AudioEngine.extraLife();
        } else {
          player.weapon = p.kind;
          player.weaponTimer = 14.0;
          AudioEngine.powerup();
        }
        spawnPixelParticles(p.x, p.y, 12, p.color, 130, 3);
        addFloatingText(p.x, p.y - 12, p.label, p.color);
        updateHUD();
      }
    }
  }
}

function updateEffects(dt) {
  for (const p of particles) {
    if (p.prevX !== undefined) {
      p.prevX = p.x;
      p.prevY = p.y;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
    const dragFactor = Math.exp(-(p.drag || 2.4) * dt);
    p.vx *= dragFactor;
    p.vy *= dragFactor;
    p.life -= dt;
  }
  particles = particles.filter(p => p.life > 0);

  for (const b of bursts) {
    b.life -= dt;
  }
  bursts = bursts.filter(b => b.life > 0);

  for (const ft of floatingTexts) {
    ft.y += ft.vy * dt;
    ft.life -= dt;
  }
  floatingTexts = floatingTexts.filter(ft => ft.life > 0);

  if (game.shake > 0) {
    game.shake = Math.max(0, game.shake - 34 * dt);
  }
}

function updateWaveDirector(dt) {
  if (game.waveBreakTimer > 0) {
    game.waveBreakTimer -= dt;
    if (game.waveBreakTimer <= 0) {
      startWave(game.wave + 1);
    }
    return;
  }

  game.waveElapsed += dt;

  // Dispatch staggered free-form encounters
  while (waveQueue.length > 0 && game.waveElapsed >= waveQueue[0].time) {
    const evt = waveQueue.shift();
    executeSpawnEvent(evt);
  }

  // Classic Space Invaders 4-note bass march pulse (speeds up as raiders dwindle!)
  const activeRaiders = enemies.filter(
    e => e.alive && e.type !== 'asteroidLg' && e.type !== 'asteroidSm' && e.type !== 'saucer'
  );
  if (activeRaiders.length > 0) {
    game.marchTimer -= dt;
    if (game.marchTimer <= 0) {
      AudioEngine.marchNote();
      const tempo = Math.max(0.24, Math.min(0.76, 0.24 + activeRaiders.length * 0.055));
      game.marchTimer = tempo;
    }
  }

  // Check wave completion (when all scheduled spawns arrived and all alien raiders are cleared)
  if (waveQueue.length === 0 && activeRaiders.length === 0) {
    // PegLeg-inspired speed bonus!
    const parTime = 24 + game.wave * 2.5;
    const speedRatio = Math.max(0, Math.min(1, (parTime - game.waveElapsed) / parTime));
    const speedBonus = Math.round((150 + speedRatio * 550) / 10) * 10;
    addScore(speedBonus);
    AudioEngine.waveClear();
    showBanner(
      `WAVE ${String(game.wave).padStart(2, '0')} CLEAR!`,
      `SPEED BONUS +${speedBonus}`,
      1800
    );
    game.waveBreakTimer = 2.0;
  }
}

function update(dt) {
  game.time += dt;
  updateStars(dt);

  if (game.state === 'playing') {
    updateWaveDirector(dt);
    updatePlayer(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updatePowerups(dt);

    // Compact dead entities
    enemies = enemies.filter(e => e.alive);
    playerBullets = playerBullets.filter(b => b.alive);
    enemyBullets = enemyBullets.filter(b => b.alive);
    powerups = powerups.filter(p => p.alive);
  }

  updateEffects(dt);
}

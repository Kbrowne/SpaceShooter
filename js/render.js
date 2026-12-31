// =========================================================================
// 8. RETRO ARCADE RENDERER (1970s Pixel Graphics & Starfield)
// =========================================================================
function renderStarfield() {
  for (const s of stars) {
    const twinkle = 0.72 + 0.28 * Math.sin(game.time * 3.2 + s.twinkleOffset);
    ctx.fillStyle = `rgba(226, 232, 240, ${(s.alpha * twinkle).toFixed(2)})`;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
  }
}

// Classic 1978 Space Invaders neon phosphor ground-line accent at the bottom edge
function renderArcadeBaseline() {
  const lineY = VIEW_H - 10;
  ctx.fillStyle = 'rgba(57, 255, 20, 0.45)';
  ctx.fillRect(16, lineY, VIEW_W - 32, 2);
}

function renderPlayer() {
  if (!player.alive) return;

  // Invulnerability blink
  if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) {
    return;
  }

  const px = Math.round(player.x);
  const py = Math.round(player.y);

  // Subtle retro pixel thruster flame underneath when moving
  const moving = player.thrustLevel > 0.08 || Math.hypot(player.vx, player.vy) > 45;
  if (moving) {
    const flicker = Math.floor(game.time * 24) % 2 === 0 ? 1 : 0;
    const flameH = (4 + flicker * 3) * (0.6 + player.thrustLevel * 0.6);
    ctx.fillStyle = COLORS.playerThrust;
    ctx.fillRect(px - 5, py + 13, 3, Math.round(flameH));
    ctx.fillRect(px + 2, py + 13, 3, Math.round(flameH));
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(px - 4, py + 13, 2, Math.round(flameH * 0.45));
    ctx.fillRect(px + 2, py + 13, 2, Math.round(flameH * 0.45));
  }

  drawPixelSprite(ctx, SPRITES.player, px, py, COLORS.player, PIXEL, COLORS.playerCore);

  // Crisp pixelated energy shield ring
  if (player.shield) {
    const r = 24;
    const segs = 12;
    const spin = game.time * 1.6;
    ctx.fillStyle = COLORS.shield;
    for (let i = 0; i < segs; i++) {
      const a = spin + (i / segs) * Math.PI * 2;
      const sx = Math.round(px + Math.cos(a) * r);
      const sy = Math.round(py + Math.sin(a) * r);
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
  }
}

function renderEnemies() {
  for (const e of enemies) {
    if (!e.alive) continue;
    const spriteDef = SPRITES[e.spriteKey];
    const matrix = Array.isArray(spriteDef[0]) ? spriteDef[e.animFrame % spriteDef.length] : spriteDef;
    const color = e.hitFlash > 0 ? COLORS.white : e.color;
    const accent = e.hitFlash > 0 ? COLORS.white : e.accent;

    drawPixelSprite(ctx, matrix, e.x, e.y, color, PIXEL, accent);

    // Subtle twinkling gold pixel glint on New Year's firework small asteroids
    if (e.type === 'asteroidSm' && e.isFirework && Math.floor(game.time * 8 + e.phase) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(Math.round(e.x - 2), Math.round(e.y - 2), 3, 3);
    }

    // Subtle pixel HP pips for damaged multi-HP enemies
    if (e.maxHp > 1 && e.hp < e.maxHp) {
      const barW = e.maxHp * 7 - 2;
      const startX = Math.round(e.x - barW / 2);
      const barY = Math.round(e.y - e.radius - 8);
      for (let i = 0; i < e.maxHp; i++) {
        ctx.fillStyle = i < e.hp ? e.color : 'rgba(148, 163, 184, 0.3)';
        ctx.fillRect(startX + i * 7, barY, 5, 3);
      }
    }
  }
}

function renderBullets() {
  // Player laser bolts
  for (const b of playerBullets) {
    if (!b.alive) continue;
    const x = Math.round(b.x - b.w / 2);
    const y = Math.round(b.y - b.h / 2);
    ctx.fillStyle = b.color;
    ctx.fillRect(x, y, b.w, b.h);
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(x + 1, y + 1, Math.max(2, b.w - 2), Math.max(4, Math.floor(b.h * 0.4)));
  }

  // Classic Space Invaders zig-zag / plasma enemy bolts
  for (const b of enemyBullets) {
    if (!b.alive) continue;
    const x = Math.round(b.x);
    const y = Math.round(b.y);
    const flip = Math.floor(b.age * 16) % 2 === 0 ? 1 : -1;

    ctx.fillStyle = COLORS.enemyShot;
    if (b.zigzag) {
      ctx.fillRect(x - 2 * flip, y - 6, 3, 3);
      ctx.fillRect(x, y - 3, 3, 3);
      ctx.fillRect(x + 2 * flip, y, 3, 3);
      ctx.fillRect(x, y + 3, 3, 3);
    } else {
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillStyle = COLORS.enemyShotCore;
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }
}

function renderPowerups() {
  for (const p of powerups) {
    if (!p.alive) continue;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const pulse = Math.floor(p.age * 8) % 2 === 0;

    // Pixel capsule frame
    ctx.fillStyle = '#070a12';
    ctx.fillRect(x - 11, y - 11, 22, 22);
    ctx.strokeStyle = pulse ? p.color : COLORS.white;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 10, y - 10, 20, 20);

    ctx.fillStyle = p.color;
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.letter, x + 1, y + 1);
  }
}

function renderEffects() {
  // Classic Space Invaders starburst hits & New Year's firework pixel rings
  for (const b of bursts) {
    const progress = 1 - Math.max(0, b.life / b.maxLife);
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.globalAlpha = alpha;
    if (b.isRing) {
      const r = 10 + progress * 46;
      const dots = 16;
      for (let i = 0; i < dots; i++) {
        const a = (i / dots) * Math.PI * 2 + progress * 0.4;
        ctx.fillStyle = i % 2 === 0 ? b.color : (b.secondaryColor || COLORS.white);
        ctx.fillRect(Math.round(b.x + Math.cos(a) * r) - 1, Math.round(b.y + Math.sin(a) * r) - 1, 3, 3);
      }
    } else {
      drawPixelSprite(ctx, SPRITES.explosion, b.x, b.y, b.color, b.scale);
    }
  }
  ctx.globalAlpha = 1;

  // Square pixel debris & twinkling firework sparks
  for (const p of particles) {
    let alpha = Math.max(0, p.life / p.maxLife);
    if (p.twinkle) {
      const flicker = Math.sin(game.time * 28 + (p.twinklePhase || 0)) > -0.25 ? 1 : 0.35;
      alpha *= flicker;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.prevX !== undefined) {
      const midX = Math.round((p.x + p.prevX) / 2);
      const midY = Math.round((p.y + p.prevY) / 2);
      ctx.fillRect(midX, midY, Math.max(2, p.size - 1), Math.max(2, p.size - 1));
    }
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Arcade floating score & power-up callouts
  ctx.font = '9px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }
  ctx.globalAlpha = 1;
}

// Subtle pixel reticle when steering with mouse in hybrid mode
function renderMouseTarget() {
  if (game.state !== 'playing' || controlMode !== 'hybrid' || !pointer.active) return;
  const x = Math.round(pointer.x);
  const y = Math.round(pointer.y);
  ctx.fillStyle = 'rgba(57, 255, 20, 0.35)';
  ctx.fillRect(x - 6, y, 4, 1);
  ctx.fillRect(x + 3, y, 4, 1);
  ctx.fillRect(x, y - 6, 1, 4);
  ctx.fillRect(x, y + 3, 1, 4);
}

function render() {
  const scaleX = canvas.width / VIEW_W;
  const scaleY = canvas.height / VIEW_H;

  ctx.save();
  ctx.scale(scaleX, scaleY);
  ctx.imageSmoothingEnabled = false;

  // Deep CRT space black
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Screen shake offset
  if (game.shake > 0.2) {
    const sx = Math.round((Math.random() - 0.5) * game.shake * 1.4);
    const sy = Math.round((Math.random() - 0.5) * game.shake * 1.4);
    ctx.translate(sx, sy);
  }

  renderStarfield();
  renderArcadeBaseline();

  if (game.state !== 'title') {
    renderPowerups();
    renderEnemies();
    renderBullets();
    renderPlayer();
    renderMouseTarget();
    renderEffects();
  }

  ctx.restore();
}

// Animated pixel parade on the Title Screen preview canvas
function drawTitlePreview() {
  const preview = document.getElementById('title-preview');
  if (!preview) return;
  const pctx = preview.getContext('2d');
  pctx.imageSmoothingEnabled = false;
  pctx.clearRect(0, 0, preview.width, preview.height);

  const frame = Math.floor(game.time * 2.6) % 2;
  const bob1 = Math.round(Math.sin(game.time * 3.0) * 3);
  const bob2 = Math.round(Math.sin(game.time * 3.0 + 1.4) * 3);
  const bob3 = Math.round(Math.sin(game.time * 3.0 + 2.8) * 3);

  drawPixelSprite(pctx, SPRITES.squid[frame], 36, 22 + bob1, COLORS.squid, 2);
  drawPixelSprite(pctx, SPRITES.crab[frame], 92, 22 + bob2, COLORS.crab, 2);
  drawPixelSprite(pctx, SPRITES.seeker[frame], 168, 22 + bob3, COLORS.seeker, 2);
  drawPixelSprite(pctx, SPRITES.saucer[frame], 226, 22 + bob1, COLORS.saucer, 2);

  // Player ship hovering cleanly below the raiders
  drawPixelSprite(pctx, SPRITES.player, 130, 56, COLORS.player, 2, COLORS.playerCore);
}

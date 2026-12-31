// =========================================================================
// 3. 1970s PIXEL-ART SPRITE MATRICES & RENDER HELPER
// =========================================================================
const SPRITES = {
  // Player starfighter (classic Space Invaders cannon silhouette evolved for free-flight)
  player: [
    '.....1.....',
    '....111....',
    '....121....',
    '...11211...',
    '.1.11111.1.',
    '11111211111',
    '11111111111',
    '11.11.11.11',
    '1...1.1...1'
  ],

  // Classic Space Invaders Squid (2 frames)
  squid: [
    [
      '...11...',
      '..1111..',
      '.111111.',
      '11.11.11',
      '11111111',
      '..1..1..',
      '.1.11.1.',
      '1.1..1.1'
    ],
    [
      '...11...',
      '..1111..',
      '.111111.',
      '11.11.11',
      '11111111',
      '.1.11.1.',
      '1......1',
      '.1....1.'
    ]
  ],

  // Classic Space Invaders Crab (2 frames)
  crab: [
    [
      '..1.....1..',
      '...1...1...',
      '..1111111..',
      '.11.111.11.',
      '11111111111',
      '1.1111111.1',
      '1.1.....1.1',
      '...11.11...'
    ],
    [
      '..1.....1..',
      '1..1...1..1',
      '1.1111111.1',
      '111.111.111',
      '11111111111',
      '.111111111.',
      '..1.....1..',
      '.1.......1.'
    ]
  ],

  // Classic Space Invaders Octopus / Seeker Raider (2 frames)
  seeker: [
    [
      '....1111....',
      '.1111111111.',
      '111111111111',
      '111..11..111',
      '111111111111',
      '...11..11...',
      '..11.11.11..',
      '11........11'
    ],
    [
      '....1111....',
      '.1111111111.',
      '111111111111',
      '111..11..111',
      '111111111111',
      '..111..111..',
      '.11..11..11.',
      '..11....11..'
    ]
  ],

  // Sleek Raider Lancer (PegLeg-style fast strafer, 2 frames)
  lancer: [
    [
      '....111....',
      '..1112111..',
      '.11.111.11.',
      '11111111111',
      '1..11.11..1',
      '...1...1...',
      '..1.....1..'
    ],
    [
      '....111....',
      '..1112111..',
      '.11.111.11.',
      '11111111111',
      '.1.11.11.1.',
      '..1.....1..',
      '.1.......1.'
    ]
  ],

  // Classic Mystery UFO Saucer (2 frames of blinking lights)
  saucer: [
    [
      '.....111111.....',
      '...1111111111...',
      '..111111111111..',
      '.11.11.11.11.11.',
      '1111111111111111',
      '..111..11..111..',
      '...1........1...'
    ],
    [
      '.....111111.....',
      '...1111111111...',
      '..111111111111..',
      '.11211.11211.11.',
      '1111111111111111',
      '..111..11..111..',
      '...1........1...'
    ]
  ],

  // Pixel Asteroid (Large & Small)
  asteroidLg: [
    '...11111...',
    '.11221111..',
    '1121111111.',
    '11111121111',
    '11111111111',
    '1112111111.',
    '.111111111.',
    '..1111111..',
    '...11.11...'
  ],
  asteroidSm: [
    '..111..',
    '.12111.',
    '1111111',
    '111211.',
    '.11111.',
    '..111..'
  ],

  // Classic Space Invaders starburst explosion
  explosion: [
    '.1...1...1.',
    '..1..1..1..',
    '...1...1...',
    '11.......11',
    '...1...1...',
    '..1..1..1..',
    '.1...1...1.'
  ]
};

function getSpriteSize(matrix, scale = PIXEL) {
  return {
    w: matrix[0].length * scale,
    h: matrix.length * scale
  };
}

function drawPixelSprite(targetCtx, matrix, cx, cy, primaryColor, scale = PIXEL, accentColor = COLORS.white) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const startX = Math.round(cx - (cols * scale) / 2);
  const startY = Math.round(cy - (rows * scale) / 2);

  for (let r = 0; r < rows; r++) {
    const row = matrix[r];
    for (let c = 0; c < cols; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      targetCtx.fillStyle = ch === '2' ? accentColor : primaryColor;
      targetCtx.fillRect(startX + c * scale, startY + r * scale, scale, scale);
    }
  }
}

// Render tiny pixel ships for the HUD lives display
function buildMiniShipSVG(color = COLORS.player) {
  const m = SPRITES.player;
  const rects = [];
  for (let r = 0; r < m.length; r++) {
    for (let c = 0; c < m[r].length; c++) {
      if (m[r][c] !== '.') {
        const fill = m[r][c] === '2' ? COLORS.playerCore : color;
        rects.push(`<rect x="${c * 2}" y="${r * 2}" width="2" height="2" fill="${fill}"/>`);
      }
    }
  }
  return `<svg width="${m[0].length * 2}" height="${m.length * 2}" viewBox="0 0 ${m[0].length * 2} ${m.length * 2}" style="image-rendering:pixelated">${rects.join('')}</svg>`;
}

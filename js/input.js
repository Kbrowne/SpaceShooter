// =========================================================================
// 4. INPUT STATE (PegLeg Mouse Steering + Keyboard + Mobile Touch)
// =========================================================================
const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false
};

const joy = {
  active: false,
  x: 0,
  y: 0
};

const pointer = {
  active: false,
  down: false,
  x: VIEW_W / 2,
  y: VIEW_H * 0.78
};

let controlMode = 'hybrid'; // 'hybrid' (Mouse + Keyboard) or 'keys' (Keyboard only)

function canvasClientToView(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: VIEW_W / 2, y: VIEW_H / 2 };
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H
  };
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }

  if (e.code === 'KeyM') {
    AudioEngine.init();
    const muted = AudioEngine.toggleMute();
    const muteBtn = document.getElementById('mute-btn');
    if (muteBtn) muteBtn.textContent = muted ? 'OFF' : 'SFX';
    return;
  }

  if (e.code === 'KeyP' || e.code === 'Escape') {
    const instrEl = document.getElementById('instructions-overlay');
    if (e.code === 'Escape' && instrEl && !instrEl.classList.contains('hidden')) {
      closeInstructions();
      return;
    }
    if (game.state === 'playing' || game.state === 'paused') {
      togglePause();
    }
    return;
  }

  if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; pointer.active = false; }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; pointer.active = false; }
  if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; pointer.active = false; }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; pointer.active = false; }
  if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') {
    keys.fire = true;
    AudioEngine.init();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') keys.fire = false;
});

// Mouse controls on the game canvas (PegLeg-style free-roaming pointer steering)
canvas.addEventListener('mousemove', (e) => {
  if (controlMode !== 'hybrid' || game.state !== 'playing') return;
  const pt = canvasClientToView(e.clientX, e.clientY);
  pointer.x = pt.x;
  pointer.y = pt.y;
  pointer.active = true;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  AudioEngine.init();
  if (game.state !== 'playing') return;
  pointer.down = true;
  if (controlMode === 'hybrid') {
    const pt = canvasClientToView(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
  }
});

window.addEventListener('mouseup', () => {
  pointer.down = false;
});

window.addEventListener('blur', () => {
  keys.left = keys.right = keys.up = keys.down = keys.fire = false;
  pointer.down = false;
  joy.active = false;
  joy.x = 0;
  joy.y = 0;
});

// Mobile Fire Button
(function bindFireTouch() {
  const el = document.getElementById('btn-fire');
  if (!el) return;
  let activeTouchId = null;

  const down = (e) => {
    e.preventDefault();
    AudioEngine.init();
    if (e.changedTouches && e.changedTouches.length > 0) {
      if (activeTouchId !== null) return;
      activeTouchId = e.changedTouches[0].identifier;
    }
    keys.fire = true;
    el.classList.add('active');
  };

  const up = (e) => {
    if (e.changedTouches) {
      let matched = false;
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          matched = true;
          break;
        }
      }
      if (!matched) return;
      activeTouchId = null;
    }
    e.preventDefault();
    keys.fire = false;
    el.classList.remove('active');
  };

  el.addEventListener('touchstart', down, { passive: false });
  el.addEventListener('touchend', up, { passive: false });
  el.addEventListener('touchcancel', up, { passive: false });
  el.addEventListener('mousedown', down);
  el.addEventListener('mouseup', up);
  el.addEventListener('mouseleave', up);
})();

// Mobile Analog Thumb Joystick
(function bindJoystick() {
  const zone = document.getElementById('joystick-zone');
  const knob = document.getElementById('joystick-knob');
  if (!zone || !knob) return;

  let activeTouchId = null;
  let mouseDragging = false;

  function resetJoystick() {
    activeTouchId = null;
    mouseDragging = false;
    joy.active = false;
    joy.x = 0;
    joy.y = 0;
    knob.classList.remove('dragging');
    knob.style.transform = 'translate(0px, 0px)';
  }

  function updateFromClient(clientX, clientY) {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.35;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    const mag = Math.hypot(nx, ny);
    if (mag < 0.14) {
      joy.x = 0;
      joy.y = 0;
    } else {
      joy.x = nx;
      joy.y = ny;
    }
    joy.active = true;
    pointer.active = false;
  }

  zone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    AudioEngine.init();
    if (activeTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    activeTouchId = t.identifier;
    knob.classList.add('dragging');
    updateFromClient(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (activeTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        e.preventDefault();
        updateFromClient(t.clientX, t.clientY);
        break;
      }
    }
  }, { passive: false });

  const endTouch = (e) => {
    if (activeTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        resetJoystick();
        break;
      }
    }
  };
  window.addEventListener('touchend', endTouch, { passive: true });
  window.addEventListener('touchcancel', endTouch, { passive: true });

  zone.addEventListener('mousedown', (e) => {
    e.preventDefault();
    AudioEngine.init();
    mouseDragging = true;
    knob.classList.add('dragging');
    updateFromClient(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDragging) return;
    updateFromClient(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (mouseDragging) resetJoystick();
  });
})();

(function detectTouchControls() {
  const isCoarse = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const isMobileTouch = (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)
    && Math.min(window.screen.width, window.screen.height) <= 950;
  if (isCoarse || isMobileTouch) {
    document.body.classList.add('touch-device');
  }
  window.addEventListener('touchstart', () => {
    document.body.classList.add('touch-device');
  }, { once: true, passive: true });
})();

// input.js — keyboard state for two players on one keyboard, plus mouse clicks.
// P1: A/D move, W jump, S block, F jab, G kick, H fireball, J super, double-tap A/D dash.
// P2: arrows move/jump/block, K jab, L kick, I fireball, O super, double-tap arrows dash.

const Input = (() => {
  const down = new Set();
  const pressed = new Set(); // keys pressed since last poll (edge-triggered)
  const lastTap = {}; // key -> time of last tap, for double-tap dash
  let dashKey = null; // 'left' | 'right' consumed by a fighter this frame

  const P1_KEYS = {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', fireball: 'KeyH', special: 'KeyJ',
  };
  const P2_KEYS = {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    jab: 'KeyK', kick: 'KeyL', fireball: 'KeyI', special: 'KeyO',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    const now = performance.now();
    if (!down.has(e.code)) {
      // double-tap detection for dash
      if (lastTap[e.code] && now - lastTap[e.code] < 260) {
        dashKey = e.code;
        lastTap[e.code] = 0;
      } else {
        lastTap[e.code] = now;
      }
      pressed.add(e.code);
    }
    down.add(e.code);
  }
  function onKeyUp(e) { down.delete(e.code); }

  function held(code) { return down.has(code); }
  function wasPressed(code) { return pressed.has(code); }

  function readPlayer(keys) {
    const p = {
      left: held(keys.left), right: held(keys.right),
      up: wasPressed(keys.up), block: held(keys.down), down: held(keys.down),
      jab: wasPressed(keys.jab), kick: wasPressed(keys.kick),
      fireball: wasPressed(keys.fireball), special: wasPressed(keys.special),
      dashLeft: false, dashRight: false,
    };
    if (dashKey === keys.left) p.dashLeft = true;
    if (dashKey === keys.right) p.dashRight = true;
    return p;
  }

  function endFrame() {
    pressed.clear();
    dashKey = null;
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function anyPressed() { return pressed.size > 0; }

  return { attach, readPlayer, endFrame, anyPressed, P1_KEYS, P2_KEYS, held, wasPressed };
})();

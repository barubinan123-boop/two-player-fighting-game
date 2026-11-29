// fighter.js — one fighter: physics, states, moves, health, meter, combos.
// States: idle, walk, jump, crouch, block, attack, hitstun, dash, ko, win.
// A move is a timed window: startup -> active (hits once) -> recovery.

function makeFighter(def, side, x) {
  const f = {
    def, side, // side: 1 faces right, -1 faces left
    x, y: GROUND_Y, vx: 0, vy: 0,
    w: 64, h: 128,
    hp: def.hp, maxHp: def.hp,
    meter: 0, // 0..100, full = super ready
    state: 'idle',
    stateT: 0, // frames in this state
    move: null, // current MOVE_DEFS entry
    moveHitDone: false,
    facing: side,
    blocking: false,
    onGround: true,
    combo: 0, // hits landed in current combo
    comboTimer: 0,
    roundsWon: 0,
    dashT: 0,
    hitFlash: 0,
    walkPhase: 0,
    koT: 0,
  };
  return f;
}

function fighterCenter(f) { return { x: f.x, y: f.y - f.h / 2 }; }

function startMove(f, moveKey) {
  const m = MOVE_DEFS[moveKey];
  if (!m) return false;
  if (m.costsMeter && f.meter < m.costsMeter) return false;
  if (f.state === 'attack' || f.state === 'hitstun' || f.state === 'ko') return false;
  if (!f.onGround && moveKey !== 'fireball') return false;
  f.move = m; f.moveKey = moveKey;
  f.state = 'attack'; f.stateT = 0; f.moveHitDone = false;
  if (m.costsMeter) f.meter -= m.costsMeter;
  if (moveKey === 'fireball') AudioFX.sfx.fireball();
  else if (moveKey === 'special') { AudioFX.sfx.fireball(); }
  else if (moveKey === 'kick' || moveKey === 'sweep') AudioFX.sfx.kick();
  else AudioFX.sfx.jab();
  return true;
}

function startDash(f, dir) {
  if (f.state === 'attack' || f.state === 'hitstun' || f.state === 'ko') return;
  if (!f.onGround) return;
  f.state = 'dash'; f.stateT = 0; f.dashT = 12; f.dashDir = dir;
  AudioFX.sfx.dash();
}

function takeHit(f, dmg, kb, attacker) {
  if (f.state === 'ko') return 0;
  if (f.blocking && f.onGround) {
    // chip damage only, attacker gains a little meter, defender gains more
    f.hp = Math.max(1, f.hp - 1);
    f.meter = Math.min(100, f.meter + 8);
    attacker.meter = Math.min(100, attacker.meter + 2);
    AudioFX.sfx.block();
    return 'block';
  }
  f.hp = Math.max(0, f.hp - dmg);
  f.meter = Math.min(100, f.meter + 10);
  attacker.meter = Math.min(100, attacker.meter + MOVE_DEFS[attacker.moveKey || 'jab'].meter);
  attacker.combo += 1;
  attacker.comboTimer = 90;
  f.vx = kb * attacker.facing;
  f.state = 'hitstun'; f.stateT = 0; f.hitFlash = 8;
  AudioFX.sfx.hit();
  if (f.hp <= 0) {
    f.state = 'ko'; f.stateT = 0; f.koT = 0;
    AudioFX.sfx.ko();
  }
  return 'hit';
}

function updateFighter(f, foe, input, dt) {
  const T = 1; // fixed 60fps step
  f.stateT += T;
  if (f.hitFlash > 0) f.hitFlash--;
  if (f.comboTimer > 0) { f.comboTimer--; if (f.comboTimer === 0) f.combo = 0; }

  // gravity
  if (!f.onGround) {
    f.vy += 0.9;
    f.y += f.vy;
    if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
  }

  // face the opponent
  f.facing = foe.x >= f.x ? 1 : -1;

  switch (f.state) {
    case 'idle':
    case 'walk': {
      // attacks first: a crouching kick (down + kick) is a sweep, not a block
      if (input.down && input.kick) { startMove(f, 'sweep'); break; }
      if (input.jab) { startMove(f, 'jab'); break; }
      if (input.kick) { startMove(f, 'kick'); break; }
      if (input.fireball) { startMove(f, 'fireball'); break; }
      if (input.special) { startMove(f, 'special'); break; }
      f.blocking = input.block && f.onGround;
      if (f.blocking) { f.state = 'block'; f.stateT = 0; break; }
      let mv = 0;
      if (input.left) mv -= 1;
      if (input.right) mv += 1;
      if (mv !== 0) {
        f.state = 'walk'; f.walkPhase += 0.25;
        f.x += mv * f.def.speed;
      } else if (f.state === 'walk') { f.state = 'idle'; f.stateT = 0; }
      if (input.up && f.onGround) {
        f.vy = f.def.jump; f.onGround = false; f.state = 'jump'; f.stateT = 0;
        AudioFX.sfx.jump();
      }
      if (input.dashLeft) startDash(f, -1);
      if (input.dashRight) startDash(f, 1);
      break;
    }
    case 'block': {
      // you can attack out of a block (a crouching kick is a sweep)
      if (input.down && input.kick) { startMove(f, 'sweep'); break; }
      if (input.jab) { startMove(f, 'jab'); break; }
      if (input.kick) { startMove(f, 'kick'); break; }
      if (input.fireball) { startMove(f, 'fireball'); break; }
      if (input.special) { startMove(f, 'special'); break; }
      f.blocking = input.block && f.onGround;
      if (!f.blocking) { f.state = 'idle'; f.stateT = 0; }
      if (input.up && f.onGround) { f.vy = f.def.jump; f.onGround = false; f.state = 'jump'; f.stateT = 0; }
      break;
    }
    case 'jump': {
      let mv = 0;
      if (input.left) mv -= 1;
      if (input.right) mv += 1;
      f.x += mv * f.def.speed * 0.8;
      if (input.fireball) startMove(f, 'fireball');
      break;
    }
    case 'dash': {
      f.x += f.dashDir * 11;
      if (f.stateT >= 12) { f.state = 'idle'; f.stateT = 0; }
      break;
    }
    case 'attack': {
      const m = f.move;
      if (!m) { f.state = 'idle'; break; }
      const total = m.startup + m.active + m.recover;
      // lunge forward a little on melee moves
      if (f.stateT < m.startup && !m.projectile) f.x += f.facing * 1.2;
      if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
      break;
    }
    case 'hitstun': {
      f.x += f.vx; f.vx *= 0.82;
      if (f.stateT >= 14) { f.state = 'idle'; f.stateT = 0; }
      break;
    }
    case 'ko': {
      f.koT++;
      break;
    }
    case 'win': break;
  }

  // keep fighters inside the arena and apart
  f.x = Math.max(60, Math.min(GAME_W - 60, f.x));
  const minGap = 58;
  if (Math.abs(f.x - foe.x) < minGap && f.state !== 'ko' && foe.state !== 'ko') {
    const push = (minGap - Math.abs(f.x - foe.x)) / 2;
    if (f.x < foe.x) { f.x -= push; foe.x += push; }
    else { f.x += push; foe.x -= push; }
  }
}

// Resolve one attack's active frames against the other fighter.
// Returns 'hit' | 'block' | 'whiff' | null (not in active window).
function resolveAttack(att, def, projectiles) {
  if (att.state !== 'attack' || !att.move) return null;
  const m = att.move;
  const inWindow = att.stateT >= m.startup && att.stateT < m.startup + m.active;
  if (!inWindow || att.moveHitDone) return null;
  if (m.projectile) {
    // spawn the projectile once, at the start of the active window
    if (att.stateT === m.startup) {
      projectiles.push({
        x: att.x + att.facing * 50, y: att.y - 78,
        vx: att.facing * 9, owner: att,
        color: att.def.projectileColor, dmg: m.dmg, kb: m.kb, life: 130,
      });
      att.moveHitDone = true;
      return 'fireball';
    }
    return null;
  }
  const dist = Math.abs(def.x - att.x);
  const reach = m.range + (att.moveKey === 'special' ? 0 : 0);
  const inFront = (def.x - att.x) * att.facing > 0;
  if (dist <= reach && inFront) {
    att.moveHitDone = true;
    return takeHit(def, m.dmg, m.kb, att);
  }
  return 'whiff';
}

function updateProjectiles(projectiles, fighters) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx; p.life--;
    let dead = p.life <= 0 || p.x < -20 || p.x > GAME_W + 20;
    if (!dead) {
      for (const f of fighters) {
        if (f === p.owner || f.state === 'ko') continue;
        if (Math.abs(f.x - p.x) < 46 && Math.abs((f.y - 70) - p.y) < 80) {
          takeHit(f, p.dmg, p.kb, p.owner);
          dead = true;
          break;
        }
      }
    }
    if (dead) projectiles.splice(i, 1);
  }
}

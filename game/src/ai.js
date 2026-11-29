// ai.js — CPU opponent: reads the fight, picks moves, has a reaction delay
// and a difficulty knob so the ladder gets harder as you climb.

function makeAI(difficulty) {
  // difficulty 0..2 (rookie -> final). Higher = faster reactions, more specials.
  return {
    difficulty,
    react: [26, 18, 11][difficulty] || 18,
    thinkT: 0,
    plan: null, // {action, until}
    aggro: [0.45, 0.6, 0.75][difficulty] || 0.6,
  };
}

function aiInput(ai, me, foe, projectiles) {
  const input = {
    left: false, right: false, up: false, block: false,
    jab: false, kick: false, fireball: false, special: false,
    dashLeft: false, dashRight: false, down: false,
  };
  if (me.state === 'ko' || me.state === 'hitstun' || me.state === 'attack') return input;

  ai.thinkT++;
  if (ai.thinkT < ai.react) return input; // thinking: stand still, look alive
  ai.thinkT = 0;

  const dist = Math.abs(foe.x - me.x);
  const dir = foe.x > me.x ? 1 : -1;
  const toward = dir > 0 ? 'right' : 'left';
  const foeAttacking = foe.state === 'attack' && foe.move && foe.stateT < foe.move.startup + 2;
  const incomingBall = projectiles.some(p => p.owner === foe && Math.sign(p.vx) === -dir * -1 && Math.abs(p.x - me.x) < 220 && Math.sign(p.x - me.x) === dir);

  // 1. defend: block a close attack or an incoming projectile
  if ((foeAttacking && dist < 130) || incomingBall) {
    if (Math.random() < 0.7) { input.block = true; input.down = true; return input; }
  }
  // 2. punish: foe recovering from a whiffed move
  if (foe.state === 'attack' && foe.move && foe.stateT > foe.move.startup + foe.move.active) {
    if (dist < 110 && Math.random() < 0.8) { input.kick = true; return input; }
  }
  // 3. super when full and close
  if (me.meter >= 100 && dist < 150 && Math.random() < 0.85) { input.special = true; return input; }
  // 4. fireball at mid range, not too often
  if (dist > 260 && dist < 620 && Math.random() < 0.3) { input.fireball = true; return input; }
  // 5. close in
  if (dist > 110) {
    input[toward] = true;
    if (dist > 320 && Math.random() < 0.25) {
      if (dir > 0) input.dashRight = true; else input.dashLeft = true;
    }
    return input;
  }
  // 6. in range: pick a move
  const r = Math.random();
  if (r < 0.34 * ai.aggro + 0.15) input.jab = true;
  else if (r < 0.6 * ai.aggro + 0.2) input.kick = true;
  else if (r < 0.75) { input.down = true; input.kick = true; } // sweep
  else if (r < 0.85) input.block = true; // bait
  else if (dist < 200) input.fireball = true; // point-blank fireball
  return input;
}

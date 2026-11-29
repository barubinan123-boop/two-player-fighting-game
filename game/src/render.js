// render.js — all canvas drawing: arena, fighters, effects, HUD.
// Warm, detailed, hand-drawn vector art. No images, no network.

function drawArena(ctx, arena, t) {
  const g = ctx.createLinearGradient(0, 0, 0, GAME_H);
  g.addColorStop(0, arena.sky[0]);
  g.addColorStop(0.55, arena.sky[1]);
  g.addColorStop(1, arena.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  // sun / moon glow
  const glow = ctx.createRadialGradient(1060, 130, 10, 1060, 130, 220);
  glow.addColorStop(0, 'rgba(255,220,150,0.85)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(800, -90, 520, 440);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(1060, 130, 46, 0, Math.PI * 2); ctx.fill();

  // distant rooftops
  ctx.fillStyle = 'rgba(20,10,30,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  for (let x = 0; x <= GAME_W; x += 90) {
    const h = 330 + ((x * 37) % 70);
    ctx.lineTo(x, h); ctx.lineTo(x + 45, h - 26); ctx.lineTo(x + 90, h);
  }
  ctx.lineTo(GAME_W, 460); ctx.lineTo(GAME_W, GAME_H); ctx.lineTo(0, GAME_H);
  ctx.closePath(); ctx.fill();

  // windows on the rooftops
  ctx.fillStyle = 'rgba(255,190,90,0.75)';
  for (let i = 0; i < 26; i++) {
    const wx = (i * 53 + 31) % GAME_W;
    const wy = 350 + ((i * 29) % 60);
    ctx.fillRect(wx, wy, 10, 14);
  }

  // string lights across the top
  ctx.strokeStyle = 'rgba(30,16,8,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 90); ctx.quadraticCurveTo(640, 190, GAME_W, 80);
  ctx.stroke();
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = u * GAME_W;
    const y = 90 + Math.sin(u * Math.PI) * 52;
    const flick = 0.75 + 0.25 * Math.sin(t * 0.05 + i * 1.7);
    ctx.fillStyle = i % 2 ? `rgba(255,157,46,${flick})` : `rgba(255,214,120,${flick})`;
    ctx.beginPath(); ctx.arc(x, y + 8, 6, 0, Math.PI * 2); ctx.fill();
  }

  // market stalls left and right (framing the fight)
  drawStall(ctx, 30, 470, '#8a3b2a', '#ffb347', 'SPICES · 12 JARS');
  drawStall(ctx, GAME_W - 250, 470, '#2a4a6b', '#7fd4ff', 'FANS · 9 STYLES');
  // hanging lanterns
  for (let i = 0; i < 5; i++) {
    const lx = 330 + i * 150;
    const sway = Math.sin(t * 0.02 + i) * 4;
    ctx.strokeStyle = '#1c0f08'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 150); ctx.lineTo(lx + sway, 205); ctx.stroke();
    ctx.fillStyle = arena.lantern;
    ctx.beginPath(); ctx.ellipse(lx + sway, 224, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    ctx.beginPath(); ctx.ellipse(lx + sway, 224, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a2e10';
    ctx.fillRect(lx + sway - 10, 200, 20, 5);
    ctx.fillRect(lx + sway - 10, 243, 20, 5);
  }

  // ground
  ctx.fillStyle = arena.ground;
  ctx.fillRect(0, GROUND_Y, GAME_W, GAME_H - GROUND_Y);
  ctx.fillStyle = arena.groundTop;
  ctx.fillRect(0, GROUND_Y, GAME_W, 10);
  // cobbles
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const cx = (i * 67) % GAME_W;
    ctx.beginPath(); ctx.moveTo(cx, GROUND_Y + 22 + (i % 3) * 26); ctx.lineTo(cx + 34, GROUND_Y + 22 + (i % 3) * 26); ctx.stroke();
  }
  // warm light pool under the fighters
  const pool = ctx.createRadialGradient(640, GROUND_Y + 30, 20, 640, GROUND_Y + 30, 420);
  pool.addColorStop(0, 'rgba(255,180,80,0.20)');
  pool.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(220, GROUND_Y, 840, GAME_H - GROUND_Y);
}

function drawStall(ctx, x, y, color, awning, label) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 220, 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x, y + 60, 220, 30);
  // awning stripes
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? awning : '#fff3d6';
    ctx.fillRect(x + i * 37, y - 26, 37, 26);
  }
  // goods: jars and fans
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#ff5a3c', '#ffd23e', '#3fa7ff', '#7dff8a', '#ff9de2'][i];
    ctx.beginPath(); ctx.arc(x + 28 + i * 38, y + 34, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 110, y + 80);
}

// ---- fighters ----

function limb(ctx, x, y, len, ang, width, color) {
  const x2 = x + Math.cos(ang) * len;
  const y2 = y + Math.sin(ang) * len;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  return { x: x2, y: y2 };
}

function drawFighter(ctx, f, t) {
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x) * 2 : 0;
  const flash = f.hitFlash > 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(dir, 1);
  if (flash) ctx.globalAlpha = 0.6;

  const d = f.def;
  const skin = d.id === 'sari' ? '#f2c29b' : '#e8b98a';
  const cloth = d.color;
  const dark = d.dark;

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 46, 9, 0, 0, Math.PI * 2); ctx.fill();

  if (f.state === 'ko') {
    // lying flat, stars circling
    ctx.rotate(0.02);
    drawBodyFlat(ctx, skin, cloth, dark, d);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const a = t * 0.06 + i * 2.1;
      const sx = f.x + Math.cos(a) * 34;
      const sy = f.y - 96 + Math.sin(a) * 10;
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', sx, sy);
    }
    return;
  }

  const crouch = f.state === 'block' || f.moveKey === 'sweep';
  const hipY = crouch ? -58 : -72;
  const headY = crouch ? -102 : -118;
  const lean = f.state === 'dash' ? 0.35 : f.state === 'walk' ? 0.08 : f.state === 'hitstun' ? -0.3 : 0;

  ctx.rotate(lean);

  // legs
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 0.5 : 0;
  const kickExt = (f.state === 'attack' && (f.moveKey === 'kick' || f.moveKey === 'sweep'))
    ? Math.min(1, f.stateT / 6) : 0;
  const legLen = 58;
  if (kickExt > 0) {
    // one leg extended forward
    limb(ctx, 0, hipY, legLen, 0.15 + legSwing * 0.3, 13, dark);
    const ext = limb(ctx, 0, hipY, legLen + 26 * kickExt, -0.12 * kickExt, 13, skin);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(ext.x, ext.y, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    limb(ctx, -6, hipY, legLen, Math.PI / 2 + 0.25 + legSwing, 13, dark);
    limb(ctx, 6, hipY, legLen, Math.PI / 2 - 0.25 - legSwing, 13, dark);
  }

  // torso
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.roundRect(-20, headY + 16, 40, hipY - headY - 12, 10);
  ctx.fill();
  // belt / sash
  ctx.fillStyle = d.light;
  ctx.fillRect(-20, hipY - 6, 40, 8);
  if (d.id === 'sari') {
    // flowing scarf
    ctx.strokeStyle = '#ff9d2e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-14, headY + 22);
    ctx.quadraticCurveTo(-52 - Math.sin(t * 0.1) * 8, headY + 34, -66, headY + 10 + Math.sin(t * 0.07) * 6);
    ctx.stroke();
  } else {
    // butcher apron
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.roundRect(-16, headY + 20, 32, hipY - headY - 16, 6);
    ctx.fill();
  }

  // arms — pose depends on state
  const shY = headY + 26;
  let armA1 = 0.5, armA2 = 0.9, armB1 = -0.4, armB2 = -0.9;
  if (f.state === 'attack' && f.moveKey === 'jab') {
    const ext = Math.min(1, f.stateT / 4);
    armA1 = -0.15 * ext; armA2 = -0.1 * ext;
    armB1 = 0.9; armB2 = 1.4;
  } else if (f.state === 'attack' && f.moveKey === 'fireball') {
    armA1 = -0.5; armA2 = -0.4; armB1 = -0.5; armB2 = -0.4;
  } else if (f.state === 'attack' && f.moveKey === 'special') {
    armA1 = -1.2; armA2 = -0.6; armB1 = 0.6; armB2 = 1.2;
  } else if (f.state === 'block') {
    armA1 = -0.9; armA2 = -1.4; armB1 = -0.7; armB2 = -1.2;
  } else if (f.state === 'hitstun') {
    armA1 = -2.4; armA2 = -2.0; armB1 = -2.8; armB2 = -2.2;
  } else if (f.state === 'jump') {
    armA1 = -2.6; armA2 = -2.2; armB1 = 0.6; armB2 = 0.9;
  }
  const elbowA = limb(ctx, 14, shY, 30, armA1, 11, skin);
  limb(ctx, elbowA.x, elbowA.y, 30, armA2, 10, skin);
  const elbowB = limb(ctx, -14, shY, 30, Math.PI - armB1, 11, skin);
  limb(ctx, elbowB.x, elbowB.y, 30, Math.PI - armB2, 10, skin);

  // weapon in the front hand
  if (d.id === 'sari') {
    // folding fan
    ctx.save();
    ctx.translate(elbowA.x + Math.cos(armA2) * 30, elbowA.y + Math.sin(armA2) * 30);
    ctx.rotate(armA2 + 0.6);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(26, -14); ctx.lineTo(26, 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c22e18'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(24, -10 + i * 10); ctx.stroke();
    }
    ctx.restore();
  } else {
    // cleaver
    ctx.save();
    ctx.translate(elbowA.x + Math.cos(armA2) * 30, elbowA.y + Math.sin(armA2) * 30);
    ctx.rotate(armA2 + 0.4);
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath(); ctx.roundRect(-4, -6, 44, 26, 4); ctx.fill();
    ctx.fillStyle = '#5a3220';
    ctx.fillRect(-14, 2, 12, 8);
    ctx.restore();
  }

  // head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(4, headY, 17, 0, Math.PI * 2); ctx.fill();
  // hair
  ctx.fillStyle = d.id === 'sari' ? '#2b1a12' : '#3a2a1a';
  ctx.beginPath(); ctx.arc(0, headY - 5, 17, Math.PI, Math.PI * 2); ctx.fill();
  if (d.id === 'sari') {
    ctx.beginPath(); ctx.arc(-14, headY - 2, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath(); ctx.arc(10, headY - 16, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(-14, headY - 20, 28, 7);
  }
  // eye
  ctx.fillStyle = '#1c0f08';
  ctx.beginPath(); ctx.arc(12, headY - 2, 2.5, 0, Math.PI * 2); ctx.fill();
  // headband
  ctx.fillStyle = d.light;
  ctx.fillRect(-13, headY - 12, 30, 4);

  ctx.restore();
}

function drawBodyFlat(ctx, skin, cloth, dark) {
  // lying down: body horizontal
  ctx.fillStyle = cloth;
  ctx.beginPath(); ctx.roundRect(-70, -14, 110, 28, 12); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(52, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(-96, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-70, 6); ctx.lineTo(-94, 14); ctx.stroke();
  ctx.strokeStyle = skin; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(38, -8); ctx.lineTo(14, -16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, 8); ctx.lineTo(16, 16); ctx.stroke();
}

// ---- projectiles, sparks, particles ----

function drawProjectile(ctx, p, t) {
  const trail = 5;
  for (let i = trail; i >= 0; i--) {
    const a = 1 - i / (trail + 1);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a * 0.55;
    ctx.beginPath(); ctx.arc(p.x - p.vx * i * 3, p.y, 14 - i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 22);
  g.addColorStop(0, '#fff6d6');
  g.addColorStop(0.5, p.color);
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.fill();
}

function drawSpark(ctx, s) {
  const a = s.life / s.maxLife;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.globalAlpha = a;
  ctx.fillStyle = s.color || '#ffd23e';
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + s.seed;
    const r = 16 + (1 - a) * 34;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 5, Math.sin(ang) * 5);
    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    ctx.lineTo(Math.cos(ang + 0.35) * 5, Math.sin(ang + 0.35) * 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff6d6';
  ctx.beginPath(); ctx.arc(0, 0, 9 * a + 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticle(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.fillStyle = p.color;
  ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  ctx.globalAlpha = 1;
}

// game.js — main loop, match state machine, menus, ladder, screenshot staging.
// States: menu -> intro -> fight -> roundEnd -> matchEnd -> (next fight | ladderEnd)

const Game = (() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = GAME_W;
  canvas.height = GAME_H;

  const G = {
    state: 'menu',
    t: 0, // global frame counter
    stateT: 0,
    arenaIdx: 0,
    mode: 'cpu', // 'cpu' | '2p'
    f1: null, f2: null,
    ai: null,
    projectiles: [],
    sparks: [],
    particles: [],
    round: 1,
    timeLeft: ROUND_TIME,
    timeFrames: ROUND_TIME * 60,
    hitstop: 0,
    shake: 0,
    frozen: false, // staged screenshot: render only, no simulation
    ladderFight: 0,
    ladderName: LADDER[0].name,
    wins: 0, losses: 0, score: 0,
    winner: null,
    roundWinner: null,
    menuSel: { fighter: 0, mode: 0, arena: 0 },
    buttons: [], // {x,y,w,h,label,action} for mouse clicks
    stage: null,
  };

  function newFight() {
    const f1def = FIGHTERS[G.menuSel.fighter];
    const f2def = FIGHTERS[1 - G.menuSel.fighter];
    G.f1 = makeFighter(f1def, 1, 380);
    G.f2 = makeFighter(f2def, -1, 900);
    G.f1.roundsWon = G.f1.roundsWon || 0;
    G.f2.roundsWon = G.f2.roundsWon || 0;
    G.projectiles = [];
    G.sparks = [];
    G.particles = [];
    G.round = 1;
    G.timeLeft = ROUND_TIME;
    G.timeFrames = ROUND_TIME * 60;
    G.roundWinner = null;
    G.winner = null;
    G.arenaIdx = G.menuSel.arena;
    G.ai = makeAI(Math.min(2, Math.floor(G.ladderFight / 3)));
    setState('intro');
  }

  function setState(s) { G.state = s; G.stateT = 0; }

  function startRound() {
    G.f1.x = 380; G.f2.x = 900;
    G.f1.y = GROUND_Y; G.f2.y = GROUND_Y;
    G.f1.vx = 0; G.f2.vx = 0;
    G.f1.hp = G.f1.maxHp; G.f2.hp = G.f2.maxHp;
    G.f1.state = 'idle'; G.f2.state = 'idle';
    G.f1.stateT = 0; G.f2.stateT = 0;
    G.f1.combo = 0; G.f2.combo = 0;
    G.f1.meter = Math.min(G.f1.meter, 100);
    G.projectiles = [];
    G.sparks = [];
    G.timeLeft = ROUND_TIME;
    G.timeFrames = ROUND_TIME * 60;
    setState('intro');
  }

  function endRound(winner) {
    G.roundWinner = winner;
    winner.roundsWon++;
    winner.state = 'win'; winner.stateT = 0;
    const loser = winner === G.f1 ? G.f2 : G.f1;
    if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateT = 0; }
    AudioFX.stopMusic();
    setState('roundEnd');
  }

  function endMatch() {
    G.winner = G.f1.roundsWon >= ROUNDS_TO_WIN ? G.f1 : G.f2;
    const won = G.winner === G.f1;
    if (G.mode === 'cpu') {
      if (won) { G.wins++; G.score += 100 + Math.round(G.f1.hp); }
      else { G.losses++; }
    }
    setState('matchEnd');
  }

  function nextAfterMatch() {
    if (G.mode === '2p') { G.f1.roundsWon = 0; G.f2.roundsWon = 0; newFight(); return; }
    G.ladderFight++;
    if (G.ladderFight >= 9) { setState('ladderEnd'); return; }
    G.ladderName = LADDER[Math.floor(G.ladderFight / 3)].name;
    G.f1.roundsWon = 0; G.f2.roundsWon = 0;
    newFight();
  }

  // ---- per-frame update ----

  function step() {
    G.t++;
    G.stateT++;
    if (G.frozen) return; // staged screenshot: hold the frame

    if (G.hitstop > 0) { G.hitstop--; return; }

    switch (G.state) {
      case 'menu': break;
      case 'intro':
        if (G.stateT === 1) AudioFX.sfx.round();
        if (G.stateT > 110) { setState('fight'); AudioFX.startMusic(); }
        break;
      case 'fight': {
        const i1 = Input.readPlayer(Input.P1_KEYS);
        const i2 = G.mode === '2p' ? Input.readPlayer(Input.P2_KEYS) : aiInput(G.ai, G.f2, G.f1, G.projectiles);
        const before1 = G.f2.hp, before2 = G.f1.hp;
        updateFighter(G.f1, G.f2, i1);
        updateFighter(G.f2, G.f1, i2);
        resolveAttack(G.f1, G.f2, G.projectiles);
        resolveAttack(G.f2, G.f1, G.projectiles);
        updateProjectiles(G.projectiles, [G.f1, G.f2]);
        // hitstop + shake on a fresh hit
        if (G.f2.hp < before1 || G.f1.hp < before2) {
          G.hitstop = 4; G.shake = 7;
          addSparks(G.f2.hp < before1 ? G.f2 : G.f1);
        }
        // timer
        G.timeFrames--;
        G.timeLeft = Math.max(0, G.timeFrames / 60);
        if (G.f1.hp <= 0 || G.f2.hp <= 0) {
          endRound(G.f1.hp <= 0 ? G.f2 : G.f1);
        } else if (G.timeFrames <= 0) {
          const w = G.f1.hp === G.f2.hp ? (G.f1.meter >= G.f2.meter ? G.f1 : G.f2)
            : (G.f1.hp > G.f2.hp ? G.f1 : G.f2);
          endRound(w);
        }
        break;
      }
      case 'roundEnd':
        if (G.stateT > 130) {
          if (G.roundWinner.roundsWon >= ROUNDS_TO_WIN) endMatch();
          else { G.round++; startRound(); }
        }
        break;
      case 'matchEnd':
      case 'ladderEnd':
        break;
    }

    // sparks + particles decay
    for (let i = G.sparks.length - 1; i >= 0; i--) {
      G.sparks[i].life--;
      if (G.sparks[i].life <= 0) G.sparks.splice(i, 1);
    }
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
      if (p.life <= 0) G.particles.splice(i, 1);
    }
    if (G.shake > 0) G.shake *= 0.86;

    Input.endFrame();
  }

  function addSparks(f) {
    const c = fighterCenter(f);
    G.sparks.push({ x: c.x, y: c.y, life: 14, maxLife: 14, seed: Math.random() * 6, color: '#ffd23e' });
    for (let i = 0; i < 10; i++) {
      G.particles.push({
        x: c.x, y: c.y, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 6,
        life: 22, maxLife: 22, color: Math.random() < 0.5 ? '#ff8c2e' : '#ffd23e',
      });
    }
  }

  // ---- drawing ----

  function draw() {
    ctx.save();
    if (G.shake > 0.5) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    const arena = ARENAS[G.arenaIdx];
    drawArena(ctx, arena, G.t);
    if (G.state === 'menu') { drawMenu(); ctx.restore(); return; }
    for (const p of G.projectiles) drawProjectile(ctx, p, G.t);
    drawFighter(ctx, G.f1, G.t);
    drawFighter(ctx, G.f2, G.t);
    for (const s of G.sparks) drawSpark(ctx, s);
    for (const p of G.particles) drawParticle(ctx, p);
    drawHUD(ctx, G);
    if (G.state === 'intro') {
      drawBanner(ctx, 'ROUND ' + G.round, G.stateT > 60 ? 'FIGHT!' : ARENAS[G.arenaIdx].name + ' · ' + ARENAS[G.arenaIdx].sub, '#ffd23e');
    } else if (G.state === 'roundEnd') {
      const w = G.roundWinner;
      const ko = (G.f1.hp <= 0 || G.f2.hp <= 0);
      drawBanner(ctx, ko ? 'K.O.!' : 'TIME UP!', w.def.name.toUpperCase() + ' TAKES ROUND ' + G.round, w.def.color);
    } else if (G.state === 'matchEnd') {
      const w = G.winner;
      drawBanner(ctx, w.def.name.toUpperCase() + ' WINS!', G.mode === 'cpu'
        ? 'Ladder fight ' + (G.ladderFight + 1) + ' of 9 · ' + G.wins + ' wins · press ENTER for the next fight'
        : 'Best of 3 · press ENTER to run it back', w.def.color);
    } else if (G.state === 'ladderEnd') {
      drawBanner(ctx, 'LADDER COMPLETE!', G.wins + ' wins · ' + G.losses + ' losses · ' + G.score + ' pts · press ENTER to play again', '#ffd23e');
    }
    ctx.restore();
  }

  // ---- menu ----

  function drawMenu() {
    G.buttons = [];
    ctx.fillStyle = 'rgba(10,6,16,0.45)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 92px Georgia, serif';
    ctx.fillText('EMBERFIST', 640, 150);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('A two-player fighting game in the Lantern Market', 640, 196);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('2 fighters · 12 moves · 3 arenas · 9-fight ladder · 4 special meters', 640, 228);

    // fighter cards
    FIGHTERS.forEach((f, i) => {
      const x = 300 + i * 380;
      const sel = G.menuSel.fighter === i;
      ctx.fillStyle = sel ? 'rgba(255,210,62,0.22)' : 'rgba(10,6,16,0.7)';
      ctx.beginPath(); ctx.roundRect(x, 260, 340, 190, 12); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd23e' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = sel ? 3 : 1.5;
      ctx.beginPath(); ctx.roundRect(x, 260, 340, 190, 12); ctx.stroke();
      ctx.fillStyle = f.color;
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText(f.name.toUpperCase(), x + 170, 300);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'italic 17px Georgia, serif';
      ctx.fillText(f.title, x + 170, 326);
      ctx.font = '14px Georgia, serif';
      wrapText(ctx, f.desc, x + 170, 352, 300, 18);
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText('HP ' + f.hp + ' · Speed ' + (f.speed > 4 ? 'fast' : 'heavy') + ' · ' + f.specialName, x + 170, 432);
      G.buttons.push({ x, y: 260, w: 340, h: 190, action: () => { G.menuSel.fighter = i; AudioFX.sfx.select(); } });
    });

    // mode buttons
    const modes = [
      { label: 'VS CPU — LADDER (9 fights)', mode: 'cpu' },
      { label: '2 PLAYERS — ONE KEYBOARD', mode: '2p' },
    ];
    modes.forEach((m, i) => {
      const x = 300 + i * 380;
      const sel = G.mode === m.mode;
      ctx.fillStyle = sel ? '#ff5a3c' : 'rgba(10,6,16,0.7)';
      ctx.beginPath(); ctx.roundRect(x, 470, 340, 52, 10); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(m.label, x + 170, 502);
      G.buttons.push({ x, y: 470, w: 340, h: 52, action: () => { G.mode = m.mode; AudioFX.sfx.select(); } });
    });

    // arena buttons
    ARENAS.forEach((a, i) => {
      const x = 300 + i * 240;
      const sel = G.menuSel.arena === i;
      ctx.fillStyle = sel ? a.accent : 'rgba(10,6,16,0.7)';
      ctx.beginPath(); ctx.roundRect(x, 540, 220, 44, 10); ctx.fill();
      ctx.fillStyle = sel ? '#1c0f08' : '#fff3d6';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(a.name.toUpperCase(), x + 110, 568);
      G.buttons.push({ x, y: 540, w: 220, h: 44, action: () => { G.menuSel.arena = i; AudioFX.sfx.select(); } });
    });

    // start button
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.roundRect(490, 606, 300, 56, 12); ctx.fill();
    ctx.fillStyle = '#1c0f08';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('▶  START THE FIGHT', 640, 642);
    G.buttons.push({ x: 490, y: 606, w: 300, h: 56, action: startGame });

    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H fireball · J super      P2: arrows · K jab · L kick · I fireball · O super', 640, 692);
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
      line += w + ' ';
    }
    ctx.fillText(line, x, yy);
  }

  function startGame() {
    AudioFX.unlock();
    G.ladderFight = 0; G.wins = 0; G.losses = 0; G.score = 0;
    G.ladderName = LADDER[0].name;
    newFight();
  }

  // ---- input: mouse + menu keys ----

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (GAME_W / r.width);
    const my = (e.clientY - r.top) * (GAME_H / r.height);
    AudioFX.unlock();
    if (G.state === 'menu') {
      for (const b of G.buttons) {
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { b.action(); return; }
      }
    } else if (G.state === 'matchEnd' || G.state === 'ladderEnd') {
      nextAfterMatch();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (G.state === 'menu') {
      if (e.code === 'Enter') startGame();
      if (e.code === 'Digit1') { G.mode = 'cpu'; }
      if (e.code === 'Digit2') { G.mode = '2p'; }
      if (e.code === 'ArrowLeft') G.menuSel.fighter = 0;
      if (e.code === 'ArrowRight') G.menuSel.fighter = 1;
    } else if (G.state === 'matchEnd' || G.state === 'ladderEnd') {
      if (e.code === 'Enter') {
        if (G.state === 'ladderEnd') { G.ladderFight = 0; G.wins = 0; G.losses = 0; G.score = 0; setState('menu'); }
        else nextAfterMatch();
      }
    }
  });

  // ---- screenshot staging (real renders of the running game) ----
  // ?stage=cover|ko|special|arena2 — poses a live fight, then freezes the sim
  // so the frame is stable for a screenshot. The game itself draws it.

  function stageScene(name) {
    // staged screenshots are full-bleed: hide the page hint bar
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
    document.documentElement.style.setProperty('--hint-h', '0px');
    G.mode = '2p';
    G.menuSel.fighter = 0;
    G.menuSel.arena = name === 'arena2' ? 1 : name === 'ko' ? 2 : 0;
    newFight();
    G.f1.roundsWon = name === 'ko' ? 1 : 0;
    G.f2.roundsWon = name === 'ko' ? 1 : 0;
    G.round = name === 'ko' ? 3 : name === 'arena2' ? 2 : 1;
    setState('fight');
    G.timeLeft = name === 'cover' ? 42 : name === 'ko' ? 7 : 55;
    G.timeFrames = G.timeLeft * 60;
    if (name === 'cover') {
      G.f1.x = 520; G.f2.x = 660;
      G.f1.hp = 78; G.f2.hp = 64;
      G.f1.meter = 78; G.f2.meter = 54;
      G.f1.combo = 3; G.f1.comboTimer = 80;
      // P1 mid-jab landing on P2's guard, P2 blocking with a spark
      G.f1.state = 'attack'; G.f1.move = MOVE_DEFS.jab; G.f1.moveKey = 'jab'; G.f1.stateT = 5;
      G.f2.state = 'block'; G.f2.blocking = true; G.f2.stateT = 10;
      G.projectiles.push({ x: 760, y: GROUND_Y - 78, vx: 9, owner: G.f1, color: G.f1.def.projectileColor, dmg: 8, kb: 6, life: 100 });
      G.sparks.push({ x: 640, y: GROUND_Y - 90, life: 12, maxLife: 14, seed: 1.2, color: '#ffd23e' });
      G.sparks.push({ x: 622, y: GROUND_Y - 108, life: 10, maxLife: 14, seed: 3.1, color: '#ff8c2e' });
      for (let i = 0; i < 8; i++) G.particles.push({ x: 640, y: GROUND_Y - 90, vx: (Math.random() - 0.5) * 8, vy: -Math.random() * 5, life: 20, maxLife: 20, color: '#ff8c2e' });
    } else if (name === 'ko') {
      G.f1.x = 560; G.f2.x = 700;
      G.f1.hp = 41; G.f2.hp = 0;
      G.f1.meter = 100; G.f2.meter = 22;
      G.f1.state = 'win'; G.f1.stateT = 20;
      G.f2.state = 'ko'; G.f2.stateT = 40; G.f2.koT = 40;
      setState('roundEnd');
      G.roundWinner = G.f1;
    } else if (name === 'special') {
      G.f1.x = 480; G.f2.x = 720;
      G.f1.hp = 63; G.f2.hp = 47;
      G.f1.meter = 100; G.f2.meter = 88;
      G.f1.state = 'attack'; G.f1.move = MOVE_DEFS.special; G.f1.moveKey = 'special'; G.f1.stateT = 18;
      G.f2.state = 'hitstun'; G.f2.stateT = 6; G.f2.hitFlash = 8;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        G.particles.push({ x: 640 + Math.cos(a) * 60, y: GROUND_Y - 80 + Math.sin(a) * 50, vx: Math.cos(a) * 4, vy: Math.sin(a) * 3 - 2, life: 26, maxLife: 26, color: i % 2 ? '#ff8c2e' : '#ffd23e' });
      }
      G.sparks.push({ x: 700, y: GROUND_Y - 80, life: 12, maxLife: 14, seed: 2.4, color: '#ff5a3c' });
      G.projectiles.push({ x: 600, y: GROUND_Y - 78, vx: 9, owner: G.f1, color: G.f1.def.projectileColor, dmg: 8, kb: 6, life: 100 });
    } else if (name === 'arena2') {
      G.f1.x = 430; G.f2.x = 850;
      G.f1.hp = 92; G.f2.hp = 88;
      G.f1.meter = 34; G.f2.meter = 41;
      G.f1.state = 'walk'; G.f1.walkPhase = 1.2;
      G.f2.state = 'walk'; G.f2.walkPhase = 2.6;
      setState('intro');
      G.stateT = 62; // mid-banner: "FIGHT!" showing
    }
    G.frozen = true;
    G.stage = name;
  }

  // ---- boot ----

  Input.attach();
  const params = new URLSearchParams(location.search);
  const stage = params.get('stage');
  if (stage) stageScene(stage);
  else if (params.get('demo') === '1') { G.mode = 'cpu'; G.menuSel.fighter = 0; newFight(); }

  let last = performance.now();
  let acc = 0;
  function loop(now) {
    acc += now - last;
    last = now;
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // exposed for automated play-testing (not part of the game UI)
  window.__game = G;
  return G;
})();

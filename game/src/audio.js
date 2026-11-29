// audio.js — tiny synthesized sound effects, WebAudio only, no audio files.
// Every sound is built from oscillators + noise at runtime.

const AudioFX = (() => {
  let ctx = null;
  let enabled = true;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure(); if (!c || !enabled) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    const c = ensure(); if (!c || !enabled) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t);
  }

  const sfx = {
    jab() { noise(0.07, 0.18, 2400); tone(220, 0.06, 'square', 0.06, 140); },
    kick() { noise(0.11, 0.24, 1600); tone(160, 0.1, 'square', 0.09, 70); },
    block() { tone(520, 0.05, 'triangle', 0.1, 480); noise(0.04, 0.08, 4000); },
    fireball() { tone(340, 0.28, 'sawtooth', 0.07, 880); noise(0.22, 0.1, 3000); },
    hit() { noise(0.12, 0.3, 900); tone(110, 0.14, 'square', 0.14, 55); },
    ko() { tone(98, 0.7, 'sawtooth', 0.16, 36); noise(0.5, 0.3, 700); tone(392, 0.5, 'triangle', 0.08, 392); },
    round() { tone(523, 0.12, 'triangle', 0.14); setTimeout(() => tone(784, 0.22, 'triangle', 0.14), 120); },
    select() { tone(660, 0.06, 'triangle', 0.1); },
    dash() { noise(0.09, 0.12, 3200); },
    jump() { tone(300, 0.12, 'sine', 0.07, 620); },
  };

  // A quiet 8-step pentatonic loop during fights, so the arena is never silent.
  const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
  function startMusic() {
    if (musicTimer || !enabled) return;
    musicTimer = setInterval(() => {
      if (!ctx) return;
      const n = SCALE[musicStep % SCALE.length];
      tone(n, 0.18, 'triangle', 0.035);
      if (musicStep % 4 === 2) tone(n / 2, 0.22, 'sine', 0.05);
      musicStep++;
    }, 240);
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
  function toggle() { enabled = !enabled; if (!enabled) stopMusic(); return enabled; }
  function unlock() { ensure(); }

  return { sfx, startMusic, stopMusic, toggle, unlock };
})();
